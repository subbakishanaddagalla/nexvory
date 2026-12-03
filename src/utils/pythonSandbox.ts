export interface PythonRunResult {
  output: string[];
  error: string | null;
}

type PyValue = unknown;

class PyRuntimeError extends Error {
  constructor(public kind: string, message: string) {
    super(`${kind}: ${message}`);
  }
}

function splitTopLevelArgs(input: string, sep = ','): string[] {
  const result: string[] = [];
  let cur = '';
  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      cur += ch;
      if (ch === quote && input[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(') depthParen++;
    else if (ch === ')') depthParen--;
    else if (ch === '[') depthBracket++;
    else if (ch === ']') depthBracket--;
    else if (ch === '{') depthBrace++;
    else if (ch === '}') depthBrace--;

    if (
      ch === sep &&
      depthParen === 0 &&
      depthBracket === 0 &&
      depthBrace === 0
    ) {
      if (cur.trim()) result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) result.push(cur.trim());
  return result;
}

function findTopLevelOp(expr: string, ops: string[]): { idx: number; op: string } | null {
  let depthParen = 0;
  let depthBracket = 0;
  let depthBrace = 0;
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      if (ch === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(') depthParen++;
    else if (ch === ')') depthParen--;
    else if (ch === '[') depthBracket++;
    else if (ch === ']') depthBracket--;
    else if (ch === '{') depthBrace++;
    else if (ch === '}') depthBrace--;

    if (depthParen === 0 && depthBracket === 0 && depthBrace === 0) {
      for (const op of ops) {
        if (expr.slice(i, i + op.length) === op) {
          return { idx: i, op };
        }
      }
    }
  }
  return null;
}

function formatPy(val: PyValue): string {
  if (val === null || val === undefined) return 'None';
  if (typeof val === 'boolean') return val ? 'True' : 'False';
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) return `[${val.map((v) => (typeof v === 'string' ? `'${v}'` : formatPy(v))).join(', ')}]`;
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, PyValue>).map(
      ([k, v]) => `'${k}': ${typeof v === 'string' ? `'${v}'` : formatPy(v)}`
    );
    return `{${entries.join(', ')}}`;
  }
  return String(val);
}

function evalExpr(raw: string, env: Record<string, PyValue>): PyValue {
  const expr = raw.trim();
  if (!expr) return null;

  // Parenthesized single expression
  if (expr.startsWith('(') && expr.endsWith(')')) {
    let depth = 0;
    let wrapsAll = true;
    let q: string | null = null;
    for (let i = 0; i < expr.length; i++) {
      const c = expr[i];
      if (q) {
        if (c === q && expr[i - 1] !== '\\') q = null;
        continue;
      }
      if (c === '"' || c === "'") q = c;
      else if (c === '(') depth++;
      else if (c === ')') depth--;
      if (depth === 0 && i < expr.length - 1) {
        wrapsAll = false;
        break;
      }
    }
    if (wrapsAll) return evalExpr(expr.slice(1, -1), env);
  }

  // f-string
  if ((expr.startsWith('f"') && expr.endsWith('"')) || (expr.startsWith("f'") && expr.endsWith("'"))) {
    const inner = expr.slice(2, -1);
    return inner.replace(/\{([^}]+)\}/g, (_, code) => formatPy(evalExpr(code, env)));
  }

  // String literal
  if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
    return expr.slice(1, -1).replace(/\\n/g, '\n');
  }

  // Boolean / None / Number
  if (expr === 'True') return true;
  if (expr === 'False') return false;
  if (expr === 'None') return null;
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);

  // List literal
  if (expr.startsWith('[') && expr.endsWith(']')) {
    const inside = expr.slice(1, -1).trim();
    if (!inside) return [];
    return splitTopLevelArgs(inside).map((item) => evalExpr(item, env));
  }

  // Dict literal
  if (expr.startsWith('{') && expr.endsWith('}')) {
    const inside = expr.slice(1, -1).trim();
    if (!inside) return {};
    const out: Record<string, PyValue> = {};
    for (const pair of splitTopLevelArgs(inside)) {
      const colonIdx = findTopLevelOp(pair, [':']);
      if (!colonIdx) throw new PyRuntimeError('SyntaxError', `Invalid dict entry: ${pair}`);
      const k = String(evalExpr(pair.slice(0, colonIdx.idx), env));
      const v = evalExpr(pair.slice(colonIdx.idx + 1), env);
      out[k] = v;
    }
    return out;
  }

  // Logical operators
  const orMatch = findTopLevelOp(expr, [' or ']);
  if (orMatch) {
    const left = evalExpr(expr.slice(0, orMatch.idx), env);
    return left ? left : evalExpr(expr.slice(orMatch.idx + 4), env);
  }
  const andMatch = findTopLevelOp(expr, [' and ']);
  if (andMatch) {
    const left = evalExpr(expr.slice(0, andMatch.idx), env);
    return left ? evalExpr(expr.slice(andMatch.idx + 5), env) : left;
  }

  // Comparisons
  const cmpMatch = findTopLevelOp(expr, ['==', '!=', '<=', '>=', ' not in ', ' in ', '<', '>']);
  if (cmpMatch) {
    const l = evalExpr(expr.slice(0, cmpMatch.idx), env);
    const r = evalExpr(expr.slice(cmpMatch.idx + cmpMatch.op.length), env);
    switch (cmpMatch.op) {
      case '==': return l === r;
      case '!=': return l !== r;
      case '<=': return Number(l) <= Number(r);
      case '>=': return Number(l) >= Number(r);
      case '<': return Number(l) < Number(r);
      case '>': return Number(l) > Number(r);
      case ' in ':
        if (Array.isArray(r)) return r.includes(l);
        if (typeof r === 'string') return r.includes(String(l));
        if (r && typeof r === 'object') return String(l) in (r as Record<string, unknown>);
        return false;
      case ' not in ':
        if (Array.isArray(r)) return !r.includes(l);
        if (typeof r === 'string') return !r.includes(String(l));
        if (r && typeof r === 'object') return !(String(l) in (r as Record<string, unknown>));
        return true;
    }
  }

  // Addition / Subtraction
  const addMatch = findTopLevelOp(expr, ['+', '-']);
  if (addMatch && addMatch.idx > 0) {
    const l = evalExpr(expr.slice(0, addMatch.idx), env);
    const r = evalExpr(expr.slice(addMatch.idx + 1), env);
    if (addMatch.op === '+') {
      if (typeof l === 'string' || typeof r === 'string') return `${String(l)}${String(r)}`;
      if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
      return Number(l) + Number(r);
    }
    return Number(l) - Number(r);
  }

  // Multiplication / Division
  const mulMatch = findTopLevelOp(expr, ['//', '*', '/', '%']);
  if (mulMatch) {
    const l = Number(evalExpr(expr.slice(0, mulMatch.idx), env));
    const r = Number(evalExpr(expr.slice(mulMatch.idx + mulMatch.op.length), env));
    if (mulMatch.op === '*') return l * r;
    if (r === 0) throw new PyRuntimeError('ZeroDivisionError', 'division by zero');
    if (mulMatch.op === '//') return Math.floor(l / r);
    if (mulMatch.op === '%') return l % r;
    return l / r;
  }

  // Subscript obj[key]
  const subMatch = expr.match(/^([a-zA-Z_]\w*)\[(.+)\]$/);
  if (subMatch) {
    const target = env[subMatch[1]];
    if (target === undefined) throw new PyRuntimeError('NameError', `name '${subMatch[1]}' is not defined`);
    const key = evalExpr(subMatch[2], env);
    if (Array.isArray(target)) {
      const idx = Number(key);
      const norm = idx < 0 ? target.length + idx : idx;
      if (norm < 0 || norm >= target.length) throw new PyRuntimeError('IndexError', 'list index out of range');
      return target[norm];
    }
    if (target && typeof target === 'object') {
      const obj = target as Record<string, PyValue>;
      const k = String(key);
      if (!(k in obj)) throw new PyRuntimeError('KeyError', `'${k}'`);
      return obj[k];
    }
  }

  // Method / Function calls
  const callMatch = expr.match(/^([a-zA-Z_][\w.]*)\((.*)\)$/);
  if (callMatch) {
    const fnName = callMatch[1];
    const args = splitTopLevelArgs(callMatch[2]).map((a) => evalExpr(a, env));

    if (fnName === 'len') {
      const v = args[0];
      if (Array.isArray(v) || typeof v === 'string') return v.length;
      if (v && typeof v === 'object') return Object.keys(v).length;
      throw new PyRuntimeError('TypeError', 'object has no len()');
    }
    if (fnName === 'int') {
      const parsed = Number.parseInt(String(args[0]), 10);
      if (Number.isNaN(parsed)) throw new PyRuntimeError('ValueError', `invalid literal for int(): '${String(args[0])}'`);
      return parsed;
    }
    if (fnName === 'str') return formatPy(args[0]);
    if (fnName === 'float') return Number.parseFloat(String(args[0]));
    if (fnName === 'sum') return (args[0] as number[]).reduce((a, b) => a + Number(b), 0);
    if (fnName === 'min') return Math.min(...(args[0] as number[]));
    if (fnName === 'max') return Math.max(...(args[0] as number[]));
    if (fnName === 'sorted') return [...(args[0] as PyValue[])].sort();
    if (fnName === 'range') {
      const start = args.length > 1 ? Number(args[0]) : 0;
      const stop = args.length > 1 ? Number(args[1]) : Number(args[0]);
      const step = args.length > 2 ? Number(args[2]) : 1;
      const out: number[] = [];
      for (let k = start; step > 0 ? k < stop : k > stop; k += step) {
        out.push(k);
        if (out.length > 500) break;
      }
      return out;
    }
    if (fnName === 'json.dumps') return JSON.stringify(args[0]);
    if (fnName === 'json.loads') {
      try {
        return JSON.parse(String(args[0]));
      } catch {
        throw new PyRuntimeError('JSONDecodeError', 'Expecting valid JSON string');
      }
    }

    if (fnName.includes('.')) {
      const [varName, method] = fnName.split('.');
      const target = env[varName];
      if (target === undefined) throw new PyRuntimeError('NameError', `name '${varName}' is not defined`);
      if (method === 'get' && target && typeof target === 'object' && !Array.isArray(target)) {
        const key = String(args[0]);
        const obj = target as Record<string, PyValue>;
        return key in obj ? obj[key] : (args[1] ?? null);
      }
      if (method === 'keys' && target && typeof target === 'object') {
        return Object.keys(target as Record<string, PyValue>);
      }
      if (method === 'append' && Array.isArray(target)) {
        target.push(args[0]);
        return null;
      }
      if (method === 'upper' && typeof target === 'string') return target.toUpperCase();
      if (method === 'lower' && typeof target === 'string') return target.toLowerCase();
      if (method === 'split' && typeof target === 'string') {
        return target.split(args[0] !== undefined ? String(args[0]) : ' ');
      }
    }
    throw new PyRuntimeError('NameError', `callable '${fnName}' is not supported`);
  }

  // Variable lookup
  if (/^[a-zA-Z_]\w*$/.test(expr)) {
    if (expr in env) return env[expr];
    throw new PyRuntimeError('NameError', `name '${expr}' is not defined`);
  }

  throw new PyRuntimeError('SyntaxError', `Unsupported expression: ${expr}`);
}

interface ParsedLine {
  indent: number;
  text: string;
  lineNo: number;
}

function executeBlock(
  lines: ParsedLine[],
  startIdx: number,
  baseIndent: number,
  env: Record<string, PyValue>,
  output: string[]
): number {
  let i = startIdx;
  while (i < lines.length) {
    const cur = lines[i];
    if (cur.indent < baseIndent) break;
    if (cur.indent > baseIndent) {
      throw new PyRuntimeError('IndentationError', `unexpected indent at line ${cur.lineNo}`);
    }

    const stmt = cur.text;

    if (stmt.startsWith('import ')) {
      i++;
      continue;
    }

    // print(...)
    if (stmt.startsWith('print(') && stmt.endsWith(')')) {
      const inner = stmt.slice(6, -1);
      const args = splitTopLevelArgs(inner).map((a) => formatPy(evalExpr(a, env)));
      output.push(args.join(' '));
      i++;
      continue;
    }

    // try: ... except ...:
    if (stmt === 'try:') {
      const tryStart = i + 1;
      let exceptIdx = tryStart;
      while (exceptIdx < lines.length && lines[exceptIdx].indent > baseIndent) {
        exceptIdx++;
      }
      const hasExcept =
        exceptIdx < lines.length &&
        lines[exceptIdx].indent === baseIndent &&
        lines[exceptIdx].text.startsWith('except');
      let afterIdx = exceptIdx;
      if (hasExcept) {
        afterIdx = exceptIdx + 1;
        while (afterIdx < lines.length && lines[afterIdx].indent > baseIndent) {
          afterIdx++;
        }
      }
      try {
        executeBlock(lines, tryStart, baseIndent + 1, env, output);
      } catch (err) {
        if (!hasExcept) throw err;
        const exText = lines[exceptIdx].text;
        const asMatch = exText.match(/\bas\s+([a-zA-Z_]\w*)\s*:$/);
        if (asMatch) {
          env[asMatch[1]] = err instanceof Error ? err.message : String(err);
        }
        executeBlock(lines, exceptIdx + 1, baseIndent + 1, env, output);
      }
      i = afterIdx;
      continue;
    }

    // for var in iterable:
    const forMatch = stmt.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+):$/);
    if (forMatch) {
      const iterVal = evalExpr(forMatch[2], env);
      if (!Array.isArray(iterVal)) {
        throw new PyRuntimeError('TypeError', 'object is not iterable');
      }
      const bodyStart = i + 1;
      let bodyEnd = bodyStart;
      while (bodyEnd < lines.length && lines[bodyEnd].indent > baseIndent) {
        bodyEnd++;
      }
      for (const item of iterVal) {
        env[forMatch[1]] = item;
        if (bodyStart < bodyEnd) {
          executeBlock(lines, bodyStart, lines[bodyStart].indent, env, output);
        }
      }
      i = bodyEnd;
      continue;
    }

    // if / else
    if (stmt.startsWith('if ') && stmt.endsWith(':')) {
      const cond = Boolean(evalExpr(stmt.slice(3, -1), env));
      const ifBodyStart = i + 1;
      let elseIdx = ifBodyStart;
      while (elseIdx < lines.length && lines[elseIdx].indent > baseIndent) {
        elseIdx++;
      }
      const hasElse =
        elseIdx < lines.length &&
        lines[elseIdx].indent === baseIndent &&
        lines[elseIdx].text === 'else:';
      let afterIdx = elseIdx;
      if (hasElse) {
        afterIdx = elseIdx + 1;
        while (afterIdx < lines.length && lines[afterIdx].indent > baseIndent) {
          afterIdx++;
        }
      }
      if (cond) {
        if (ifBodyStart < elseIdx) {
          executeBlock(lines, ifBodyStart, lines[ifBodyStart].indent, env, output);
        }
      } else if (hasElse && elseIdx + 1 < afterIdx) {
        executeBlock(lines, elseIdx + 1, lines[elseIdx + 1].indent, env, output);
      }
      i = afterIdx;
      continue;
    }

    // Assignment x = ... or x += ...
    const augMatch = stmt.match(/^([a-zA-Z_]\w*)\s*(\+=|-=)\s*(.+)$/);
    if (augMatch) {
      const curVal = Number(env[augMatch[1]] ?? 0);
      const rhs = Number(evalExpr(augMatch[3], env));
      env[augMatch[1]] = augMatch[2] === '+=' ? curVal + rhs : curVal - rhs;
      i++;
      continue;
    }

    const assignIdx = findTopLevelOp(stmt, ['=']);
    if (assignIdx && stmt[assignIdx.idx + 1] !== '=') {
      const lhs = stmt.slice(0, assignIdx.idx).trim();
      const rhs = stmt.slice(assignIdx.idx + 1).trim();
      env[lhs] = evalExpr(rhs, env);
      i++;
      continue;
    }

    // Expression statement (e.g. list.append(...))
    evalExpr(stmt, env);
    i++;
  }
  return i;
}

export function runPythonSandbox(source: string): PythonRunResult {
  const output: string[] = [];
  const env: Record<string, PyValue> = {};

  const parsed: ParsedLine[] = [];
  const rawLines = source.split('\n');
  for (let idx = 0; idx < rawLines.length; idx++) {
    const raw = rawLines[idx];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const indent = raw.match(/^ */)?.[0].length ?? 0;
    parsed.push({ indent, text: trimmed, lineNo: idx + 1 });
  }

  try {
    if (parsed.length > 0) {
      executeBlock(parsed, 0, parsed[0].indent, env, output);
    }
    return { output, error: null };
  } catch (err) {
    return {
      output,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

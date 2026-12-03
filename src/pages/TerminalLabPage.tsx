import React, { useMemo, useRef, useState } from 'react';
import {
  Terminal as TerminalIcon,
  Code2,
  ShieldAlert,
  Play,
  CheckCircle2,
  Circle,
  RotateCcw,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useSkillPath } from '../context/SkillPathContext';
import { runPythonSandbox } from '../utils/pythonSandbox';
import { SubjectId } from '../types';
import {
  INCIDENT_CHALLENGES,
  INITIAL_DIRS,
  INITIAL_VFS,
  PYTHON_PRESETS,
  VirtualFile,
} from '../data/terminalLabsData';

function octalToSymbolic(octal: string): string {
  const clean = octal.replace(/^0/, '');
  const map: Record<string, string> = {
    '0': '---',
    '1': '--x',
    '2': '-w-',
    '3': '-wx',
    '4': 'r--',
    '5': 'r-x',
    '6': 'rw-',
    '7': 'rwx',
  };
  if (clean.length !== 3 || !/^[0-7]{3}$/.test(clean)) return '';
  return `-${map[clean[0]]}${map[clean[1]]}${map[clean[2]]}`;
}

function applySymbolicChmod(currentMode: string, spec: string): string | null {
  if (spec === '+x' || spec === 'u+x' || spec === 'a+x') {
    const chars = currentMode.split('');
    if (chars.length !== 10) return null;
    if (spec === '+x' || spec === 'a+x') {
      chars[3] = 'x';
      chars[6] = 'x';
      chars[9] = 'x';
    } else {
      chars[3] = 'x';
    }
    return chars.join('');
  }
  if (spec === 'go-rwx') {
    const chars = currentMode.split('');
    if (chars.length !== 10) return null;
    for (let i = 4; i < 10; i++) chars[i] = '-';
    return chars.join('');
  }
  return null;
}

const KNOWN_COMMANDS = [
  'help', 'man', 'pwd', 'ls', 'cd', 'mkdir', 'touch', 'cp', 'mv', 'rm', 'find',
  'cat', 'head', 'tail', 'grep', 'wc', 'sort', 'uniq', 'echo', 'chmod', 'chown',
  'whoami', 'id', 'hostname', 'date', 'uname', 'uptime', 'free', 'df', 'ps', 'top',
  'kill', 'env', 'printenv', 'crontab', 'journalctl', 'dmesg', 'history', 'clear',
  'reset', 'sudo', 'ip', 'ss', 'netstat', 'ping', 'traceroute', 'dig', 'nslookup',
  'curl', 'arp', 'systemctl', 'ufw',
];

const MAN_PAGES: Record<string, string> = {
  ls: 'ls [-la] [path] — list directory contents (-l long permissions/owner view)',
  chmod: 'chmod <octal|+x|go-rwx> <file> — change file permissions (e.g. chmod 600 /etc/app/secrets.conf)',
  chown: 'chown <user:group> <file> — change file owner and group',
  grep: 'grep [-i] [-n] [-c] [-v] <pattern> <file> — search text (-i ignore case, -n line numbers, -c count, -v invert)',
  find: 'find [path] [-name pattern] — search files matching wildcard pattern (e.g. find /var -name *.log)',
  ss: 'ss [-tulnp] — inspect listening TCP/UDP sockets and owning PIDs',
  ufw: 'ufw status | allow <port> | deny from <ip> [to any port <p>] — manage Uncomplicated Firewall rules',
  systemctl: 'systemctl status|start|stop|restart <service> — manage nginx, sshd, postgresql, worker',
  curl: 'curl [-I] <url> — send HTTP request (e.g. curl -I http://localhost or http://127.0.0.1:8080/health)',
  dig: 'dig <domain> — query DNS A record (e.g. dig api.nexvory.local)',
  df: 'df [-h|-i] — report disk block (-h) or inode (-i) usage',
  journalctl: 'journalctl [-u unit] [-n lines] — inspect systemd service logs',
};

type ServiceName = 'nginx' | 'sshd' | 'postgresql' | 'worker';

interface ServiceMap {
  nginx: boolean;
  sshd: boolean;
  postgresql: boolean;
  worker: boolean;
}

export const TerminalLabPage: React.FC = () => {
  const { state, markChallengeCompleted, addStudySession } = useSkillPath();
  const [tab, setTab] = useState<'linux' | 'python' | 'challenges'>('linux');

  // Linux sandbox state
  const [cwd, setCwd] = useState('/home/student');
  const [dirs, setDirs] = useState<string[]>(INITIAL_DIRS);
  const [vfs, setVfs] = useState<Record<string, VirtualFile>>(INITIAL_VFS);
  const [services, setServices] = useState<ServiceMap>({
    nginx: false,
    sshd: true,
    postgresql: true,
    worker: true,
  });
  const [ufwRules, setUfwRules] = useState<string[]>([
    '22/tcp                     ALLOW IN    Anywhere',
  ]);
  const [killedPids, setKilledPids] = useState<number[]>([]);
  const [cmdInput, setCmdInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [termLines, setTermLines] = useState<Array<{ type: 'prompt' | 'out' | 'err'; text: string }>>([
    {
      type: 'out',
      text: 'Nexvory Linux Sandbox v2.0 — type `help`, use Tab autocomplete, or pipe commands with `| grep` / `| wc -l`.',
    },
  ]);
  const termEndRef = useRef<HTMLDivElement | null>(null);

  // Python sandbox state
  const [pyCode, setPyCode] = useState(PYTHON_PRESETS[0].code);
  const [pyResult, setPyResult] = useState<{ output: string[]; error: string | null } | null>(null);

  // Challenges state
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(INCIDENT_CHALLENGES[0].id);
  const [challengeChoice, setChallengeChoice] = useState<number | null>(null);
  const [challengeFeedback, setChallengeFeedback] = useState<string | null>(null);
  const [loggedMsg, setLoggedMsg] = useState<string | null>(null);

  const filteredChallenges = useMemo(
    () =>
      subjectFilter === 'all'
        ? INCIDENT_CHALLENGES
        : INCIDENT_CHALLENGES.filter((c) => c.subject === subjectFilter),
    [subjectFilter]
  );

  const activeChallenge =
    INCIDENT_CHALLENGES.find((c) => c.id === selectedChallengeId) ?? INCIDENT_CHALLENGES[0];

  const activeChallengeIdx = INCIDENT_CHALLENGES.findIndex((c) => c.id === activeChallenge.id);

  // Live Linux terminal missions
  const terminalMissions = useMemo(
    () => [
      {
        id: 'm-chmod-secrets',
        label: 'Lock down secrets: chmod 600 /etc/app/secrets.conf',
        done: vfs['/etc/app/secrets.conf']?.mode === '-rw-------',
      },
      {
        id: 'm-start-nginx',
        label: 'Start web server: systemctl start nginx',
        done: services.nginx,
      },
      {
        id: 'm-block-attacker',
        label: 'Block SSH attacker: sudo ufw deny from 203.0.113.45 to any port 22',
        done: ufwRules.some((r) => r.includes('203.0.113.45') && r.includes('DENY')),
      },
      {
        id: 'm-deploy-exec',
        label: 'Make deploy script executable: chmod +x /var/www/deploy.sh',
        done: (vfs['/var/www/deploy.sh']?.mode ?? '').includes('x'),
      },
      {
        id: 'm-create-note',
        label: 'Create incident report: touch /home/student/report.txt',
        done: Boolean(vfs['/home/student/report.txt']),
      },
    ],
    [vfs, services.nginx, ufwRules]
  );

  const resolvePath = (rawPath: string): string => {
    if (!rawPath || rawPath === '~') return '/home/student';
    let candidate = rawPath.startsWith('~/') ? `/home/student/${rawPath.slice(2)}` : rawPath;
    if (!candidate.startsWith('/')) {
      const base = cwd === '/' ? '' : cwd;
      candidate = `${base}/${candidate}`;
    }
    const segs: string[] = [];
    for (const part of candidate.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') segs.pop();
      else segs.push(part);
    }
    return `/${segs.join('/')}`;
  };

  const parentDirOf = (p: string): string => {
    const idx = p.lastIndexOf('/');
    return idx <= 0 ? '/' : p.slice(0, idx);
  };

  const applyPipeFilter = (linesText: string, pipeSegment: string): string => {
    const parts = pipeSegment.trim().match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
    const pCmd = parts[0];
    const pArgs = parts.slice(1).map((a) => a.replace(/^"|"$/g, ''));
    const lines = linesText.split('\n');

    if (pCmd === 'grep') {
      const ignoreCase = pArgs.some((a) => a.startsWith('-') && a.includes('i'));
      const invert = pArgs.some((a) => a.startsWith('-') && a.includes('v'));
      const countOnly = pArgs.some((a) => a.startsWith('-') && a.includes('c'));
      const showNums = pArgs.some((a) => a.startsWith('-') && a.includes('n'));
      const pat = pArgs.find((a) => !a.startsWith('-')) ?? '';
      const matched = lines
        .map((line, i) => ({ line, num: i + 1 }))
        .filter((item) => {
          const hit = ignoreCase
            ? item.line.toLowerCase().includes(pat.toLowerCase())
            : item.line.includes(pat);
          return invert ? !hit : hit;
        });
      if (countOnly) return String(matched.length);
      return matched.map((m) => (showNums ? `${m.num}:${m.line}` : m.line)).join('\n');
    }

    if (pCmd === 'wc') {
      if (pArgs.includes('-l')) return String(linesText ? lines.length : 0);
      if (pArgs.includes('-w')) return String(linesText.trim() ? linesText.trim().split(/\s+/).length : 0);
      return `${lines.length} ${linesText.trim().split(/\s+/).length} ${linesText.length}`;
    }

    if (pCmd === 'head') {
      const nIdx = pArgs.indexOf('-n');
      const count = nIdx >= 0 ? Math.max(1, Number(pArgs[nIdx + 1]) || 5) : 5;
      return lines.slice(0, count).join('\n');
    }

    if (pCmd === 'tail') {
      const nIdx = pArgs.indexOf('-n');
      const count = nIdx >= 0 ? Math.max(1, Number(pArgs[nIdx + 1]) || 5) : 5;
      return lines.slice(-count).join('\n');
    }

    if (pCmd === 'sort') {
      return [...lines].sort().join('\n');
    }

    if (pCmd === 'uniq') {
      return lines.filter((line, i) => i === 0 || line !== lines[i - 1]).join('\n');
    }

    return linesText;
  };

  const executeSingleCommand = (
    segment: string,
    localHistory: string[]
  ): { out: Array<{ type: 'out' | 'err'; text: string }>; cleared?: boolean } => {
    const out: Array<{ type: 'out' | 'err'; text: string }> = [];

    // Handle > or >> redirection for echo / cat / grep
    const appendMatch = segment.match(/^(.*?)\s*>>\s*(\S+)$/);
    const overwriteMatch = !appendMatch ? segment.match(/^(.*?)\s*>\s*(\S+)$/) : null;
    const redirectTargetRaw = appendMatch?.[2] ?? overwriteMatch?.[2] ?? null;
    const isAppend = Boolean(appendMatch);
    const coreCommand = (appendMatch?.[1] ?? overwriteMatch?.[1] ?? segment).trim();

    let tokens: string[] = coreCommand.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
    if (tokens.length === 0) return { out };

    // Strip optional sudo prefix
    if (tokens[0] === 'sudo') {
      if (tokens.length === 1) {
        out.push({ type: 'err', text: 'usage: sudo <command>' });
        return { out };
      }
      tokens = tokens.slice(1);
    }

    const cmd = tokens[0];
    const args = tokens.slice(1).map((a) => a.replace(/^"|"$/g, ''));

    const emitText = (text: string) => {
      if (redirectTargetRaw) {
        const dest = resolvePath(redirectTargetRaw);
        const parent = parentDirOf(dest);
        if (!dirs.includes(parent)) {
          out.push({ type: 'err', text: `bash: ${redirectTargetRaw}: No such directory` });
          return;
        }
        setVfs((prev) => {
          const existing = prev[dest];
          const nextContent =
            isAppend && existing ? `${existing.content}${existing.content ? '\n' : ''}${text}` : text;
          return {
            ...prev,
            [dest]: {
              path: dest,
              mode: existing?.mode ?? '-rw-r--r--',
              owner: existing?.owner ?? 'student:student',
              content: nextContent,
            },
          };
        });
        return;
      }
      out.push({ type: 'out', text });
    };

    if (cmd === 'clear') {
      return { out, cleared: true };
    } else if (cmd === 'reset') {
      setCwd('/home/student');
      setDirs(INITIAL_DIRS);
      setVfs(INITIAL_VFS);
      setServices({ nginx: false, sshd: true, postgresql: true, worker: true });
      setUfwRules(['22/tcp                     ALLOW IN    Anywhere']);
      setKilledPids([]);
      emitText('Sandbox filesystem, services, and UFW rules restored to default state.');
    } else if (cmd === 'help') {
      emitText(
        [
          'Nexvory Linux Sandbox — Available Commands:',
          '  Files & Navigation : pwd, ls [-la], cd, mkdir [-p], touch, cp, mv, rm, find, cat, head, tail, echo [>|>>]',
          '  Text & Permissions : grep [-incv], wc [-lwc], sort, uniq, chmod <octal|+x>, chown <u:g>',
          '  System & Logs      : whoami, id, hostname, date, uname -a, uptime, free -h, df [-h|-i], ps [aux], top, kill, env, crontab -l, journalctl, dmesg, history',
          '  Network & Services : ip addr|route, ss -tulnp, netstat -tulnp, ping, traceroute, dig, nslookup, curl [-I], arp -a, systemctl, ufw, sudo',
          '  Shell Tips         : Supports pipes (`cat /var/log/auth.log | grep Failed | wc -l`), Tab autocomplete, Up/Down history, `man <cmd>`, `reset`.',
        ].join('\n')
      );
    } else if (cmd === 'man') {
      const topic = args[0] || '';
      if (!topic) {
        out.push({ type: 'err', text: 'What manual page do you want? Try: man chmod' });
      } else if (MAN_PAGES[topic]) {
        emitText(`NAME\n  ${MAN_PAGES[topic]}`);
      } else {
        out.push({ type: 'err', text: `No manual entry for ${topic} (try 'help')` });
      }
    } else if (cmd === 'pwd') {
      emitText(cwd);
    } else if (cmd === 'whoami') {
      emitText('student');
    } else if (cmd === 'hostname') {
      emitText('nexvory-lab');
    } else if (cmd === 'date') {
      emitText(new Date().toUTCString());
    } else if (cmd === 'uptime') {
      emitText(' 20:26:12 up 14 days,  3:42,  1 user,  load average: 0.18, 0.24, 0.19');
    } else if (cmd === 'id') {
      emitText('uid=1000(student) gid=1000(student) groups=1000(student),27(sudo),115(adm)');
    } else if (cmd === 'uname') {
      emitText('Linux nexvory-lab 6.8.0-49-generic #49-Ubuntu SMP x86_64 GNU/Linux');
    } else if (cmd === 'env' || cmd === 'printenv') {
      emitText(
        [
          'USER=student',
          'HOME=/home/student',
          `PWD=${cwd}`,
          'SHELL=/bin/bash',
          'LANG=en_US.UTF-8',
          'APP_ENV=staging',
          'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
        ].join('\n')
      );
    } else if (cmd === 'history') {
      const items = [...localHistory].reverse();
      emitText(items.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') || '(empty)');
    } else if (cmd === 'echo') {
      emitText(args.join(' '));
    } else if (cmd === 'cd') {
      const target = resolvePath(args[0] || '/home/student');
      if (dirs.includes(target)) {
        setCwd(target);
      } else {
        out.push({ type: 'err', text: `bash: cd: ${args[0] ?? ''}: No such directory` });
      }
    } else if (cmd === 'mkdir') {
      const recursive = args.includes('-p');
      const dirArg = args.find((a) => !a.startsWith('-'));
      if (!dirArg) {
        out.push({ type: 'err', text: 'mkdir: missing operand' });
      } else {
        const target = resolvePath(dirArg);
        if (dirs.includes(target)) {
          if (!recursive) out.push({ type: 'err', text: `mkdir: cannot create directory '${dirArg}': File exists` });
        } else {
          const parent = parentDirOf(target);
          if (!dirs.includes(parent) && !recursive) {
            out.push({ type: 'err', text: `mkdir: cannot create directory '${dirArg}': No such file or directory` });
          } else {
            const additions: string[] = [];
            const segments = target.split('/').filter(Boolean);
            let cur = '';
            for (const s of segments) {
              cur += `/${s}`;
              if (!dirs.includes(cur)) additions.push(cur);
            }
            setDirs((prev) => [...prev, ...additions]);
          }
        }
      }
    } else if (cmd === 'touch') {
      const fileArg = args[0];
      if (!fileArg) {
        out.push({ type: 'err', text: 'touch: missing file operand' });
      } else {
        const target = resolvePath(fileArg);
        const parent = parentDirOf(target);
        if (!dirs.includes(parent)) {
          out.push({ type: 'err', text: `touch: cannot touch '${fileArg}': No such file or directory` });
        } else {
          setVfs((prev) =>
            prev[target]
              ? prev
              : {
                  ...prev,
                  [target]: { path: target, mode: '-rw-r--r--', owner: 'student:student', content: '' },
                }
          );
        }
      }
    } else if (cmd === 'cp' || cmd === 'mv') {
      const srcArg = args[0];
      const dstArg = args[1];
      if (!srcArg || !dstArg) {
        out.push({ type: 'err', text: `${cmd}: missing file operand` });
      } else {
        const src = resolvePath(srcArg);
        const srcFile = vfs[src];
        if (!srcFile) {
          out.push({ type: 'err', text: `${cmd}: cannot stat '${srcArg}': No such file` });
        } else {
          let dst = resolvePath(dstArg);
          if (dirs.includes(dst)) {
            const baseName = src.split('/').pop() ?? 'file';
            dst = dst === '/' ? `/${baseName}` : `${dst}/${baseName}`;
          }
          const parent = parentDirOf(dst);
          if (!dirs.includes(parent)) {
            out.push({ type: 'err', text: `${cmd}: cannot create '${dstArg}': No such directory` });
          } else {
            setVfs((prev) => {
              const next = { ...prev, [dst]: { ...srcFile, path: dst } };
              if (cmd === 'mv') delete next[src];
              return next;
            });
          }
        }
      }
    } else if (cmd === 'rm') {
      const force = args.some((a) => a.startsWith('-') && a.includes('f'));
      const targetArg = args.find((a) => !a.startsWith('-'));
      if (!targetArg) {
        out.push({ type: 'err', text: 'rm: missing operand' });
      } else {
        const target = resolvePath(targetArg);
        if (!vfs[target]) {
          if (!force) out.push({ type: 'err', text: `rm: cannot remove '${targetArg}': No such file` });
        } else {
          setVfs((prev) => {
            const next = { ...prev };
            delete next[target];
            return next;
          });
        }
      }
    } else if (cmd === 'ls') {
      const longMode = args.some((a) => a.startsWith('-') && a.includes('l'));
      const showHidden = args.some((a) => a.startsWith('-') && a.includes('a'));
      const pathArg = args.find((a) => !a.startsWith('-'));
      const targetDir = resolvePath(pathArg || cwd);

      if (vfs[targetDir]) {
        const f = vfs[targetDir];
        emitText(
          longMode
            ? `${f.mode} 1 ${f.owner.replace(':', ' ')} ${String(f.content.length).padStart(4)} Dec 02 19:00 ${f.path}`
            : f.path
        );
      } else if (dirs.includes(targetDir)) {
        const prefix = targetDir === '/' ? '/' : `${targetDir}/`;
        const childDirs = dirs
          .filter((d) => d !== targetDir && parentDirOf(d) === targetDir)
          .map((d) => ({
            isDir: true,
            name: d.split('/').pop() || d,
            mode: 'drwxr-xr-x',
            owner: 'root root',
            size: 4096,
          }));
        const childFiles = Object.values(vfs)
          .filter((f) => parentDirOf(f.path) === targetDir && f.path.startsWith(prefix))
          .map((f) => ({
            isDir: false,
            name: f.path.split('/').pop() || f.path,
            mode: f.mode,
            owner: f.owner.replace(':', ' '),
            size: f.content.length,
          }));
        const entries = [...childDirs, ...childFiles];
        if (showHidden && longMode) {
          entries.unshift(
            { isDir: true, name: '..', mode: 'drwxr-xr-x', owner: 'root root', size: 4096 },
            { isDir: true, name: '.', mode: 'drwxr-xr-x', owner: 'root root', size: 4096 }
          );
        }
        emitText(
          entries
            .map((e) =>
              longMode
                ? `${e.mode} 1 ${e.owner.padEnd(14)} ${String(e.size).padStart(4)} Dec 02 19:00 ${e.name}${e.isDir && e.name !== '.' && e.name !== '..' ? '/' : ''}`
                : `${e.name}${e.isDir ? '/' : ''}`
            )
            .join(longMode ? '\n' : '  ') || '(empty directory)'
        );
      } else {
        out.push({ type: 'err', text: `ls: cannot access '${pathArg ?? cwd}': No such file or directory` });
      }
    } else if (cmd === 'find') {
      const startPath = resolvePath(args.find((a) => !a.startsWith('-') && args[args.indexOf(a) - 1] !== '-name') || cwd);
      const nameIdx = args.indexOf('-name');
      const pattern = nameIdx >= 0 ? args[nameIdx + 1] ?? '*' : '*';
      const regex = new RegExp('^' + pattern.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$', 'i');
      const hits = Object.keys(vfs).filter((p) => {
        const inScope = startPath === '/' ? true : p === startPath || p.startsWith(`${startPath}/`);
        const base = p.split('/').pop() ?? '';
        return inScope && regex.test(base);
      });
      emitText(hits.join('\n') || '(no matching files)');
    } else if (cmd === 'cat' || cmd === 'head' || cmd === 'tail' || cmd === 'wc' || cmd === 'sort' || cmd === 'uniq') {
      const nIdx = args.indexOf('-n');
      const lineLimit = nIdx >= 0 ? Math.max(1, Number(args[nIdx + 1]) || 5) : 5;
      const fileArg = args.find((a, idx) => !a.startsWith('-') && (nIdx < 0 || idx !== nIdx + 1));
      const target = resolvePath(fileArg || '');
      const file = vfs[target];
      if (!file) {
        out.push({ type: 'err', text: `${cmd}: ${fileArg || '(missing)'}: No such file` });
      } else {
        const lines = file.content.split('\n');
        if (cmd === 'cat') emitText(file.content);
        else if (cmd === 'head') emitText(lines.slice(0, lineLimit).join('\n'));
        else if (cmd === 'tail') emitText(lines.slice(-lineLimit).join('\n'));
        else if (cmd === 'sort') emitText([...lines].sort().join('\n'));
        else if (cmd === 'uniq') emitText(lines.filter((l, i) => i === 0 || l !== lines[i - 1]).join('\n'));
        else {
          if (args.includes('-l')) emitText(`${lines.length} ${target}`);
          else if (args.includes('-w')) emitText(`${file.content.trim().split(/\s+/).length} ${target}`);
          else if (args.includes('-c')) emitText(`${file.content.length} ${target}`);
          else emitText(` ${lines.length}  ${file.content.trim().split(/\s+/).length} ${file.content.length} ${target}`);
        }
      }
    } else if (cmd === 'grep') {
      const ignoreCase = args.some((a) => a.startsWith('-') && a.includes('i'));
      const showNums = args.some((a) => a.startsWith('-') && a.includes('n'));
      const countOnly = args.some((a) => a.startsWith('-') && a.includes('c'));
      const invert = args.some((a) => a.startsWith('-') && a.includes('v'));
      const nonFlags = args.filter((a) => !a.startsWith('-'));
      const pattern = nonFlags[0] || '';
      const target = resolvePath(nonFlags[1] || '');
      const file = vfs[target];
      if (!file) {
        out.push({ type: 'err', text: `grep: ${nonFlags[1] || '(missing)'}: No such file` });
      } else {
        const hits = file.content
          .split('\n')
          .map((line, i) => ({ line, num: i + 1 }))
          .filter((entry) => {
            const matched = ignoreCase
              ? entry.line.toLowerCase().includes(pattern.toLowerCase())
              : entry.line.includes(pattern);
            return invert ? !matched : matched;
          });
        if (countOnly) emitText(String(hits.length));
        else emitText(hits.length > 0 ? hits.map((h) => (showNums ? `${h.num}: ${h.line}` : h.line)).join('\n') : '(no matches)');
      }
    } else if (cmd === 'chmod') {
      const modeArg = args[0] || '';
      const target = resolvePath(args[1] || '');
      const file = vfs[target];
      if (!file) {
        out.push({ type: 'err', text: `chmod: cannot access '${args[1] ?? ''}': No such file` });
      } else {
        const sym = octalToSymbolic(modeArg) || applySymbolicChmod(file.mode, modeArg);
        if (!sym) {
          out.push({ type: 'err', text: `chmod: invalid mode '${modeArg}' (try 600, 755, +x, go-rwx)` });
        } else {
          setVfs((prev) => ({
            ...prev,
            [target]: { ...prev[target], mode: sym },
          }));
          emitText(`Updated ${target} permissions to ${sym}.`);
        }
      }
    } else if (cmd === 'chown') {
      const ownerArg = args[0] || '';
      const target = resolvePath(args[1] || '');
      if (!ownerArg.includes(':')) {
        out.push({ type: 'err', text: 'chown: use user:group syntax (e.g. chown student:student file)' });
      } else if (!vfs[target]) {
        out.push({ type: 'err', text: `chown: cannot access '${args[1] ?? ''}': No such file` });
      } else {
        setVfs((prev) => ({ ...prev, [target]: { ...prev[target], owner: ownerArg } }));
        emitText(`Changed ownership of ${target} to ${ownerArg}.`);
      }
    } else if (cmd === 'df') {
      if (args.includes('-i')) {
        emitText(
          [
            'Filesystem       Inodes  IUsed    IFree IUse% Mounted on',
            '/dev/nvme0n1p1  6553600 184210  6369390    3% /',
            '/dev/nvme0n1p2  1280000  42900  1237100    4% /var/log',
          ].join('\n')
        );
      } else {
        emitText(
          [
            'Filesystem      Size  Used Avail Use% Mounted on',
            '/dev/nvme0n1p1   80G   21G   55G  28% /',
            '/dev/nvme0n1p2   20G  3.4G   16G  18% /var/log',
            'tmpfs           3.9G  1.2M  3.9G   1% /tmp',
          ].join('\n')
        );
      }
    } else if (cmd === 'free') {
      emitText(
        [
          '               total        used        free      shared  buff/cache   available',
          'Mem:           7.8Gi       1.9Gi       3.4Gi        48Mi       2.5Gi       5.6Gi',
          'Swap:          2.0Gi          0B       2.0Gi',
        ].join('\n')
      );
    } else if (cmd === 'ps' || cmd === 'top') {
      const procs = [
        { pid: 1, user: 'root', cpu: '0.0', mem: '0.2', cmd: '/sbin/init' },
        ...(services.sshd ? [{ pid: 412, user: 'root', cpu: '0.1', mem: '0.4', cmd: 'sshd: /usr/sbin/sshd -D' }] : []),
        ...(services.postgresql ? [{ pid: 918, user: 'postgres', cpu: '0.4', mem: '2.1', cmd: '/usr/lib/postgresql/16/bin/postgres' }] : []),
        ...(services.nginx ? [{ pid: 1042, user: 'www-data', cpu: '0.2', mem: '0.8', cmd: 'nginx: master process /usr/sbin/nginx' }] : []),
        ...(services.worker && !killedPids.includes(1284)
          ? [{ pid: 1284, user: 'student', cpu: '1.1', mem: '1.3', cmd: 'python3 /home/student/scripts/healthcheck.py' }]
          : []),
        { pid: 2490, user: 'student', cpu: '0.0', mem: '0.1', cmd: '-bash' },
      ];
      const header = 'PID   USER      %CPU %MEM COMMAND';
      const rows = procs.map(
        (p) => `${String(p.pid).padEnd(5)} ${p.user.padEnd(9)} ${p.cpu.padStart(4)} ${p.mem.padStart(4)} ${p.cmd}`
      );
      emitText([header, ...rows].join('\n'));
    } else if (cmd === 'kill') {
      const pidArg = Number(args.find((a) => /^\d+$/.test(a)));
      if (!pidArg) {
        out.push({ type: 'err', text: 'kill: specify numeric PID (check `ps aux`)' });
      } else if (pidArg === 1042 && services.nginx) {
        setServices((prev) => ({ ...prev, nginx: false }));
        emitText('Sent SIGTERM to nginx (PID 1042).');
      } else if (pidArg === 1284 && !killedPids.includes(1284)) {
        setKilledPids((prev) => [...prev, 1284]);
        emitText('Terminated PID 1284 (healthcheck.py).');
      } else {
        out.push({ type: 'err', text: `kill: (${pidArg}) - Operation not permitted or no such process` });
      }
    } else if (cmd === 'crontab') {
      emitText(
        [
          '# m h  dom mon dow   command',
          '0 2 * * * /usr/local/bin/backup-metrics.sh',
          '*/15 * * * * python3 /home/student/scripts/healthcheck.py >/tmp/health.log 2>&1',
        ].join('\n')
      );
    } else if (cmd === 'journalctl') {
      const uIdx = args.indexOf('-u');
      const unit = uIdx >= 0 ? args[uIdx + 1] : '';
      const entries = [
        'Dec 02 18:05:00 nexvory-lab systemd[1]: Started postgresql.service - PostgreSQL RDBMS.',
        'Dec 02 18:05:02 nexvory-lab systemd[1]: Started sshd.service - OpenSSH Server.',
        'Dec 02 18:14:19 nexvory-lab sshd[2188]: Failed password for invalid user postgres from 203.0.113.45',
        services.nginx
          ? 'Dec 02 19:05:10 nexvory-lab nginx[1042]: nginx worker processes started successfully on :80.'
          : 'Dec 02 19:01:12 nexvory-lab nginx[1042]: connect() failed (111: Connection refused) upstream 127.0.0.1:8080',
      ];
      const filtered = unit ? entries.filter((e) => e.toLowerCase().includes(unit.toLowerCase())) : entries;
      emitText(filtered.join('\n') || `-- No entries for unit ${unit} --`);
    } else if (cmd === 'dmesg') {
      emitText(
        [
          '[    1.102481] Linux version 6.8.0-49-generic (gcc 13.2.0)',
          '[   12.884210] e1000e 0000:00:19.0 eth0: NIC Link is Up 1000 Mbps Full Duplex',
          '[ 1420.112004] audit: type=1400 apparmor="STATUS" operation="profile_load" name="usr.sbin.nginx"',
        ].join('\n')
      );
    } else if (cmd === 'ip') {
      if (args[0] === 'route') {
        emitText(
          'default via 192.168.10.1 dev eth0 proto dhcp metric 100\n192.168.10.0/24 dev eth0 proto kernel scope link src 192.168.10.25'
        );
      } else {
        emitText(
          '1: lo: <LOOPBACK,UP> inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP> inet 192.168.10.25/24 brd 192.168.10.255 scope global eth0'
        );
      }
    } else if (cmd === 'ss' || cmd === 'netstat') {
      emitText(
        [
          'Netid State  Recv-Q Send-Q Local Address:Port Process',
          ...(services.sshd ? ['tcp   LISTEN 0      128    0.0.0.0:22         users:(("sshd",pid=412,fd=3))'] : []),
          ...(services.postgresql ? ['tcp   LISTEN 0      511    127.0.0.1:5432     users:(("postgres",pid=918,fd=5))'] : []),
          ...(services.nginx ? ['tcp   LISTEN 0      511    0.0.0.0:80         users:(("nginx",pid=1042,fd=6))'] : []),
        ].join('\n')
      );
    } else if (cmd === 'arp') {
      emitText(
        [
          'Address                  HWtype  HWaddress           Flags Mask            Iface',
          '192.168.10.1             ether   00:1c:73:aa:44:10   C                     eth0',
          '10.20.4.80               ether   52:54:00:8a:11:cf   C                     eth0',
        ].join('\n')
      );
    } else if (cmd === 'dig' || cmd === 'nslookup') {
      const domain = args.find((a) => !a.startsWith('-')) || 'api.nexvory.local';
      const records: Record<string, string> = {
        'api.nexvory.local': '192.168.10.25',
        'db.internal': '10.20.4.80',
        'google.com': '142.250.190.46',
        'github.com': '140.82.114.4',
      };
      const resolved = records[domain] || '93.184.216.34';
      emitText(
        cmd === 'dig'
          ? `;; ANSWER SECTION:\n${domain}.\t\t300\tIN\tA\t${resolved}\n;; Query time: 11 msec\n;; SERVER: 1.1.1.1#53(1.1.1.1)`
          : `Server:\t\t1.1.1.1\nAddress:\t1.1.1.1#53\n\nName:\t${domain}\nAddress: ${resolved}`
      );
    } else if (cmd === 'traceroute') {
      const host = args.find((a) => !a.startsWith('-')) || '8.8.8.8';
      emitText(
        [
          `traceroute to ${host}, 30 hops max, 60 byte packets`,
          ' 1  gateway (192.168.10.1)  1.142 ms  1.021 ms  0.980 ms',
          ' 2  isp-core-1.net (100.64.0.1)  6.410 ms  6.322 ms  6.290 ms',
          ` 3  ${host} (${host})  14.120 ms  13.998 ms  14.055 ms`,
        ].join('\n')
      );
    } else if (cmd === 'curl') {
      const headOnly = args.includes('-I') || args.includes('--head');
      const url = args.find((a) => !a.startsWith('-')) || 'http://localhost';
      if (url.includes(':8080')) {
        out.push({ type: 'err', text: `curl: (7) Failed to connect to 127.0.0.1 port 8080: Connection refused` });
      } else if (!services.nginx && (url.includes('localhost') || url.includes('127.0.0.1') || url.includes('nexvory.local'))) {
        out.push({ type: 'err', text: `curl: (7) Failed to connect to host port 80: Connection refused (start nginx first)` });
      } else {
        emitText(
          headOnly
            ? 'HTTP/1.1 200 OK\nServer: nginx/1.24.0 (Ubuntu)\nContent-Type: application/json'
            : 'HTTP/1.1 200 OK\n{"status":"healthy","node":"nexvory-lab"}'
        );
      }
    } else if (cmd === 'ufw') {
      const sub = args[0] || 'status';
      if (sub === 'status') {
        emitText(
          [
            'Status: active',
            'To                         Action      From',
            '--                         ------      ----',
            ...ufwRules,
          ].join('\n')
        );
      } else if (sub === 'allow' && args[1]) {
        const rule = `${args[1].padEnd(26)} ALLOW IN    Anywhere`;
        setUfwRules((prev) => (prev.includes(rule) ? prev : [...prev, rule]));
        emitText(`Rule added: ALLOW ${args[1]}`);
      } else if (sub === 'deny') {
        const fromIdx = args.indexOf('from');
        const ip = fromIdx >= 0 ? args[fromIdx + 1] : args[1] || '0.0.0.0';
        const portIdx = args.indexOf('port');
        const portLabel = portIdx >= 0 ? `${args[portIdx + 1]}/tcp` : 'Anywhere';
        const rule = `${portLabel.padEnd(26)} DENY IN     ${ip}`;
        setUfwRules((prev) => (prev.includes(rule) ? prev : [...prev, rule]));
        emitText(`Rule added: DENY from ${ip} (${portLabel})`);
      } else {
        out.push({ type: 'err', text: 'Usage: ufw status | ufw allow <port> | ufw deny from <ip> [to any port <p>]' });
      }
    } else if (cmd === 'systemctl') {
      const action = args[0] || 'status';
      const rawSvc = (args[1] || 'nginx').replace('.service', '') as ServiceName;
      if (!(['nginx', 'sshd', 'postgresql', 'worker'] as string[]).includes(rawSvc)) {
        out.push({ type: 'err', text: `Unit ${rawSvc}.service could not be found.` });
      } else if (action === 'start' || action === 'restart') {
        setServices((prev) => ({ ...prev, [rawSvc]: true }));
        emitText(`${action === 'restart' ? 'Restarted' : 'Started'} ${rawSvc}.service.`);
      } else if (action === 'stop') {
        setServices((prev) => ({ ...prev, [rawSvc]: false }));
        emitText(`Stopped ${rawSvc}.service.`);
      } else {
        const running = services[rawSvc];
        emitText(
          running
            ? `● ${rawSvc}.service - active (running)`
            : `○ ${rawSvc}.service - inactive (dead). Run \`systemctl start ${rawSvc}\` to start.`
        );
      }
    } else if (cmd === 'ping') {
      const host = args.find((a) => !a.startsWith('-') && args[args.indexOf(a) - 1] !== '-c') || '8.8.8.8';
      emitText(
        `PING ${host} (${host}) 56(84) bytes of data.\n64 bytes from ${host}: icmp_seq=1 ttl=57 time=14.2 ms\n64 bytes from ${host}: icmp_seq=2 ttl=57 time=14.0 ms\n--- ${host} ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss`
      );
    } else {
      out.push({ type: 'err', text: `${cmd}: command not found (type 'help' for supported commands)` });
    }

    return { out };
  };

  const runLinuxCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const nextHistory = [trimmed, ...cmdHistory];
    setCmdHistory(nextHistory);
    setHistoryIdx(-1);

    const promptEntry = { type: 'prompt' as const, text: `student@nexvory:${cwd}$ ${trimmed}` };
    const pipeSegments = trimmed.split('|').map((s) => s.trim()).filter(Boolean);
    const firstResult = executeSingleCommand(pipeSegments[0] ?? trimmed, nextHistory);

    if (firstResult.cleared) {
      setTermLines([]);
      return;
    }

    let finalEntries = firstResult.out;
    if (pipeSegments.length > 1 && finalEntries.some((e) => e.type === 'out')) {
      let combined = finalEntries
        .filter((e) => e.type === 'out')
        .map((e) => e.text)
        .join('\n');
      for (let i = 1; i < pipeSegments.length; i++) {
        combined = applyPipeFilter(combined, pipeSegments[i]);
      }
      finalEntries = [{ type: 'out', text: combined || '(no output)' }];
    }

    setTermLines((prev) => [...prev, promptEntry, ...finalEntries]);
    setTimeout(() => termEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 30);
  };

  const handleTabComplete = () => {
    const parts = cmdInput.split(' ');
    const last = parts[parts.length - 1] ?? '';
    if (parts.length <= 1) {
      const match = KNOWN_COMMANDS.find((c) => c.startsWith(last));
      if (match) setCmdInput(`${match} `);
      return;
    }
    const candidates = [...dirs, ...Object.keys(vfs)];
    const resolvedLast = last.startsWith('/') ? last : `${cwd === '/' ? '' : cwd}/${last}`;
    const match = candidates.find((p) => p.startsWith(resolvedLast));
    if (match) {
      parts[parts.length - 1] = match;
      setCmdInput(parts.join(' '));
    }
  };

  const handleSubmitChallenge = () => {
    if (challengeChoice === null) return;
    if (challengeChoice === activeChallenge.correctIndex) {
      markChallengeCompleted(activeChallenge.id);
      setChallengeFeedback(`Correct! ${activeChallenge.explanation}`);
    } else {
      setChallengeFeedback('Not quite — inspect the log lines closely and check the exact cause.');
    }
  };

  const handleSelectChallenge = (id: string) => {
    setSelectedChallengeId(id);
    setChallengeChoice(null);
    setChallengeFeedback(null);
  };

  const handleLogPractice = (minutes: number, subject: SubjectId, label: string) => {
    addStudySession({
      date: new Date().toISOString().slice(0, 10),
      startedAt: new Date().toISOString(),
      durationMinutes: minutes,
      subject,
      courseId: subject,
      notes: label,
    });
    setLoggedMsg(`Logged ${minutes}m (${label}) to Daily Tracker.`);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Interactive Terminal &amp; Log Investigation Labs
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Practice 40+ Linux commands with pipes and Tab completion, run Python offline, and solve {INCIDENT_CHALLENGES.length} real incident scenarios.
            </p>
          </div>

          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#11131A] shrink-0 overflow-x-auto">
            {(
              [
                { id: 'linux', label: 'Linux Shell', icon: TerminalIcon },
                { id: 'python', label: 'Python Console', icon: Code2 },
                {
                  id: 'challenges',
                  label: `Challenges (${state.completedChallenges.length}/${INCIDENT_CHALLENGES.length})`,
                  icon: ShieldAlert,
                },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    tab === t.id
                      ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
        {loggedMsg && (
          <p className="mt-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {loggedMsg}
          </p>
        )}
      </section>

      {tab === 'linux' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-9 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  'ls -la /etc/app',
                  'cat /var/log/auth.log | grep Failed',
                  'ps aux',
                  'df -h',
                  'dig api.nexvory.local',
                  'systemctl start nginx',
                  'curl -I http://localhost',
                ].map((presetCmd) => (
                  <button
                    key={presetCmd}
                    onClick={() => runLinuxCommand(presetCmd)}
                    className="rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-2.5 py-1 text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:border-violet-500"
                  >
                    {presetCmd}
                  </button>
                ))}
              </div>

              <button
                onClick={() => handleLogPractice(15, 'linux', 'Linux Terminal Sandbox practice')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Log +15m Linux Practice
              </button>
            </div>

            <div className="rounded-xl bg-[#0B0E14] border border-zinc-800 p-4 font-mono text-xs text-slate-200 h-96 overflow-y-auto space-y-1.5">
              {termLines.map((line, idx) => (
                <pre
                  key={idx}
                  className={`whitespace-pre-wrap break-words leading-relaxed ${
                    line.type === 'prompt'
                      ? 'text-violet-400 font-semibold'
                      : line.type === 'err'
                        ? 'text-rose-400'
                        : 'text-emerald-300/90'
                  }`}
                >
                  {line.text}
                </pre>
              ))}
              <div ref={termEndRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runLinuxCommand(cmdInput);
                setCmdInput('');
              }}
              className="flex items-center gap-2"
            >
              <span className="text-xs font-mono text-violet-600 dark:text-violet-400 shrink-0">
                student@nexvory:{cwd}$
              </span>
              <input
                type="text"
                value={cmdInput}
                onChange={(e) => setCmdInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    handleTabComplete();
                  } else if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
                    e.preventDefault();
                    const next = Math.min(cmdHistory.length - 1, historyIdx + 1);
                    setHistoryIdx(next);
                    setCmdInput(cmdHistory[next]);
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    const next = historyIdx - 1;
                    setHistoryIdx(next);
                    setCmdInput(next >= 0 ? cmdHistory[next] : '');
                  }
                }}
                placeholder="Type a Linux command (Tab to autocomplete, | to pipe, `help` for 40+ commands)..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                type="submit"
                className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700 whitespace-nowrap"
              >
                Execute
              </button>
            </form>
          </section>

          <aside className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Live Sandbox Missions
              </h2>
              <span className="text-xs font-mono tabular-nums text-violet-600 dark:text-violet-400 font-semibold">
                {terminalMissions.filter((m) => m.done).length}/{terminalMissions.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {terminalMissions.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg border p-3 text-xs transition-colors ${
                    m.done
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {m.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className="font-mono leading-relaxed">{m.label}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-slate-700 dark:text-slate-300">New Commands Added:</p>
              <p className="font-mono leading-relaxed">
                mkdir, touch, cp, mv, rm, find, wc, sort, uniq, echo &gt;, chown, ps, top, kill, df -i, free, journalctl, dmesg, crontab, dig, traceroute, curl, ufw, arp, man, | pipe
              </p>
            </div>
          </aside>
        </div>
      )}

      {tab === 'python' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {PYTHON_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setPyCode(p.code);
                      setPyResult(null);
                    }}
                    className="rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-violet-500"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPyResult(runPythonSandbox(pyCode))}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-violet-700"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run Python
                </button>
                <button
                  onClick={() => setPyResult(null)}
                  aria-label="Clear Python output"
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <textarea
              rows={13}
              value={pyCode}
              onChange={(e) => setPyCode(e.target.value)}
              spellCheck={false}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#0B0E14] p-4 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500 leading-relaxed"
            />
          </section>

          <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Execution Output
              </h2>
              <div className="rounded-xl bg-[#0B0E14] border border-zinc-800 p-4 font-mono text-xs min-h-[240px] space-y-1.5">
                {!pyResult ? (
                  <p className="text-slate-500">Click Run Python to execute your script locally.</p>
                ) : (
                  <>
                    {pyResult.output.map((line, i) => (
                      <pre key={i} className="text-emerald-300 whitespace-pre-wrap">
                        {line}
                      </pre>
                    ))}
                    {pyResult.error && (
                      <pre className="text-rose-400 whitespace-pre-wrap pt-1">
                        Traceback: {pyResult.error}
                      </pre>
                    )}
                    {!pyResult.error && pyResult.output.length === 0 && (
                      <p className="text-slate-400">(Process exited with code 0, no stdout)</p>
                    )}
                  </>
                )}
              </div>
            </div>

            <button
              onClick={() => handleLogPractice(15, 'python', 'Python Console Sandbox practice')}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Log +15m Python Practice
            </button>
          </section>
        </div>
      )}

      {tab === 'challenges' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>Incident Scenarios</span>
                <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  {state.completedChallenges.length}/{INCIDENT_CHALLENGES.length} Solved
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(['all', 'linux', 'networking', 'cybersecurity', 'python', 'cloud'] as const).map((sub) => (
                  <button
                    key={sub}
                    onClick={() => {
                      setSubjectFilter(sub);
                      const first = sub === 'all' ? INCIDENT_CHALLENGES[0] : INCIDENT_CHALLENGES.find((c) => c.subject === sub);
                      if (first) handleSelectChallenge(first.id);
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-medium capitalize transition-colors ${
                      subjectFilter === sub
                        ? 'bg-violet-600 text-white'
                        : 'bg-slate-100 dark:bg-[#11131A] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-zinc-800 max-h-[540px] overflow-y-auto">
              {filteredChallenges.map((c) => {
                const solved = state.completedChallenges.includes(c.id);
                const selected = c.id === activeChallenge.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => handleSelectChallenge(c.id)}
                    className={`w-full text-left p-4 transition-colors ${
                      selected
                        ? 'bg-violet-600/10 dark:bg-violet-500/15'
                        : 'hover:bg-slate-50 dark:hover:bg-zinc-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white">
                        {c.title}
                      </span>
                      {solved && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {c.subject} · {c.difficulty}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {activeChallenge.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Evidence source: <span className="font-mono">{activeChallenge.artifactTitle}</span> · {activeChallenge.difficulty}
                </p>
              </div>
              {state.completedChallenges.includes(activeChallenge.id) && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="h-4 w-4" />
                  Solved
                </span>
              )}
            </div>

            <pre className="rounded-xl bg-[#0B0E14] border border-zinc-800 p-4 text-xs font-mono text-amber-200/90 overflow-x-auto leading-relaxed">
              {activeChallenge.artifactBody}
            </pre>

            <div className="space-y-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {activeChallenge.question}
              </p>
              <div className="space-y-2">
                {activeChallenge.options.map((opt, idx) => (
                  <button
                    key={opt}
                    onClick={() => setChallengeChoice(idx)}
                    className={`w-full text-left rounded-lg border px-4 py-2.5 text-xs font-mono transition-colors ${
                      challengeChoice === idx
                        ? 'border-violet-500 bg-violet-600/10 text-violet-700 dark:text-violet-300 font-semibold'
                        : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {challengeFeedback && (
              <p
                className={`text-xs font-medium ${
                  challengeChoice === activeChallenge.correctIndex
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {challengeFeedback}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    handleLogPractice(15, activeChallenge.subject, `Solved ${activeChallenge.title}`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Log +15m Study
                </button>
                <button
                  onClick={() =>
                    activeChallengeIdx > 0 &&
                    handleSelectChallenge(INCIDENT_CHALLENGES[activeChallengeIdx - 1].id)
                  }
                  disabled={activeChallengeIdx <= 0}
                  aria-label="Previous challenge"
                  className="p-2 rounded-lg border border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() =>
                    activeChallengeIdx < INCIDENT_CHALLENGES.length - 1 &&
                    handleSelectChallenge(INCIDENT_CHALLENGES[activeChallengeIdx + 1].id)
                  }
                  disabled={activeChallengeIdx >= INCIDENT_CHALLENGES.length - 1}
                  aria-label="Next challenge"
                  className="p-2 rounded-lg border border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                onClick={handleSubmitChallenge}
                disabled={challengeChoice === null}
                className="rounded-lg bg-violet-600 px-5 py-2 text-xs font-medium text-white hover:bg-violet-700 disabled:opacity-50"
              >
                Verify Diagnosis
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

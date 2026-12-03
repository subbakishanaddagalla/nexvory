import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Search,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  Regex,
  BookMarked,
} from 'lucide-react';

function ipToUint32(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let result = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    result = ((result << 8) | num) >>> 0;
  }
  return result;
}

function uint32ToIp(val: number): string {
  return [
    (val >>> 24) & 255,
    (val >>> 16) & 255,
    (val >>> 8) & 255,
    val & 255,
  ].join('.');
}

function uint32ToBinary(val: number): string {
  return [
    ((val >>> 24) & 255).toString(2).padStart(8, '0'),
    ((val >>> 16) & 255).toString(2).padStart(8, '0'),
    ((val >>> 8) & 255).toString(2).padStart(8, '0'),
    (val & 255).toString(2).padStart(8, '0'),
  ].join('.');
}

function classifyIp(ipUint: number): string {
  const first = (ipUint >>> 24) & 255;
  const second = (ipUint >>> 16) & 255;
  if (first === 10) return 'Class A · Private (RFC 1918)';
  if (first === 172 && second >= 16 && second <= 31) return 'Class B · Private (RFC 1918)';
  if (first === 192 && second === 168) return 'Class C · Private (RFC 1918)';
  if (first === 127) return 'Loopback (127.0.0.0/8)';
  if (first === 169 && second === 254) return 'Link-Local (APIPA)';
  if (first >= 1 && first <= 126) return 'Class A · Public';
  if (first >= 128 && first <= 191) return 'Class B · Public';
  if (first >= 192 && first <= 223) return 'Class C · Public';
  if (first >= 224 && first <= 239) return 'Class D · Multicast';
  return 'Class E · Reserved';
}

interface CheatEntry {
  category: 'Networking' | 'Linux' | 'Bash' | 'Ports';
  command: string;
  description: string;
}

const CHEAT_SHEET: CheatEntry[] = [
  { category: 'Networking', command: 'ping -c 4 8.8.8.8', description: 'Send 4 ICMP echo requests to test host reachability and RTT.' },
  { category: 'Networking', command: 'traceroute example.com', description: 'Trace Layer 3 router hops along the path to a destination.' },
  { category: 'Networking', command: 'ip addr show', description: 'Display network interfaces and assigned IPv4/IPv6 addresses on Linux.' },
  { category: 'Networking', command: 'ip route show', description: 'Inspect the local kernel routing table and default gateway.' },
  { category: 'Networking', command: 'ss -tulnp', description: 'List listening TCP/UDP sockets with port numbers and owning processes.' },
  { category: 'Networking', command: 'dig +short example.com A', description: 'Query DNS A records for a domain name.' },
  { category: 'Linux', command: 'ls -lah', description: 'List all files including hidden entries with human-readable sizes.' },
  { category: 'Linux', command: 'chmod 750 script.sh', description: 'Set rwx for owner, r-x for group, and no permissions for others.' },
  { category: 'Linux', command: 'chown user:group file.txt', description: 'Change file owner and group ownership.' },
  { category: 'Linux', command: 'find /var/log -name "*.log" -type f', description: 'Search recursively for files matching a pattern.' },
  { category: 'Linux', command: 'grep -rin "error" /var/log/syslog', description: 'Case-insensitive recursive search with line numbers.' },
  { category: 'Linux', command: 'df -h && free -m', description: 'Check mounted filesystem disk space and system RAM usage.' },
  { category: 'Linux', command: 'ps aux | grep nginx', description: 'Inspect running processes matching a service name.' },
  { category: 'Bash', command: '#!/usr/bin/env bash', description: 'Portable shebang line at the top of Bash scripts.' },
  { category: 'Bash', command: 'if [ -f "$FILE" ]; then echo "Exists"; fi', description: 'Check whether a regular file exists safely with quoted variables.' },
  { category: 'Bash', command: 'for f in *.log; do wc -l "$f"; done', description: 'Loop over matching log files and count lines.' },
  { category: 'Bash', command: 'trap "rm -f /tmp/lock" EXIT', description: 'Clean up temporary files automatically when the script exits.' },
  { category: 'Ports', command: '20 / 21 (TCP) — FTP', description: 'File Transfer Protocol data (20) and control (21).' },
  { category: 'Ports', command: '22 (TCP) — SSH', description: 'Secure Shell encrypted remote terminal and SCP/SFTP.' },
  { category: 'Ports', command: '53 (UDP/TCP) — DNS', description: 'Domain Name System hostname-to-IP resolution.' },
  { category: 'Ports', command: '67 / 68 (UDP) — DHCP', description: 'Dynamic Host Configuration Protocol server (67) and client (68).' },
  { category: 'Ports', command: '80 (TCP) / 443 (TCP) — HTTP / HTTPS', description: 'Web traffic unencrypted (80) and TLS encrypted (443).' },
];

const DEFAULT_LOG_SAMPLE = `Dec 02 18:10:04 srv1 sshd[2104]: Accepted publickey for kishan from 192.168.10.25 port 54012
Dec 02 18:14:11 srv1 sshd[2188]: Failed password for admin from 203.0.113.45 port 44102
Dec 02 18:14:13 srv1 sshd[2188]: Failed password for root from 203.0.113.45 port 44105
Dec 02 19:01:12 nginx[1042]: [error] connect() failed (111: Connection refused) upstream 127.0.0.1:8080`;

function describeCron(min: string, hr: string, dom: string, mon: string, dow: string): string {
  const mDesc = min === '*' ? 'Every minute' : min.startsWith('*/') ? `Every ${min.slice(2)} minutes` : `At minute ${min}`;
  const hDesc = hr === '*' ? 'of every hour' : hr.startsWith('*/') ? `every ${hr.slice(2)} hours` : `at hour ${hr.padStart(2, '0')}`;
  const domDesc = dom === '*' ? 'every day of month' : `on day ${dom} of month`;
  const monDesc = mon === '*' ? 'every month' : `in month ${mon}`;
  const dowDesc =
    dow === '*'
      ? 'any day of week'
      : dow === '1-5'
        ? 'Monday through Friday'
        : `weekday ${dow}`;
  return `${mDesc}, ${hDesc}, ${domDesc}, ${monDesc} (${dowDesc}).`;
}

export const ToolsPage: React.FC = () => {
  const [activeTool, setActiveTool] = useState<'subnet' | 'chmod' | 'cron' | 'cheats'>('subnet');

  // Subnet calculator state
  const [ipInput, setIpInput] = useState('192.168.10.25');
  const [cidr, setCidr] = useState(24);

  // Chmod state (owner, group, others bits 0..7)
  const [permBits, setPermBits] = useState<[number, number, number]>([7, 5, 0]);
  const [chmodTarget, setChmodTarget] = useState('/var/www/deploy.sh');
  const [umaskVal, setUmaskVal] = useState('022');

  // Cron & Regex state
  const [cronMin, setCronMin] = useState('*/15');
  const [cronHr, setCronHr] = useState('*');
  const [cronDom, setCronDom] = useState('*');
  const [cronMon, setCronMon] = useState('*');
  const [cronDow, setCronDow] = useState('1-5');
  const [cronCmd, setCronCmd] = useState('/usr/local/bin/healthcheck.sh');

  const [regexPattern, setRegexPattern] = useState('\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b');
  const [regexFlags, setRegexFlags] = useState('g');
  const [regexText, setRegexText] = useState(DEFAULT_LOG_SAMPLE);

  // Cheat sheet state
  const [cheatFilter, setCheatFilter] = useState<'All' | CheatEntry['category']>('All');
  const [cheatSearch, setCheatSearch] = useState('');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const subnet = useMemo(() => {
    const ipVal = ipToUint32(ipInput);
    if (ipVal === null) return null;
    const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
    const wildcard = (~mask) >>> 0;
    const network = (ipVal & mask) >>> 0;
    const broadcast = (network | wildcard) >>> 0;
    const totalAddresses = Math.pow(2, 32 - cidr);
    const usableHosts =
      cidr === 32 ? 1 : cidr === 31 ? 2 : Math.max(0, totalAddresses - 2);
    const firstHost = cidr >= 31 ? network : (network + 1) >>> 0;
    const lastHost = cidr >= 31 ? broadcast : (broadcast - 1) >>> 0;

    return {
      ip: uint32ToIp(ipVal),
      mask: uint32ToIp(mask),
      wildcard: uint32ToIp(wildcard),
      network: uint32ToIp(network),
      broadcast: uint32ToIp(broadcast),
      firstHost: uint32ToIp(firstHost),
      lastHost: uint32ToIp(lastHost),
      totalAddresses,
      usableHosts,
      ipBinary: uint32ToBinary(ipVal),
      maskBinary: uint32ToBinary(mask),
      classification: classifyIp(ipVal),
    };
  }, [ipInput, cidr]);

  const octalString = `${permBits[0]}${permBits[1]}${permBits[2]}`;
  const symbolicString =
    '-' +
    permBits
      .map((val) => `${val & 4 ? 'r' : '-'}${val & 2 ? 'w' : '-'}${val & 1 ? 'x' : '-'}`)
      .join('');
  const chmodCommand = `chmod 0${octalString} ${chmodTarget || 'file'}`;
  const umaskResult = useMemo(() => {
    const clean = umaskVal.replace(/^0/, '');
    if (!/^[0-7]{3}$/.test(clean)) return { file: 'invalid', dir: 'invalid' };
    const u = [Number(clean[0]), Number(clean[1]), Number(clean[2])];
    const fileMode = [6 & ~u[0], 6 & ~u[1], 6 & ~u[2]].join('');
    const dirMode = [7 & ~u[0], 7 & ~u[1], 7 & ~u[2]].join('');
    return { file: fileMode, dir: dirMode };
  }, [umaskVal]);

  const regexEval = useMemo(() => {
    if (!regexPattern) return { error: null, matches: [] as string[] };
    try {
      const rx = new RegExp(regexPattern, regexFlags.includes('g') ? regexFlags : `${regexFlags}g`);
      const matches = Array.from(regexText.matchAll(rx)).map((m) => m[0]);
      return { error: null, matches };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : 'Invalid regular expression',
        matches: [] as string[],
      };
    }
  }, [regexPattern, regexFlags, regexText]);

  const filteredCheats = CHEAT_SHEET.filter((entry) => {
    if (cheatFilter !== 'All' && entry.category !== cheatFilter) return false;
    if (cheatSearch.trim()) {
      const q = cheatSearch.toLowerCase();
      return (
        entry.command.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCopy = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1500);
    } catch {
      // Ignore clipboard failure cleanly
    }
  };

  const togglePermBit = (roleIdx: 0 | 1 | 2, bitVal: 4 | 2 | 1) => {
    setPermBits((prev) => {
      const next: [number, number, number] = [...prev] as [number, number, number];
      next[roleIdx] = next[roleIdx] ^ bitVal;
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Practice Tools &amp; Engineering Calculators
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              IPv4/CIDR subnetting, Linux chmod permission matrix, Cron &amp; Regex tester, and command cheat sheets.
            </p>
          </div>

          <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#11131A] shrink-0 overflow-x-auto">
            {(
              [
                { id: 'subnet', label: 'Subnet Calculator', icon: Calculator },
                { id: 'chmod', label: 'chmod Matrix', icon: ShieldCheck },
                { id: 'cron', label: 'Cron & Regex', icon: Regex },
                { id: 'cheats', label: 'Cheat Sheet', icon: BookMarked },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTool(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    activeTool === t.id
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
      </section>

      {/* IPv4 / CIDR Subnet Calculator */}
      {activeTool === 'subnet' && (
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Calculator className="h-5 w-5 text-blue-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                IPv4 / CIDR Subnet Calculator
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { label: '192.168.1.10/24', ip: '192.168.1.10', cidr: 24 },
                { label: '10.0.0.1/16', ip: '10.0.0.1', cidr: 16 },
                { label: '172.16.50.14/26', ip: '172.16.50.14', cidr: 26 },
                { label: '192.168.100.5/30', ip: '192.168.100.5', cidr: 30 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => {
                    setIpInput(preset.ip);
                    setCidr(preset.cidr);
                  }}
                  className="rounded-lg border border-slate-200 dark:border-zinc-800 px-2.5 py-1 text-xs font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                IPv4 Address
              </label>
              <input
                type="text"
                value={ipInput}
                onChange={(e) => setIpInput(e.target.value)}
                placeholder="192.168.10.25"
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                <span>CIDR Prefix</span>
                <span className="font-mono tabular-nums font-bold text-blue-500">/{cidr}</span>
              </div>
              <input
                type="range"
                min={1}
                max={32}
                value={cidr}
                onChange={(e) => setCidr(Number(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
            </div>
          </div>

          {!subnet ? (
            <p className="text-xs text-red-500">
              Enter a valid IPv4 address (four octets from 0 to 255, e.g., 192.168.1.1).
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Network ID', value: `${subnet.network}/${cidr}` },
                  { label: 'Broadcast Address', value: subnet.broadcast },
                  { label: 'Subnet Mask', value: subnet.mask },
                  { label: 'Wildcard Mask', value: subnet.wildcard },
                  { label: 'First Usable Host', value: subnet.firstHost },
                  { label: 'Last Usable Host', value: subnet.lastHost },
                  { label: 'Usable Hosts', value: subnet.usableHosts.toLocaleString() },
                  { label: 'Total Addresses', value: subnet.totalAddresses.toLocaleString() },
                ].map((cell) => (
                  <div
                    key={cell.label}
                    className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3"
                  >
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {cell.label}
                    </span>
                    <p className="mt-1 text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {cell.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5 text-xs font-mono space-y-1">
                <div className="text-slate-600 dark:text-slate-300">
                  Classification: <span className="font-semibold text-violet-500">{subnet.classification}</span>
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  IP Binary:   {subnet.ipBinary}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  Mask Binary: {subnet.maskBinary}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Linux chmod & umask Matrix */}
      {activeTool === 'chmod' && (
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Linux Permissions &amp; umask Calculator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Toggle Read (4), Write (2), and Execute (1) bits to verify secure file modes.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Secrets (600)', bits: [6, 0, 0] as [number, number, number] },
                { label: 'Config (644)', bits: [6, 4, 4] as [number, number, number] },
                { label: 'Script (750)', bits: [7, 5, 0] as [number, number, number] },
                { label: 'Web Binary (755)', bits: [7, 5, 5] as [number, number, number] },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => setPermBits(p.bits)}
                  className="rounded-lg border border-slate-200 dark:border-zinc-800 px-2.5 py-1 text-xs font-mono text-slate-600 dark:text-slate-300 hover:border-violet-500"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['Owner (u)', 'Group (g)', 'Others (o)'] as const).map((roleLabel, rIdx) => {
              const roleVal = permBits[rIdx];
              const idx = rIdx as 0 | 1 | 2;
              return (
                <div
                  key={roleLabel}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {roleLabel}
                    </span>
                    <span className="text-sm font-mono tabular-nums font-bold text-violet-500">
                      {roleVal}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {(
                      [
                        { label: 'Read (4)', bit: 4 },
                        { label: 'Write (2)', bit: 2 },
                        { label: 'Execute (1)', bit: 1 },
                      ] as const
                    ).map((b) => (
                      <label
                        key={b.label}
                        className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        <span>{b.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(roleVal & b.bit)}
                          onChange={() => togglePermBit(idx, b.bit)}
                          className="h-4 w-4 accent-violet-600 rounded"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Path
              </label>
              <input
                type="text"
                value={chmodTarget}
                onChange={(e) => setChmodTarget(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Symbolic: <strong className="font-mono text-slate-900 dark:text-white">{symbolicString}</strong> · Octal:{' '}
                  <strong className="font-mono text-violet-500">0{octalString}</strong>
                </span>
                <p className="text-xs font-mono text-slate-900 dark:text-slate-100 truncate mt-0.5">
                  {chmodCommand}
                </p>
              </div>
              <button
                onClick={() => handleCopy(chmodCommand)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 shrink-0"
              >
                {copiedCmd === chmodCommand ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                Copy
              </button>
            </div>
          </div>

          {Boolean(permBits[2] & 2) && (
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400">
              Security advisory: World-writable (`Others` write bit set) permits any local user to alter this file.
            </p>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-medium text-slate-700 dark:text-slate-300">umask Preview:</span>
              <input
                type="text"
                maxLength={4}
                value={umaskVal}
                onChange={(e) => setUmaskVal(e.target.value)}
                className="w-20 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-2.5 py-1 font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div className="font-mono text-slate-600 dark:text-slate-300">
              New Files: <span className="text-violet-500 font-bold">0{umaskResult.file}</span> · New Directories:{' '}
              <span className="text-emerald-500 font-bold">0{umaskResult.dir}</span>
            </div>
          </div>
        </section>
      )}

      {/* Cron Builder & Live Regex Log Tester */}
      {activeTool === 'cron' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-violet-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Cron Schedule Builder
                </h2>
              </div>
              <button
                onClick={() => handleCopy(`${cronMin} ${cronHr} ${cronDom} ${cronMon} ${cronDow} ${cronCmd}`)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                {copiedCmd === `${cronMin} ${cronHr} ${cronDom} ${cronMon} ${cronDow} ${cronCmd}` ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copy
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Every 5m', v: ['*/5', '*', '*', '*', '*'] },
                { label: 'Nightly 2 AM', v: ['0', '2', '*', '*', '*'] },
                { label: 'Weekdays 9 AM', v: ['0', '9', '*', '*', '1-5'] },
                { label: 'Weekly Sun', v: ['30', '3', '*', '*', '0'] },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setCronMin(p.v[0]);
                    setCronHr(p.v[1]);
                    setCronDom(p.v[2]);
                    setCronMon(p.v[3]);
                    setCronDow(p.v[4]);
                  }}
                  className="rounded-md border border-slate-200 dark:border-zinc-800 px-2 py-1 text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:border-violet-500"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-2">
              {[
                { label: 'Min', val: cronMin, set: setCronMin },
                { label: 'Hour', val: cronHr, set: setCronHr },
                { label: 'Day', val: cronDom, set: setCronDom },
                { label: 'Mon', val: cronMon, set: setCronMon },
                { label: 'Wkday', val: cronDow, set: setCronDow },
              ].map((f) => (
                <div key={f.label}>
                  <label className="block text-[11px] text-slate-500 mb-1 text-center">{f.label}</label>
                  <input
                    type="text"
                    value={f.val}
                    onChange={(e) => f.set(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-2 py-1.5 text-xs font-mono text-center text-slate-900 dark:text-white"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Command
              </label>
              <input
                type="text"
                value={cronCmd}
                onChange={(e) => setCronCmd(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div className="rounded-lg bg-[#0B0E14] border border-zinc-800 p-3.5 text-xs font-mono space-y-1.5">
              <p className="text-violet-400">
                {cronMin} {cronHr} {cronDom} {cronMon} {cronDow} {cronCmd}
              </p>
              <p className="text-emerald-300 font-sans text-xs">
                {describeCron(cronMin, cronHr, cronDom, cronMon, cronDow)}
              </p>
            </div>
          </section>

          <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Regex className="h-4 w-4 text-blue-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Live Regex Log Matcher
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'IPv4s', pat: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b' },
                  { label: 'Failed SSH', pat: 'Failed password for (\\w+) from ([\\d.]+)' },
                  { label: 'HTTP/Error Codes', pat: '\\b(error|failed|111)\\b' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => setRegexPattern(preset.pat)}
                    className="rounded-md border border-slate-200 dark:border-zinc-800 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-blue-500"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={regexPattern}
                onChange={(e) => setRegexPattern(e.target.value)}
                placeholder="Regular expression..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={regexFlags}
                onChange={(e) => setRegexFlags(e.target.value)}
                placeholder="gi"
                aria-label="Regex flags"
                className="w-16 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-2.5 py-2 text-xs font-mono text-center text-slate-900 dark:text-white"
              />
            </div>

            <textarea
              rows={5}
              value={regexText}
              onChange={(e) => setRegexText(e.target.value)}
              spellCheck={false}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] p-3 text-xs font-mono text-slate-900 dark:text-slate-100 leading-relaxed"
            />

            {regexEval.error ? (
              <p className="text-xs text-rose-500 font-mono">Pattern Error: {regexEval.error}</p>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">Matched Tokens</span>
                  <span className="font-mono tabular-nums font-bold text-emerald-500">
                    {regexEval.matches.length} matches
                  </span>
                </div>
                <p className="font-mono text-slate-800 dark:text-slate-200 break-words">
                  {regexEval.matches.length > 0 ? regexEval.matches.join('  |  ') : '(no matches)'}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Command & Port Cheat Sheet */}
      {activeTool === 'cheats' && (
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Quick-Reference Command &amp; Port Cheat Sheet
              </h2>
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#11131A]">
                {(['All', 'Networking', 'Linux', 'Bash', 'Ports'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCheatFilter(cat)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      cheatFilter === cat
                        ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative max-w-md">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cheatSearch}
                onChange={(e) => setCheatSearch(e.target.value)}
                placeholder="Filter commands, flags, or ports..."
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-zinc-800">
            {filteredCheats.map((entry) => (
              <div
                key={`${entry.category}-${entry.command}`}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-zinc-900/40"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-violet-500">{entry.category}</span>
                  </div>
                  <code className="mt-0.5 block font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                    {entry.command}
                  </code>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {entry.description}
                  </p>
                </div>
                <button
                  onClick={() => handleCopy(entry.command)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 shrink-0 w-fit"
                >
                  {copiedCmd === entry.command ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

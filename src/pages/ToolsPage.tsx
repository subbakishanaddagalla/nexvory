import React, { useMemo, useState } from 'react';
import { Calculator, Search, Copy, Check } from 'lucide-react';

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

export const ToolsPage: React.FC = () => {
  const [ipInput, setIpInput] = useState('192.168.10.25');
  const [cidr, setCidr] = useState(24);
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

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Practice Tools &amp; Cheat Sheets
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Interactive IPv4/CIDR subnet calculator and quick-reference command cheat sheets for daily study and labs.
        </p>
      </section>

      {/* IPv4 / CIDR Subnet Calculator */}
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

      {/* Command & Port Cheat Sheet */}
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
    </div>
  );
};

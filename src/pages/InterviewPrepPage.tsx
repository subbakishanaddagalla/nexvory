import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  Plus,
  ChevronRight,
  Shuffle,
} from 'lucide-react';
import { useSkillPath } from '../context/SkillPathContext';
import { SubjectId } from '../types';

type InterviewCategory = SubjectId | 'behavioral';

interface InterviewPrompt {
  id: string;
  category: InterviewCategory;
  role: string;
  difficulty: 'Core' | 'Deep Dive';
  question: string;
  keySignals: string[];
  sampleAnswer: string;
  followUp: string;
}

const INTERVIEW_PROMPTS: InterviewPrompt[] = [
  {
    id: 'int-net-dns-ping',
    category: 'networking',
    role: 'Network / NOC Engineer',
    difficulty: 'Core',
    question: 'A user says "the internet is broken" on their workstation. Walk me through how you isolate whether it is Layer 1, DHCP, Gateway, DNS, or upstream.',
    keySignals: [
      'Check physical link / Wi-Fi association and IP assignment (`ip addr` / `ipconfig`)',
      'Ping default gateway to isolate local LAN vs upstream routing',
      'Ping public IP (e.g. `1.1.1.1`) vs hostname (`dig`/`nslookup`) to isolate DNS failure',
    ],
    sampleAnswer:
      'Start bottom-up: verify link state and valid subnet IP (not 169.254.x.x APIPA). Next ping the default gateway from `ip route`; if reachable, ping `1.1.1.1` to test external Layer 3 forwarding. If raw IP pings succeed while URLs fail, query `dig` against `/etc/resolv.conf` to confirm DNS resolution.',
    followUp: 'What if `ping` works and `dig` works, yet `https://app.company.com` still fails in the browser?',
  },
  {
    id: 'int-net-tcp-udp',
    category: 'networking',
    role: 'Network / SRE',
    difficulty: 'Core',
    question: 'Compare TCP and UDP in production systems. Why does DNS primarily use UDP/53 but switch to TCP/53 in certain cases?',
    keySignals: [
      'TCP 3-way handshake, sequence/ACK ordering, congestion control',
      'UDP stateless low-overhead datagrams suited for real-time audio/telemetry/short queries',
      'DNS uses TCP for zone transfers (AXFR) or responses exceeding UDP payload size / DNSSEC',
    ],
    sampleAnswer:
      'TCP guarantees reliable, ordered delivery via handshake, ACKs, and retransmission, making it ideal for HTTP, SSH, and databases. UDP avoids connection setup and head-of-line blocking for low-latency lookups. Standard DNS queries fit cleanly in a single UDP datagram, switching to TCP when payloads exceed limits (truncation bit TC=1) or during zone transfers.',
    followUp: 'What happens during a TCP SYN flood and how do SYN cookies mitigate it?',
  },
  {
    id: 'int-net-vlan-trunk',
    category: 'networking',
    role: 'CCNA / Infrastructure',
    difficulty: 'Deep Dive',
    question: 'How does an 802.1Q trunk carry multiple VLANs over one switch-to-switch link, and why does Native VLAN mismatch cause issues?',
    keySignals: [
      '4-byte 802.1Q tag inserted into Ethernet frame with 12-bit VLAN ID',
      'Native VLAN frames traverse untagged',
      'Mismatch leaks traffic across broadcast domains or triggers CDP/STP warnings',
    ],
    sampleAnswer:
      '802.1Q inserts a 4-byte tag containing the 12-bit VLAN ID into frames traversing trunk ports, except for the Native VLAN which stays untagged. If both switch ends disagree on the Native VLAN, untagged frames hop into the wrong VLAN or risk VLAN-hopping attacks.',
    followUp: 'How do hosts in VLAN 10 reach servers in VLAN 20?',
  },
  {
    id: 'int-linux-disk-inode',
    category: 'linux',
    role: 'Linux Systems Admin',
    difficulty: 'Deep Dive',
    question: 'An application crashes with "No space left on device", yet `df -h` shows 40% free space. What are the two most common causes?',
    keySignals: [
      'Inode exhaustion (`df -i` at 100% IUse%) from millions of tiny files',
      'Deleted-but-open file descriptors held by a running process (`lsof +L1`)',
      'Reserved root blocks (`tune2fs -m`) on ext4 partitions',
    ],
    sampleAnswer:
      'First check `df -i`—many small cache/session files can exhaust all filesystem inodes while blocks remain free. Second, check `lsof +L1` for unlinked files still held open by a daemon like Java or Nginx; disk space is only reclaimed after the owning process closes the file descriptor or restarts.',
    followUp: 'If you truncate a growing log safely without restarting the daemon, which command works cleanly?',
  },
  {
    id: 'int-linux-systemd-502',
    category: 'linux',
    role: 'Linux / SRE',
    difficulty: 'Core',
    question: 'Nginx returns HTTP 502 Bad Gateway. Which three Linux commands do you run in the first 60 seconds?',
    keySignals: [
      '`tail -n 50 /var/log/nginx/error.log` to inspect upstream error (111 refused vs timeout)',
      '`ss -tulnp` to confirm whether upstream app port (e.g. 8080) is actually listening',
      '`systemctl status <backend>` and `journalctl -u <backend> -n 50` to read crash logs',
    ],
    sampleAnswer:
      'Check `/var/log/nginx/error.log` to see if Nginx got Connection Refused (111) or Timeout (110) from its proxy_pass target. Run `ss -tulnp` to verify if the backend port is bound, then inspect `systemctl status` and `journalctl -u <service>` to diagnose why the upstream worker exited.',
    followUp: 'What SELinux boolean on RHEL/Fedora blocks Nginx from proxying to localhost ports by default?',
  },
  {
    id: 'int-linux-zombie',
    category: 'linux',
    role: 'Linux Systems Admin',
    difficulty: 'Deep Dive',
    question: 'What is a zombie (`Z`) process in `ps aux`, why does `kill -9` fail on it, and how do you clear it safely?',
    keySignals: [
      'Process has already terminated; only its exit status entry remains in process table',
      'Parent process failed to call `wait()` / `SIGCHLD` handler',
      'Send `SIGCHLD` to parent or restart/terminate the parent process',
    ],
    sampleAnswer:
      'A zombie process has already finished execution and holds zero RAM, but remains in the kernel process table waiting for its parent to reap its exit code via `wait()`. Because it is already dead, `kill -9` on the child PID has no effect—you must signal (`SIGCHLD`) or restart the parent PID.',
    followUp: 'What happens to orphaned processes when their parent exits?',
  },
  {
    id: 'int-py-automation',
    category: 'python',
    role: 'Python Automation Engineer',
    difficulty: 'Core',
    question: 'You are automating REST API polling across 200 network devices in Python. How do you avoid crashes on missing JSON keys, timeouts, and slow sequential loops?',
    keySignals: [
      'Set explicit `timeout=` on every request + retry with exponential backoff on 429/5xx',
      'Use `resp.raise_for_status()` and defensive `.get()` lookups',
      'Use `concurrent.futures.ThreadPoolExecutor` or `asyncio` for I/O-bound concurrency',
    ],
    sampleAnswer:
      'Always pass a request timeout, verify HTTP status before `.json()`, and wrap parsing in `try/except ValueError` with `.get(key, default)` for optional schema fields. Since network polling is I/O-bound, `ThreadPoolExecutor` or `asyncio` overlaps socket wait times cleanly compared to sequential loops.',
    followUp: 'Why does ThreadPoolExecutor speed up API polling despite Python’s GIL?',
  },
  {
    id: 'int-py-gen',
    category: 'python',
    role: 'Python Developer',
    difficulty: 'Deep Dive',
    question: 'Explain why processing a 20 GB syslog file with a generator (`yield`) outperforms loading lines into a Python list.',
    keySignals: [
      'Lazy evaluation streams one line/chunk at a time in O(1) memory',
      'List allocation loads entire dataset into RAM and risks OOM killer',
      'Composes cleanly with pipeline filters like `any()`, `sum()`, or regex matching',
    ],
    sampleAnswer:
      'Reading a file into a list duplicates multi-gigabyte text inside heap memory all at once. A generator function or file iterator (`for line in f:`) yields one line lazily at a time in constant memory, letting you filter and aggregate huge logs on modest containers without triggering the OOM killer.',
    followUp: 'What happens if you try to iterate over the same generator object a second time?',
  },
  {
    id: 'int-sec-ssh-hardening',
    category: 'cybersecurity',
    role: 'Security / SOC Analyst',
    difficulty: 'Core',
    question: 'Your `auth.log` shows 5,000 failed root SSH logins from external IPs. Outline immediate containment and long-term hardening.',
    keySignals: [
      'Containment: check for any `Accepted` sessions from suspicious IPs and block attacker via UFW/security group',
      'Hardening: `PermitRootLogin no`, `PasswordAuthentication no` (Ed25519 keys only)',
      'Rate limiting / Fail2ban + restrict SSH ingress to bastion/VPN CIDR',
    ],
    sampleAnswer:
      'First verify whether any brute-force IP actually succeeded (`grep Accepted /var/log/auth.log`). Block offending IPs immediately in firewall/UFW. Permanently harden `/etc/ssh/sshd_config` with `PermitRootLogin no` and `PasswordAuthentication no`, restrict port 22 to VPN/bastion CIDRs, and enable Fail2ban.',
    followUp: 'How do you confirm SSH key-only login works before restarting `sshd` so you do not lock yourself out?',
  },
  {
    id: 'int-sec-tls-pk',
    category: 'cybersecurity',
    role: 'Cybersecurity Analyst',
    difficulty: 'Core',
    question: 'Briefly walk through what happens during a TLS 1.3 handshake and what an expired certificate actually breaks.',
    keySignals: [
      'ClientHello & key share -> ServerHello, certificate chain verification, Finished in 1 RTT',
      'Asymmetric PKI authenticates server identity + negotiates symmetric session keys',
      'Expired cert fails trust/validity checks even though encryption math still exists',
    ],
    sampleAnswer:
      'In TLS 1.3, client and server exchange supported cipher suites and Diffie-Hellman key shares in one round trip, verify the server X.509 certificate signature chain and validity dates against trusted CAs, and derive symmetric session keys. An expired certificate fails client identity validation and aborts the connection.',
    followUp: 'Why does HTTPS use asymmetric cryptography only during setup and switch to symmetric AES/ChaCha20 for data?',
  },
  {
    id: 'int-cloud-sg-nacl',
    category: 'cloud',
    role: 'Cloud / DevOps Engineer',
    difficulty: 'Core',
    question: 'In a cloud VPC, when would you enforce a rule with a Network ACL versus a Security Group?',
    keySignals: [
      'Security Groups are stateful and attach at ENI/instance level (allow rules only)',
      'NACLs are stateless and operate at subnet boundary (ordered allow + explicit deny rules)',
      'Explicitly blocking an abusive external CIDR requires a NACL `DENY` rule',
    ],
    sampleAnswer:
      'Security Groups act as stateful instance-level firewalls—returning response traffic is automatically permitted and rules are allow-only. Subnet NACLs are stateless (requiring explicit ephemeral return port rules like 1024-65535) and support numbered `DENY` rules, making NACLs right for subnet-wide IP blocks.',
    followUp: 'What breaks if you attach an allow-port-443 inbound rule on a NACL without an outbound ephemeral-port rule?',
  },
  {
    id: 'int-cloud-k8s-crash',
    category: 'cloud',
    role: 'Cloud / Kubernetes',
    difficulty: 'Deep Dive',
    question: 'How do you debug a Pod stuck in `CrashLoopBackOff`?',
    keySignals: [
      '`kubectl describe pod <name>` for Events, exit code (1 vs 137 OOM vs 143), and probe failures',
      '`kubectl logs <name> --previous` to capture stdout/stderr before restart',
      'Inspect livenessProbe timing/port, missing ConfigMap/Secret env vars, or memory limits',
    ],
    sampleAnswer:
      'Run `kubectl describe pod` to inspect Last State exit codes (e.g., 137 = OOMKilled or failed liveness probe) and scheduling events, followed by `kubectl logs --previous` to inspect application crash tracebacks right before termination. Common culprits are missing env vars, mismatched probe ports, or tight memory limits.',
    followUp: 'How does a `readinessProbe` failure differ from a `livenessProbe` failure?',
  },
  {
    id: 'int-star-outage',
    category: 'behavioral',
    role: 'Behavioral (STAR)',
    difficulty: 'Core',
    question: 'Tell me about a tough technical problem or lab outage where initial assumptions were wrong. How did you solve it?',
    keySignals: [
      'Situation: clear system context and symptom',
      'Task: what needed restoring or proving',
      'Action: hypothesis testing with concrete logs/metrics rather than guessing',
      'Result: fix verified + prevention step added (monitoring, script, or documentation)',
    ],
    sampleAnswer:
      'Frame with STAR: state what broke, explain your initial hypothesis and the evidence (`ss`, `journalctl`, traceroute, or stack trace) that disproved it, detail the systematic root-cause fix you implemented, and close with how you prevented recurrence.',
    followUp: 'If that same failure occurred at 2 AM in production, what alert or runbook step would cut resolution time in half?',
  },
  {
    id: 'int-star-automation',
    category: 'behavioral',
    role: 'Behavioral (STAR)',
    difficulty: 'Core',
    question: 'Describe a repetitive manual workflow you automated or improved using scripting, tooling, or documentation.',
    keySignals: [
      'Baseline manual time/error rate before automation',
      'Idempotency, error handling, and safe dry-run/logging in the script',
      'Measurable time saved or reduction in human configuration drift',
    ],
    sampleAnswer:
      'Focus on measurable impact: explain the repetitive setup or audit task, why you chose Python/Bash, how you handled edge cases (timeouts, non-zero exit codes, safe permissions), and the concrete time saved or reliability gained.',
    followUp: 'How did you verify your automation wouldn’t break existing configurations on re-runs?',
  },
];

const MASTERY_STORAGE_KEY = 'nexvory_interview_prep_v1';

type MasteryStatus = 'unreviewed' | 'practicing' | 'ready';

export const InterviewPrepPage: React.FC = () => {
  const { addStudySession } = useSkillPath();
  const [categoryFilter, setCategoryFilter] = useState<'all' | InterviewCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(INTERVIEW_PROMPTS[0].id);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [showRubric, setShowRubric] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [loggedMsg, setLoggedMsg] = useState<string | null>(null);

  const [masteryMap, setMasteryMap] = useState<Record<string, MasteryStatus>>(() => {
    try {
      const raw = localStorage.getItem(MASTERY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, MasteryStatus>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const filteredPrompts = useMemo(
    () =>
      categoryFilter === 'all'
        ? INTERVIEW_PROMPTS
        : INTERVIEW_PROMPTS.filter((p) => p.category === categoryFilter),
    [categoryFilter]
  );

  const activePrompt =
    INTERVIEW_PROMPTS.find((p) => p.id === selectedId) ?? INTERVIEW_PROMPTS[0];

  const readyCount = useMemo(
    () => Object.values(masteryMap).filter((v) => v === 'ready').length,
    [masteryMap]
  );

  const setPromptMastery = (id: string, status: MasteryStatus) => {
    setMasteryMap((prev) => {
      const next = { ...prev, [id]: status };
      try {
        localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error cleanly
      }
      return next;
    });
  };

  const selectPrompt = (id: string) => {
    setSelectedId(id);
    setDraftAnswer('');
    setShowRubric(false);
    setTimerRunning(false);
    setSecondsElapsed(0);
    setLoggedMsg(null);
  };

  const handleRandomPrompt = () => {
    if (filteredPrompts.length === 0) return;
    const pool = filteredPrompts.filter((p) => p.id !== activePrompt.id);
    const chosen =
      pool.length > 0
        ? pool[Math.floor(Math.random() * pool.length)]
        : filteredPrompts[0];
    selectPrompt(chosen.id);
  };

  const handleLogPrep = () => {
    const subj: SubjectId =
      activePrompt.category === 'behavioral' ? 'networking' : activePrompt.category;
    addStudySession({
      date: new Date().toISOString().slice(0, 10),
      startedAt: new Date().toISOString(),
      durationMinutes: 20,
      subject: subj,
      courseId: subj,
      notes: `Interview Prep: ${activePrompt.role}`,
    });
    setLoggedMsg('Logged +20m Interview Prep to Daily Tracker.');
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const currentStatus: MasteryStatus = masteryMap[activePrompt.id] ?? 'unreviewed';

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Technical &amp; Behavioral Interview Trainer
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Practice timed engineering explanations, draft STAR responses, and check interviewer follow-up rubrics.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                Interview Ready
              </span>
              <span className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {readyCount} / {INTERVIEW_PROMPTS.length}
              </span>
            </div>
            <button
              onClick={handleRandomPrompt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <Shuffle className="h-3.5 w-3.5 text-violet-500" />
              Random Question
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All Tracks' },
              { id: 'networking', label: 'Networking' },
              { id: 'linux', label: 'Linux' },
              { id: 'python', label: 'Python' },
              { id: 'cybersecurity', label: 'Cybersecurity' },
              { id: 'cloud', label: 'Cloud' },
              { id: 'behavioral', label: 'Behavioral (STAR)' },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setCategoryFilter(cat.id);
                const match =
                  cat.id === 'all'
                    ? INTERVIEW_PROMPTS[0]
                    : INTERVIEW_PROMPTS.find((p) => p.category === cat.id);
                if (match) selectPrompt(match.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-[#11131A] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-zinc-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Prompt Bank ({filteredPrompts.length})
          </div>
          <div className="divide-y divide-slate-200 dark:divide-zinc-800 max-h-[600px] overflow-y-auto">
            {filteredPrompts.map((p) => {
              const status = masteryMap[p.id] ?? 'unreviewed';
              const active = p.id === activePrompt.id;
              return (
                <button
                  key={p.id}
                  onClick={() => selectPrompt(p.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    active
                      ? 'bg-violet-600/10 dark:bg-violet-500/15'
                      : 'hover:bg-slate-50 dark:hover:bg-zinc-900/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                      {p.question}
                    </span>
                    {status === 'ready' && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    {p.role} · {p.difficulty}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activePrompt.role} · {activePrompt.difficulty}
              </p>
              <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {activePrompt.question}
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] px-3 py-1.5 shrink-0">
              <span
                className={`text-sm font-mono tabular-nums font-bold ${
                  secondsElapsed > 120
                    ? 'text-amber-500'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatTimer(secondsElapsed)}
              </span>
              <button
                onClick={() => setTimerRunning((prev) => !prev)}
                aria-label={timerRunning ? 'Pause answer timer' : 'Start answer timer'}
                className="p-1 rounded text-violet-600 dark:text-violet-400 hover:bg-slate-200 dark:hover:bg-zinc-800"
              >
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsElapsed(0);
                }}
                aria-label="Reset timer"
                className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="interview-scratchpad"
                className="text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Your Practice Answer / Bullet Outline
              </label>
              <span className="text-[11px] text-slate-400">Target concise 90–120s response</span>
            </div>
            <textarea
              id="interview-scratchpad"
              rows={5}
              value={draftAnswer}
              onChange={(e) => setDraftAnswer(e.target.value)}
              placeholder={
                activePrompt.category === 'behavioral'
                  ? 'Situation:\nTask:\nAction:\nResult:'
                  : 'Outline root causes, verification commands, and permanent fix...'
              }
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] p-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500 leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setShowRubric((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
            >
              {showRubric ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showRubric ? 'Hide Answer Rubric' : 'Reveal Strong Answer & Signals'}
            </button>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'unreviewed', label: 'Unreviewed' },
                  { id: 'practicing', label: 'Practicing' },
                  { id: 'ready', label: 'Ready' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => setPromptMastery(activePrompt.id, m.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    currentStatus === m.id
                      ? m.id === 'ready'
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-violet-500 bg-violet-600/15 text-violet-700 dark:text-violet-300'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {showRubric && (
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] p-5 space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Key Signals Interviewers Listen For
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {activePrompt.keySignals.map((sig) => (
                    <li key={sig} className="flex items-start gap-2">
                      <ChevronRight className="h-3.5 w-3.5 text-violet-500 shrink-0 mt-0.5" />
                      <span>{sig}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-zinc-800">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                  Model Response Structure
                </h3>
                <p className="mt-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activePrompt.sampleAnswer}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-zinc-800">
                <h3 className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Likely Follow-Up Probe
                </h3>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                  {activePrompt.followUp}
                </p>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={handleLogPrep}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              Log +20m Interview Prep
            </button>
            {loggedMsg && (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {loggedMsg}
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

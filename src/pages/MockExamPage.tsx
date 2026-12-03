import React, { useEffect, useState } from 'react';
import {
  Clock,
  Flag,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Award,
} from 'lucide-react';
import { useSkillPath } from '../context/SkillPathContext';
import { SubjectId } from '../types';

interface ExamQuestion {
  id: string;
  domain: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface ShuffledExamQuestion extends ExamQuestion {
  shuffledOptions: string[];
  shuffledCorrectIndex: number;
}

interface ExamTrack {
  id: string;
  title: string;
  subtitle: string;
  subject: SubjectId;
  durationMinutes: number;
  passingScorePercent: number;
  questions: ExamQuestion[];
}

const EXAM_TRACKS: ExamTrack[] = [
  {
    id: 'cisco-ccna',
    title: 'Cisco CCNA / Networking Prep',
    subtitle: 'OSI, TCP/IP, Subnetting, ARP, VLANs, Routing & Troubleshooting',
    subject: 'networking',
    durationMinutes: 12,
    passingScorePercent: 75,
    questions: [
      {
        id: 'ccna-1',
        domain: 'IP Addressing',
        question: 'What is the subnet mask and usable host count for a /27 IPv4 prefix?',
        options: ['255.255.255.224 · 30 hosts', '255.255.255.192 · 62 hosts', '255.255.255.240 · 14 hosts', '255.255.255.128 · 126 hosts'],
        correctIndex: 0,
        explanation: '/27 borrows 3 host bits (256 - 32 = 224) leaving 5 host bits: 2^5 - 2 = 30 usable addresses.',
      },
      {
        id: 'ccna-2',
        domain: 'Switching & VLANs',
        question: 'Which IEEE standard encapsulates Ethernet frames with a 4-byte VLAN ID across switch trunk links?',
        options: ['IEEE 802.1Q', 'IEEE 802.11ax', 'IEEE 802.3af', 'IEEE 802.1X'],
        correctIndex: 0,
        explanation: '802.1Q inserts a 4-byte VLAN tag inside Ethernet frames so multiple VLANs traverse a single trunk.',
      },
      {
        id: 'ccna-3',
        domain: 'Routing Fundamentals',
        question: 'When a router compares multiple matching prefix entries in its routing table, which route wins?',
        options: ['The route with the longest prefix mask (/28 over /24)', 'The route with the lowest IP address', 'The oldest route added to RAM', 'Any static route regardless of prefix length'],
        correctIndex: 0,
        explanation: 'Routers always select the Longest Prefix Match (most specific network mask) first.',
      },
      {
        id: 'ccna-4',
        domain: 'Layer 2 & ARP',
        question: 'Which destination MAC address is placed inside an initial ARP Request Ethernet frame?',
        options: ['FF:FF:FF:FF:FF:FF (Layer 2 broadcast)', '00:00:00:00:00:00', '01:00:5E:00:00:01', 'The router WAN MAC'],
        correctIndex: 0,
        explanation: 'ARP requests broadcast to FF:FF:FF:FF:FF:FF so all local hosts inspect the target IPv4 address.',
      },
      {
        id: 'ccna-5',
        domain: 'Network Services',
        question: 'During the DHCP DORA process, which four messages occur in order?',
        options: ['Discover -> Offer -> Request -> Acknowledge', 'Discover -> Acknowledge -> Request -> Offer', 'SYN -> Offer -> ACK -> Lease', 'Request -> Discover -> Offer -> Release'],
        correctIndex: 0,
        explanation: 'DHCP clients send Discover, servers Offer an IP, client sends Request, and server finalizes with Acknowledge.',
      },
      {
        id: 'ccna-6',
        domain: 'Transport Layer',
        question: 'Which characteristic differentiates UDP from TCP at Layer 4?',
        options: ['UDP is connectionless with low header overhead and no guaranteed retransmission', 'UDP performs a 3-way handshake before sending data', 'UDP encrypts payloads by default', 'UDP operates at Layer 2 using MAC addresses'],
        correctIndex: 0,
        explanation: 'UDP trades reliability/ordering for minimal latency in DNS lookups, voice, and streaming.',
      },
      {
        id: 'ccna-7',
        domain: 'NAT & Gateways',
        question: 'What does PAT (Port Address Translation / NAT Overload) allow on a home or branch router?',
        options: ['Multiple private LAN hosts sharing one public IPv4 address via unique source ports', 'Assigning public IPv6 addresses to MAC tables', 'Eliminating DNS resolution', 'Converting fiber signals to Wi-Fi'],
        correctIndex: 0,
        explanation: 'PAT maps internal private IP:port pairs to distinct source ports on the router public IP.',
      },
      {
        id: 'ccna-8',
        domain: 'IPv6',
        question: 'Which IPv6 address prefix is automatically generated on every IPv6-enabled interface for local link communication?',
        options: ['fe80::/10 (Link-Local)', '2001:db8::/32', '::1/128 (Loopback)', 'ff02::/16'],
        correctIndex: 0,
        explanation: 'fe80::/10 link-local addresses are mandatory for Neighbor Discovery and local-segment routing.',
      },
      {
        id: 'ccna-9',
        domain: 'Diagnostics',
        question: 'You can ping 192.168.1.1 and 8.8.8.8, but `curl https://example.com` fails with host lookup error. Where is the fault?',
        options: ['DNS resolution / configured nameserver', 'Layer 1 Ethernet cable unplugged', 'Default gateway missing', 'ICMP blocked on loopback'],
        correctIndex: 0,
        explanation: 'Reachability to 8.8.8.8 proves L2/L3 routing works; hostname resolution failure points directly to DNS.',
      },
      {
        id: 'ccna-10',
        domain: 'Encapsulation',
        question: 'In top-down encapsulation, what is the correct PDU sequence from Layer 4 down to Layer 2?',
        options: ['Segment -> Packet -> Frame', 'Frame -> Packet -> Segment', 'Packet -> Bit -> Segment', 'Datagram -> Frame -> Packet'],
        correctIndex: 0,
        explanation: 'Transport creates Segments, Network adds IP headers to make Packets, Data Link builds Frames.',
      },
    ],
  },
  {
    id: 'linux-admin',
    title: 'Linux Essentials & SysAdmin',
    subtitle: 'Permissions, Filesystems, Systemd, Logs, Processes & Shell Scripting',
    subject: 'linux',
    durationMinutes: 12,
    passingScorePercent: 75,
    questions: [
      {
        id: 'lin-1',
        domain: 'Permissions',
        question: 'What symbolic permissions match numeric `chmod 0750 deploy.sh`?',
        options: ['-rwxr-x---', '-rwxrwxr-x', '-rw-r-----', '-r-xr-xr--'],
        correctIndex: 0,
        explanation: '7 = rwx (owner), 5 = r-x (group), 0 = --- (others).',
      },
      {
        id: 'lin-2',
        domain: 'Users & Auth',
        question: 'Which command safely adds an existing user `alex` to the `docker` supplementary group without removing existing groups?',
        options: ['usermod -aG docker alex', 'usermod -G docker alex', 'chown docker:alex /etc/group', 'groupadd -u alex docker'],
        correctIndex: 0,
        explanation: 'The `-a` (append) flag combined with `-G` preserves all current group memberships.',
      },
      {
        id: 'lin-3',
        domain: 'Systemd',
        question: 'Which command both starts `nginx` immediately and configures it to launch on future boots?',
        options: ['systemctl enable --now nginx', 'systemctl status --boot nginx', 'service nginx persist', 'journalctl -u nginx --enable'],
        correctIndex: 0,
        explanation: '`systemctl enable --now` performs `enable` and `start` in one atomic invocation.',
      },
      {
        id: 'lin-4',
        domain: 'Storage & Disks',
        question: 'Which command checks inode exhaustion when a disk still reports free gigabytes yet fails creating new files?',
        options: ['df -i', 'free -h', 'lsblk -f', 'du -sh /var'],
        correctIndex: 0,
        explanation: '`df -i` reports inode usage per mounted filesystem.',
      },
      {
        id: 'lin-5',
        domain: 'Networking & Sockets',
        question: 'Which command inspects active listening TCP ports and the PID/name of the process bound to each?',
        options: ['ss -tulnp', 'ip link show', 'traceroute -n localhost', 'ping -c 1 127.0.0.1'],
        correctIndex: 0,
        explanation: '`ss -tulnp` prints listening TCP/UDP sockets with numeric ports and owning process names.',
      },
      {
        id: 'lin-6',
        domain: 'Logs & Text Processing',
        question: 'How do you inspect the most recent 50 systemd journal entries specifically for `sshd.service`?',
        options: ['journalctl -u sshd -n 50', 'tail -50 /etc/ssh/sshd_config', 'grep 50 /var/log/boot.log', 'dmesg -u sshd'],
        correctIndex: 0,
        explanation: '`journalctl -u <unit> -n 50` filters logs for that systemd service and shows the last 50 lines.',
      },
      {
        id: 'lin-7',
        domain: 'Processes',
        question: 'Which signal does `kill -15 <pid>` (default `kill <pid>`) send so a process can shut down gracefully?',
        options: ['SIGTERM', 'SIGKILL', 'SIGSTOP', 'SIGHUP'],
        correctIndex: 0,
        explanation: 'Signal 15 is SIGTERM, allowing cleanup handlers to flush buffers/files before exiting.',
      },
      {
        id: 'lin-8',
        domain: 'Bash Scripting',
        question: 'In Bash, what does `command_a && command_b` guarantee?',
        options: ['command_b runs only if command_a exits with status 0', 'Both commands run in parallel background jobs', 'command_b runs even if command_a fails', 'Stdout of command_a becomes env var of command_b'],
        correctIndex: 0,
        explanation: '`&&` executes the right-hand command strictly on zero exit status (success) of the left-hand command.',
      },
      {
        id: 'lin-9',
        domain: 'Find & Search',
        question: 'Which command locates all `.log` files inside `/var/log` modified within the last 2 days?',
        options: ['find /var/log -name "*.log" -mtime -2', 'locate -2 *.log', 'grep -mtime 2 /var/log/*.log', 'ls -lt /var/log'],
        correctIndex: 0,
        explanation: '`find <path> -name <glob> -mtime -2` matches files modified fewer than 2 days ago.',
      },
      {
        id: 'lin-10',
        domain: 'Packages & Cron',
        question: 'In a crontab schedule `30 2 * * 1 /usr/local/bin/backup.sh`, when does the script run?',
        options: ['Every Monday at 02:30 AM', 'Every 30 minutes on February 1st', 'Daily at 02:30 PM', 'On the 1st and 2nd of every month'],
        correctIndex: 0,
        explanation: 'Cron fields are minute (30), hour (2), day-of-month (*), month (*), day-of-week (1 = Monday).',
      },
    ],
  },
  {
    id: 'python-auto',
    title: 'Python Automation & Scripting',
    subtitle: 'Data Structures, Context Managers, Exceptions, JSON, Modules & Testing',
    subject: 'python',
    durationMinutes: 10,
    passingScorePercent: 75,
    questions: [
      {
        id: 'pye-1',
        domain: 'Dictionaries',
        question: 'What is the safest way to read an optional `"timeout"` key from `cfg` with default `30`?',
        options: ['cfg.get("timeout", 30)', 'cfg["timeout"]', 'cfg.index("timeout")', 'cfg.has("timeout", 30)'],
        correctIndex: 0,
        explanation: '`dict.get(key, default)` prevents `KeyError` when the key is missing.',
      },
      {
        id: 'pye-2',
        domain: 'File I/O',
        question: 'Why does `with open("hosts.txt", "r", encoding="utf-8") as f:` beat bare `f = open(...)`?',
        options: ['The context manager closes the file handle automatically even if an error is raised', 'It compiles Python bytecode to C', 'It bypasses OS file locks', 'It converts text automatically to JSON'],
        correctIndex: 0,
        explanation: 'Context managers guarantee deterministic `__exit__` cleanup and prevent descriptor leaks.',
      },
      {
        id: 'pye-3',
        domain: 'Data Structures',
        question: 'Which built-in collection automatically eliminates duplicate IP addresses and supports O(1) membership checks?',
        options: ['set', 'list', 'tuple', 'deque'],
        correctIndex: 0,
        explanation: 'Python `set` stores unique hashable elements with average O(1) `in` lookups.',
      },
      {
        id: 'pye-4',
        domain: 'Error Handling',
        question: 'In a `try / except / finally` block, when does the `finally` clause execute?',
        options: ['Always, whether an exception occurred or not', 'Only when no exception occurred', 'Only if `except` re-raises an error', 'Only when `return` is absent'],
        correctIndex: 0,
        explanation: '`finally` always executes before leaving the `try` block, ideal for closing sockets or locks.',
      },
      {
        id: 'pye-5',
        domain: 'JSON & APIs',
        question: 'Which `json` function serializes a Python dictionary into a formatted JSON string?',
        options: ['json.dumps(data, indent=2)', 'json.loads(data)', 'json.parse(data)', 'json.encode(data)'],
        correctIndex: 0,
        explanation: '`json.dumps()` serializes objects to strings; `json.loads()` parses JSON strings into Python objects.',
      },
      {
        id: 'pye-6',
        domain: 'Virtual Environments',
        question: 'Which workflow captures reproducible pinned dependency versions for a Python project?',
        options: ['pip freeze > requirements.txt', 'python3 --save requirements.txt', 'venv --export deps.ini', 'pip list --lock'],
        correctIndex: 0,
        explanation: '`pip freeze > requirements.txt` outputs installed package==version pins.',
      },
      {
        id: 'pye-7',
        domain: 'Comprehensions',
        question: 'What does `[p for p in [22, 80, 443, 8080] if p < 1024]` return?',
        options: ['[22, 80, 443]', '[8080]', '(22, 80, 443)', '[True, True, True, False]'],
        correctIndex: 0,
        explanation: 'The filtered list comprehension keeps only well-known ports below 1024.',
      },
      {
        id: 'pye-8',
        domain: 'Standard Library',
        question: 'Which standard library module provides cross-platform object-oriented filesystem path operations like `Path("/var/log").glob("*.log")`?',
        options: ['pathlib', 'shutil_env', 'urllib', 'argparse'],
        correctIndex: 0,
        explanation: '`pathlib.Path` is Python’s modern object-oriented interface for paths and globbing.',
      },
    ],
  },
  {
    id: 'sec-cloud',
    title: 'Security+ & Cloud Foundations',
    subtitle: 'Zero Trust, AppSec, Cryptography, IAM, VPC, Security Groups & Shared Responsibility',
    subject: 'cybersecurity',
    durationMinutes: 12,
    passingScorePercent: 75,
    questions: [
      {
        id: 'sc-1',
        domain: 'Application Security',
        question: 'Which coding pattern eliminates SQL injection in database queries?',
        options: ['Parameterized queries (prepared statements)', 'Stripping spaces in client JavaScript', 'Encoding SQL in Base64', 'Using POST instead of GET'],
        correctIndex: 0,
        explanation: 'Parameterized queries bind user values separately from SQL syntax so payloads cannot execute.',
      },
      {
        id: 'sc-2',
        domain: 'Cloud IAM',
        question: 'Which AWS IAM best practice avoids embedding static access keys inside EC2 instances?',
        options: ['Attach an IAM Role (Instance Profile) with least-privilege temporary credentials', 'Store root credentials in ~/.bashrc', 'Share one AdministratorAccess key across servers', 'Disable HTTPS on metadata endpoints'],
        correctIndex: 0,
        explanation: 'IAM Roles issue short-lived rotated STS tokens automatically to compute workloads.',
      },
      {
        id: 'sc-3',
        domain: 'Cryptography',
        question: 'Which algorithm property guarantees a SHA-256 digest detects even a 1-bit tampering change?',
        options: ['Cryptographic integrity & avalanche effect', 'Symmetric key exchange', 'Lossy compression', 'Base64 padding'],
        correctIndex: 0,
        explanation: 'Cryptographic hash functions change roughly half their output bits if 1 input bit changes.',
      },
      {
        id: 'sc-4',
        domain: 'Cloud Networking',
        question: 'If an EC2 instance sits inside a private subnet with no public IP, how can it securely pull OS security patches from the internet?',
        options: ['Route outbound 0.0.0.0/0 traffic through a NAT Gateway in a public subnet', 'Attach an Internet Gateway directly to the private route table without NAT', 'Open inbound 0.0.0.0/0 port 22', 'Move the database to a public bucket'],
        correctIndex: 0,
        explanation: 'A NAT Gateway enables outbound-only internet egress for private-subnet instances.',
      },
      {
        id: 'sc-5',
        domain: 'Shared Responsibility',
        question: 'Under the Cloud Shared Responsibility Model (IaaS like EC2), who patches the guest OS and configures Security Groups?',
        options: ['The customer', 'The cloud provider', 'The DNS registrar', 'The ISP automatically'],
        correctIndex: 0,
        explanation: 'The provider secures the physical hardware and hypervisor; the customer secures the guest OS, firewall rules, and IAM.',
      },
      {
        id: 'sc-6',
        domain: 'Authentication',
        question: 'Why does phishing-resistant MFA (FIDO2/WebAuthn) outperform SMS OTP codes?',
        options: ['WebAuthn cryptographically binds authentication to the legitimate origin domain and resists SIM swapping', 'SMS is never delivered over cellular networks', 'WebAuthn removes TLS certificates', 'SMS requires hardware USB tokens'],
        correctIndex: 0,
        explanation: 'FIDO2 checks the exact origin domain and uses asymmetric hardware keys immune to SIM swap/relay.',
      },
      {
        id: 'sc-7',
        domain: 'Cloud Storage',
        question: 'What is the safest default posture for an Amazon S3 bucket storing internal application logs?',
        options: ['Block Public Access enabled + SSE encryption + IAM least-privilege policy', 'Public Read ACL with randomized folder names', 'HTTP-only static website hosting enabled', 'Root account access keys in URL query strings'],
        correctIndex: 0,
        explanation: 'Enabling Block Public Access, server-side encryption, and scoped IAM roles prevents data exposure.',
      },
      {
        id: 'sc-8',
        domain: 'Incident Response',
        question: 'What is the correct sequence of the NIST incident response lifecycle?',
        options: ['Preparation -> Detection & Analysis -> Containment, Eradication & Recovery -> Post-Incident Activity', 'Containment -> Preparation -> Deletion -> Notification', 'Recovery -> Scanning -> Patching -> Detection', 'Eradication -> Planning -> Reporting -> Logging'],
        correctIndex: 0,
        explanation: 'NIST SP 800-61 defines Preparation, Detection & Analysis, Containment/Eradication/Recovery, and Post-Incident Activity.',
      },
    ],
  },
];

function shuffleItems<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildExamQuestions(track: ExamTrack): ShuffledExamQuestion[] {
  return shuffleItems(track.questions).map((q) => {
    const tagged = q.options.map((text, idx) => ({
      text,
      correct: idx === q.correctIndex,
    }));
    const mixed = shuffleItems(tagged);
    return {
      ...q,
      shuffledOptions: mixed.map((m) => m.text),
      shuffledCorrectIndex: mixed.findIndex((m) => m.correct),
    };
  });
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MockExamPage: React.FC = () => {
  const { state, recordExamAttempt, addStudySession } = useSkillPath();

  const [activeTrack, setActiveTrack] = useState<ExamTrack | null>(null);
  const [questions, setQuestions] = useState<ShuffledExamQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  const submitExam = (track: ExamTrack, qs: ShuffledExamQuestion[], ans: Record<string, number>, remaining: number) => {
    const score = qs.filter((q) => ans[q.id] === q.shuffledCorrectIndex).length;
    const total = qs.length;
    const percentage = Math.round((score / total) * 100);
    const durationSeconds = Math.max(10, track.durationMinutes * 60 - remaining);

    setSubmitted(true);
    recordExamAttempt({
      trackId: track.id,
      trackTitle: track.title,
      score,
      total,
      percentage,
      durationSeconds,
      completedAt: new Date().toISOString(),
    });

    const studiedMin = Math.max(5, Math.round(durationSeconds / 60));
    addStudySession({
      date: new Date().toISOString().slice(0, 10),
      startedAt: new Date().toISOString(),
      durationMinutes: studiedMin,
      subject: track.subject,
      courseId: track.id,
      notes: `Completed Mock Exam: ${track.title} (${score}/${total} · ${percentage}%)`,
    });
  };

  const [examStarted, setExamStarted] = useState(false);

  useEffect(() => {
    if (!activeTrack || submitted || !examStarted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTrack, submitted, examStarted]);

  useEffect(() => {
    if (activeTrack && examStarted && !submitted && secondsLeft === 0) {
      submitExam(activeTrack, questions, answers, 0);
    }
  }, [secondsLeft, activeTrack, examStarted, submitted, questions, answers]);

  const startExam = (track: ExamTrack) => {
    setActiveTrack(track);
    setQuestions(buildExamQuestions(track));
    setCurrentIdx(0);
    setAnswers({});
    setFlagged({});
    setSecondsLeft(track.durationMinutes * 60);
    setExamStarted(true);
    setSubmitted(false);
  };

  if (!activeTrack) {
    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Timed Certification Mock Exams
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Practice under real exam timing with shuffled questions, flag-for-review controls, domain breakdowns, and automatic study logging.
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXAM_TRACKS.map((track) => {
            const best = state.examAttempts
              .filter((a) => a.trackId === track.id)
              .reduce<number | null>((max, a) => (max === null || a.percentage > max ? a.percentage : max), null);

            return (
              <section
                key={track.id}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{track.questions.length} Questions · {track.durationMinutes} min</span>
                    <span className="font-mono tabular-nums">
                      {best !== null ? `Best: ${best}%` : `Pass: ${track.passingScorePercent}%`}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                    {track.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {track.subtitle}
                  </p>
                </div>

                <button
                  onClick={() => startExam(track)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-violet-700"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Timed Exam
                </button>
              </section>
            );
          })}
        </div>

        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-violet-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recent Exam Attempts
            </h2>
          </div>
          {state.examAttempts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No mock exams completed yet. Pick a certification track above to take your first timed exam.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-zinc-800">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] text-slate-500">
                    <th className="py-2.5 px-4 text-left font-medium">Exam Track</th>
                    <th className="py-2.5 px-4 text-left font-medium">Date</th>
                    <th className="py-2.5 px-4 text-right font-medium">Score</th>
                    <th className="py-2.5 px-4 text-right font-medium">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-zinc-800">
                  {state.examAttempts.map((attempt) => (
                    <tr key={attempt.id}>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-white">
                        {attempt.trackTitle}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                        {attempt.completedAt.slice(0, 10)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {attempt.score}/{attempt.total} ({attempt.percentage}%)
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-semibold ${
                          attempt.percentage >= 75
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {attempt.percentage >= 75 ? 'Passed' : 'Review Needed'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  const score = questions.filter((q) => answers[q.id] === q.shuffledCorrectIndex).length;
  const pct = Math.round((score / Math.max(1, questions.length)) * 100);
  const currentQ = questions[currentIdx];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {activeTrack.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Question {currentIdx + 1} of {questions.length} · Pass mark {activeTrack.passingScorePercent}%
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!submitted && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-[#11131A] px-3 py-1.5 text-sm font-mono tabular-nums font-bold text-violet-600 dark:text-violet-400">
              <Clock className="h-4 w-4" />
              {formatTimer(secondsLeft)}
            </div>
          )}
          <button
            onClick={() => setActiveTrack(null)}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            Exit Exam
          </button>
        </div>
      </section>

      {!submitted && currentQ ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Domain: {currentQ.domain}
              </span>
              <button
                onClick={() =>
                  setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))
                }
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                  flagged[currentQ.id]
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {flagged[currentQ.id] ? 'Flagged' : 'Flag for Review'}
              </button>
            </div>

            <h2 className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
              {currentQ.question}
            </h2>

            <div className="space-y-2.5">
              {currentQ.shuffledOptions.map((opt, idx) => (
                <button
                  key={opt}
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                  className={`w-full text-left rounded-lg border px-4 py-3 text-xs sm:text-sm transition-colors ${
                    answers[currentQ.id] === idx
                      ? 'border-violet-500 bg-violet-600/10 text-violet-700 dark:text-violet-300 font-semibold'
                      : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] text-slate-700 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-zinc-800">
              <button
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                Previous
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
                >
                  Next Question
                </button>
              ) : (
                <button
                  onClick={() => submitExam(activeTrack, questions, answers, secondsLeft)}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                >
                  Submit Exam
                </button>
              )}
            </div>
          </section>

          <aside className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-4">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Question Navigator
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = answers[q.id] !== undefined;
                const isFlagged = flagged[q.id];
                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 rounded-lg text-xs font-mono tabular-nums font-semibold border transition-colors ${
                      idx === currentIdx
                        ? 'border-violet-500 bg-violet-600 text-white'
                        : isFlagged
                          ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : answered
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-zinc-800 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => submitExam(activeTrack, questions, answers, secondsLeft)}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-emerald-700"
            >
              Finish &amp; Score ({Object.keys(answers).length}/{questions.length} Answered)
            </button>
          </aside>
        </div>
      ) : (
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {pct >= activeTrack.passingScorePercent ? 'Exam Passed' : 'Review Recommended'} ·{' '}
                <span className="font-mono tabular-nums">{score}/{questions.length} ({pct}%)</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Results saved to your exam history and study time logged automatically.
              </p>
            </div>
            <button
              onClick={() => startExam(activeTrack)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake New Shuffled Exam
            </button>
          </section>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const userAns = answers[q.id];
              const isRight = userAns === q.shuffledCorrectIndex;
              return (
                <section
                  key={q.id}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Question {idx + 1} · {q.domain}</span>
                    {isRight ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                        <XCircle className="h-3.5 w-3.5" />
                        Incorrect
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {q.question}
                  </h3>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">
                    Correct Answer: {q.shuffledOptions[q.shuffledCorrectIndex]}
                  </p>
                  {!isRight && userAns !== undefined && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      Your Answer: {q.shuffledOptions[userAns]}
                    </p>
                  )}
                  <p className="text-xs text-slate-600 dark:text-slate-400">{q.explanation}</p>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

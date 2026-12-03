import React, { useMemo, useState } from 'react';
import {
  Plus,
  RotateCw,
  CheckCircle2,
  HelpCircle,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  RefreshCw,
} from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import { useSkillPath } from '../context/SkillPathContext';
import { SubjectId } from '../types';

interface QuizQuestion {
  id: string;
  topic: 'Networking' | 'Linux' | 'Python' | 'Cybersecurity & Cloud';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface ShuffledQuizQuestion extends QuizQuestion {
  shuffledOptions: string[];
  shuffledCorrectIndex: number;
}

const QUIZ_ROUND_SIZE = 5;

const QUIZ_BANK: QuizQuestion[] = [
  // Networking (8)
  {
    id: 'q1',
    topic: 'Networking',
    question: 'Which OSI layer is responsible for logical IP addressing and packet routing?',
    options: ['Data Link Layer (Layer 2)', 'Network Layer (Layer 3)', 'Transport Layer (Layer 4)', 'Session Layer (Layer 5)'],
    correctIndex: 1,
    explanation: 'Layer 3 (Network) handles IPv4/IPv6 addressing and routing packets between networks.',
  },
  {
    id: 'q2',
    topic: 'Networking',
    question: 'Which protocol automatically assigns IPv4 addresses and default gateways to clients on a LAN?',
    options: ['ARP', 'DNS', 'DHCP', 'ICMP'],
    correctIndex: 2,
    explanation: 'DHCP (Dynamic Host Configuration Protocol) dynamically leases IP addresses, subnet masks, and gateways.',
  },
  {
    id: 'q3',
    topic: 'Networking',
    question: 'How many usable host IPv4 addresses are available in a /26 subnet?',
    options: ['30', '62', '64', '126'],
    correctIndex: 1,
    explanation: 'A /26 leaves 6 host bits (2^6 = 64 total addresses minus 2 reserved for network and broadcast = 62).',
  },
  {
    id: 'q11',
    topic: 'Networking',
    question: 'Which protocol resolves a known IPv4 address to its corresponding Layer 2 MAC address on a local network?',
    options: ['DNS', 'ARP', 'ICMP', 'SNMP'],
    correctIndex: 1,
    explanation: 'ARP (Address Resolution Protocol) maps a local IPv4 address to the destination hardware MAC address.',
  },
  {
    id: 'q12',
    topic: 'Networking',
    question: 'What is the standard default TCP port used by SSH for secure remote terminal access?',
    options: ['21', '22', '23', '443'],
    correctIndex: 1,
    explanation: 'SSH operates on TCP port 22 by default (whereas Telnet uses 23 and HTTPS uses 443).',
  },
  {
    id: 'q13',
    topic: 'Networking',
    question: 'What is the correct packet sequence of the TCP three-way handshake?',
    options: ['SYN -> SYN-ACK -> ACK', 'ACK -> SYN -> FIN', 'SYN -> ACK -> RST', 'HELLO -> SYN -> ACK'],
    correctIndex: 0,
    explanation: 'A TCP connection opens with SYN from client, SYN-ACK from server, and final ACK from client.',
  },
  {
    id: 'q14',
    topic: 'Networking',
    question: 'Which of the following IPv4 blocks is reserved for private (RFC 1918) networks?',
    options: ['172.32.0.0/16', '192.168.0.0/16', '11.0.0.0/8', '8.8.8.0/24'],
    correctIndex: 1,
    explanation: 'RFC 1918 reserves 10.0.0.0/8, 172.16.0.0/12 (172.16–172.31), and 192.168.0.0/16 for private use.',
  },
  {
    id: 'q15',
    topic: 'Networking',
    question: 'Which diagnostic tool reveals each Layer 3 router hop and round-trip latency along a path?',
    options: ['arp -a', 'traceroute', 'nslookup', 'ifconfig'],
    correctIndex: 1,
    explanation: 'traceroute (or tracert on Windows) increments TTL values to inspect every router hop toward a destination.',
  },

  // Linux (8)
  {
    id: 'q4',
    topic: 'Linux',
    question: 'Which command displays the last 20 lines of a log file and continues watching for new entries?',
    options: ['head -n 20 file.log', 'tail -n 20 -f file.log', 'cat -n file.log', 'nl -b a file.log'],
    correctIndex: 1,
    explanation: '`tail -f` follows a growing file in real time, and `-n 20` shows the final 20 lines.',
  },
  {
    id: 'q5',
    topic: 'Linux',
    question: 'What does `chmod 644 config.yml` grant?',
    options: [
      'Read/write for owner, read-only for group and others',
      'Full execute permissions for everyone',
      'Read/write for everyone',
      'Owner-only read/execute',
    ],
    correctIndex: 0,
    explanation: '6 = read+write (4+2), 4 = read-only.',
  },
  {
    id: 'q6',
    topic: 'Linux',
    question: 'Which special Bash variable holds the exit status of the most recently executed command?',
    options: ['$0', '$#', '$?', '$$'],
    correctIndex: 2,
    explanation: '`$?` stores the numeric exit code (0 indicates success).',
  },
  {
    id: 'q16',
    topic: 'Linux',
    question: 'Which command lists listening TCP/UDP sockets along with their numeric ports and owning processes?',
    options: ['ss -tulpn', 'df -h', 'uname -a', 'lsblk'],
    correctIndex: 0,
    explanation: '`ss -tulpn` inspects TCP (-t), UDP (-u), listening (-l), process (-p), and numeric (-n) sockets.',
  },
  {
    id: 'q17',
    topic: 'Linux',
    question: 'Which command recursively searches `/var/log` for the word "error" and prints matching line numbers?',
    options: ['find /var/log -name error', 'grep -rn "error" /var/log', 'wc -l /var/log/error', 'stat -c %n /var/log'],
    correctIndex: 1,
    explanation: '`grep -r` searches recursively and `-n` outputs the line numbers of every match.',
  },
  {
    id: 'q18',
    topic: 'Linux',
    question: 'In Bash, what is the difference between `>` and `>>` when redirecting output to a file?',
    options: [
      '`>` overwrites the file, whereas `>>` appends to the end',
      '`>` appends to the file, whereas `>>` deletes it',
      '`>` redirects stderr only, whereas `>>` redirects stdin',
      'They behave identically',
    ],
    correctIndex: 0,
    explanation: 'Single `>` truncates/overwrites the destination file; double `>>` appends output safely.',
  },
  {
    id: 'q19',
    topic: 'Linux',
    question: 'Where are hashed user passwords securely stored on modern Linux systems?',
    options: ['/etc/passwd', '/etc/shadow', '/etc/hosts', '/var/run/auth'],
    correctIndex: 1,
    explanation: '`/etc/passwd` is world-readable user metadata, while encrypted/hashed passwords live in root-readable `/etc/shadow`.',
  },
  {
    id: 'q20',
    topic: 'Linux',
    question: 'Which systemd command checks whether the `nginx` service is currently active or failed?',
    options: ['systemctl status nginx', 'service list nginx', 'initctl check nginx', 'journalctl --reboot nginx'],
    correctIndex: 0,
    explanation: '`systemctl status <unit>` shows runtime state, PID, and recent journal lines for the service.',
  },

  // Python (8)
  {
    id: 'q7',
    topic: 'Python',
    question: 'Which Python data structure is ordered, immutable, and defined with parentheses?',
    options: ['List', 'Dictionary', 'Set', 'Tuple'],
    correctIndex: 3,
    explanation: 'Tuples are immutable sequences, ideal for fixed pairs like (protocol, port).',
  },
  {
    id: 'q8',
    topic: 'Python',
    question: 'Which standard library module is commonly used in Python to test TCP socket connectivity?',
    options: ['socket', 'math', 'csv', 'random'],
    correctIndex: 0,
    explanation: 'The built-in `socket` module provides low-level networking interfaces in Python.',
  },
  {
    id: 'q21',
    topic: 'Python',
    question: 'How can you look up a dictionary key `port` in `config` with a fallback of `80` without raising `KeyError`?',
    options: ['config.get("port", 80)', 'config["port" or 80]', 'config.find("port", 80)', 'config.pop("port")'],
    correctIndex: 0,
    explanation: '`dict.get(key, default)` safely returns `default` when the key is missing.',
  },
  {
    id: 'q22',
    topic: 'Python',
    question: 'Which built-in command creates an isolated Python virtual environment inside a `.venv` folder?',
    options: ['python3 -m venv .venv', 'pip freeze .venv', 'python3 --isolate .venv', 'venv --create .venv'],
    correctIndex: 0,
    explanation: '`python3 -m venv <dir>` invokes the standard library `venv` module to isolate dependencies.',
  },
  {
    id: 'q23',
    topic: 'Python',
    question: 'Why should files be opened using `with open("data.txt", "r") as f:`?',
    options: [
      'It automatically closes the file even if an exception occurs',
      'It encrypts the file contents on disk',
      'It loads only binary files',
      'It skips permission checks',
    ],
    correctIndex: 0,
    explanation: 'The `with` statement acts as a context manager that guarantees cleanup (`f.close()`).',
  },
  {
    id: 'q24',
    topic: 'Python',
    question: 'Which function from Python’s `json` module parses a JSON string into a Python dictionary or list?',
    options: ['json.loads()', 'json.dumps()', 'json.stringify()', 'json.encode()'],
    correctIndex: 0,
    explanation: '`json.loads()` ("load string") deserializes a JSON string; `json.dumps()` serializes back to JSON.',
  },
  {
    id: 'q25',
    topic: 'Python',
    question: 'What does `[n * 2 for n in [1, 2, 3]]` evaluate to in Python?',
    options: ['[2, 4, 6]', '[1, 2, 3, 1, 2, 3]', '(2, 4, 6)', '{2, 4, 6}'],
    correctIndex: 0,
    explanation: 'This list comprehension builds a new list by doubling each integer element.',
  },
  {
    id: 'q26',
    topic: 'Python',
    question: 'Which keywords wrap risky code so runtime errors can be caught cleanly without crashing?',
    options: ['try / except', 'catch / throw', 'if / raise', 'guard / else'],
    correctIndex: 0,
    explanation: 'Python catches raised exceptions using `try:` followed by one or more `except` blocks.',
  },

  // Cybersecurity & Cloud (8)
  {
    id: 'q9',
    topic: 'Cybersecurity & Cloud',
    question: 'In the CIA triad, which principle ensures data cannot be altered undetected by unauthorized parties?',
    options: ['Confidentiality', 'Integrity', 'Availability', 'Authentication'],
    correctIndex: 1,
    explanation: 'Integrity protects accuracy and completeness of data, often verified with hashing or digital signatures.',
  },
  {
    id: 'q10',
    topic: 'Cybersecurity & Cloud',
    question: 'In AWS, which service manages users, groups, roles, and least-privilege access policies?',
    options: ['EC2', 'VPC', 'IAM', 'S3'],
    correctIndex: 2,
    explanation: 'AWS IAM (Identity and Access Management) controls authentication and fine-grained authorization.',
  },
  {
    id: 'q27',
    topic: 'Cybersecurity & Cloud',
    question: 'Which type of cryptography uses a mathematically linked public key and private key pair?',
    options: ['Symmetric encryption', 'Asymmetric encryption', 'Base64 encoding', 'CRC32 checksum'],
    correctIndex: 1,
    explanation: 'Asymmetric cryptography (e.g., RSA, ECDSA) uses separate public and private keys.',
  },
  {
    id: 'q28',
    topic: 'Cybersecurity & Cloud',
    question: 'What is the most effective primary defense against SQL Injection vulnerabilities?',
    options: [
      'Parameterized queries (prepared statements)',
      'Hiding database errors with CSS',
      'Using longer HTML form names',
      'Storing passwords in Base64',
    ],
    correctIndex: 0,
    explanation: 'Parameterized queries separate SQL structure from untrusted user data so input cannot alter query logic.',
  },
  {
    id: 'q29',
    topic: 'Cybersecurity & Cloud',
    question: 'What does the Principle of Least Privilege state?',
    options: [
      'Users and services should receive only the minimum permissions required for their task',
      'Every administrator should share a single root password',
      'All cloud buckets should allow public read access by default',
      'Firewalls should disable all logging',
    ],
    correctIndex: 0,
    explanation: 'Least privilege shrinks the blast radius if credentials or a service are compromised.',
  },
  {
    id: 'q30',
    topic: 'Cybersecurity & Cloud',
    question: 'In cloud networking, what acts as a stateful virtual firewall attached to compute instances (e.g., EC2)?',
    options: ['Security Group', 'Object Bucket', 'DNS Zone', 'AMI Snapshot'],
    correctIndex: 0,
    explanation: 'Security Groups filter inbound and outbound traffic statefully at the instance/ENI level.',
  },
  {
    id: 'q31',
    topic: 'Cybersecurity & Cloud',
    question: 'Which cloud storage model is designed for storing unstructured files like backups and logs via HTTP APIs (e.g., AWS S3)?',
    options: ['Object Storage', 'CPU L1 Cache', 'Swap Partition', 'ARP Table'],
    correctIndex: 0,
    explanation: 'Object storage (such as Amazon S3 or GCS) stores objects with metadata and scales massively over HTTP.',
  },
  {
    id: 'q32',
    topic: 'Cybersecurity & Cloud',
    question: 'Why does Multi-Factor Authentication (MFA) significantly harden account security?',
    options: [
      'It requires two or more independent verification factors (such as a password plus an authenticator code)',
      'It removes the need for HTTPS encryption',
      'It automatically backs up your hard drive',
      'It turns off session expiration',
    ],
    correctIndex: 0,
    explanation: 'Even if a password leaks, an attacker still lacks the second independent possession or biometric factor.',
  },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleQuestionOptions(q: QuizQuestion): ShuffledQuizQuestion {
  const tagged = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const mixed = shuffleArray(tagged);
  return {
    ...q,
    shuffledOptions: mixed.map((o) => o.text),
    shuffledCorrectIndex: mixed.findIndex((o) => o.isCorrect),
  };
}

function buildQuizRound(
  topic: 'All' | QuizQuestion['topic'],
  previouslySeenIds: string[],
  lastRoundIds: string[] = []
): { round: ShuffledQuizQuestion[]; nextSeenIds: string[] } {
  const pool = QUIZ_BANK.filter((q) => topic === 'All' || q.topic === topic);
  const targetCount = Math.min(QUIZ_ROUND_SIZE, pool.length);

  const unseen = shuffleArray(pool.filter((q) => !previouslySeenIds.includes(q.id)));
  let chosen: QuizQuestion[] = [];
  let updatedSeen = [...previouslySeenIds];

  if (unseen.length >= targetCount) {
    chosen = unseen.slice(0, targetCount);
    updatedSeen = [...previouslySeenIds, ...chosen.map((q) => q.id)];
  } else {
    // Take remaining unseen questions first, then top up avoiding the immediate previous round
    const remainingNeeded = targetCount - unseen.length;
    const unseenIds = new Set(unseen.map((q) => q.id));
    const lastSet = new Set(lastRoundIds);
    const nonRecent = shuffleArray(
      pool.filter((q) => !unseenIds.has(q.id) && !lastSet.has(q.id))
    );
    const fallbackRecent = shuffleArray(
      pool.filter((q) => !unseenIds.has(q.id) && lastSet.has(q.id))
    );
    const others = [...nonRecent, ...fallbackRecent];
    chosen = [...unseen, ...others.slice(0, remainingNeeded)];
    updatedSeen = chosen.map((q) => q.id);
  }

  return {
    round: chosen.map(shuffleQuestionOptions),
    nextSeenIds: updatedSeen,
  };
}

export const FlashcardsPage: React.FC = () => {
  const { state, addFlashcard, reviewFlashcardSrs, deleteFlashcard } = useSkillPath();

  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [srsFilter, setSrsFilter] = useState<'all' | 'due' | 'mastered'>('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffledCardOrder, setShuffledCardOrder] = useState<string[] | null>(null);

  // Add card modal
  const [modalOpen, setModalOpen] = useState(false);
  const [newSubject, setNewSubject] = useState<SubjectId>('networking');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  // Quiz state (tracks seen IDs so Retry/Reset serves brand-new questions & shuffled options)
  const [quizTopic, setQuizTopic] = useState<'All' | QuizQuestion['topic']>('All');
  const [initialRound] = useState(() => buildQuizRound('All', []));
  const [activeQuestions, setActiveQuestions] = useState<ShuffledQuizQuestion[]>(initialRound.round);
  const [seenQuestionIds, setSeenQuestionIds] = useState<string[]>(initialRound.nextSeenIds);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  const isCardDue = (cardId: string) => {
    const srs = state.flashcardSrs[cardId];
    if (!srs) return true;
    return srs.nextReviewDate <= todayIso;
  };

  const dueCount = state.flashcards.filter((c) => isCardDue(c.id)).length;

  const deck = useMemo(() => {
    const filtered = state.flashcards.filter((c) => {
      if (subjectFilter !== 'all' && c.subject !== subjectFilter) return false;
      if (srsFilter === 'due') return isCardDue(c.id);
      if (srsFilter === 'mastered') return c.mastered;
      return true;
    });
    if (!shuffledCardOrder) return filtered;
    const orderMap = new Map(shuffledCardOrder.map((id, idx) => [id, idx]));
    return [...filtered].sort((a, b) => {
      const idxA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const idxB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      return idxA - idxB;
    });
  }, [state.flashcards, state.flashcardSrs, subjectFilter, srsFilter, shuffledCardOrder, todayIso]);

  const safeIdx = deck.length === 0 ? 0 : Math.min(cardIndex, deck.length - 1);
  const currentCard = deck[safeIdx] ?? null;

  const masteredCount = state.flashcards.filter((c) => c.mastered).length;

  const handleShuffleDeck = () => {
    const filteredIds = state.flashcards
      .filter((c) => subjectFilter === 'all' || c.subject === subjectFilter)
      .map((c) => c.id);
    if (filteredIds.length <= 1) return;
    let nextOrder = shuffleArray(filteredIds);
    // Guarantee the first card changes when possible on reset/shuffle
    if (currentCard && nextOrder[0] === currentCard.id) {
      nextOrder = [...nextOrder.slice(1), nextOrder[0]];
    }
    setShuffledCardOrder(nextOrder);
    setCardIndex(0);
    setFlipped(false);
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    addFlashcard({
      subject: newSubject,
      front: newFront.trim(),
      back: newBack.trim(),
    });
    setNewFront('');
    setNewBack('');
    setModalOpen(false);
  };

  const handleSrsRate = (quality: 'again' | 'hard' | 'good' | 'easy') => {
    if (!currentCard) return;
    reviewFlashcardSrs(currentCard.id, quality);
    setFlipped(false);
    if (deck.length > 1) {
      setCardIndex((safeIdx + 1) % deck.length);
    }
  };

  const startNewQuizRound = (topicOverride?: 'All' | QuizQuestion['topic']) => {
    const targetTopic = topicOverride ?? quizTopic;
    const seenForTopic = topicOverride ? [] : seenQuestionIds;
    const lastIds = topicOverride ? [] : activeQuestions.map((q) => q.id);
    const { round, nextSeenIds } = buildQuizRound(targetTopic, seenForTopic, lastIds);
    setActiveQuestions(round);
    setSeenQuestionIds(nextSeenIds);
    setSelectedAnswers({});
    setQuizSubmitted(false);
  };

  const quizScore = activeQuestions.filter(
    (q) => selectedAnswers[q.id] === q.shuffledCorrectIndex
  ).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Revision Flashcards &amp; Mini-Quizzes
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Ideal for your 5-minute daily revision routine across Networking, Linux, Python, Cybersecurity, and Cloud.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#11131A]">
              <button
                onClick={() => setMode('flashcards')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  mode === 'flashcards'
                    ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Flashcards ({state.flashcards.length})
              </button>
              <button
                onClick={() => setMode('quiz')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  mode === 'quiz'
                    ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Mini-Quizzes ({QUIZ_BANK.length})
              </button>
            </div>
          </div>
        </div>
      </section>

      {mode === 'flashcards' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-zinc-900">
              {(['all', 'networking', 'linux', 'python', 'cybersecurity', 'cloud'] as const).map(
                (subj) => (
                  <button
                    key={subj}
                    onClick={() => {
                      setSubjectFilter(subj);
                      setShuffledCardOrder(null);
                      setCardIndex(0);
                      setFlipped(false);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      subjectFilter === subj
                        ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {subj === 'all' ? 'All Subjects' : SUBJECT_META[subj].shortLabel}
                  </button>
                )
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-zinc-900">
                {(
                  [
                    { id: 'all', label: `All (${state.flashcards.length})` },
                    { id: 'due', label: `Due Today (${dueCount})` },
                    { id: 'mastered', label: `Mastered (${masteredCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setSrsFilter(f.id);
                      setCardIndex(0);
                      setFlipped(false);
                    }}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      srsFilter === f.id
                        ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                onClick={handleShuffleDeck}
                disabled={deck.length <= 1}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Shuffle &amp; Reset
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-violet-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Flashcard
              </button>
            </div>
          </div>

          {!currentCard ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {srsFilter === 'due'
                ? 'All scheduled flashcards for today are complete!'
                : 'No flashcards in this view yet. Add one or create from My Notes.'}
            </div>
          ) : (
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 sm:p-8 min-h-[260px] flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className={`font-medium ${SUBJECT_META[currentCard.subject].accentClass}`}>
                    {SUBJECT_META[currentCard.subject].label} · Card {safeIdx + 1} of {deck.length}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono tabular-nums">
                      Reviews: {currentCard.reviewCount} ·{' '}
                      {state.flashcardSrs[currentCard.id]
                        ? `Next: ${state.flashcardSrs[currentCard.id].nextReviewDate}`
                        : 'Due Now'}
                    </span>
                    <button
                      onClick={() => deleteFlashcard(currentCard.id)}
                      aria-label="Delete flashcard"
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="my-6">
                  <span className="text-[11px] font-medium text-slate-400">
                    {flipped ? 'Answer' : 'Prompt'}
                  </span>
                  <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-white whitespace-pre-line leading-relaxed">
                    {flipped ? currentCard.back : currentCard.front}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-zinc-800">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setFlipped(false);
                        setCardIndex((safeIdx - 1 + deck.length) % deck.length);
                      }}
                      className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      aria-label="Previous card"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        setFlipped(false);
                        setCardIndex((safeIdx + 1) % deck.length);
                      }}
                      className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800"
                      aria-label="Next card"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {!flipped ? (
                    <button
                      onClick={() => setFlipped(true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
                    >
                      <RotateCw className="h-4 w-4" />
                      Reveal Answer
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => handleSrsRate('again')}
                        className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                      >
                        Again (Today)
                      </button>
                      <button
                        onClick={() => handleSrsRate('hard')}
                        className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                      >
                        Hard
                      </button>
                      <button
                        onClick={() => handleSrsRate('good')}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        Good
                      </button>
                      <button
                        onClick={() => handleSrsRate('easy')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Easy
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Mini-Quiz Mode */
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-zinc-900">
              {(['All', 'Networking', 'Linux', 'Python', 'Cybersecurity & Cloud'] as const).map(
                (t) => (
                  <button
                    key={t}
                    onClick={() => {
                      setQuizTopic(t);
                      startNewQuizRound(t);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      quizTopic === t
                        ? 'bg-white dark:bg-[#161922] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-3">
              {quizSubmitted && (
                <span className="text-sm font-mono tabular-nums font-bold text-violet-600 dark:text-violet-400">
                  Score: {quizScore} / {activeQuestions.length}
                </span>
              )}
              <button
                onClick={() => startNewQuizRound()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {quizSubmitted ? 'Retry with New Questions' : 'New Questions (Reset)'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {activeQuestions.map((q, idx) => {
              const chosen = selectedAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-5 space-y-3"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Question {idx + 1} · {q.topic}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {q.question}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.shuffledOptions.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isCorrect = q.shuffledCorrectIndex === oIdx;
                      let btnStyle =
                        'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#11131A] text-slate-700 dark:text-slate-300';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
                        } else if (isChosen) {
                          btnStyle =
                            'border-red-500 bg-red-500/10 text-red-600 dark:text-red-400';
                        }
                      } else if (isChosen) {
                        btnStyle =
                          'border-violet-500 bg-violet-600/10 text-violet-700 dark:text-violet-300 font-medium';
                      }

                      return (
                        <button
                          key={opt}
                          disabled={quizSubmitted}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`text-left rounded-lg border px-3.5 py-2.5 text-xs transition-colors ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3">
            {quizSubmitted ? (
              <button
                onClick={() => startNewQuizRound()}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
              >
                <RefreshCw className="h-4 w-4" />
                Next New Quiz Set
              </button>
            ) : (
              <button
                onClick={() => setQuizSubmitted(true)}
                className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
              >
                Check Answers
              </button>
            )}
          </div>
        </div>
      )}

      {/* Add Flashcard Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#161922] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Add Flashcard
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddCard} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Subject
                </label>
                <select
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value as SubjectId)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="networking">Networking</option>
                  <option value="linux">Linux</option>
                  <option value="python">Python</option>
                  <option value="cybersecurity">Cybersecurity</option>
                  <option value="cloud">Cloud</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Question / Prompt *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newFront}
                  onChange={(e) => setNewFront(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Answer *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newBack}
                  onChange={(e) => setNewBack(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#11131A] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700"
                >
                  Save Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

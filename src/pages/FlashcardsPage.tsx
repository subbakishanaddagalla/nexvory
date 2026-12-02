import React, { useState } from 'react';
import {
  Plus,
  RotateCw,
  CheckCircle2,
  HelpCircle,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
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

const QUIZ_BANK: QuizQuestion[] = [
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
];

export const FlashcardsPage: React.FC = () => {
  const { state, addFlashcard, reviewFlashcard, deleteFlashcard } = useSkillPath();

  const [mode, setMode] = useState<'flashcards' | 'quiz'>('flashcards');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Add card modal
  const [modalOpen, setModalOpen] = useState(false);
  const [newSubject, setNewSubject] = useState<SubjectId>('networking');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  // Quiz state
  const [quizTopic, setQuizTopic] = useState<'All' | QuizQuestion['topic']>('All');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const deck = state.flashcards.filter(
    (c) => subjectFilter === 'all' || c.subject === subjectFilter
  );
  const safeIdx = deck.length === 0 ? 0 : Math.min(cardIndex, deck.length - 1);
  const currentCard = deck[safeIdx] ?? null;

  const masteredCount = state.flashcards.filter((c) => c.mastered).length;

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

  const handleRate = (mastered: boolean) => {
    if (!currentCard) return;
    reviewFlashcard(currentCard.id, mastered);
    setFlipped(false);
    if (deck.length > 1) {
      setCardIndex((safeIdx + 1) % deck.length);
    }
  };

  const activeQuestions = QUIZ_BANK.filter(
    (q) => quizTopic === 'All' || q.topic === quizTopic
  );
  const quizScore = activeQuestions.filter(
    (q) => selectedAnswers[q.id] === q.correctIndex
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
                Mini-Quizzes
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

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Mastered: {masteredCount} / {state.flashcards.length}
              </span>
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
              No flashcards in this subject yet. Add one to start reviewing.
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
                      {currentCard.mastered ? 'Mastered' : 'Learning'}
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
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleRate(false)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        Review Again
                      </button>
                      <button
                        onClick={() => handleRate(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Got It (Mastered)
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
                      setSelectedAnswers({});
                      setQuizSubmitted(false);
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

            {quizSubmitted && (
              <div className="flex items-center gap-3">
                <span className="text-sm font-mono tabular-nums font-bold text-violet-600 dark:text-violet-400">
                  Score: {quizScore} / {activeQuestions.length}
                </span>
                <button
                  onClick={() => {
                    setSelectedAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Retry Quiz
                </button>
              </div>
            )}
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
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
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

          {!quizSubmitted && (
            <div className="flex justify-end">
              <button
                onClick={() => setQuizSubmitted(true)}
                className="rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-700"
              >
                Check Answers
              </button>
            </div>
          )}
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
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium"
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

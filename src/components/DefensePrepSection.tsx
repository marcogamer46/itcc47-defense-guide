import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  Shuffle,
  XCircle,
} from 'lucide-react';
import {
  DEFENSE_QA,
  DefenseQA,
  HOTS_QUESTIONS,
  HotsQuestion,
  QUIZ_QUESTIONS,
  WEAK_SPOTS,
} from '../data/defensePrep';

type CategoryFilter = 'All' | DefenseQA['category'];
type HotsFilter = 'All' | HotsQuestion['level'];

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Architecture',
  'Trees & Generators',
  'Dijkstra & Patrols',
  'Edge Cases & Trade-offs',
];

const HOTS_LEVELS: HotsFilter[] = ['All', 'Analyze', 'Evaluate', 'Create'];

export const DefensePrepSection: React.FC = () => {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [query, setQuery] = useState<string>('');
  const [openQaIds, setOpenQaIds] = useState<Record<string, boolean>>({ 'qa-1': true, 'qa-6': true });

  // Weak spots & HOTS state
  const [hotsFilter, setHotsFilter] = useState<HotsFilter>('All');
  const [openHotsIds, setOpenHotsIds] = useState<Record<string, boolean>>({ 'hots-1': true });
  const [highlightedHotsId, setHighlightedHotsId] = useState<string | null>(null);

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizIndex, setQuizIndex] = useState<number>(0);

  const filteredQa = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEFENSE_QA.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.shortAnswer.toLowerCase().includes(q) ||
        item.technicalProof.toLowerCase().includes(q) ||
        item.fileRef.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const filteredHots = useMemo(() => {
    if (hotsFilter === 'All') return HOTS_QUESTIONS;
    return HOTS_QUESTIONS.filter((h) => h.level === hotsFilter);
  }, [hotsFilter]);

  const toggleQa = (id: string) => {
    setOpenQaIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleHots = (id: string) => {
    setOpenHotsIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const askRandomHots = () => {
    if (filteredHots.length === 0) return;
    const pool = filteredHots;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setHighlightedHotsId(pick.id);
    setOpenHotsIds((prev) => ({ ...prev, [pick.id]: true }));
    const el = document.getElementById(pick.id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const currentQuestion = QUIZ_QUESTIONS[quizIndex];
  const selectedOption = answers[currentQuestion.id];
  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter((q) => answers[q.id] === q.correctIndex).length;

  return (
    <section id="defense" className="space-y-12">
      {/* Part A: Honest Weak Spots Tested Before Defense */}
      <div className="space-y-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-red)] font-semibold">
              Tested Code Audit
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--gb-fg0)] mt-1">
              6 Honest Weak Spots to Know Before Defense
            </h2>
          </div>
          <p className="text-sm text-[var(--gb-fg-muted)] max-w-md">
            Panelists love probing edge cases. Knowing where your own code trades off optimality or validation speed shows true mastery.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WEAK_SPOTS.map((ws) => (
            <div key={ws.id} className="gb-card rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="flex items-center gap-1.5 font-bold" style={{ color: ws.severity === 'High' ? 'var(--gb-red)' : 'var(--gb-yellow)' }}>
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {ws.severity} Priority
                </span>
                <span className="text-[var(--gb-fg-muted)]">Defense Caveat</span>
              </div>
              <h3 className="text-base font-bold text-[var(--gb-fg0)]">{ws.title}</h3>
              <p className="text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed">{ws.finding}</p>
              <div className="pt-2 border-t border-[var(--gb-bg2)] text-xs sm:text-sm text-[var(--gb-green)] leading-relaxed">
                <strong>How to defend / fix:</strong> {ws.howToAnswerOrFix}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Part B: Panelist Q&A Bank */}
      <div className="space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-green)] font-semibold">
              Panelist Q&amp;A Handbook
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--gb-fg0)] mt-1">
              Core Questions &amp; Exact Technical Proofs
            </h2>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[var(--gb-fg-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topic, patrol, Dijkstra..."
              className="w-full pl-9 pr-3 py-2 rounded-md text-xs sm:text-sm bg-[var(--gb-bg0-h)] border border-[var(--gb-bg2)] text-[var(--gb-fg0)] placeholder:text-[var(--gb-fg-muted)] focus:outline-none focus:border-[var(--gb-orange)]"
            />
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded text-xs font-mono cursor-pointer border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-orange)] font-semibold'
                    : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Q&A Accordion Cards */}
        <div className="space-y-3">
          {filteredQa.map((item) => {
            const isOpen = !!openQaIds[item.id];
            return (
              <div key={item.id} className="gb-card rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleQa(item.id)}
                  className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-[var(--gb-bg1)]/40 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[var(--gb-fg-muted)]">
                      <span className="text-[var(--gb-aqua)] font-semibold">{item.category}</span>
                      <span>·</span>
                      <span>{item.fileRef}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-[var(--gb-fg0)]">{item.question}</h3>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-[var(--gb-orange)] shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[var(--gb-fg-muted)] shrink-0 mt-1" />
                  )}
                </button>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[var(--gb-bg2)] space-y-3 bg-[var(--gb-bg0-h)]">
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-green)] font-semibold mb-1">
                        15-Second Spoken Answer
                      </div>
                      <p className="text-sm text-[var(--gb-fg0)] font-medium leading-relaxed">
                        {item.shortAnswer}
                      </p>
                    </div>
                    <div>
                      <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-blue)] font-semibold mb-1">
                        Technical Proof &amp; Code Reference
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed">
                        {item.technicalProof}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {filteredQa.length === 0 && (
            <div className="gb-card rounded-lg p-6 text-center text-sm text-[var(--gb-fg-muted)]">
              No defense questions matched &ldquo;{query}&rdquo;. Clear the search box or switch categories.
            </div>
          )}
        </div>
      </div>

      {/* Part C: 19 HOTS Defense Questions */}
      <div className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--gb-bg2)] pb-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-purple)] font-semibold">
              Higher-Order Thinking (HOTS) Bank
            </p>
            <h3 className="text-xl font-bold text-[var(--gb-fg0)] mt-0.5">
              19 Hard Panelist Questions ({HOTS_QUESTIONS.length} Total)
            </h3>
          </div>

          <button
            type="button"
            onClick={askRandomHots}
            className="px-3.5 py-2 rounded font-mono text-xs font-bold bg-[var(--gb-purple)] text-[#1d2021] hover:opacity-90 cursor-pointer flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Ask Me a Random Question</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {HOTS_LEVELS.map((lvl) => {
            const active = hotsFilter === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setHotsFilter(lvl)}
                className={`px-3 py-1.5 rounded text-xs font-mono cursor-pointer border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--gb-bg1)] border-[var(--gb-purple)] text-[var(--gb-purple)] font-semibold'
                    : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
                }`}
              >
                {lvl}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {filteredHots.map((h) => {
            const isOpen = !!openHotsIds[h.id];
            const isPicked = highlightedHotsId === h.id;
            return (
              <div
                key={h.id}
                id={h.id}
                className={`gb-card-hard rounded-md overflow-hidden transition-colors ${
                  isPicked ? 'ring-2 ring-[var(--gb-purple)]' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleHots(h.id)}
                  className="w-full text-left p-4 flex items-start justify-between gap-3 cursor-pointer hover:bg-[var(--gb-bg1)]/40"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-mono text-[var(--gb-purple)] font-semibold">
                      {h.level}
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[var(--gb-fg0)]">
                      {h.question}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[var(--gb-purple)] shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[var(--gb-fg-muted)] shrink-0 mt-1" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-[var(--gb-bg2)] text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed bg-[var(--gb-bg0-s)]">
                    {h.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Part D: Interactive Defense Readiness Quiz */}
      <div id="quiz" className="gb-card rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--gb-bg2)] pb-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-orange)] font-semibold">
              Teammate Self-Check
            </p>
            <h3 className="text-xl font-bold text-[var(--gb-fg0)] mt-0.5">
              Defense Readiness Quiz ({QUIZ_QUESTIONS.length} Questions)
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-[var(--gb-fg-muted)]">
              Score:{' '}
              <strong className="text-[var(--gb-green)]">
                {correctCount}/{QUIZ_QUESTIONS.length}
              </strong>{' '}
              ({answeredCount} answered)
            </span>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setQuizIndex(0);
              }}
              className="px-2.5 py-1.5 rounded border border-[var(--gb-bg2)] bg-[var(--gb-bg0-h)] text-[var(--gb-fg)] flex items-center gap-1.5 cursor-pointer hover:border-[var(--gb-orange)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Quiz</span>
            </button>
          </div>
        </div>

        {/* Question Navigator Dots */}
        <div className="flex flex-wrap gap-1.5">
          {QUIZ_QUESTIONS.map((q, idx) => {
            const ans = answers[q.id];
            const isCurrent = idx === quizIndex;
            const isCorrect = ans === q.correctIndex;
            const isWrong = ans !== undefined && ans !== q.correctIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setQuizIndex(idx)}
                className={`w-9 h-8 rounded font-mono text-xs font-bold cursor-pointer border transition-colors ${
                  isCurrent ? 'ring-2 ring-[var(--gb-orange)]' : ''
                }`}
                style={{
                  backgroundColor: isCorrect
                    ? 'var(--gb-green)'
                    : isWrong
                    ? 'var(--gb-red)'
                    : isCurrent
                    ? 'var(--gb-bg1)'
                    : 'var(--gb-bg0-h)',
                  borderColor: 'var(--gb-bg2)',
                  color: isCorrect ? '#1d2021' : isWrong ? '#fbf1c7' : 'var(--gb-fg0)',
                }}
              >
                Q{idx + 1}
              </button>
            );
          })}
        </div>

        {/* Active Question */}
        <div className="gb-card-hard rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--gb-fg-muted)]">
            <span>
              QUESTION {quizIndex + 1} OF {QUIZ_QUESTIONS.length}
            </span>
            <span className="text-[var(--gb-purple)]">{currentQuestion.sourceHint}</span>
          </div>

          <h4 className="text-base sm:text-lg font-bold text-[var(--gb-fg0)] leading-snug">
            {currentQuestion.question}
          </h4>

          <div className="space-y-2">
            {currentQuestion.options.map((opt, optIdx) => {
              const isPicked = selectedOption === optIdx;
              const isAnswer = optIdx === currentQuestion.correctIndex;
              const revealed = selectedOption !== undefined;

              let borderColor = 'var(--gb-bg2)';
              let bgColor = 'var(--gb-bg0-s)';

              if (revealed) {
                if (isAnswer) {
                  borderColor = 'var(--gb-green)';
                  bgColor = 'var(--gb-bg1)';
                } else if (isPicked) {
                  borderColor = 'var(--gb-red)';
                  bgColor = 'var(--gb-bg1)';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.id]: optIdx,
                    }))
                  }
                  className="w-full text-left p-3.5 rounded-md border text-sm transition-colors cursor-pointer flex items-start justify-between gap-3"
                  style={{
                    borderColor,
                    backgroundColor: bgColor,
                  }}
                >
                  <div className="flex gap-3">
                    <span className="font-mono font-bold text-[var(--gb-orange)] shrink-0">
                      {String.fromCharCode(65 + optIdx)}.
                    </span>
                    <span className="text-[var(--gb-fg0)]">{opt}</span>
                  </div>
                  {revealed && isAnswer && (
                    <CheckCircle2 className="w-4 h-4 text-[var(--gb-green)] shrink-0 mt-0.5" />
                  )}
                  {revealed && isPicked && !isAnswer && (
                    <XCircle className="w-4 h-4 text-[var(--gb-red)] shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== undefined && (
            <div className="p-4 rounded bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] space-y-1.5">
              <div
                className="text-xs font-mono font-bold uppercase"
                style={{
                  color:
                    selectedOption === currentQuestion.correctIndex
                      ? 'var(--gb-green)'
                      : 'var(--gb-red)',
                }}
              >
                {selectedOption === currentQuestion.correctIndex
                  ? 'Correct — Ready to explain this to panelists'
                  : 'Not quite — Review the exact mechanism below'}
              </div>
              <p className="text-sm text-[var(--gb-fg)] leading-relaxed">
                {currentQuestion.explanation}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={quizIndex === 0}
              onClick={() => setQuizIndex((i) => Math.max(0, i - 1))}
              className="px-3.5 py-2 rounded font-mono text-xs font-semibold border border-[var(--gb-bg2)] bg-[var(--gb-bg0-s)] text-[var(--gb-fg)] disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={quizIndex === QUIZ_QUESTIONS.length - 1}
              onClick={() => setQuizIndex((i) => Math.min(QUIZ_QUESTIONS.length - 1, i + 1))}
              className="px-3.5 py-2 rounded font-mono text-xs font-semibold bg-[var(--gb-orange)] text-[#1d2021] disabled:opacity-40 cursor-pointer"
            >
              Next Question
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

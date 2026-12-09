import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Code2 } from 'lucide-react';
import { STUDENT_FILES } from '../data/studentFiles';

interface Token {
  text: string;
  colorVar?: string;
  italic?: boolean;
}

const PYTHON_KEYWORDS = new Set([
  'import',
  'from',
  'class',
  'def',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'continue',
  'break',
  'and',
  'or',
  'not',
  'is',
  'None',
  'True',
  'False',
  'as',
]);

const PYTHON_BUILTINS = new Set([
  'self',
  'str',
  'int',
  'bool',
  'sum',
  'min',
  'max',
  'len',
  'range',
  'abs',
  'any',
  'set',
  'tuple',
  'frozenset',
  'float',
  'property',
  'staticmethod',
]);

function tokenizePythonLine(line: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < line.length) {
    // Triple-quoted docstring or comments
    if (line[i] === '#') {
      tokens.push({ text: line.slice(i), colorVar: 'var(--gb-gray)', italic: true });
      break;
    }

    if (line.slice(i, i + 3) === '"""') {
      const end = line.indexOf('"""', i + 3);
      if (end !== -1) {
        tokens.push({ text: line.slice(i, end + 3), colorVar: 'var(--gb-green)', italic: true });
        i = end + 3;
        continue;
      } else {
        tokens.push({ text: line.slice(i), colorVar: 'var(--gb-green)', italic: true });
        break;
      }
    }

    if (line[i] === '"' || line[i] === "'") {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length && line[j] !== quote) {
        if (line[j] === '\\' && j + 1 < line.length) j += 2;
        else j += 1;
      }
      const slice = line.slice(i, Math.min(j + 1, line.length));
      tokens.push({ text: slice, colorVar: 'var(--gb-green)' });
      i = j + 1;
      continue;
    }

    if (line[i] === 'f' && (line[i + 1] === '"' || line[i + 1] === "'")) {
      const quote = line[i + 1];
      let j = i + 2;
      while (j < line.length && line[j] !== quote) {
        if (line[j] === '\\' && j + 1 < line.length) j += 2;
        else j += 1;
      }
      tokens.push({ text: line.slice(i, Math.min(j + 1, line.length)), colorVar: 'var(--gb-green)' });
      i = j + 1;
      continue;
    }

    if (/[0-9]/.test(line[i]) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      let j = i;
      while (j < line.length && /[0-9.]/.test(line[j])) j++;
      tokens.push({ text: line.slice(i, j), colorVar: 'var(--gb-purple)' });
      i = j;
      continue;
    }

    if (/[A-Za-z_@]/.test(line[i])) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (word.startsWith('@')) {
        tokens.push({ text: word, colorVar: 'var(--gb-aqua)' });
      } else if (PYTHON_KEYWORDS.has(word)) {
        tokens.push({ text: word, colorVar: 'var(--gb-red)' });
      } else if (PYTHON_BUILTINS.has(word)) {
        tokens.push({ text: word, colorVar: 'var(--gb-orange)' });
      } else if (/^[A-Z]/.test(word)) {
        tokens.push({ text: word, colorVar: 'var(--gb-yellow)' });
      } else if (line[j] === '(') {
        tokens.push({ text: word, colorVar: 'var(--gb-blue)' });
      } else {
        tokens.push({ text: word });
      }
      i = j;
      continue;
    }

    // Punctuation or whitespace
    let j = i + 1;
    while (j < line.length && !/[A-Za-z0-9_@"'#]/.test(line[j])) {
      j++;
    }
    tokens.push({ text: line.slice(i, j) });
    i = j;
  }

  return tokens;
}

export const CodeWalkthrough: React.FC = () => {
  const [selectedFileId, setSelectedFileId] = useState<string>('controller');
  const [selectedAnnotationIndex, setSelectedAnnotationIndex] = useState<number>(0);

  useEffect(() => {
    const onOpenFile = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail && STUDENT_FILES.some((f) => f.id === custom.detail)) {
        setSelectedFileId(custom.detail);
        setSelectedAnnotationIndex(0);
      }
    };
    window.addEventListener('open-student-file', onOpenFile);
    return () => window.removeEventListener('open-student-file', onOpenFile);
  }, []);

  const fileDoc = useMemo(
    () => STUDENT_FILES.find((f) => f.id === selectedFileId) ?? STUDENT_FILES[0],
    [selectedFileId]
  );

  const lines = useMemo(() => fileDoc.code.split('\n'), [fileDoc]);
  const safeAnnIndex = Math.min(selectedAnnotationIndex, fileDoc.annotations.length - 1);
  const activeAnn = fileDoc.annotations[safeAnnIndex];

  const handleSelectFile = (id: string) => {
    setSelectedFileId(id);
    setSelectedAnnotationIndex(0);
  };

  return (
    <section id="code" className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-yellow)] font-semibold">
            Interactive Source Inspector
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--gb-fg0)] mt-1">
            Line-by-Line Walkthrough of <span className="font-mono text-[var(--gb-orange)]">src/student/</span>
          </h2>
        </div>
        <div className="text-xs font-mono text-[var(--gb-fg-muted)]">
          Click any highlighted block or step through annotations on the right.
        </div>
      </div>

      {/* File Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--gb-bg2)] pb-3">
        {STUDENT_FILES.map((file) => {
          const active = file.id === fileDoc.id;
          const shortName = file.filename.replace('src/student/', '');
          return (
            <button
              key={file.id}
              type="button"
              onClick={() => handleSelectFile(file.id)}
              className={`px-3 py-2 rounded-md text-xs font-mono transition-colors cursor-pointer whitespace-nowrap flex items-center gap-2 border ${
                active
                  ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)] text-[var(--gb-fg0)] font-semibold'
                  : 'bg-[var(--gb-bg0-h)] border-[var(--gb-bg2)] text-[var(--gb-fg-muted)] hover:text-[var(--gb-fg0)]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-[var(--gb-aqua)] shrink-0" />
              <span>{shortName}</span>
            </button>
          );
        })}
      </div>

      {/* File Summary Strip (No Pills) */}
      <div className="gb-card rounded-lg p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[var(--gb-fg-muted)]">
            <span className="text-[var(--gb-aqua)] font-semibold">{fileDoc.filename}</span>
            <span>·</span>
            <span>{fileDoc.role}</span>
            <span>·</span>
            <span className="text-[var(--gb-yellow)]">{fileDoc.complexity}</span>
          </div>
          <p className="text-sm text-[var(--gb-fg)]">{fileDoc.summary}</p>
        </div>
        <div className="text-xs font-mono text-[var(--gb-fg-muted)] lg:text-right shrink-0 max-w-sm">
          Contract: {fileDoc.contractNote}
        </div>
      </div>

      {/* Split Viewer: Gruvbox Code Left + Explanation Deck Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Code Panel */}
        <div
          className="lg:col-span-7 rounded-lg border overflow-hidden"
          style={{
            backgroundColor: 'var(--gb-code-bg)',
            borderColor: 'var(--gb-code-border)',
          }}
        >
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--gb-bg2)] bg-[var(--gb-bg1)] text-xs font-mono">
            <span className="text-[var(--gb-fg0)] font-semibold">{fileDoc.filename}</span>
            <span className="text-[var(--gb-fg-muted)]">{lines.length} lines · Python 3</span>
          </div>

          <div className="overflow-x-auto max-h-[560px] overflow-y-auto py-3">
            <table className="w-full border-collapse text-xs sm:text-[13px] font-mono leading-6">
              <tbody>
                {lines.map((line, idx) => {
                  const lineNum = idx + 1;
                  const matchingAnnIdx = fileDoc.annotations.findIndex(
                    (a) => lineNum >= a.startLine && lineNum <= a.endLine
                  );
                  const isHighlighted =
                    activeAnn && lineNum >= activeAnn.startLine && lineNum <= activeAnn.endLine;
                  const tokens = tokenizePythonLine(line);

                  return (
                    <tr
                      key={lineNum}
                      onClick={() => {
                        if (matchingAnnIdx !== -1) setSelectedAnnotationIndex(matchingAnnIdx);
                      }}
                      style={{
                        backgroundColor: isHighlighted ? 'var(--gb-code-highlight)' : 'transparent',
                      }}
                      className={matchingAnnIdx !== -1 ? 'cursor-pointer hover:bg-[var(--gb-bg1)]/50' : ''}
                    >
                      <td className="select-none text-right pr-3 pl-3 w-10 text-[var(--gb-gray)] align-top">
                        {lineNum}
                      </td>
                      <td className="pr-4 whitespace-pre text-[var(--gb-fg)]">
                        {tokens.length === 0 ? ' ' : tokens.map((t, ti) => (
                          <span
                            key={ti}
                            style={{
                              color: t.colorVar ?? 'var(--gb-fg)',
                              fontStyle: t.italic ? 'italic' : 'normal',
                            }}
                          >
                            {t.text}
                          </span>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Annotation Deck */}
        <div className="lg:col-span-5 space-y-4">
          <div className="gb-card rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-[var(--gb-orange)] font-semibold">
                BLOCK {safeAnnIndex + 1} OF {fileDoc.annotations.length} · LINES {activeAnn.startLine}–
                {activeAnn.endLine}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous annotation"
                  disabled={safeAnnIndex === 0}
                  onClick={() => setSelectedAnnotationIndex((i) => Math.max(0, i - 1))}
                  className="p-1.5 rounded border border-[var(--gb-bg2)] bg-[var(--gb-bg0-h)] text-[var(--gb-fg)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next annotation"
                  disabled={safeAnnIndex === fileDoc.annotations.length - 1}
                  onClick={() =>
                    setSelectedAnnotationIndex((i) => Math.min(fileDoc.annotations.length - 1, i + 1))
                  }
                  className="p-1.5 rounded border border-[var(--gb-bg2)] bg-[var(--gb-bg0-h)] text-[var(--gb-fg)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <h3 className="text-lg font-bold text-[var(--gb-fg0)]">{activeAnn.title}</h3>

            <div className="space-y-3 text-sm leading-relaxed">
              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-green)] font-semibold mb-1">
                  Plain-English Logic
                </div>
                <p className="text-[var(--gb-fg)]">{activeAnn.plainEnglish}</p>
              </div>

              <div>
                <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-aqua)] font-semibold mb-1">
                  Why Written This Way
                </div>
                <p className="text-[var(--gb-fg)]">{activeAnn.whyThisWay}</p>
              </div>

              <div className="p-3 rounded bg-[var(--gb-bg0-h)] border border-[var(--gb-bg2)]">
                <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-red)] font-semibold mb-1">
                  What Breaks If Removed
                </div>
                <p className="text-xs sm:text-sm text-[var(--gb-fg)]">{activeAnn.ifBroken}</p>
              </div>

              <div className="pt-2 border-t border-[var(--gb-bg2)] text-xs font-mono text-[var(--gb-purple)]">
                Lecture Link: {activeAnn.lectureLink}
              </div>
            </div>
          </div>

          {/* Quick Jump List */}
          <div className="gb-card-hard rounded-lg p-4 space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-fg-muted)]">
              Blocks in {fileDoc.filename.replace('src/student/', '')}
            </div>
            <div className="space-y-1.5">
              {fileDoc.annotations.map((ann, i) => {
                const isCurrent = i === safeAnnIndex;
                return (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => setSelectedAnnotationIndex(i)}
                    className={`w-full text-left px-3 py-2 rounded text-xs font-mono transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isCurrent
                        ? 'bg-[var(--gb-bg1)] text-[var(--gb-orange)] font-semibold'
                        : 'hover:bg-[var(--gb-bg1)]/60 text-[var(--gb-fg)]'
                    }`}
                  >
                    <span className="truncate">{ann.title}</span>
                    <span className="text-[var(--gb-fg-muted)] shrink-0">
                      L{ann.startLine}–{ann.endLine}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

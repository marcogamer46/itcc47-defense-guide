import React, { useState } from 'react';
import { PDF_CONNECTIONS } from '../data/pdfBridge';
import { ScrollBookIcon } from './GruvboxIcons';

export const PdfBridgeSection: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('module-7');
  const active = PDF_CONNECTIONS.find((p) => p.id === selectedId) ?? PDF_CONNECTIONS[0];

  return (
    <section id="pdf-bridge" className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--gb-purple)] font-semibold">
            Lecture-to-Code Mapping
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--gb-fg0)] mt-1">
            How All 7 ITCC47 Lecture PDFs Power Our Project
          </h2>
        </div>
        <p className="text-sm text-[var(--gb-fg-muted)] max-w-md">
          Select any lecture deck to trace how its theory translates into exact lines of <span className="font-mono">src/student/</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Module List */}
        <div className="lg:col-span-5 space-y-2">
          {PDF_CONNECTIONS.map((item) => {
            const isSelected = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--gb-bg1)] border-[var(--gb-orange)]'
                    : 'bg-[var(--gb-bg0-s)] border-[var(--gb-bg2)] hover:border-[var(--gb-bg3)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-mono mb-1">
                  <span className="text-[var(--gb-orange)] font-semibold">{item.moduleBadge}</span>
                  <span className="text-[var(--gb-fg-muted)] truncate max-w-[180px]">{item.pdfFile}</span>
                </div>
                <div className="font-display font-bold text-base text-[var(--gb-fg0)]">
                  {item.pdfTitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Mapping Detail */}
        <div className="lg:col-span-7 gb-card rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--gb-bg2)] pb-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-[var(--gb-purple)] font-semibold">
                {active.moduleBadge} · {active.pdfFile}
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-[var(--gb-fg0)]">{active.pdfTitle}</h3>
            </div>
            <ScrollBookIcon className="w-6 h-6 shrink-0 mt-1" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="gb-card-hard rounded-md p-4 space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-aqua)] font-semibold">
                Core Lecture Principle
              </div>
              <p className="text-sm text-[var(--gb-fg)] leading-relaxed">{active.coreConcept}</p>
            </div>
            <div className="gb-card-hard rounded-md p-4 space-y-1.5">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-green)] font-semibold">
                How We Applied It
              </div>
              <p className="text-sm text-[var(--gb-fg)] leading-relaxed">{active.howItAppearsInProject}</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-yellow)] font-semibold">
              Exact Code Connections
            </div>
            <div className="space-y-2">
              {active.exactCodeTargets.map((target) => (
                <div
                  key={`${target.file}-${target.symbol}`}
                  className="p-3.5 rounded-md bg-[var(--gb-code-bg)] border border-[var(--gb-code-border)] space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono">
                    <span className="text-[var(--gb-orange)] font-semibold">{target.file}</span>
                    <span className="text-[var(--gb-fg-muted)]">·</span>
                    <code className="text-[var(--gb-blue)]">{target.symbol}</code>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--gb-fg)] leading-relaxed">
                    {target.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-md bg-[var(--gb-bg1)] border border-[var(--gb-bg2)] space-y-1">
            <div className="text-xs font-mono uppercase tracking-wider text-[var(--gb-orange)] font-semibold">
              Say This During Project Defense
            </div>
            <p className="text-sm font-medium text-[var(--gb-fg0)] leading-relaxed">
              &ldquo;{active.defenseTalkingPoint}&rdquo;
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

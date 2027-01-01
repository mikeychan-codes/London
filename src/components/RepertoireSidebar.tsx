import React, { useMemo, useState } from 'react';
import { CHAPTERS, ChapterId, VARIATIONS, Variation } from '../data/repertoire';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';

export interface MasteryMap {
  [variationId: string]: {
    completedCount: number;
    bestAccuracy: number; // 0..100
    lastPracticed: number;
  };
}

interface RepertoireSidebarProps {
  selectedVariationId: string;
  mastery: MasteryMap;
  onSelectVariation: (v: Variation) => void;
  onStartRandomDrill: () => void;
}

const DIFFICULTY_STYLES: Record<Variation['difficulty'], string> = {
  Essential: 'bg-[var(--cds-tag-green-bg)] text-[var(--cds-tag-green-text)]',
  Intermediate: 'bg-[var(--cds-tag-blue-bg)] text-[var(--cds-tag-blue-text)]',
  Sharp: 'bg-[var(--cds-tag-red-bg)] text-[var(--cds-tag-red-text)]',
};

export const RepertoireSidebar: React.FC<RepertoireSidebarProps> = ({
  selectedVariationId,
  mastery,
  onSelectVariation,
  onStartRandomDrill,
}) => {
  const [search, setSearch] = useState('');
  const [activeChapter, setActiveChapter] = useState<ChapterId | 'all'>('all');

  const masteredCount = useMemo(
    () => VARIATIONS.filter((v) => (mastery[v.id]?.bestAccuracy ?? 0) >= 85).length,
    [mastery]
  );

  const overallPercent = Math.round((masteredCount / VARIATIONS.length) * 100);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VARIATIONS.filter((v) => {
      if (activeChapter !== 'all' && v.chapter !== activeChapter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.subtitle.toLowerCase().includes(q) ||
        v.tags.some((t) => t.toLowerCase().includes(q)) ||
        v.eco.toLowerCase().includes(q)
      );
    });
  }, [search, activeChapter]);

  return (
    <div className="flex h-full flex-col bg-[var(--cds-background)]">
      {/* Mastery Summary Band (Layer 01 flat surface) */}
      <div className="border-b border-[var(--cds-border-subtle)] bg-[var(--cds-layer-01)] p-4">
        <div className="flex items-baseline justify-between">
          <span className="cds-caption uppercase text-[var(--cds-text-secondary)]">
            Repertoire mastery
          </span>
          <span className="cds-mono text-[13px] font-semibold text-[var(--cds-text-primary)]">
            {masteredCount}/{VARIATIONS.length} ({overallPercent}%)
          </span>
        </div>

        {/* Carbon flat progress track (0px radius) */}
        <div className="mt-2 h-1 w-full bg-[var(--cds-layer-02)]">
          <div
            className="h-full bg-[#0f62fe] transition-all duration-300"
            style={{ width: `${Math.max(2, overallPercent)}%` }}
          />
        </div>

        {/* Carbon Primary Button: 0px radius, 40px compact height, IBM Blue 60, trailing arrow */}
        <button
          onClick={onStartRandomDrill}
          className="mt-4 flex h-10 w-full items-center justify-between bg-[var(--cds-button-primary)] px-4 text-[14px] font-normal tracking-[0.16px] text-[#ffffff] transition hover:bg-[var(--cds-button-primary-hover)] active:bg-[var(--cds-button-primary-active)]"
        >
          <span>Drill next line</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </div>

      {/* Carbon Bottom-Border Search Input & Chapter Filter */}
      <div className="space-y-3 border-b border-[var(--cds-border-subtle)] p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cds-text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter ...Qb6, Jobava, Englund"
            className="h-10 w-full border-0 border-b border-[var(--cds-border-strong)] bg-[var(--cds-field)] pl-10 pr-4 text-[14px] tracking-[0.16px] text-[var(--cds-text-primary)] placeholder:text-[var(--cds-text-placeholder)] focus:border-b-2 focus:border-[#0f62fe] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setActiveChapter('all')}
            className={`h-7 px-2.5 cds-caption transition ${
              activeChapter === 'all'
                ? 'bg-[#161616] text-[#ffffff] font-semibold'
                : 'bg-[var(--cds-layer-01)] text-[var(--cds-text-secondary)] hover:bg-[var(--cds-layer-hover-01)] hover:text-[var(--cds-text-primary)]'
            }`}
          >
            All ({VARIATIONS.length})
          </button>
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setActiveChapter(ch.id)}
              className={`h-7 px-2.5 cds-caption transition ${
                activeChapter === ch.id
                  ? 'bg-[#0f62fe] text-[#ffffff] font-semibold'
                  : 'bg-[var(--cds-layer-01)] text-[var(--cds-text-secondary)] hover:bg-[var(--cds-layer-hover-01)] hover:text-[var(--cds-text-primary)]'
              }`}
            >
              {ch.title.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Variations Tile List */}
      <div className="flex-1 overflow-y-auto">
        {CHAPTERS.filter((ch) => activeChapter === 'all' || activeChapter === ch.id).map((ch) => {
          const items = filtered.filter((v) => v.chapter === ch.id);
          if (items.length === 0) return null;

          return (
            <div key={ch.id} className="border-b border-[var(--cds-border-subtle)]">
              <div className="flex items-baseline justify-between bg-[var(--cds-layer-01)] px-4 py-2">
                <h3 className="cds-caption font-semibold uppercase text-[var(--cds-text-secondary)]">
                  {ch.title}
                </h3>
                <span className="cds-mono text-[11px] text-[var(--cds-text-placeholder)]">
                  {ch.moveSignature}
                </span>
              </div>

              <div className="divide-y divide-[var(--cds-border-subtle)]">
                {items.map((v) => {
                  const isSelected = v.id === selectedVariationId;
                  const stat = mastery[v.id];
                  const isMastered = (stat?.bestAccuracy ?? 0) >= 85;

                  return (
                    <button
                      key={v.id}
                      onClick={() => onSelectVariation(v)}
                      className={`group relative flex w-full flex-col p-4 text-left transition ${
                        isSelected
                          ? 'bg-[var(--cds-layer-01)] border-l-[3px] border-l-[#0f62fe] pl-[13px]'
                          : 'bg-[var(--cds-background)] hover:bg-[var(--cds-layer-hover-01)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-[14px] leading-[1.29] tracking-[0.16px] ${
                            isSelected
                              ? 'font-semibold text-[var(--cds-link-primary)]'
                              : 'font-semibold text-[var(--cds-text-primary)]'
                          }`}
                        >
                          {v.name}
                        </span>
                        {isMastered ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--cds-support-success)]" />
                        ) : stat ? (
                          <span className="cds-mono shrink-0 text-[12px] text-[var(--cds-link-primary)]">
                            {stat.bestAccuracy}%
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-1 line-clamp-1 cds-caption text-[var(--cds-text-secondary)]">
                        {v.subtitle}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {/* Carbon Tag: 24px pill radius (the sole rounded exception) */}
                          <span
                            className={`rounded-[24px] px-2 py-0.5 text-[11px] font-normal leading-none ${DIFFICULTY_STYLES[v.difficulty]}`}
                          >
                            {v.difficulty}
                          </span>
                          <span className="cds-mono text-[11px] text-[var(--cds-text-secondary)]">
                            {v.eco} · {Math.ceil(v.moves.length / 2)}m
                          </span>
                        </div>
                        {stat && stat.completedCount > 0 && (
                          <span className="cds-mono text-[11px] text-[var(--cds-text-secondary)]">
                            {stat.completedCount}×
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-8 text-center cds-body-short text-[var(--cds-text-secondary)]">
            No London variations match “{search}”.
          </div>
        )}
      </div>
    </div>
  );
};

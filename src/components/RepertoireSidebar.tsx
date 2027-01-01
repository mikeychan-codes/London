import React, { useMemo, useState } from 'react';
import { CHAPTERS, ChapterId, VARIATIONS, Variation } from '../data/repertoire';
import { CheckCircle2, Flame, Search, Sparkles, Swords } from 'lucide-react';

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
  Essential: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Intermediate: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Sharp: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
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
    <div className="flex h-full flex-col bg-[#11151d]">
      {/* Mastery Summary Card */}
      <div className="border-b border-slate-800/80 p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Repertoire Mastery
          </div>
          <span className="font-mono-chess text-xs font-bold text-slate-200">
            {masteredCount}/{VARIATIONS.length} ({overallPercent}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
            style={{ width: `${Math.max(4, overallPercent)}%` }}
          />
        </div>
        <button
          onClick={onStartRandomDrill}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 active:scale-[0.99]"
        >
          <Swords className="h-3.5 w-3.5" />
          Drill Next Unmastered Line
        </button>
      </div>

      {/* Search & Chapter Filter */}
      <div className="space-y-2.5 border-b border-slate-800/80 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ...Qb6, Jobava, Englund, KID..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500/50 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setActiveChapter('all')}
            className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
              activeChapter === 'all'
                ? 'bg-slate-200 text-slate-900'
                : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({VARIATIONS.length})
          </button>
          {CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setActiveChapter(ch.id)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                activeChapter === ch.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
              }`}
            >
              {ch.title.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Variations List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {CHAPTERS.filter((ch) => activeChapter === 'all' || activeChapter === ch.id).map((ch) => {
          const items = filtered.filter((v) => v.chapter === ch.id);
          if (items.length === 0) return null;

          return (
            <div key={ch.id}>
              <div className="mb-1.5 flex items-baseline justify-between px-1.5">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {ch.title}
                </h3>
                <span className="font-mono-chess text-[10px] text-slate-500">
                  {ch.moveSignature}
                </span>
              </div>

              <div className="space-y-1.5">
                {items.map((v) => {
                  const isSelected = v.id === selectedVariationId;
                  const stat = mastery[v.id];
                  const isMastered = (stat?.bestAccuracy ?? 0) >= 85;

                  return (
                    <button
                      key={v.id}
                      onClick={() => onSelectVariation(v)}
                      className={`group w-full rounded-xl border p-2.5 text-left transition ${
                        isSelected
                          ? 'border-amber-500/60 bg-amber-500/10 shadow-[0_0_0_1px_rgba(245,158,11,0.2)]'
                          : 'border-slate-800/80 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`text-xs font-semibold leading-snug ${
                            isSelected ? 'text-amber-200' : 'text-slate-100 group-hover:text-white'
                          }`}
                        >
                          {v.name}
                        </span>
                        {isMastered ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : stat ? (
                          <span className="font-mono-chess shrink-0 text-[10px] text-amber-300">
                            {stat.bestAccuracy}%
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                        {v.subtitle}
                      </p>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${DIFFICULTY_STYLES[v.difficulty]}`}
                          >
                            {v.difficulty}
                          </span>
                          <span className="font-mono-chess text-[10px] text-slate-500">
                            {v.eco} · {Math.ceil(v.moves.length / 2)}m
                          </span>
                        </div>
                        {stat && stat.completedCount > 0 && (
                          <span className="flex items-center gap-0.5 text-[10px] text-slate-400">
                            <Flame className="h-3 w-3 text-amber-400" />
                            {stat.completedCount}x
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
          <div className="py-8 text-center text-xs text-slate-500">
            No London variations match "{search}".
          </div>
        )}
      </div>
    </div>
  );
};

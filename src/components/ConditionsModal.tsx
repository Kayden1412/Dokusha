import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from 'lucide-react';
import {
  CHARACTER_COUNT_PRESETS,
  DATE_RANGE_PRESETS,
  KAKUYOMU_GENRES,
  KAKUYOMU_STATUSES,
  REVIEW_POINT_PRESETS,
  WORK_CONDITIONS,
  type KakuyomuContest,
  type KakuyomuSearchParams,
  type KakuyomuSerialStatus,
} from '../shared/kakuyomu.ts';
import type {
  KakuyomuKeywordSection,
  KakuyomuRecommendedKeywords,
} from '../shared/kakuyomuKeywords.ts';

export type ConditionModalTab = 'genre' | 'character' | 'story' | 'misc' | 'detail';

interface ConditionsModalProps {
  isOpen: boolean;
  initialTab?: ConditionModalTab;
  draft: KakuyomuSearchParams;
  contests: readonly KakuyomuContest[];
  recommendedKeywords: KakuyomuRecommendedKeywords;
  onChangeDraft: (updater: (prev: KakuyomuSearchParams) => KakuyomuSearchParams) => void;
  onClearAll: () => void;
  onApply: () => void;
  onClose: () => void;
}

const MODAL_TABS: readonly { id: ConditionModalTab; ja: string; en: string }[] = [
  { id: 'genre', ja: 'ジャンル', en: 'Genre' },
  { id: 'character', ja: 'キャラ', en: 'Character' },
  { id: 'story', ja: 'ストーリー', en: 'Story' },
  { id: 'misc', ja: 'その他', en: 'Other' },
  { id: 'detail', ja: '詳細条件', en: 'Detailed' },
];

const CONDITION_GROUPS: readonly {
  kind: 'content' | 'badge' | 'account';
  label: string;
  hint?: string;
}[] = [
  { kind: 'content', label: 'セルフレイティング (Content Flags)' },
  { kind: 'badge', label: '掲載・受賞・特集 (Publication & Badges)' },
  {
    kind: 'account',
    label: 'アカウント連携 (Account-Only)',
    hint: 'Only filters when signed in on kakuyomu.jp',
  },
];

function splitTokens(raw?: string): string[] {
  return String(raw || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function ConditionsModal({
  isOpen,
  initialTab = 'genre',
  draft,
  contests,
  recommendedKeywords,
  onChangeDraft,
  onClearAll,
  onApply,
  onClose,
}: ConditionsModalProps) {
  const [activeTab, setActiveTab] = useState<ConditionModalTab>(initialTab);
  const [keywordFilter, setKeywordFilter] = useState('');
  const [customContestMode, setCustomContestMode] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setKeywordFilter('');
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const includeTokens = useMemo(() => new Set(splitTokens(draft.q)), [draft.q]);
  const excludeTokens = useMemo(() => new Set(splitTokens(draft.exQ)), [draft.exQ]);

  const selectedContest = useMemo(
    () => contests.find((c) => c.pathSegment === draft.contestPathSegment) ?? null,
    [contests, draft.contestPathSegment],
  );

  if (!isOpen) return null;

  const tabIndex = MODAL_TABS.findIndex((t) => t.id === activeTab);

  const cycleKeyword = (kw: string) => {
    onChangeDraft((prev) => {
      const inc = splitTokens(prev.q);
      const exc = splitTokens(prev.exQ);
      const hasInc = inc.includes(kw);
      const hasExc = exc.includes(kw);

      if (!hasInc && !hasExc) {
        return { ...prev, page: 1, q: [...inc, kw].join(' ') };
      }
      if (hasInc) {
        return {
          ...prev,
          page: 1,
          q: inc.filter((t) => t !== kw).join(' '),
          exQ: exc.includes(kw) ? exc.join(' ') : [...exc, kw].join(' '),
        };
      }
      return {
        ...prev,
        page: 1,
        exQ: exc.filter((t) => t !== kw).join(' '),
      };
    });
  };

  const toggleGenre = (genreId: string) => {
    onChangeDraft((prev) => {
      const current = prev.genres ?? [];
      const exists = current.includes(genreId);
      return {
        ...prev,
        page: 1,
        genres: exists ? current.filter((g) => g !== genreId) : [...current, genreId],
      };
    });
  };

  const cycleCondition = (condValue: string) => {
    onChangeDraft((prev) => {
      const inc = prev.inclusionConditions ?? [];
      const exc = prev.exclusionConditions ?? [];
      const isInc = inc.includes(condValue);
      const isExc = exc.includes(condValue);
      if (!isInc && !isExc) {
        return { ...prev, page: 1, inclusionConditions: [...inc, condValue] };
      }
      if (isInc) {
        return {
          ...prev,
          page: 1,
          inclusionConditions: inc.filter((c) => c !== condValue),
          exclusionConditions: [...exc, condValue],
        };
      }
      return {
        ...prev,
        page: 1,
        exclusionConditions: exc.filter((c) => c !== condValue),
      };
    });
  };

  const renderKeywordSections = (sections: readonly KakuyomuKeywordSection[]) => {
    const query = keywordFilter.trim().toLowerCase();
    const filtered = sections
      .map((sec) => ({
        ...sec,
        keywords: query
          ? sec.keywords.filter(
              (kw) =>
                kw.toLowerCase().includes(query) ||
                sec.title.toLowerCase().includes(query),
            )
          : sec.keywords,
      }))
      .filter((sec) => sec.keywords.length > 0);

    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={keywordFilter}
              onChange={(e) => setKeywordFilter(e.target.value)}
              placeholder="Filter keywords in this tab..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Click once to <span className="font-semibold text-blue-700">Include</span>, twice to{' '}
            <span className="font-semibold text-rose-700">Exclude</span>
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            No matching keywords found.
          </p>
        ) : (
          filtered.map((sec) => (
            <div key={sec.id}>
              <h3 className="mb-2 text-xs font-semibold text-slate-700">{sec.title}</h3>
              <div className="flex flex-wrap gap-1.5">
                {sec.keywords.map((kw) => {
                  const isInc = includeTokens.has(kw);
                  const isExc = excludeTokens.has(kw);
                  return (
                    <button
                      key={`${sec.id}-${kw}`}
                      type="button"
                      onClick={() => cycleKeyword(kw)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                        isInc
                          ? 'border-blue-600 bg-blue-50 font-semibold text-blue-800'
                          : isExc
                            ? 'border-rose-300 bg-rose-50 font-semibold text-rose-800 line-through'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {isInc && <span aria-hidden="true">+</span>}
                      {isExc && <span aria-hidden="true">−</span>}
                      <span>{kw}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conditions-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-xl bg-white shadow-xl sm:h-[85vh] sm:rounded-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2
              id="conditions-modal-title"
              className="font-display text-base font-bold text-slate-900"
            >
              条件を追加 / 検索条件 (Search Conditions)
            </h2>
            <p className="text-[11px] text-slate-500">
              All 5 tabs from kakuyomu.jp/search — genres, recommended keywords, and detailed filters.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conditions modal"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 5 Tabs mirroring kakuyomu.jp/search */}
        <div
          className="grid grid-cols-5 border-b border-slate-200 bg-slate-50"
          role="tablist"
          aria-label="Search condition categories"
        >
          {MODAL_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count =
              tab.id === 'genre'
                ? draft.genres?.length ?? 0
                : tab.id === 'character'
                  ? recommendedKeywords.character.reduce(
                      (acc, s) =>
                        acc +
                        s.keywords.filter((k) => includeTokens.has(k) || excludeTokens.has(k))
                          .length,
                      0,
                    )
                  : tab.id === 'story'
                    ? recommendedKeywords.story.reduce(
                        (acc, s) =>
                          acc +
                          s.keywords.filter((k) => includeTokens.has(k) || excludeTokens.has(k))
                            .length,
                        0,
                      )
                    : tab.id === 'misc'
                      ? recommendedKeywords.misc.reduce(
                          (acc, s) =>
                            acc +
                            s.keywords.filter((k) => includeTokens.has(k) || excludeTokens.has(k))
                              .length,
                          0,
                        )
                      : (draft.serialStatus ? 1 : 0) +
                        (draft.charCountRange ? 1 : 0) +
                        (draft.reviewPointRange ? 1 : 0) +
                        (draft.publishedDateRange ? 1 : 0) +
                        (draft.lastEpisodeDateRange ? 1 : 0) +
                        (draft.contestPathSegment ? 1 : 0) +
                        (draft.inclusionConditions?.length ?? 0) +
                        (draft.exclusionConditions?.length ?? 0) +
                        (draft.exQ ? 1 : 0);

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setKeywordFilter('');
                }}
                className={`relative border-b-2 px-1.5 py-2.5 text-center transition-colors ${
                  active
                    ? 'border-blue-600 bg-white text-blue-700'
                    : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <div className="truncate text-xs font-semibold">
                  {tab.ja}
                  {count > 0 && (
                    <span className="ml-1 font-mono text-[10px] text-blue-600 tabular-nums">
                      ({count})
                    </span>
                  )}
                </div>
                <div className="hidden text-[10px] text-slate-400 sm:block">{tab.en}</div>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {activeTab === 'genre' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-700">
                  ジャンル (Select one or more)
                </h3>
                {(draft.genres?.length ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeDraft((prev) => ({ ...prev, genres: [] }))}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Clear genres ({draft.genres?.length})
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {KAKUYOMU_GENRES.map((genre) => {
                  const active = draft.genres?.includes(genre.id) ?? false;
                  return (
                    <button
                      key={genre.id}
                      type="button"
                      onClick={() => toggleGenre(genre.id)}
                      className={`rounded-md border px-3 py-2.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50 font-semibold text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="truncate">{genre.ja}</div>
                      <div className="truncate text-[11px] font-normal text-slate-500">
                        {genre.en}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'character' && renderKeywordSections(recommendedKeywords.character)}
          {activeTab === 'story' && renderKeywordSections(recommendedKeywords.story)}
          {activeTab === 'misc' && renderKeywordSections(recommendedKeywords.misc)}

          {activeTab === 'detail' && (
            <div className="space-y-6">
              {/* Keywords & Exclude Words */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-q-input"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    キーワード (Include Words)
                  </label>
                  <input
                    id="modal-q-input"
                    type="text"
                    value={draft.q ?? ''}
                    onChange={(e) => onChangeDraft((prev) => ({ ...prev, q: e.target.value }))}
                    placeholder="e.g. 異世界 スローライフ"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="modal-exq-input"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    除外ワード (Exclude Words)
                  </label>
                  <input
                    id="modal-exq-input"
                    type="text"
                    value={draft.exQ ?? ''}
                    onChange={(e) => onChangeDraft((prev) => ({ ...prev, exQ: e.target.value }))}
                    placeholder="e.g. ハーレム 鬱"
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Serial Status */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  連載状態 (Publication Status)
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
                  {KAKUYOMU_STATUSES.map((st) => {
                    const active = (draft.serialStatus ?? '') === st.value;
                    return (
                      <button
                        key={st.value || 'all'}
                        type="button"
                        onClick={() =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            serialStatus: st.value as KakuyomuSerialStatus,
                          }))
                        }
                        className={`rounded-md px-2 py-2 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st.ja} ({st.en})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Star Rating & Length */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-stars-select"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    ★の数 (Star Rating)
                  </label>
                  <select
                    id="modal-stars-select"
                    value={draft.reviewPointRange ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeDraft((prev) => ({
                        ...prev,
                        reviewPointRange: val,
                        reviewPointMin: val === 'custom' ? prev.reviewPointMin : '',
                        reviewPointMax: val === 'custom' ? prev.reviewPointMax : '',
                      }));
                    }}
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    {REVIEW_POINT_PRESETS.map((preset) => (
                      <option key={preset.value || 'any'} value={preset.value}>
                        {preset.ja} ({preset.en})
                      </option>
                    ))}
                  </select>
                  {draft.reviewPointRange === 'custom' && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        placeholder="Min ★"
                        value={draft.reviewPointMin ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({ ...prev, reviewPointMin: e.target.value }))
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Max ★"
                        value={draft.reviewPointMax ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({ ...prev, reviewPointMax: e.target.value }))
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="modal-chars-select"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    小説の長さ (Character Count)
                  </label>
                  <select
                    id="modal-chars-select"
                    value={draft.charCountRange ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeDraft((prev) => ({
                        ...prev,
                        charCountRange: val,
                        charCountMin: val === 'custom' ? prev.charCountMin : '',
                        charCountMax: val === 'custom' ? prev.charCountMax : '',
                      }));
                    }}
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    {CHARACTER_COUNT_PRESETS.map((preset) => (
                      <option key={preset.value || 'any'} value={preset.value}>
                        {preset.ja} ({preset.en})
                      </option>
                    ))}
                  </select>
                  {draft.charCountRange === 'custom' && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        placeholder="Min chars"
                        value={draft.charCountMin ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({ ...prev, charCountMin: e.target.value }))
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Max chars"
                        value={draft.charCountMax ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({ ...prev, charCountMax: e.target.value }))
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Published Date & Updated Date */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-updated-select"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    更新日 (Last Updated)
                  </label>
                  <select
                    id="modal-updated-select"
                    value={draft.lastEpisodeDateRange ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeDraft((prev) => ({
                        ...prev,
                        lastEpisodeDateRange: val,
                        lastEpisodeDateStart: val === 'custom' ? prev.lastEpisodeDateStart : '',
                        lastEpisodeDateEnd: val === 'custom' ? prev.lastEpisodeDateEnd : '',
                      }));
                    }}
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    {DATE_RANGE_PRESETS.map((preset) => (
                      <option key={preset.value || 'any'} value={preset.value}>
                        {preset.ja} ({preset.en})
                      </option>
                    ))}
                  </select>
                  {draft.lastEpisodeDateRange === 'custom' && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={draft.lastEpisodeDateStart ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            lastEpisodeDateStart: e.target.value,
                          }))
                        }
                        className="rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                      />
                      <input
                        type="date"
                        value={draft.lastEpisodeDateEnd ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            lastEpisodeDateEnd: e.target.value,
                          }))
                        }
                        className="rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="modal-published-select"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    公開日 (First Published)
                  </label>
                  <select
                    id="modal-published-select"
                    value={draft.publishedDateRange ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChangeDraft((prev) => ({
                        ...prev,
                        publishedDateRange: val,
                        publishedDateStart: val === 'custom' ? prev.publishedDateStart : '',
                        publishedDateEnd: val === 'custom' ? prev.publishedDateEnd : '',
                      }));
                    }}
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                  >
                    {DATE_RANGE_PRESETS.map((preset) => (
                      <option key={preset.value || 'any'} value={preset.value}>
                        {preset.ja} ({preset.en})
                      </option>
                    ))}
                  </select>
                  {draft.publishedDateRange === 'custom' && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={draft.publishedDateStart ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            publishedDateStart: e.target.value,
                          }))
                        }
                        className="rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                      />
                      <input
                        type="date"
                        value={draft.publishedDateEnd ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            publishedDateEnd: e.target.value,
                          }))
                        }
                        className="rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Contest */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="modal-contest-select"
                    className="text-xs font-semibold text-slate-700"
                  >
                    コンテスト (Contest & Category)
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomContestMode((v) => !v)}
                    className="text-[11px] font-medium text-blue-600 hover:underline"
                  >
                    {customContestMode ? 'Use contest list' : 'Custom slug'}
                  </button>
                </div>
                {!customContestMode ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      id="modal-contest-select"
                      value={draft.contestPathSegment ?? ''}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          contestPathSegment: e.target.value,
                          contestCategoryNumber: '',
                        }))
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                    >
                      <option value="">指定なし (Any contest)</option>
                      {contests.map((contest) => (
                        <option key={contest.pathSegment} value={contest.pathSegment}>
                          {contest.title}
                        </option>
                      ))}
                    </select>
                    {selectedContest && selectedContest.categories.length > 0 && (
                      <select
                        aria-label="Contest category"
                        value={draft.contestCategoryNumber ?? ''}
                        onChange={(e) =>
                          onChangeDraft((prev) => ({
                            ...prev,
                            contestCategoryNumber: e.target.value,
                          }))
                        }
                        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
                      >
                        <option value="">すべての部門 (All categories)</option>
                        {selectedContest.categories.map((cat) => (
                          <option key={cat.number} value={String(cat.number)}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="e.g. kakuyomu_contest_12"
                      value={draft.contestPathSegment ?? ''}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          contestPathSegment: e.target.value,
                        }))
                      }
                      className="col-span-2 rounded-md border border-slate-200 px-2.5 py-2 font-mono text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Cat #"
                      value={draft.contestCategoryNumber ?? ''}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          contestCategoryNumber: e.target.value,
                        }))
                      }
                      className="rounded-md border border-slate-200 px-2.5 py-2 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Include / Exclude Conditions */}
              <div className="space-y-4">
                {CONDITION_GROUPS.map((group) => (
                  <div key={group.kind}>
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">{group.label}</span>
                      <span className="text-[11px] text-slate-400">
                        Tap: Include / Exclude / Clear
                      </span>
                    </div>
                    {group.hint && (
                      <p className="mb-1.5 text-[11px] text-slate-400">{group.hint}</p>
                    )}
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {WORK_CONDITIONS.filter((c) => c.kind === group.kind).map((cond) => {
                        const isInc = draft.inclusionConditions?.includes(cond.value) ?? false;
                        const isExc = draft.exclusionConditions?.includes(cond.value) ?? false;
                        return (
                          <button
                            key={cond.value}
                            type="button"
                            onClick={() => cycleCondition(cond.value)}
                            className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs transition-colors ${
                              isInc
                                ? 'border-blue-600 bg-blue-50 font-semibold text-blue-800'
                                : isExc
                                  ? 'border-rose-300 bg-rose-50 font-semibold text-rose-800'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <span className="truncate text-left">
                              {cond.ja} <span className="font-normal text-slate-400">({cond.en})</span>
                            </span>
                            <span className="ml-2 font-mono text-[10px] shrink-0">
                              {isInc ? '抽出' : isExc ? '除外' : '—'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer matching Kakuyomu's クリア / 前のタブ / 次のタブ / 検索する */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>クリア</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={tabIndex <= 0}
              onClick={() => {
                if (tabIndex > 0) setActiveTab(MODAL_TABS[tabIndex - 1].id);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              aria-label="前のタブに戻る"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">前へ</span>
            </button>
            <button
              type="button"
              disabled={tabIndex >= MODAL_TABS.length - 1}
              onClick={() => {
                if (tabIndex < MODAL_TABS.length - 1) setActiveTab(MODAL_TABS[tabIndex + 1].id);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              aria-label="次のタブに進む"
            >
              <span className="hidden sm:inline">次へ</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onApply}
              className="rounded-md bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              検索する (Search)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

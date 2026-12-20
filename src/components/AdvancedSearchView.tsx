import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  buildKakuyomuSearchUrl,
  CHARACTER_COUNT_PRESETS,
  DATE_RANGE_PRESETS,
  formatJapaneseChars,
  KAKUYOMU_DEFAULT_CONTESTS,
  KAKUYOMU_GENRES,
  KAKUYOMU_ORDERS,
  KAKUYOMU_STATUSES,
  REVIEW_POINT_PRESETS,
  WORK_CONDITIONS,
  type KakuyomuContest,
  type KakuyomuNovelSummary,
  type KakuyomuOrderValue,
  type KakuyomuSearchParams,
  type KakuyomuSerialStatus,
} from '../shared/kakuyomu.ts';
import {
  KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS,
  type KakuyomuRecommendedKeywords,
} from '../shared/kakuyomuKeywords.ts';
import { ConditionsModal, type ConditionModalTab } from './ConditionsModal.tsx';

interface AdvancedSearchViewProps {
  onSelectNovel: (novel: KakuyomuNovelSummary) => void;
}

const INITIAL_FILTERS: KakuyomuSearchParams = {
  q: '',
  exQ: '',
  order: 'weekly_ranking',
  genres: [],
  serialStatus: '',
  charCountRange: '',
  charCountMin: '',
  charCountMax: '',
  reviewPointRange: '',
  reviewPointMin: '',
  reviewPointMax: '',
  publishedDateRange: '',
  publishedDateStart: '',
  publishedDateEnd: '',
  lastEpisodeDateRange: '',
  lastEpisodeDateStart: '',
  lastEpisodeDateEnd: '',
  contestPathSegment: '',
  contestCategoryNumber: '',
  inclusionConditions: [],
  exclusionConditions: [],
  page: 1,
};

interface SearchResponse {
  searchUrl: string;
  page: number;
  totalCount?: number;
  hasNextPage: boolean;
  works: KakuyomuNovelSummary[];
  error?: string;
}

interface SearchMetaResponse {
  contests: KakuyomuContest[];
  recommendedKeywords: KakuyomuRecommendedKeywords;
  source: string;
}

const QUICK_PRESETS: readonly {
  id: string;
  label: string;
  patch: Partial<KakuyomuSearchParams>;
}[] = [
  {
    id: 'weekly',
    label: 'Weekly Top',
    patch: { ...INITIAL_FILTERS, order: 'weekly_ranking' },
  },
  {
    id: 'completed-isekai',
    label: 'Completed Isekai',
    patch: {
      ...INITIAL_FILTERS,
      order: 'popular',
      genres: ['FANTASY'],
      serialStatus: 'completed',
      charCountRange: '100000-',
    },
  },
  {
    id: 'short-immersion',
    label: 'Short Reads (≤20k)',
    patch: {
      ...INITIAL_FILTERS,
      order: 'weekly_ranking',
      serialStatus: 'completed',
      charCountRange: '-20000',
      reviewPointRange: '10-',
    },
  },
  {
    id: 'award-winners',
    label: 'Contest Awarded',
    patch: {
      ...INITIAL_FILTERS,
      order: 'popular',
      inclusionConditions: ['contest_awarded'],
    },
  },
];

const CONDITION_GROUPS: readonly {
  kind: 'content' | 'badge' | 'account';
  label: string;
  hint?: string;
}[] = [
  { kind: 'content', label: 'Content Flags (セルフレイティング)' },
  { kind: 'badge', label: 'Publication & Feature Status' },
  {
    kind: 'account',
    label: 'Account-Scoped (ログイン時のみ有効)',
    hint: 'Only filters when signed in on kakuyomu.jp',
  },
];

export function AdvancedSearchView({ onSelectNovel }: AdvancedSearchViewProps) {
  const [filters, setFilters] = useState<KakuyomuSearchParams>(INITIAL_FILTERS);
  const [contests, setContests] = useState<readonly KakuyomuContest[]>(
    KAKUYOMU_DEFAULT_CONTESTS,
  );
  const [recommendedKeywords, setRecommendedKeywords] = useState<KakuyomuRecommendedKeywords>(
    KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS,
  );
  const [conditionsOpen, setConditionsOpen] = useState(false);
  const [conditionsTab, setConditionsTab] = useState<ConditionModalTab>('genre');
  const [draftFilters, setDraftFilters] = useState<KakuyomuSearchParams>(INITIAL_FILTERS);
  const [customContestMode, setCustomContestMode] = useState(false);
  const [results, setResults] = useState<KakuyomuNovelSummary[]>([]);
  const [totalCount, setTotalCount] = useState<number | undefined>(undefined);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const openConditionsModal = (tab: ConditionModalTab = 'genre') => {
    setDraftFilters(filters);
    setConditionsTab(tab);
    setConditionsOpen(true);
  };

  const liveSearchUrl = useMemo(() => buildKakuyomuSearchUrl(filters), [filters]);

  const selectedContest = useMemo(
    () => contests.find((c) => c.pathSegment === filters.contestPathSegment) ?? null,
    [contests, filters.contestPathSegment],
  );

  const executeSearch = useCallback(async (params: KakuyomuSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (params.q) qs.set('q', params.q);
      if (params.exQ) qs.set('exQ', params.exQ);
      if (params.order) qs.set('order', params.order);
      if (params.genres && params.genres.length > 0) {
        qs.set('genres', params.genres.join(','));
      }
      if (params.serialStatus) qs.set('serialStatus', params.serialStatus);
      if (params.charCountRange) qs.set('charCountRange', params.charCountRange);
      if (params.charCountMin) qs.set('charCountMin', params.charCountMin);
      if (params.charCountMax) qs.set('charCountMax', params.charCountMax);
      if (params.reviewPointRange) qs.set('reviewPointRange', params.reviewPointRange);
      if (params.reviewPointMin) qs.set('reviewPointMin', params.reviewPointMin);
      if (params.reviewPointMax) qs.set('reviewPointMax', params.reviewPointMax);
      if (params.publishedDateRange) qs.set('publishedDateRange', params.publishedDateRange);
      if (params.publishedDateStart) qs.set('publishedDateStart', params.publishedDateStart);
      if (params.publishedDateEnd) qs.set('publishedDateEnd', params.publishedDateEnd);
      if (params.lastEpisodeDateRange) qs.set('lastEpisodeDateRange', params.lastEpisodeDateRange);
      if (params.lastEpisodeDateStart) qs.set('lastEpisodeDateStart', params.lastEpisodeDateStart);
      if (params.lastEpisodeDateEnd) qs.set('lastEpisodeDateEnd', params.lastEpisodeDateEnd);
      if (params.contestPathSegment) qs.set('contestPathSegment', params.contestPathSegment);
      if (params.contestCategoryNumber) {
        qs.set('contestCategoryNumber', params.contestCategoryNumber);
      }
      if (params.inclusionConditions && params.inclusionConditions.length > 0) {
        qs.set('inclusionConditions', params.inclusionConditions.join(','));
      }
      if (params.exclusionConditions && params.exclusionConditions.length > 0) {
        qs.set('exclusionConditions', params.exclusionConditions.join(','));
      }
      qs.set('page', String(params.page ?? 1));

      const res = await fetch(`/api/kakuyomu/search?${qs.toString()}`);
      const data = (await res.json()) as SearchResponse;
      if (!res.ok || data.error) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setResults(data.works);
      setTotalCount(data.totalCount);
      setHasNextPage(data.hasNextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query Kakuyomu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void executeSearch(filters);
    let cancelled = false;
    fetch('/api/kakuyomu/search-meta')
      .then((res) => (res.ok ? (res.json() as Promise<SearchMetaResponse>) : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.contests) && data.contests.length > 0) {
          setContests(data.contests);
        }
        if (data.recommendedKeywords) {
          setRecommendedKeywords(data.recommendedKeywords);
        }
      })
      .catch(() => {
        // Keep bundled fallback metadata
      });
    return () => {
      cancelled = true;
    };
    // Initial load only; subsequent searches trigger explicitly or on filter changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyAndSearch = (updater: (prev: KakuyomuSearchParams) => KakuyomuSearchParams) => {
    const next = updater(filters);
    setFilters(next);
    void executeSearch(next);
  };

  const toggleGenre = (genreId: string) => {
    applyAndSearch((prev) => {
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
    applyAndSearch((prev) => {
      const inc = prev.inclusionConditions ?? [];
      const exc = prev.exclusionConditions ?? [];
      const isInc = inc.includes(condValue);
      const isExc = exc.includes(condValue);

      if (!isInc && !isExc) {
        return {
          ...prev,
          page: 1,
          inclusionConditions: [...inc, condValue],
        };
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

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(liveSearchUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const activeFilterCount =
    (filters.genres?.length ?? 0) +
    (filters.serialStatus ? 1 : 0) +
    (filters.charCountRange ? 1 : 0) +
    (filters.reviewPointRange ? 1 : 0) +
    (filters.publishedDateRange ? 1 : 0) +
    (filters.lastEpisodeDateRange ? 1 : 0) +
    (filters.contestPathSegment ? 1 : 0) +
    (filters.contestPathSegment && filters.contestCategoryNumber ? 1 : 0) +
    (filters.inclusionConditions?.length ?? 0) +
    (filters.exclusionConditions?.length ?? 0) +
    (filters.exQ ? 1 : 0);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Kakuyomu Advanced Search Workbench
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Full parity with kakuyomu.jp/search — genres, character counts, star ratings, custom date windows, active contests, and all 9 include/exclude conditions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setCustomContestMode(false);
                applyAndSearch(() => ({ ...INITIAL_FILTERS, ...preset.patch }));
              }}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Filter Sidebar */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Advanced Filters</span>
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {activeFilterCount > 0 ? `${activeFilterCount} active` : 'Default'}
            </span>
          </button>
        </div>

        <aside
          className={`${
            mobileFiltersOpen ? 'block' : 'hidden'
          } lg:block w-full lg:w-[360px] shrink-0 rounded-lg border border-slate-200 bg-white p-5`}
        >
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Search Filters
            </h2>
            <button
              type="button"
              onClick={() => {
                setCustomContestMode(false);
                applyAndSearch(() => INITIAL_FILTERS);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-6">
            {/* Sort Order */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Sort Order (並び順)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {KAKUYOMU_ORDERS.map((ord) => {
                  const active = filters.order === ord.value;
                  return (
                    <button
                      key={ord.value}
                      type="button"
                      onClick={() =>
                        applyAndSearch((prev) => ({
                          ...prev,
                          page: 1,
                          order: ord.value as KakuyomuOrderValue,
                        }))
                      }
                      className={`rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 font-semibold text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">{ord.en}</div>
                      <div className="truncate text-[11px] text-slate-500">{ord.ja}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Serial Status */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-700">
                Publication Status (執筆状況)
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {KAKUYOMU_STATUSES.map((st) => {
                  const active = (filters.serialStatus ?? '') === st.value;
                  return (
                    <button
                      key={st.value || 'all'}
                      type="button"
                      onClick={() =>
                        applyAndSearch((prev) => ({
                          ...prev,
                          page: 1,
                          serialStatus: st.value as KakuyomuSerialStatus,
                        }))
                      }
                      className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st.en}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Genres */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Genres (ジャンル)
                </label>
                {(filters.genres?.length ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => applyAndSearch((prev) => ({ ...prev, page: 1, genres: [] }))}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    Clear ({filters.genres?.length})
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {KAKUYOMU_GENRES.map((genre) => {
                  const active = filters.genres?.includes(genre.id) ?? false;
                  return (
                    <button
                      key={genre.id}
                      type="button"
                      onClick={() => toggleGenre(genre.id)}
                      className={`rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 font-semibold text-blue-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">{genre.ja}</div>
                      <div className="truncate text-[10px] text-slate-500">{genre.en}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Character Count */}
            <div>
              <label
                htmlFor="char-count-select"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Character Count (文字数)
              </label>
              <select
                id="char-count-select"
                value={filters.charCountRange ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'custom') {
                    setFilters((prev) => ({
                      ...prev,
                      page: 1,
                      charCountRange: val,
                    }));
                    return;
                  }
                  applyAndSearch((prev) => ({
                    ...prev,
                    page: 1,
                    charCountRange: val,
                    charCountMin: '',
                    charCountMax: '',
                  }));
                }}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {CHARACTER_COUNT_PRESETS.map((preset) => (
                  <option key={preset.value || 'any'} value={preset.value}>
                    {preset.en} ({preset.ja})
                  </option>
                ))}
              </select>

              {filters.charCountRange === 'custom' && (
                <div className="mt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="Min chars"
                      value={filters.charCountMin ?? ''}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, charCountMin: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyAndSearch((prev) => ({ ...prev, page: 1 }));
                        }
                      }}
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Max chars"
                      value={filters.charCountMax ?? ''}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, charCountMax: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyAndSearch((prev) => ({ ...prev, page: 1 }));
                        }
                      }}
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => applyAndSearch((prev) => ({ ...prev, page: 1 }))}
                    className="w-full rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                  >
                    Apply character range
                  </button>
                </div>
              )}
            </div>

            {/* Review Points */}
            <div>
              <label
                htmlFor="review-point-select"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Star Rating / Review Points (★評価)
              </label>
              <select
                id="review-point-select"
                value={filters.reviewPointRange ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'custom') {
                    setFilters((prev) => ({
                      ...prev,
                      page: 1,
                      reviewPointRange: val,
                    }));
                    return;
                  }
                  applyAndSearch((prev) => ({
                    ...prev,
                    page: 1,
                    reviewPointRange: val,
                    reviewPointMin: '',
                    reviewPointMax: '',
                  }));
                }}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {REVIEW_POINT_PRESETS.map((preset) => (
                  <option key={preset.value || 'any'} value={preset.value}>
                    {preset.en} ({preset.ja})
                  </option>
                ))}
              </select>

              {filters.reviewPointRange === 'custom' && (
                <div className="mt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="Min ★"
                      value={filters.reviewPointMin ?? ''}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, reviewPointMin: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyAndSearch((prev) => ({ ...prev, page: 1 }));
                        }
                      }}
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Max ★"
                      value={filters.reviewPointMax ?? ''}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, reviewPointMax: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyAndSearch((prev) => ({ ...prev, page: 1 }));
                        }
                      }}
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => applyAndSearch((prev) => ({ ...prev, page: 1 }))}
                    className="w-full rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                  >
                    Apply star range
                  </button>
                </div>
              )}
            </div>

            {/* Date Filters */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="last-updated-select"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Last Episode Updated (最終更新日)
                </label>
                <select
                  id="last-updated-select"
                  value={filters.lastEpisodeDateRange ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'custom') {
                      setFilters((prev) => ({
                        ...prev,
                        page: 1,
                        lastEpisodeDateRange: val,
                      }));
                      return;
                    }
                    applyAndSearch((prev) => ({
                      ...prev,
                      page: 1,
                      lastEpisodeDateRange: val,
                      lastEpisodeDateStart: '',
                      lastEpisodeDateEnd: '',
                    }));
                  }}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {DATE_RANGE_PRESETS.map((preset) => (
                    <option key={preset.value || 'any'} value={preset.value}>
                      {preset.en} ({preset.ja})
                    </option>
                  ))}
                </select>

                {filters.lastEpisodeDateRange === 'custom' && (
                  <div className="mt-2 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor="updated-start-input"
                          className="mb-1 block text-[10px] font-medium text-slate-500"
                        >
                          From
                        </label>
                        <input
                          id="updated-start-input"
                          type="date"
                          value={filters.lastEpisodeDateStart ?? ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              lastEpisodeDateStart: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="updated-end-input"
                          className="mb-1 block text-[10px] font-medium text-slate-500"
                        >
                          To
                        </label>
                        <input
                          id="updated-end-input"
                          type="date"
                          value={filters.lastEpisodeDateEnd ?? ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              lastEpisodeDateEnd: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyAndSearch((prev) => ({ ...prev, page: 1 }))}
                      className="w-full rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                    >
                      Apply update dates
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="published-date-select"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  First Published (公開日)
                </label>
                <select
                  id="published-date-select"
                  value={filters.publishedDateRange ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'custom') {
                      setFilters((prev) => ({
                        ...prev,
                        page: 1,
                        publishedDateRange: val,
                      }));
                      return;
                    }
                    applyAndSearch((prev) => ({
                      ...prev,
                      page: 1,
                      publishedDateRange: val,
                      publishedDateStart: '',
                      publishedDateEnd: '',
                    }));
                  }}
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {DATE_RANGE_PRESETS.map((preset) => (
                    <option key={preset.value || 'any'} value={preset.value}>
                      {preset.en} ({preset.ja})
                    </option>
                  ))}
                </select>

                {filters.publishedDateRange === 'custom' && (
                  <div className="mt-2 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor="published-start-input"
                          className="mb-1 block text-[10px] font-medium text-slate-500"
                        >
                          From
                        </label>
                        <input
                          id="published-start-input"
                          type="date"
                          value={filters.publishedDateStart ?? ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              publishedDateStart: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="published-end-input"
                          className="mb-1 block text-[10px] font-medium text-slate-500"
                        >
                          To
                        </label>
                        <input
                          id="published-end-input"
                          type="date"
                          value={filters.publishedDateEnd ?? ''}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              publishedDateEnd: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-slate-200 px-2 py-1.5 font-mono text-[11px] focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyAndSearch((prev) => ({ ...prev, page: 1 }))}
                      className="w-full rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                    >
                      Apply publish dates
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Contest & Category */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="contest-select"
                  className="text-xs font-semibold text-slate-700"
                >
                  Contest (コンテスト)
                </label>
                <button
                  type="button"
                  onClick={() => setCustomContestMode((v) => !v)}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  {customContestMode ? 'Use list' : 'Custom slug'}
                </button>
              </div>

              {!customContestMode ? (
                <div className="space-y-2">
                  <select
                    id="contest-select"
                    value={filters.contestPathSegment ?? ''}
                    onChange={(e) =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        contestPathSegment: e.target.value,
                        contestCategoryNumber: '',
                      }))
                    }
                    className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">Any contest (指定なし)</option>
                    {contests.map((contest) => (
                      <option key={contest.pathSegment} value={contest.pathSegment}>
                        {contest.title}
                      </option>
                    ))}
                  </select>

                  {selectedContest && selectedContest.categories.length > 0 && (
                    <select
                      id="contest-category-select"
                      aria-label="Contest category"
                      value={filters.contestCategoryNumber ?? ''}
                      onChange={(e) =>
                        applyAndSearch((prev) => ({
                          ...prev,
                          page: 1,
                          contestCategoryNumber: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="">All categories (すべての部門)</option>
                      {selectedContest.categories.map((cat) => (
                        <option key={cat.number} value={String(cat.number)}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="e.g. kakuyomu_contest_12"
                      value={filters.contestPathSegment ?? ''}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          contestPathSegment: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyAndSearch((prev) => ({ ...prev, page: 1 }));
                        }
                      }}
                      className="col-span-2 rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Cat #"
                      value={filters.contestCategoryNumber ?? ''}
                      onChange={(e) =>
                        setFilters((prev) => ({
                          ...prev,
                          contestCategoryNumber: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyAndSearch((prev) => ({ ...prev, page: 1 }));
                        }
                      }}
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => applyAndSearch((prev) => ({ ...prev, page: 1 }))}
                    className="w-full rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
                  >
                    Apply contest filter
                  </button>
                </div>
              )}
            </div>

            {/* Content & Badge Conditions */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Conditions (絞り込み条件)
                </label>
                <span className="text-[11px] text-slate-400">Tap to Include / Exclude</span>
              </div>
              <div className="space-y-4">
                {CONDITION_GROUPS.map((group) => (
                  <div key={group.kind}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500">
                        {group.label}
                      </span>
                    </div>
                    {group.hint && (
                      <p className="mb-1.5 text-[10px] text-slate-400">{group.hint}</p>
                    )}
                    <div className="space-y-1.5">
                      {WORK_CONDITIONS.filter((c) => c.kind === group.kind).map((cond) => {
                        const isInc = filters.inclusionConditions?.includes(cond.value) ?? false;
                        const isExc = filters.exclusionConditions?.includes(cond.value) ?? false;
                        return (
                          <button
                            key={cond.value}
                            type="button"
                            onClick={() => cycleCondition(cond.value)}
                            className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-xs transition-colors ${
                              isInc
                                ? 'border-blue-600 bg-blue-50/70 text-blue-800'
                                : isExc
                                  ? 'border-rose-300 bg-rose-50/70 text-rose-800'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <span className="truncate text-left">
                              {cond.en}{' '}
                              <span className="text-slate-400">({cond.ja})</span>
                            </span>
                            <span className="ml-2 font-mono text-[11px] font-semibold shrink-0">
                              {isInc ? 'INCLUDE' : isExc ? 'EXCLUDE' : 'ANY'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* Main Search & Results Column */}
        <section className="min-w-0 flex-1 space-y-4">
          {/* Keyword Search Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyAndSearch((prev) => ({ ...prev, page: 1 }));
            }}
            className="rounded-lg border border-slate-200 bg-white p-4"
          >
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="md:col-span-6">
                <label
                  htmlFor="include-query-input"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Keywords, Title, Author, or Tags
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="include-query-input"
                    type="text"
                    value={filters.q ?? ''}
                    onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
                    placeholder="e.g. 異世界 スローライフ 魔法"
                    className="w-full rounded-md border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="exclude-query-input"
                  className="mb-1 block text-xs font-medium text-slate-600"
                >
                  Exclude Keywords (除外キーワード)
                </label>
                <input
                  id="exclude-query-input"
                  type="text"
                  value={filters.exQ ?? ''}
                  onChange={(e) => setFilters((prev) => ({ ...prev, exQ: e.target.value }))}
                  placeholder="e.g. ハーレム 鬱"
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex items-end md:col-span-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 min-h-[40px] whitespace-nowrap"
                >
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>

            {/* 条件を追加 / 条件を変更 button matching kakuyomu.jp/search */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => openConditionsModal('genre')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{activeFilterCount > 0 ? '条件を変更' : '条件を追加'}</span>
                {activeFilterCount > 0 && (
                  <span className="font-mono text-[11px] text-blue-700 tabular-nums">
                    ({activeFilterCount})
                  </span>
                )}
              </button>
              {(['genre', 'character', 'story', 'misc', 'detail'] as const).map((tabId) => {
                const labels: Record<ConditionModalTab, string> = {
                  genre: 'ジャンル',
                  character: 'キャラ',
                  story: 'ストーリー',
                  misc: 'その他',
                  detail: '詳細条件',
                };
                return (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => openConditionsModal(tabId)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  >
                    {labels[tabId]}
                  </button>
                );
              })}
            </div>

            {/* Active removable condition chips */}
            {activeFilterCount > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {filters.genres?.map((gid) => {
                  const g = KAKUYOMU_GENRES.find((x) => x.id === gid);
                  return (
                    <button
                      key={`chip-g-${gid}`}
                      type="button"
                      onClick={() => toggleGenre(gid)}
                      className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                    >
                      <span>{g?.ja ?? gid}</span>
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  );
                })}
                {filters.serialStatus && (
                  <button
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({ ...prev, page: 1, serialStatus: '' }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <span>
                      {KAKUYOMU_STATUSES.find((s) => s.value === filters.serialStatus)?.ja ??
                        filters.serialStatus}
                    </span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {filters.charCountRange && (
                  <button
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        charCountRange: '',
                        charCountMin: '',
                        charCountMax: '',
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <span>
                      長さ:{' '}
                      {filters.charCountRange === 'custom'
                        ? `${filters.charCountMin || 0}〜${filters.charCountMax || ''}`
                        : CHARACTER_COUNT_PRESETS.find((p) => p.value === filters.charCountRange)
                            ?.ja ?? filters.charCountRange}
                    </span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {filters.reviewPointRange && (
                  <button
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        reviewPointRange: '',
                        reviewPointMin: '',
                        reviewPointMax: '',
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <span>
                      ★:{' '}
                      {filters.reviewPointRange === 'custom'
                        ? `${filters.reviewPointMin || 0}〜${filters.reviewPointMax || ''}`
                        : REVIEW_POINT_PRESETS.find((p) => p.value === filters.reviewPointRange)
                            ?.ja ?? filters.reviewPointRange}
                    </span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {filters.lastEpisodeDateRange && (
                  <button
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        lastEpisodeDateRange: '',
                        lastEpisodeDateStart: '',
                        lastEpisodeDateEnd: '',
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <span>
                      更新日:{' '}
                      {filters.lastEpisodeDateRange === 'custom'
                        ? `${filters.lastEpisodeDateStart || ''}〜${filters.lastEpisodeDateEnd || ''}`
                        : DATE_RANGE_PRESETS.find((p) => p.value === filters.lastEpisodeDateRange)
                            ?.ja ?? filters.lastEpisodeDateRange}
                    </span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {filters.publishedDateRange && (
                  <button
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        publishedDateRange: '',
                        publishedDateStart: '',
                        publishedDateEnd: '',
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <span>
                      公開日:{' '}
                      {filters.publishedDateRange === 'custom'
                        ? `${filters.publishedDateStart || ''}〜${filters.publishedDateEnd || ''}`
                        : DATE_RANGE_PRESETS.find((p) => p.value === filters.publishedDateRange)
                            ?.ja ?? filters.publishedDateRange}
                    </span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
                {filters.contestPathSegment && (
                  <button
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        contestPathSegment: '',
                        contestCategoryNumber: '',
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <span className="max-w-[200px] truncate">
                      {selectedContest?.title ?? filters.contestPathSegment}
                      {filters.contestCategoryNumber ? ` #${filters.contestCategoryNumber}` : ''}
                    </span>
                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </button>
                )}
                {filters.inclusionConditions?.map((c) => (
                  <button
                    key={`chip-inc-${c}`}
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        inclusionConditions: prev.inclusionConditions?.filter((x) => x !== c),
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                  >
                    <span>+{WORK_CONDITIONS.find((x) => x.value === c)?.ja ?? c}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
                {filters.exclusionConditions?.map((c) => (
                  <button
                    key={`chip-exc-${c}`}
                    type="button"
                    onClick={() =>
                      applyAndSearch((prev) => ({
                        ...prev,
                        page: 1,
                        exclusionConditions: prev.exclusionConditions?.filter((x) => x !== c),
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-800 hover:bg-rose-100"
                  >
                    <span>−{WORK_CONDITIONS.find((x) => x.value === c)?.ja ?? c}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
                {filters.exQ && (
                  <button
                    type="button"
                    onClick={() => applyAndSearch((prev) => ({ ...prev, page: 1, exQ: '' }))}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-800 hover:bg-rose-100"
                  >
                    <span>除外: {filters.exQ}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {/* Live Search URL Readout */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="font-medium text-slate-700 shrink-0">Kakuyomu URL:</span>
                <code className="truncate font-mono text-[11px] text-slate-600">
                  {liveSearchUrl}
                </code>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy URL</span>
                    </>
                  )}
                </button>
                <a
                  href={liveSearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  <span>Open</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </form>

          {/* Results Summary Bar */}
          <div className="flex items-center justify-between px-1 text-xs text-slate-500">
            <span className="tabular-nums">
              {loading
                ? 'Fetching live results from kakuyomu.jp...'
                : `Showing ${results.length} works${
                    typeof totalCount === 'number'
                      ? ` of ${totalCount.toLocaleString()}`
                      : ''
                  } · Page ${filters.page ?? 1}`}
            </span>
            {activeFilterCount > 0 && (
              <span className="tabular-nums">{activeFilterCount} active filters</span>
            )}
          </div>

          {/* Error State */}
          {error && (
            <div className="flex items-start justify-between gap-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Unable to fetch Kakuyomu search results</p>
                  <p className="mt-0.5 text-xs text-rose-700">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void executeSearch(filters)}
                className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100 shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading Skeletons */}
          {loading && (
            <div className="space-y-3" aria-busy="true">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="animate-pulse rounded-lg border border-slate-200 bg-white p-5"
                >
                  <div className="h-5 w-2/3 rounded bg-slate-200" />
                  <div className="mt-2.5 h-3.5 w-1/2 rounded bg-slate-100" />
                  <div className="mt-3 h-10 w-full rounded bg-slate-100" />
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && results.length === 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-slate-300" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
                No matching works found on Kakuyomu
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try broadening your character count range, clearing genre or contest filters, or removing excluded keywords.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCustomContestMode(false);
                  applyAndSearch(() => INITIAL_FILTERS);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset All Filters</span>
              </button>
            </div>
          )}

          {/* Results List */}
          {!loading && !error && results.length > 0 && (
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {results.map((work) => {
                const statusLabel = work.serialStatus === 'COMPLETED' ? '完結済' : '連載中';
                const statusLabelEn = work.serialStatus === 'COMPLETED' ? 'Completed' : 'Ongoing';
                const activeWarnings = [
                  work.flags.isCruel ? '残酷描写' : null,
                  work.flags.isViolent ? '暴力描写' : null,
                  work.flags.isSexual ? '性描写' : null,
                  work.flags.hasPublication ? '書籍化' : null,
                ].filter(Boolean);

                return (
                  <article
                    key={work.id}
                    className="group p-5 transition-colors hover:bg-slate-50/70"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                          <span className="font-medium text-slate-700">{work.genreLabelJa}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {statusLabel} ({statusLabelEn})
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{work.publicEpisodeCount.toLocaleString()}話</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatJapaneseChars(work.totalCharacterCount)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-slate-700">
                            ★{work.totalReviewPoint.toLocaleString()}
                          </span>
                          {activeWarnings.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-slate-600">{activeWarnings.join(' / ')}</span>
                            </>
                          )}
                        </div>

                        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-slate-900">
                          <button
                            type="button"
                            onClick={() => onSelectNovel(work)}
                            className="text-left hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            {work.title}
                          </button>
                        </h3>

                        <div className="mt-1 text-xs text-slate-600">
                          <span>Author: {work.authorName}</span>
                          {work.catchphrase && (
                            <>
                              <span className="mx-2 text-slate-300" aria-hidden="true">
                                |
                              </span>
                              <span className="text-slate-700">{work.catchphrase}</span>
                            </>
                          )}
                        </div>

                        {work.introduction && (
                          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                            {work.introduction}
                          </p>
                        )}

                        {work.tagLabels.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            {work.tagLabels.slice(0, 8).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() =>
                                  applyAndSearch((prev) => ({
                                    ...prev,
                                    page: 1,
                                    q: prev.q ? `${prev.q} ${tag}` : tag,
                                  }))
                                }
                                className="hover:text-blue-600 hover:underline"
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0 sm:pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectNovel(work)}
                          className="rounded-md border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-600 whitespace-nowrap min-h-[40px]"
                        >
                          Inspect & Read
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {!loading && !error && results.length > 0 && (
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
              <button
                type="button"
                disabled={(filters.page ?? 1) <= 1}
                onClick={() =>
                  applyAndSearch((prev) => ({
                    ...prev,
                    page: Math.max(1, (prev.page ?? 1) - 1),
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 min-h-[40px]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <span className="font-mono text-xs text-slate-600 tabular-nums">
                Page {filters.page ?? 1}
              </span>

              <button
                type="button"
                disabled={!hasNextPage}
                onClick={() =>
                  applyAndSearch((prev) => ({
                    ...prev,
                    page: (prev.page ?? 1) + 1,
                  }))
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 min-h-[40px]"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      </div>

      <ConditionsModal
        isOpen={conditionsOpen}
        initialTab={conditionsTab}
        draft={draftFilters}
        contests={contests}
        recommendedKeywords={recommendedKeywords}
        onChangeDraft={(updater) => setDraftFilters(updater)}
        onClearAll={() => setDraftFilters({ ...INITIAL_FILTERS, order: draftFilters.order })}
        onApply={() => {
          const next = { ...draftFilters, page: 1 };
          setFilters(next);
          setConditionsOpen(false);
          void executeSearch(next);
        }}
        onClose={() => setConditionsOpen(false)}
      />
    </div>
  );
}

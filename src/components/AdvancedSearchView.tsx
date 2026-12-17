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
} from 'lucide-react';
import {
  buildKakuyomuSearchUrl,
  CHARACTER_COUNT_PRESETS,
  DATE_RANGE_PRESETS,
  formatJapaneseChars,
  KAKUYOMU_GENRES,
  KAKUYOMU_ORDERS,
  KAKUYOMU_STATUSES,
  REVIEW_POINT_PRESETS,
  WORK_CONDITIONS,
  type KakuyomuNovelSummary,
  type KakuyomuOrderValue,
  type KakuyomuSearchParams,
  type KakuyomuSerialStatus,
} from '../shared/kakuyomu.ts';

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
  lastEpisodeDateRange: '',
  inclusionConditions: [],
  exclusionConditions: [],
  page: 1,
};

interface SearchResponse {
  searchUrl: string;
  page: number;
  hasNextPage: boolean;
  works: KakuyomuNovelSummary[];
  error?: string;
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
      charCountRange: '100000-500000',
    },
  },
  {
    id: 'short-immersion',
    label: 'Short Reads (≤50k)',
    patch: {
      ...INITIAL_FILTERS,
      order: 'weekly_ranking',
      serialStatus: 'completed',
      charCountRange: '10000-50000',
      reviewPointRange: '100-',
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

export function AdvancedSearchView({ onSelectNovel }: AdvancedSearchViewProps) {
  const [filters, setFilters] = useState<KakuyomuSearchParams>(INITIAL_FILTERS);
  const [results, setResults] = useState<KakuyomuNovelSummary[]>([]);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const liveSearchUrl = useMemo(() => buildKakuyomuSearchUrl(filters), [filters]);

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
      if (params.lastEpisodeDateRange) qs.set('lastEpisodeDateRange', params.lastEpisodeDateRange);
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
      setHasNextPage(data.hasNextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query Kakuyomu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void executeSearch(filters);
    // Initial load only; subsequent searches trigger explicitly or on filter button changes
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
            Query live kakuyomu.jp rankings, character counts, review thresholds, and content flags, then inspect chapters or export the exact filters to your Chimahon extension.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-1">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyAndSearch(() => ({ ...INITIAL_FILTERS, ...preset.patch }))}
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
          } lg:block w-full lg:w-[340px] shrink-0 rounded-lg border border-slate-200 bg-white p-5`}
        >
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Search Filters
            </h2>
            <button
              type="button"
              onClick={() => applyAndSearch(() => INITIAL_FILTERS)}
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
                  applyAndSearch((prev) => ({
                    ...prev,
                    page: 1,
                    charCountRange: val,
                    charCountMin: val === 'custom' ? prev.charCountMin : '',
                    charCountMax: val === 'custom' ? prev.charCountMax : '',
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
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Min chars"
                    value={filters.charCountMin ?? ''}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, charCountMin: e.target.value }))
                    }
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
                    className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                  />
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
                  applyAndSearch((prev) => ({
                    ...prev,
                    page: 1,
                    reviewPointRange: val,
                    reviewPointMin: val === 'custom' ? prev.reviewPointMin : '',
                    reviewPointMax: val === 'custom' ? prev.reviewPointMax : '',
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
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Min ★"
                    value={filters.reviewPointMin ?? ''}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, reviewPointMin: e.target.value }))
                    }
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
                    className="rounded-md border border-slate-200 px-2.5 py-1.5 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Date Filters */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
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
                  onChange={(e) =>
                    applyAndSearch((prev) => ({
                      ...prev,
                      page: 1,
                      lastEpisodeDateRange: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {DATE_RANGE_PRESETS.map((preset) => (
                    <option key={preset.value || 'any'} value={preset.value}>
                      {preset.en} ({preset.ja})
                    </option>
                  ))}
                </select>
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
                  onChange={(e) =>
                    applyAndSearch((prev) => ({
                      ...prev,
                      page: 1,
                      publishedDateRange: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {DATE_RANGE_PRESETS.map((preset) => (
                    <option key={preset.value || 'any'} value={preset.value}>
                      {preset.en} ({preset.ja})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Content & Badge Conditions */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Content & Badges (絞り込み条件)
                </label>
                <span className="text-[11px] text-slate-400">Tap to Include / Exclude</span>
              </div>
              <div className="space-y-1.5">
                {WORK_CONDITIONS.map((cond) => {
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
                      <span className="truncate">
                        {cond.en} <span className="text-slate-400">({cond.ja})</span>
                      </span>
                      <span className="ml-2 font-mono text-[11px] font-semibold shrink-0">
                        {isInc ? 'INCLUDE' : isExc ? 'EXCLUDE' : 'ANY'}
                      </span>
                    </button>
                  );
                })}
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
                : `Showing ${results.length} works · Page ${filters.page ?? 1}`}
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
                Try broadening your character count range, clearing genre filters, or removing excluded keywords.
              </p>
              <button
                type="button"
                onClick={() => applyAndSearch(() => INITIAL_FILTERS)}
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
    </div>
  );
}

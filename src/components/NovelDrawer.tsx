import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  formatJapaneseChars,
  type KakuyomuChapterContent,
  type KakuyomuNovelDetail,
  type KakuyomuNovelSummary,
} from '../shared/kakuyomu.ts';

interface NovelDrawerProps {
  novel: KakuyomuNovelSummary | null;
  onClose: () => void;
}

type ReaderTheme = 'light' | 'sepia' | 'dark';

export function NovelDrawer({ novel, onClose }: NovelDrawerProps) {
  const [detail, setDetail] = useState<KakuyomuNovelDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [activeEpisodeId, setActiveEpisodeId] = useState<string | null>(null);
  const [chapter, setChapter] = useState<KakuyomuChapterContent | null>(null);
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [chapterError, setChapterError] = useState<string | null>(null);

  const [showRuby, setShowRuby] = useState(true);
  const [fontSize, setFontSize] = useState<16 | 18 | 20>(18);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>('light');

  useEffect(() => {
    if (!novel) {
      setDetail(null);
      setActiveEpisodeId(null);
      setChapter(null);
      return;
    }

    let cancelled = false;
    setActiveEpisodeId(null);
    setChapter(null);
    setLoadingDetail(true);
    setDetailError(null);

    fetch(`/api/kakuyomu/novel/${novel.id}`)
      .then(async (res) => {
        const json = (await res.json()) as KakuyomuNovelDetail & { error?: string };
        if (!res.ok || json.error) throw new Error(json.error || `HTTP ${res.status}`);
        if (!cancelled) setDetail(json);
      })
      .catch((err) => {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : 'Failed to load novel details');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [novel]);

  const loadChapter = useCallback(
    async (episodeId: string) => {
      if (!novel) return;
      setActiveEpisodeId(episodeId);
      setLoadingChapter(true);
      setChapterError(null);
      try {
        const res = await fetch(`/api/kakuyomu/chapter/${novel.id}/${episodeId}`);
        const json = (await res.json()) as KakuyomuChapterContent & { error?: string };
        if (!res.ok || json.error) throw new Error(json.error || `HTTP ${res.status}`);
        setChapter(json);
      } catch (err) {
        setChapterError(err instanceof Error ? err.message : 'Failed to load chapter');
      } finally {
        setLoadingChapter(false);
      }
    },
    [novel],
  );

  useEffect(() => {
    if (!novel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [novel, onClose]);

  if (!novel) return null;

  const readerSurfaceClass =
    readerTheme === 'dark'
      ? 'bg-slate-900 text-slate-100'
      : readerTheme === 'sepia'
        ? 'bg-[#F5EFE6] text-[#292524]'
        : 'bg-white text-slate-900';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={novel.title}
    >
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            {activeEpisodeId ? (
              <button
                type="button"
                onClick={() => {
                  setActiveEpisodeId(null);
                  setChapter(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>TOC</span>
              </button>
            ) : null}
            <h2 className="truncate font-display text-base font-bold text-slate-900">
              {novel.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={novel.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span>Kakuyomu</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail drawer"
              className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        {activeEpisodeId ? (
          <div className={`flex flex-1 flex-col overflow-hidden ${readerSurfaceClass}`}>
            {/* Reader Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/20 bg-black/[0.03] px-5 py-2.5 text-xs">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowRuby((v) => !v)}
                  className={`rounded border px-2.5 py-1 font-medium transition-colors ${
                    showRuby
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 bg-white/80 text-slate-700'
                  }`}
                >
                  Furigana: {showRuby ? 'On' : 'Off'}
                </button>

                <div className="flex items-center gap-1 rounded border border-slate-300/60 bg-white/80 p-0.5 text-slate-700">
                  {([16, 18, 20] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setFontSize(sz)}
                      className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                        fontSize === sz ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded border border-slate-300/60 bg-white/80 p-0.5 text-slate-700">
                  {(['light', 'sepia', 'dark'] as const).map((th) => (
                    <button
                      key={th}
                      type="button"
                      onClick={() => setReaderTheme(th)}
                      className={`rounded px-2 py-0.5 capitalize ${
                        readerTheme === th ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      {th}
                    </button>
                  ))}
                </div>
              </div>

              {chapter && (
                <span className="font-mono text-[11px] opacity-75 tabular-nums">
                  {chapter.characterCount.toLocaleString()} chars
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-10">
              {loadingChapter && (
                <div className="space-y-3 animate-pulse">
                  <div className="h-6 w-1/2 rounded bg-slate-200/60" />
                  <div className="h-4 w-full rounded bg-slate-200/50" />
                  <div className="h-4 w-5/6 rounded bg-slate-200/50" />
                  <div className="h-4 w-full rounded bg-slate-200/50" />
                </div>
              )}

              {chapterError && (
                <div className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
                  {chapterError}
                </div>
              )}

              {!loadingChapter && !chapterError && chapter && (
                <article className="mx-auto max-w-2xl">
                  <h3 className="font-display text-xl font-bold">{chapter.episodeTitle}</h3>
                  {chapter.publishedAt && (
                    <p className="mt-1 font-mono text-xs opacity-60 tabular-nums">
                      {chapter.publishedAt.slice(0, 10)}
                    </p>
                  )}
                  <div
                    className={`mt-6 space-y-3 leading-[1.9] ${
                      showRuby ? '' : '[&_rt]:hidden [&_rp]:hidden'
                    }`}
                    style={{ fontSize: `${fontSize}px` }}
                    dangerouslySetInnerHTML={{ __html: chapter.html }}
                  />
                </article>
              )}
            </div>

            {chapter && (
              <div className="flex items-center justify-between border-t border-slate-200/20 px-5 py-3 text-xs">
                <button
                  type="button"
                  disabled={!chapter.prevEpisodeId}
                  onClick={() => chapter.prevEpisodeId && void loadChapter(chapter.prevEpisodeId)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300/60 bg-white/90 px-3 py-1.5 font-medium text-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous Episode</span>
                </button>
                <button
                  type="button"
                  disabled={!chapter.nextEpisodeId}
                  onClick={() => chapter.nextEpisodeId && void loadChapter(chapter.nextEpisodeId)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300/60 bg-white/90 px-3 py-1.5 font-medium text-slate-800 disabled:opacity-40"
                >
                  <span>Next Episode</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Overview */}
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                <span className="font-medium text-slate-800">{novel.genreLabelJa}</span>
                <span aria-hidden="true">·</span>
                <span>{novel.serialStatus === 'COMPLETED' ? '完結済' : '連載中'}</span>
                <span aria-hidden="true">·</span>
                <span>{novel.publicEpisodeCount.toLocaleString()}話</span>
                <span aria-hidden="true">·</span>
                <span>{formatJapaneseChars(novel.totalCharacterCount)}</span>
                <span aria-hidden="true">·</span>
                <span>★{novel.totalReviewPoint.toLocaleString()}</span>
              </div>

              <p className="mt-2 text-sm font-medium text-slate-700">
                Author: {novel.authorName}
              </p>

              {novel.catchphrase && (
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {novel.catchphrase}
                </p>
              )}

              {(detail?.introduction || novel.introduction) && (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {detail?.introduction || novel.introduction}
                </p>
              )}

              {novel.tagLabels.length > 0 && (
                <p className="mt-3 text-xs text-slate-500">
                  {novel.tagLabels.map((t) => `#${t}`).join(' · ')}
                </p>
              )}
            </div>

            {/* Table of Contents */}
            <div className="border-t border-slate-200 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Table of Contents
                </h3>
                {detail && (
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {detail.chapters.length} episodes
                  </span>
                )}
              </div>

              {loadingDetail && (
                <div className="space-y-2 animate-pulse">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="h-9 rounded bg-slate-100" />
                  ))}
                </div>
              )}

              {detailError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  {detailError}
                </div>
              )}

              {!loadingDetail && !detailError && detail && (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {detail.chapters.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => void loadChapter(ch.id)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-sm transition-colors hover:bg-slate-50"
                    >
                      <div className="min-w-0 flex-1">
                        {ch.chapterSection && (
                          <div className="truncate text-[11px] font-medium text-slate-400">
                            {ch.chapterSection}
                          </div>
                        )}
                        <div className="truncate text-slate-900">
                          <span className="mr-2 font-mono text-xs text-slate-400 tabular-nums">
                            {String(ch.chapterNumber).padStart(3, '0')}
                          </span>
                          {ch.title}
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                        {ch.publishedAt ? ch.publishedAt.slice(0, 10) : ''}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

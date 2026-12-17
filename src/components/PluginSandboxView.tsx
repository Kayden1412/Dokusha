import { useState } from 'react';
import { Play } from 'lucide-react';
import type { PluginBuildOptions } from '../shared/pluginGenerator.ts';

interface PluginSandboxViewProps {
  options: PluginBuildOptions;
}

type PluginMethod = 'popularNovels' | 'searchNovels' | 'parseNovel' | 'parseChapter' | 'filters';

interface SandboxResponse {
  method: string;
  durationMs: number;
  pluginMeta?: { id: string; name: string; version: string };
  requests?: string[];
  result?: unknown;
  error?: string;
}

export function PluginSandboxView({ options }: PluginSandboxViewProps) {
  const [method, setMethod] = useState<PluginMethod>('searchNovels');
  const [searchTerm, setSearchTerm] = useState('genre:fantasy status:completed min:100000 異世界');
  const [novelPath, setNovelPath] = useState('works/11054822666709953923');
  const [chapterPath, setChapterPath] = useState(
    'works/11054822666709953923/episodes/11054822666710018363',
  );
  const [page, setPage] = useState(1);
  const [showLatestNovels, setShowLatestNovels] = useState(false);

  const [running, setRunning] = useState(false);
  const [response, setResponse] = useState<SandboxResponse | null>(null);

  const runTest = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/plugin/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method,
          options,
          args: {
            page,
            showLatestNovels,
            searchTerm,
            novelPath,
            chapterPath,
          },
        }),
      });
      const json = (await res.json()) as SandboxResponse;
      setResponse(json);
    } catch (err) {
      setResponse({
        method,
        durationMs: 0,
        error: err instanceof Error ? err.message : 'Sandbox request failed',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Live Chimahon Plugin Sandbox
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Executes your generated <code className="font-mono text-xs text-slate-800">{options.pluginId}.js</code> inside a Chimahon-compatible{' '}
          <code className="font-mono text-xs text-slate-800">fetchApi</code> + <code className="font-mono text-xs text-slate-800">cheerio</code> sandbox against live kakuyomu.jp pages.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 lg:col-span-4">
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Plugin Method
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {(
                [
                  { id: 'searchNovels', desc: 'searchNovels(searchTerm, page)' },
                  { id: 'popularNovels', desc: 'popularNovels(page, { showLatestNovels, filters })' },
                  { id: 'parseNovel', desc: 'parseNovel(novelPath)' },
                  { id: 'parseChapter', desc: 'parseChapter(chapterPath)' },
                  { id: 'filters', desc: 'Inspect plugin.filters JSON schema' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`rounded-md border px-3 py-2 text-left transition-colors ${
                    method === m.id
                      ? 'border-blue-600 bg-blue-50/70 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold">{m.id}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {method === 'searchNovels' && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <div>
                <label htmlFor="sb-search" className="mb-1 block text-xs font-semibold text-slate-700">
                  searchTerm
                </label>
                <input
                  id="sb-search"
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="sb-page" className="mb-1 block text-xs font-semibold text-slate-700">
                  page
                </label>
                <input
                  id="sb-page"
                  type="number"
                  min={1}
                  value={page}
                  onChange={(e) => setPage(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {method === 'popularNovels' && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={showLatestNovels}
                  onChange={(e) => setShowLatestNovels(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>showLatestNovels = true</span>
              </label>
              <div>
                <label htmlFor="sb-pop-page" className="mb-1 block text-xs font-semibold text-slate-700">
                  page
                </label>
                <input
                  id="sb-pop-page"
                  type="number"
                  min={1}
                  value={page}
                  onChange={(e) => setPage(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          {method === 'parseNovel' && (
            <div className="border-t border-slate-100 pt-4">
              <label htmlFor="sb-novel" className="mb-1 block text-xs font-semibold text-slate-700">
                novelPath
              </label>
              <input
                id="sb-novel"
                type="text"
                value={novelPath}
                onChange={(e) => setNovelPath(e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          )}

          {method === 'parseChapter' && (
            <div className="border-t border-slate-100 pt-4">
              <label htmlFor="sb-chapter" className="mb-1 block text-xs font-semibold text-slate-700">
                chapterPath
              </label>
              <input
                id="sb-chapter"
                type="text"
                value={chapterPath}
                onChange={(e) => setChapterPath(e.target.value)}
                className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          )}

          <button
            type="button"
            disabled={running}
            onClick={() => void runTest()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 min-h-[40px]"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{running ? 'Executing Plugin...' : 'Run Plugin Method'}</span>
          </button>
        </section>

        {/* Output */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950 text-slate-100 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5 text-xs text-slate-400">
            <span className="font-mono">Sandbox Output</span>
            {response && (
              <span className="font-mono tabular-nums">
                {response.error ? 'ERROR' : 'OK'} · {response.durationMs}ms
              </span>
            )}
          </div>

          {!response && !running && (
            <div className="p-8 text-center text-xs text-slate-400">
              Select a Chimahon plugin method and click &quot;Run Plugin Method&quot; to inspect the live response.
            </div>
          )}

          {running && (
            <div className="p-8 text-center text-xs text-slate-400">
              Running {method} against kakuyomu.jp...
            </div>
          )}

          {response && !running && (
            <div className="divide-y divide-slate-800">
              {response.requests && response.requests.length > 0 && (
                <div className="px-4 py-3">
                  <div className="text-[11px] font-semibold text-slate-400">
                    Outbound fetchApi Requests
                  </div>
                  <div className="mt-1 space-y-1 font-mono text-xs text-blue-300">
                    {response.requests.map((r, i) => (
                      <div key={i} className="break-all">
                        {r}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <pre className="max-h-[600px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                <code>
                  {response.error
                    ? `Error: ${response.error}`
                    : typeof response.result === 'string'
                      ? response.result
                      : JSON.stringify(response.result, null, 2)}
                </code>
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { KAKUYOMU_ORDERS, type KakuyomuOrderValue } from '../shared/kakuyomu.ts';
import type { PluginBuildOptions } from '../shared/pluginGenerator.ts';

interface ExtensionBuilderViewProps {
  options: PluginBuildOptions;
  onChangeOptions: (next: PluginBuildOptions) => void;
  generatedCode: string;
  onDownloadPlugin: () => void;
}

export function ExtensionBuilderView({
  options,
  onChangeOptions,
  generatedCode,
  onDownloadPlugin,
}: ExtensionBuilderViewProps) {
  const [copied, setCopied] = useState(false);
  const [sha256, setSha256] = useState<string>('computing...');

  useEffect(() => {
    let active = true;
    const enc = new TextEncoder();
    crypto.subtle
      .digest('SHA-256', enc.encode(generatedCode))
      .then((buf) => {
        if (!active) return;
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        setSha256(hex);
      })
      .catch(() => {
        if (active) setSha256('unavailable');
      });
    return () => {
      active = false;
    };
  }, [generatedCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Chimahon QuickJS Extension Builder
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Generates a self-contained CommonJS plugin compatible with Chimahon&apos;s{' '}
            <code className="font-mono text-xs text-slate-800">SimpleLNReaderSource</code> and{' '}
            <code className="font-mono text-xs text-slate-800">NovelPluginRuntime</code>, mapping both FilterList controls and inline search prefixes.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 min-h-[40px] whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                <span>Copied JS</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy Code</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadPlugin}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 min-h-[40px] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download .js</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Options Panel */}
        <aside className="w-full lg:w-[340px] shrink-0 rounded-lg border border-slate-200 bg-white p-5 space-y-5">
          <h2 className="font-display text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3">
            Plugin Configuration
          </h2>

          <div>
            <label htmlFor="opt-plugin-id" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Plugin ID
            </label>
            <input
              id="opt-plugin-id"
              type="text"
              value={options.pluginId}
              onChange={(e) => onChangeOptions({ ...options, pluginId: e.target.value })}
              className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="opt-plugin-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Source Display Name
            </label>
            <input
              id="opt-plugin-name"
              type="text"
              value={options.pluginName}
              onChange={(e) => onChangeOptions({ ...options, pluginName: e.target.value })}
              className="w-full rounded-md border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="opt-version" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Version
              </label>
              <input
                id="opt-version"
                type="text"
                value={options.version}
                onChange={(e) => onChangeOptions({ ...options, version: e.target.value })}
                className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="opt-default-order" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Default Sort
              </label>
              <select
                id="opt-default-order"
                value={options.defaultOrder}
                onChange={(e) =>
                  onChangeOptions({
                    ...options,
                    defaultOrder: e.target.value as KakuyomuOrderValue,
                  })
                }
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {KAKUYOMU_ORDERS.map((ord) => (
                  <option key={ord.value} value={ord.value}>
                    {ord.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Furigana / Ruby Rendering (Yomitan)
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onChangeOptions({ ...options, rubyMode: 'preserve' })}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                  options.rubyMode === 'preserve'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Preserve &lt;ruby&gt;
              </button>
              <button
                type="button"
                onClick={() => onChangeOptions({ ...options, rubyMode: 'strip' })}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                  options.rubyMode === 'strip'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Strip &lt;rt&gt;
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Strip &lt;rt&gt; if you prefer raw kanji text for Yomitan tap-lookup without inline furigana annotations.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={options.includeStatsInSummary}
                onChange={(e) =>
                  onChangeOptions({ ...options, includeStatsInSummary: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Append character count, episode count, stars, and tags to novel summary</span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={options.defaultExcludeCruel}
                onChange={(e) =>
                  onChangeOptions({ ...options, defaultExcludeCruel: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Exclude cruel depictions (残酷描写) by default in FilterList</span>
            </label>
          </div>

          <div className="border-t border-slate-100 pt-4 text-xs">
            <div className="font-semibold text-slate-700">SHA-256 Digest</div>
            <code className="mt-1 block break-all font-mono text-[11px] text-slate-500">
              {sha256}
            </code>
          </div>
        </aside>

        {/* Code Viewer */}
        <section className="min-w-0 flex-1 overflow-hidden rounded-lg border border-slate-200 bg-slate-950 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs text-slate-400">
            <span className="font-mono">{options.pluginId}.js</span>
            <span className="font-mono tabular-nums">
              {generatedCode.split('\n').length} lines · {generatedCode.length.toLocaleString()} bytes
            </span>
          </div>
          <pre className="max-h-[720px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
            <code>{generatedCode}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}

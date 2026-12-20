import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import { buildChimahonManifest, type PluginBuildOptions } from '../shared/pluginGenerator.ts';

interface ChimahonRepoViewProps {
  options: PluginBuildOptions;
  generatedCode: string;
}

const INLINE_OPERATORS: readonly { syntax: string; description: string }[] = [
  { syntax: 'genre:fantasy', description: 'Filter by Kakuyomu genre key (all 14 genres supported)' },
  { syntax: 'status:completed', description: 'Restrict to completed or running (ongoing) works' },
  { syntax: 'order:popular', description: 'Sort by weekly_ranking, popular, last_episode_published_at, or published_at' },
  { syntax: 'min:20000 max:100000', description: 'Bound total character count (exact custom min/max)' },
  { syntax: 'stars:10 maxstars:1000', description: 'Bound review star points (★ min and max)' },
  { syntax: 'updated:6months', description: 'Last update preset (1days, 7days, 1months, 6months, 1years)' },
  { syntax: 'pub:1months', description: 'First published preset (1days, 7days, 1months, 6months, 1years)' },
  { syntax: 'updfrom:2026-01-01 updto:2026-12-31', description: 'Custom last-updated date range (YYYY-MM-DD)' },
  { syntax: 'pubfrom:2026-01-01 pubto:2026-12-31', description: 'Custom first-published date range (YYYY-MM-DD)' },
  { syntax: 'contest:kakuyomu_contest_12 contestcat:7', description: 'Filter by contest path segment and optional category number' },
  { syntax: 'inc:contest_awarded exc:cruel', description: 'Include or exclude any of the 9 Kakuyomu conditions (comma-separated)' },
  { syntax: '-ハーレム -NTR', description: 'Exclude keywords directly inside Chimahon search input' },
];

export function ChimahonRepoView({ options, generatedCode }: ChimahonRepoViewProps) {
  const [sha256, setSha256] = useState('');
  const [copiedRepo, setCopiedRepo] = useState(false);
  const [copiedGithubRepo, setCopiedGithubRepo] = useState(false);
  const [githubRepoInput, setGithubRepoInput] = useState('');

  const queryStr = useMemo(() => {
    const p = new URLSearchParams({
      pluginId: options.pluginId,
      pluginName: options.pluginName,
      version: options.version,
      defaultOrder: options.defaultOrder,
      rubyMode: options.rubyMode,
      includeStatsInSummary: String(options.includeStatsInSummary),
      defaultExcludeCruel: String(options.defaultExcludeCruel),
    });
    return p.toString();
  }, [options]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const repoUrl = `${origin}/chimahon/plugins.min.json?${queryStr}`;

  const githubRawBase = useMemo(() => {
    const raw = githubRepoInput.trim().replace(/\.git$/, '').replace(/\/+$/, '');
    if (!raw) return '';
    const ghMatch = raw.match(/github\.com\/([^/]+)\/([^/]+)/i);
    if (ghMatch) {
      return `https://raw.githubusercontent.com/${ghMatch[1]}/${ghMatch[2]}/main`;
    }
    const shortMatch = raw.match(/^([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)$/);
    if (shortMatch) {
      return `https://raw.githubusercontent.com/${shortMatch[1]}/${shortMatch[2]}/main`;
    }
    return '';
  }, [githubRepoInput]);

  const githubManifestUrl = githubRawBase ? `${githubRawBase}/plugins.min.json` : '';

  useEffect(() => {
    let active = true;
    crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(generatedCode))
      .then((buf) => {
        if (!active) return;
        setSha256(
          Array.from(new Uint8Array(buf))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join(''),
        );
      })
      .catch(() => {
        if (active) setSha256('');
      });
    return () => {
      active = false;
    };
  }, [generatedCode]);

  const manifestJson = useMemo(() => {
    if (githubRawBase) {
      const codeUrl = `${githubRawBase}/${options.pluginId || 'kakuyomu-advanced'}.js`;
      return JSON.stringify(
        [
          {
            id: options.pluginId,
            name: options.pluginName,
            site: 'https://kakuyomu.jp',
            lang: 'Japanese',
            version: options.version,
            url: codeUrl,
            codeUrl,
            iconUrl: `${githubRawBase}/icon.svg`,
            sha256,
          },
        ],
        null,
        2,
      );
    }
    const list = buildChimahonManifest(origin || 'http://localhost:3000', options, sha256);
    return JSON.stringify(list, null, 2);
  }, [githubRawBase, origin, options, sha256]);

  const handleCopyRepo = async () => {
    try {
      await navigator.clipboard.writeText(repoUrl);
      setCopiedRepo(true);
      setTimeout(() => setCopiedRepo(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyGithubRepo = async () => {
    if (!githubManifestUrl) return;
    try {
      await navigator.clipboard.writeText(githubManifestUrl);
      setCopiedGithubRepo(true);
      setTimeout(() => setCopiedGithubRepo(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadManifest = () => {
    const blob = new Blob([manifestJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plugins.min.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Chimahon Novel Extension Repository
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            This server hosts a live{' '}
            <code className="font-mono text-xs text-slate-800">plugins.min.json</code> index matching Chimahon&apos;s{' '}
            <code className="font-mono text-xs text-slate-800">NovelPluginManager</code> descriptor format with real SHA-256 verification.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadManifest}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 min-h-[40px] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download plugins.min.json</span>
          </button>
          <a
            href="https://github.com/Chimahon/chimahon"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 min-h-[40px] whitespace-nowrap"
          >
            <span>Chimahon GitHub</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Live Repository Endpoint */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Hosted Repository URL
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Paste this URL directly into Chimahon under Novel Extension Repositories, or connect your GitHub repository below.
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="flex-1 truncate rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-800">
              {repoUrl}
            </code>
            <button
              type="button"
              onClick={handleCopyRepo}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {copiedRepo ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copied URL</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Repo URL</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <label
            htmlFor="github-repo-url-input"
            className="block font-display text-sm font-semibold text-slate-900"
          >
            GitHub Repository URL
          </label>
          <p className="mt-1 text-xs text-slate-600">
            Enter your GitHub repository (e.g.{' '}
            <code className="font-mono text-slate-800">https://github.com/username/repo</code>) to derive its raw Chimahon repository URL and update the downloadable manifest.
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="github-repo-url-input"
              type="text"
              value={githubRepoInput}
              onChange={(e) => setGithubRepoInput(e.target.value)}
              placeholder="https://github.com/username/chimahon-kakuyomu"
              className="flex-1 rounded-md border border-slate-200 bg-white px-3 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            {githubManifestUrl && (
              <button
                type="button"
                onClick={handleCopyGithubRepo}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 min-h-[40px]"
              >
                {copiedGithubRepo ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Copied GitHub URL</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Raw Repo URL</span>
                  </>
                )}
              </button>
            )}
          </div>

          {githubManifestUrl && (
            <code className="mt-2 block truncate rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-blue-700">
              {githubManifestUrl}
            </code>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Installation Steps + Search Operators */}
        <div className="space-y-6 lg:col-span-6">
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Install in Chimahon Android
            </h2>
            <ol className="mt-3 space-y-3 text-sm text-slate-700">
              <li>
                <span className="font-semibold text-slate-900">01. Open Novel Sources:</span>{' '}
                In Chimahon, open the Browse tab and switch to Novel Extensions.
              </li>
              <li>
                <span className="font-semibold text-slate-900">02. Add Extension Repository:</span>{' '}
                Open Extension Repos, tap Add, and paste the hosted{' '}
                <code className="font-mono text-xs">plugins.min.json</code> URL above.
              </li>
              <li>
                <span className="font-semibold text-slate-900">03. Install Kakuyomu:</span>{' '}
                Refresh the extension catalog and install{' '}
                <span className="font-medium">{options.pluginName}</span>.
              </li>
              <li>
                <span className="font-semibold text-slate-900">04. Read with Yomitan:</span>{' '}
                Use either the Filter sheet inside Chimahon or inline operators in the search box to find target-length Japanese novels, then tap any word while reading for instant dictionary lookup and Anki mining.
              </li>
            </ol>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Inline Search Operators (Supported in Chimahon Search Bar)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Because Chimahon invokes <code className="font-mono">searchNovels(query, page)</code> when text is entered, the plugin parses these prefixes directly from your search query:
            </p>
            <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
              {INLINE_OPERATORS.map((op) => (
                <div key={op.syntax} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <code className="font-mono text-xs font-semibold text-blue-700 shrink-0">
                    {op.syntax}
                  </code>
                  <span className="text-xs text-slate-600 sm:text-right">{op.description}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Live Manifest JSON */}
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950 text-slate-100 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs text-slate-400">
            <span className="font-mono">plugins.min.json</span>
            <span className="font-mono">NovelPluginDescriptor[]</span>
          </div>
          <pre className="overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
            <code>{manifestJson}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}

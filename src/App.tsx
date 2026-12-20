import { useEffect, useMemo, useState } from 'react';
import { AdvancedSearchView } from './components/AdvancedSearchView.tsx';
import { ChimahonRepoView } from './components/ChimahonRepoView.tsx';
import { ExtensionBuilderView } from './components/ExtensionBuilderView.tsx';
import { NovelDrawer } from './components/NovelDrawer.tsx';
import { PluginSandboxView } from './components/PluginSandboxView.tsx';
import { TopBar, type WorkspaceTab } from './components/TopBar.tsx';
import type { KakuyomuNovelSummary } from './shared/kakuyomu.ts';
import {
  DEFAULT_PLUGIN_OPTIONS,
  generateChimahonKakuyomuPlugin,
  type PluginBuildOptions,
} from './shared/pluginGenerator.ts';

const STORAGE_KEY = 'chimahon_kakuyomu_plugin_options_v6';

function loadInitialOptions(): PluginBuildOptions {
  if (typeof window === 'undefined') return DEFAULT_PLUGIN_OPTIONS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PLUGIN_OPTIONS;
    const parsed = JSON.parse(raw) as Partial<PluginBuildOptions>;
    return { ...DEFAULT_PLUGIN_OPTIONS, ...parsed };
  } catch {
    return DEFAULT_PLUGIN_OPTIONS;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('search');
  const [pluginOptions, setPluginOptions] = useState<PluginBuildOptions>(loadInitialOptions);
  const [selectedNovel, setSelectedNovel] = useState<KakuyomuNovelSummary | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pluginOptions));
    } catch {
      // Ignore storage quota errors
    }
  }, [pluginOptions]);

  const generatedCode = useMemo(
    () => generateChimahonKakuyomuPlugin(pluginOptions),
    [pluginOptions],
  );

  const handleDownloadPlugin = () => {
    const blob = new Blob([generatedCode], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pluginOptions.pluginId || 'kakuyomu-advanced'}.js`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onDownloadPlugin={handleDownloadPlugin}
      />

      <main className="flex-1">
        {activeTab === 'search' && (
          <AdvancedSearchView onSelectNovel={setSelectedNovel} />
        )}
        {activeTab === 'builder' && (
          <ExtensionBuilderView
            options={pluginOptions}
            onChangeOptions={setPluginOptions}
            generatedCode={generatedCode}
            onDownloadPlugin={handleDownloadPlugin}
          />
        )}
        {activeTab === 'repo' && (
          <ChimahonRepoView
            options={pluginOptions}
            generatedCode={generatedCode}
          />
        )}
        {activeTab === 'sandbox' && (
          <PluginSandboxView options={pluginOptions} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Chimahon Kakuyomu Extension Studio</span>
          <div className="flex items-center gap-5">
            <a
              href="https://github.com/Chimahon/chimahon"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900"
            >
              Chimahon Repository
            </a>
            <a
              href="https://kakuyomu.jp"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900"
            >
              kakuyomu.jp
            </a>
          </div>
        </div>
      </footer>

      <NovelDrawer novel={selectedNovel} onClose={() => setSelectedNovel(null)} />
    </div>
  );
}

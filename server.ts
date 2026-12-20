import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as cheerio from 'cheerio';
import express, { type Request, type Response } from 'express';
import {
  buildKakuyomuSearchUrl,
  getGenreDisplay,
  KAKUYOMU_DEFAULT_CONTESTS,
  type KakuyomuChapterContent,
  type KakuyomuChapterItem,
  type KakuyomuContest,
  type KakuyomuNovelDetail,
  type KakuyomuNovelSummary,
  type KakuyomuOrderValue,
  type KakuyomuSearchParams,
  type KakuyomuSerialStatus,
} from './src/shared/kakuyomu.ts';
import {
  KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS,
  type KakuyomuKeywordSection,
  type KakuyomuRecommendedKeywords,
} from './src/shared/kakuyomuKeywords.ts';
import {
  buildChimahonManifest,
  DEFAULT_PLUGIN_OPTIONS,
  generateChimahonKakuyomuPlugin,
  type PluginBuildOptions,
} from './src/shared/pluginGenerator.ts';

const PORT = 3000;
const KAKUYOMU_ORIGIN = 'https://kakuyomu.jp';
const USER_AGENT =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

interface ApolloRef {
  __ref?: string;
}

type ApolloRecord = Record<string, unknown>;
type ApolloState = Record<string, ApolloRecord>;

function extractApolloState(html: string): ApolloState | null {
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match || !match[1]) return null;
  try {
    const parsed = JSON.parse(match[1]) as {
      props?: { pageProps?: { __APOLLO_STATE__?: ApolloState } };
    };
    return parsed?.props?.pageProps?.__APOLLO_STATE__ ?? null;
  } catch {
    return null;
  }
}

async function fetchKakuyomuHtml(targetUrl: string): Promise<string> {
  const parsed = new URL(targetUrl);
  if (parsed.origin !== KAKUYOMU_ORIGIN) {
    throw new Error('Blocked non-Kakuyomu origin');
  }
  const response = await fetch(parsed.toString(), {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  });
  if (!response.ok) {
    throw new Error(`Kakuyomu returned HTTP ${response.status}`);
  }
  return await response.text();
}

function mapApolloWorkToSummary(
  work: ApolloRecord,
  apollo: ApolloState,
): KakuyomuNovelSummary {
  const id = String(work.id ?? '');
  const authorRef = (work.author as ApolloRef | undefined)?.__ref;
  const authorObj = authorRef ? apollo[authorRef] : undefined;
  const authorId = String(authorObj?.id ?? '');
  const authorName = String(authorObj?.activityName ?? authorObj?.name ?? 'Unknown');
  const genre = String(work.genre ?? 'OTHERS');
  const genreLabels = getGenreDisplay(genre);
  const firstEpRef = (work.firstPublicEpisodeUnion as ApolloRef | undefined)?.__ref;
  const firstEp = firstEpRef ? apollo[firstEpRef] : undefined;
  const firstEpId = firstEp?.id ? String(firstEp.id) : null;

  const rawTitle = String(work.title ?? `Work ${id}`);
  const cleanWorkTitle = rawTitle
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\r\n\t\u00A0\u2000-\u200A\u202F\u205F\u3000]+/g, ' ')
    .replace(/[\u2010-\u2015\u2212\uFF0D]/g, '-')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    id,
    path: `works/${id}`,
    url: `${KAKUYOMU_ORIGIN}/works/${id}`,
    title: cleanWorkTitle || `Work ${id}`,
    catchphrase: String(work.catchphrase ?? ''),
    introduction: String(work.introduction ?? ''),
    authorId,
    authorName,
    genre,
    genreLabelJa: genreLabels.ja,
    genreLabelEn: genreLabels.en,
    serialStatus: String(work.serialStatus ?? 'RUNNING'),
    publicEpisodeCount: Number(work.publicEpisodeCount ?? 0),
    totalCharacterCount: Number(work.totalCharacterCount ?? 0),
    totalReviewPoint: Number(work.totalReviewPoint ?? 0),
    publishedAt: String(work.publishedAt ?? ''),
    lastEpisodePublishedAt: String(work.lastEpisodePublishedAt ?? ''),
    tagLabels: Array.isArray(work.tagLabels)
      ? work.tagLabels.map((t) => String(t))
      : [],
    flags: {
      isCruel: Boolean(work.isCruel),
      isViolent: Boolean(work.isViolent),
      isSexual: Boolean(work.isSexual),
      hasPublication: Boolean(work.hasPublication),
    },
    firstEpisodePath: firstEpId ? `works/${id}/episodes/${firstEpId}` : null,
  };
}

function parsePluginOptionsFromQuery(query: Request['query']): PluginBuildOptions {
  const orderParam = String(query.defaultOrder ?? DEFAULT_PLUGIN_OPTIONS.defaultOrder);
  const validOrders: readonly KakuyomuOrderValue[] = [
    'weekly_ranking',
    'popular',
    'last_episode_published_at',
    'published_at',
  ];
  const defaultOrder = validOrders.includes(orderParam as KakuyomuOrderValue)
    ? (orderParam as KakuyomuOrderValue)
    : DEFAULT_PLUGIN_OPTIONS.defaultOrder;

  return {
    pluginId:
      typeof query.pluginId === 'string' && query.pluginId.trim()
        ? query.pluginId.trim()
        : DEFAULT_PLUGIN_OPTIONS.pluginId,
    pluginName:
      typeof query.pluginName === 'string' && query.pluginName.trim()
        ? query.pluginName.trim()
        : DEFAULT_PLUGIN_OPTIONS.pluginName,
    version:
      typeof query.version === 'string' && query.version.trim()
        ? query.version.trim()
        : DEFAULT_PLUGIN_OPTIONS.version,
    defaultOrder,
    rubyMode: query.rubyMode === 'strip' ? 'strip' : 'preserve',
    includeStatsInSummary: query.includeStatsInSummary !== 'false',
    defaultExcludeCruel: query.defaultExcludeCruel === 'true',
  };
}

function resolveRequestOrigin(req: Request): string {
  if (process.env.APP_URL && process.env.APP_URL.startsWith('http')) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function parseCsvList(raw: unknown): string[] {
  if (typeof raw !== 'string' || !raw.trim()) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function createServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  interface CachedSearchMeta {
    contests: KakuyomuContest[];
    recommendedKeywords: KakuyomuRecommendedKeywords;
    source: 'live' | 'fallback';
    fetchedAt: number;
  }

  let cachedSearchMeta: CachedSearchMeta | null = null;
  const SEARCH_META_CACHE_MS = 15 * 60 * 1000;

  function parseKeywordSections(
    apollo: ApolloState,
    rootRefs: unknown,
  ): KakuyomuKeywordSection[] {
    if (!Array.isArray(rootRefs)) return [];
    const sections: KakuyomuKeywordSection[] = [];
    for (const ref of rootRefs) {
      const refKey = (ref as ApolloRef | undefined)?.__ref;
      const obj = refKey ? apollo[refKey] : (ref as ApolloRecord | undefined);
      if (!obj) continue;
      const id = String(obj.id ?? '');
      const title = typeof obj.title === 'string' ? obj.title : '';
      const rawKeywords = Array.isArray(obj.keywords) ? obj.keywords : [];
      const keywords = rawKeywords
        .map((k) => (typeof k === 'string' ? k.trim() : ''))
        .filter(Boolean);
      if (title && keywords.length > 0) {
        sections.push({ id, title, keywords });
      }
    }
    return sections;
  }

  async function getKakuyomuSearchMeta(): Promise<CachedSearchMeta> {
    const now = Date.now();
    if (cachedSearchMeta && now - cachedSearchMeta.fetchedAt < SEARCH_META_CACHE_MS) {
      return cachedSearchMeta;
    }

    try {
      const html = await fetchKakuyomuHtml(`${KAKUYOMU_ORIGIN}/search`);
      const apollo = extractApolloState(html);
      if (!apollo) {
        return {
          contests: [...KAKUYOMU_DEFAULT_CONTESTS],
          recommendedKeywords: KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS,
          source: 'fallback',
          fetchedAt: now,
        };
      }

      const contests: KakuyomuContest[] = [];
      for (const key of Object.keys(apollo)) {
        if (!key.startsWith('Contest:')) continue;
        const c = apollo[key];
        const pathSegment = typeof c?.pathSegment === 'string' ? c.pathSegment : '';
        const title = typeof c?.title === 'string' ? c.title : '';
        if (!pathSegment || !title) continue;
        const rawCats = Array.isArray(c.categories) ? c.categories : [];
        const categories = rawCats
          .map((cat) => {
            const obj = cat as Record<string, unknown>;
            const number = Number(obj?.number);
            const name = typeof obj?.name === 'string' ? obj.name : '';
            return Number.isFinite(number) && number > 0 && name ? { number, name } : null;
          })
          .filter((item): item is { number: number; name: string } => item !== null);
        contests.push({ pathSegment, title, categories });
      }

      const root = apollo.ROOT_QUERY ?? {};
      const character = parseKeywordSections(apollo, root.characterRecommendedKeywordSections);
      const story = parseKeywordSections(apollo, root.storyRecommendedKeywordSections);
      const misc = parseKeywordSections(apollo, root.miscRecommendedKeywordSections);

      const meta: CachedSearchMeta = {
        contests: contests.length > 0 ? contests : [...KAKUYOMU_DEFAULT_CONTESTS],
        recommendedKeywords: {
          character:
            character.length > 0 ? character : KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS.character,
          story: story.length > 0 ? story : KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS.story,
          misc: misc.length > 0 ? misc : KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS.misc,
        },
        source: contests.length > 0 || character.length > 0 ? 'live' : 'fallback',
        fetchedAt: now,
      };
      cachedSearchMeta = meta;
      return meta;
    } catch {
      return {
        contests: [...KAKUYOMU_DEFAULT_CONTESTS],
        recommendedKeywords: KAKUYOMU_DEFAULT_RECOMMENDED_KEYWORDS,
        source: 'fallback',
        fetchedAt: now,
      };
    }
  }

  app.get('/api/kakuyomu/search-meta', async (_req: Request, res: Response) => {
    const meta = await getKakuyomuSearchMeta();
    res.json({
      contests: meta.contests,
      recommendedKeywords: meta.recommendedKeywords,
      source: meta.source,
    });
  });

  app.get('/api/kakuyomu/contests', async (_req: Request, res: Response) => {
    const meta = await getKakuyomuSearchMeta();
    res.json({
      contests: meta.contests,
      source: meta.source,
    });
  });

  app.get('/api/kakuyomu/search', async (req: Request, res: Response) => {
    try {
      const orderRaw = String(req.query.order ?? 'weekly_ranking');
      const order: KakuyomuOrderValue =
        orderRaw === 'popular' ||
        orderRaw === 'last_episode_published_at' ||
        orderRaw === 'published_at'
          ? orderRaw
          : 'weekly_ranking';

      const statusRaw = String(req.query.serialStatus ?? '');
      const serialStatus: KakuyomuSerialStatus =
        statusRaw === 'running' || statusRaw === 'completed' ? statusRaw : '';

      const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1);

      const searchParams: KakuyomuSearchParams = {
        q: typeof req.query.q === 'string' ? req.query.q : '',
        exQ: typeof req.query.exQ === 'string' ? req.query.exQ : '',
        order,
        genres: parseCsvList(req.query.genres),
        serialStatus,
        charCountRange:
          typeof req.query.charCountRange === 'string' ? req.query.charCountRange : '',
        charCountMin:
          typeof req.query.charCountMin === 'string' ? req.query.charCountMin : '',
        charCountMax:
          typeof req.query.charCountMax === 'string' ? req.query.charCountMax : '',
        reviewPointRange:
          typeof req.query.reviewPointRange === 'string' ? req.query.reviewPointRange : '',
        reviewPointMin:
          typeof req.query.reviewPointMin === 'string' ? req.query.reviewPointMin : '',
        reviewPointMax:
          typeof req.query.reviewPointMax === 'string' ? req.query.reviewPointMax : '',
        publishedDateRange:
          typeof req.query.publishedDateRange === 'string' ? req.query.publishedDateRange : '',
        publishedDateStart:
          typeof req.query.publishedDateStart === 'string' ? req.query.publishedDateStart : '',
        publishedDateEnd:
          typeof req.query.publishedDateEnd === 'string' ? req.query.publishedDateEnd : '',
        lastEpisodeDateRange:
          typeof req.query.lastEpisodeDateRange === 'string'
            ? req.query.lastEpisodeDateRange
            : '',
        lastEpisodeDateStart:
          typeof req.query.lastEpisodeDateStart === 'string'
            ? req.query.lastEpisodeDateStart
            : '',
        lastEpisodeDateEnd:
          typeof req.query.lastEpisodeDateEnd === 'string' ? req.query.lastEpisodeDateEnd : '',
        contestPathSegment:
          typeof req.query.contestPathSegment === 'string' ? req.query.contestPathSegment : '',
        contestCategoryNumber:
          typeof req.query.contestCategoryNumber === 'string'
            ? req.query.contestCategoryNumber
            : '',
        inclusionConditions: parseCsvList(req.query.inclusionConditions),
        exclusionConditions: parseCsvList(req.query.exclusionConditions),
        page,
      };

      const searchUrl = buildKakuyomuSearchUrl(searchParams);
      const html = await fetchKakuyomuHtml(searchUrl);
      const apollo = extractApolloState(html);
      if (!apollo) {
        res.status(502).json({ error: 'Unable to parse Kakuyomu search payload' });
        return;
      }

      const root = apollo.ROOT_QUERY ?? {};
      const searchKey = Object.keys(root).find((k) => k.startsWith('searchWorks('));
      const connection = searchKey
        ? (root[searchKey] as {
            nodes?: ApolloRef[];
            pageInfo?: { hasNextPage?: boolean };
            totalCount?: number;
          })
        : undefined;

      const nodes = Array.isArray(connection?.nodes) ? connection.nodes : [];
      const works: KakuyomuNovelSummary[] = [];
      for (const ref of nodes) {
        if (!ref.__ref) continue;
        const work = apollo[ref.__ref];
        if (!work || !work.id) continue;
        works.push(mapApolloWorkToSummary(work, apollo));
      }

      res.json({
        searchUrl,
        page,
        totalCount:
          typeof connection?.totalCount === 'number' ? connection.totalCount : undefined,
        hasNextPage: connection?.pageInfo?.hasNextPage ?? works.length >= 20,
        works,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Search request failed';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/kakuyomu/novel/:workId', async (req: Request, res: Response) => {
    const workId = String(req.params.workId ?? '');
    if (!/^[0-9]+$/.test(workId)) {
      res.status(400).json({ error: 'Invalid Kakuyomu work ID' });
      return;
    }

    try {
      const html = await fetchKakuyomuHtml(`${KAKUYOMU_ORIGIN}/works/${workId}`);
      const apollo = extractApolloState(html);
      if (!apollo) {
        res.status(502).json({ error: 'Unable to parse Kakuyomu work page' });
        return;
      }

      const work = apollo[`Work:${workId}`];
      if (!work) {
        res.status(404).json({ error: 'Novel not found on Kakuyomu' });
        return;
      }

      const summary = mapApolloWorkToSummary(work, apollo);
      const tocUnions = (work.tableOfContentsV2 ?? work.tableOfContents ?? []) as ApolloRef[];
      const chapters: KakuyomuChapterItem[] = [];
      const seen = new Set<string>();
      let idx = 0;

      for (const unionRef of tocUnions) {
        if (!unionRef.__ref) continue;
        const tocChapter = apollo[unionRef.__ref];
        if (!tocChapter) continue;
        const chapterMetaRef = (tocChapter.chapter as ApolloRef | undefined)?.__ref;
        const chapterMeta = chapterMetaRef ? apollo[chapterMetaRef] : undefined;
        const sectionTitle = chapterMeta?.title ? String(chapterMeta.title) : '';
        const epRefs = Array.isArray(tocChapter.episodeUnions)
          ? (tocChapter.episodeUnions as ApolloRef[])
          : [];

        for (const epRef of epRefs) {
          if (!epRef.__ref) continue;
          const ep = apollo[epRef.__ref];
          if (!ep || !ep.id) continue;
          const epId = String(ep.id);
          if (seen.has(epId)) continue;
          seen.add(epId);
          idx += 1;
          chapters.push({
            id: epId,
            title: String(ep.title ?? `Episode ${idx}`),
            path: `works/${workId}/episodes/${epId}`,
            chapterSection: sectionTitle,
            publishedAt: String(ep.publishedAt ?? ''),
            chapterNumber: idx,
          });
        }
      }

      const detail: KakuyomuNovelDetail = {
        ...summary,
        chapters,
      };
      res.json(detail);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load novel';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/kakuyomu/chapter/:workId/:episodeId', async (req: Request, res: Response) => {
    const workId = String(req.params.workId ?? '');
    const episodeId = String(req.params.episodeId ?? '');
    if (!/^[0-9]+$/.test(workId) || !/^[0-9]+$/.test(episodeId)) {
      res.status(400).json({ error: 'Invalid work or episode ID' });
      return;
    }

    try {
      const html = await fetchKakuyomuHtml(
        `${KAKUYOMU_ORIGIN}/works/${workId}/episodes/${episodeId}`,
      );
      const $ = cheerio.load(html);
      const workTitle = $('a[href="/works/' + workId + '"]')
        .first()
        .text()
        .trim();
      const episodeTitle = $('.widget-episodeTitle').first().text().trim();
      const publishedAt = $('time[datetime]').first().attr('datetime') ?? '';
      const body = $('.widget-episodeBody').first();

      if (!body.length) {
        res.status(502).json({ error: 'Episode body not found on Kakuyomu' });
        return;
      }

      const paragraphs: string[] = [];
      const plainLines: string[] = [];
      body.find('p').each((_, el) => {
        const $el = $(el);
        if ($el.hasClass('blank')) {
          paragraphs.push('<p class="h-4"></p>');
          plainLines.push('');
        } else {
          const inner = $el.html() ?? '';
          paragraphs.push(`<p>${inner}</p>`);
          const clone = $el.clone();
          clone.find('rt, rp').remove();
          plainLines.push(clone.text());
        }
      });

      const prevHref = $('#contentMain-previousEpisode').attr('href') ?? '';
      const nextHref = $('#contentMain-nextEpisode').attr('href') ?? '';
      const prevMatch = prevHref.match(/\/episodes\/([0-9]+)/);
      const nextMatch = nextHref.match(/\/episodes\/([0-9]+)/);

      const plainText = plainLines.join('\n').trim();
      const payload: KakuyomuChapterContent = {
        workId,
        episodeId,
        workTitle,
        episodeTitle,
        publishedAt,
        html: paragraphs.join('\n'),
        plainText,
        characterCount: plainText.replace(/\s+/g, '').length,
        prevEpisodeId: prevMatch ? prevMatch[1] : null,
        nextEpisodeId: nextMatch ? nextMatch[1] : null,
      };
      res.json(payload);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load chapter';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/chimahon/icon.svg', (_req: Request, res: Response) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" fill="none">
  <rect width="256" height="256" rx="48" fill="#1D4ED8"/>
  <rect x="20" y="20" width="216" height="216" rx="34" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
  <path d="M68 74C68 65.1634 75.1634 58 84 58H118C123.523 58 128 62.4772 128 68V192C128 186.477 123.523 182 118 182H84C75.1634 182 68 189.163 68 198V74Z" fill="white" fill-opacity="0.95"/>
  <path d="M188 74C188 65.1634 180.837 58 172 58H138C132.477 58 128 62.4772 128 68V192C128 186.477 132.477 182 138 182H172C180.837 182 188 189.163 188 198V74Z" fill="white" fill-opacity="0.82"/>
  <circle cx="192" cy="192" r="24" fill="#0F172A"/>
  <path d="M182 192H202M192 182V202" stroke="white" stroke-width="4" stroke-linecap="round"/>
</svg>`;
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.send(svg);
  });

  app.get('/chimahon/kakuyomu-advanced.js', (req: Request, res: Response) => {
    const opts = parsePluginOptionsFromQuery(req.query);
    const code = generateChimahonKakuyomuPlugin(opts);
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${opts.pluginId}.js"`,
    );
    res.send(code);
  });

  const handleManifest = (req: Request, res: Response) => {
    const opts = parsePluginOptionsFromQuery(req.query);
    const code = generateChimahonKakuyomuPlugin(opts);
    const sha256 = crypto.createHash('sha256').update(code, 'utf8').digest('hex');
    const origin = resolveRequestOrigin(req);
    const manifest = buildChimahonManifest(origin, opts, sha256);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json(manifest);
  };

  app.get('/chimahon/plugins.min.json', handleManifest);
  app.get('/chimahon/plugins.json', handleManifest);
  app.get('/chimahon/index.min.json', handleManifest);

  app.post('/api/plugin/test', async (req: Request, res: Response) => {
    const started = Date.now();
    try {
      const body = (req.body ?? {}) as {
        method?: string;
        options?: Partial<PluginBuildOptions>;
        args?: {
          page?: number;
          showLatestNovels?: boolean;
          searchTerm?: string;
          novelPath?: string;
          chapterPath?: string;
          filters?: Record<string, unknown>;
        };
      };

      const opts: PluginBuildOptions = {
        ...DEFAULT_PLUGIN_OPTIONS,
        ...(body.options ?? {}),
      };
      const code = generateChimahonKakuyomuPlugin(opts);

      const sandboxExports: Record<string, unknown> = {};
      const sandboxModule = { exports: sandboxExports };
      const logs: string[] = [];

      const safeFetchApi = async (rawUrl: string) => {
        const parsed = new URL(rawUrl);
        if (parsed.origin !== KAKUYOMU_ORIGIN) {
          throw new Error(`Sandbox blocked external URL: ${parsed.origin}`);
        }
        logs.push(`GET ${parsed.toString()}`);
        const resp = await fetch(parsed.toString(), {
          headers: {
            'User-Agent': USER_AGENT,
            'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8',
          },
        });
        const textBody = await resp.text();
        return {
          ok: resp.ok,
          status: resp.status,
          text: async () => textBody,
          json: async () => JSON.parse(textBody) as unknown,
        };
      };

      const context = vm.createContext({
        exports: sandboxExports,
        module: sandboxModule,
        require: (modName: string) => {
          if (modName === 'cheerio') return cheerio;
          if (modName === '@libs/fetch') return { fetchApi: safeFetchApi };
          throw new Error(`Unsupported module in Chimahon runtime: ${modName}`);
        },
        fetch: safeFetchApi,
        console: {
          log: (...items: unknown[]) => logs.push(items.map(String).join(' ')),
          warn: (...items: unknown[]) => logs.push(items.map(String).join(' ')),
          error: (...items: unknown[]) => logs.push(items.map(String).join(' ')),
        },
        URL,
        URLSearchParams,
      });

      vm.runInContext(code, context, { timeout: 5000 });
      const PluginCtor = (sandboxModule.exports as { default?: new () => Record<string, unknown> })
        .default;
      if (typeof PluginCtor !== 'function') {
        res.status(500).json({ error: 'Generated plugin has no default constructor export' });
        return;
      }

      const instance = new PluginCtor() as {
        id: string;
        name: string;
        version: string;
        filters: Record<string, unknown>;
        popularNovels: (page: number, options: Record<string, unknown>) => Promise<unknown>;
        searchNovels: (term: string, page: number) => Promise<unknown>;
        parseNovel: (novelPath: string) => Promise<unknown>;
        parseChapter: (chapterPath: string) => Promise<unknown>;
      };

      const method = body.method ?? 'popularNovels';
      const args = body.args ?? {};
      let result: unknown;

      if (method === 'popularNovels') {
        result = await instance.popularNovels(args.page ?? 1, {
          showLatestNovels: Boolean(args.showLatestNovels),
          filters: args.filters ?? instance.filters,
        });
      } else if (method === 'searchNovels') {
        result = await instance.searchNovels(args.searchTerm ?? '異世界', args.page ?? 1);
      } else if (method === 'parseNovel') {
        result = await instance.parseNovel(args.novelPath ?? 'works/11054822666709953923');
      } else if (method === 'parseChapter') {
        result = await instance.parseChapter(
          args.chapterPath ?? 'works/11054822666709953923/episodes/11054822666710018363',
        );
      } else if (method === 'filters') {
        result = instance.filters;
      } else {
        res.status(400).json({ error: `Unknown plugin method: ${method}` });
        return;
      }

      res.json({
        method,
        durationMs: Date.now() - started,
        pluginMeta: {
          id: instance.id,
          name: instance.name,
          version: instance.version,
        },
        requests: logs,
        result,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Plugin sandbox execution failed';
      res.status(500).json({
        error: msg,
        durationMs: Date.now() - started,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chimahon Kakuyomu Extension server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

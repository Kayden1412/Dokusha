import type { KakuyomuOrderValue } from './kakuyomu.ts';

export interface PluginBuildOptions {
  pluginId: string;
  pluginName: string;
  version: string;
  defaultOrder: KakuyomuOrderValue;
  rubyMode: 'preserve' | 'strip';
  includeStatsInSummary: boolean;
  defaultExcludeCruel: boolean;
}

export const DEFAULT_PLUGIN_OPTIONS: PluginBuildOptions = {
  pluginId: 'kakuyomu-advanced',
  pluginName: 'Kakuyomu (Fixed)',
  version: '1.1.3',
  defaultOrder: 'weekly_ranking',
  rubyMode: 'preserve',
  includeStatsInSummary: true,
  defaultExcludeCruel: false,
};

export function generateChimahonKakuyomuPlugin(
  opts: PluginBuildOptions = DEFAULT_PLUGIN_OPTIONS,
): string {
  const safeId = opts.pluginId.replace(/[^a-zA-Z0-9._-]/g, '') || 'kakuyomu-advanced';
  const safeName = opts.pluginName.replace(/['"\\]/g, '') || 'Kakuyomu (Fixed)';
  const safeVersion = opts.version.replace(/[^0-9.a-zA-Z-]/g, '') || '1.1.3';
  const stripRuby = opts.rubyMode === 'strip';
  const includeStats = opts.includeStatsInSummary;
  const defaultOrder = opts.defaultOrder;
  const defaultExcludeCruel = opts.defaultExcludeCruel;

  return `'use strict';

Object.defineProperty(exports, '__esModule', { value: true });

var cheerio = require('cheerio');
var fetchLib = null;
try {
  fetchLib = require('@libs/fetch');
} catch (e) {}
var fetchApi =
  (fetchLib && typeof fetchLib.fetchApi === 'function' && fetchLib.fetchApi) ||
  (typeof fetch === 'function' ? fetch : null);

var SITE = 'https://kakuyomu.jp';
var DEFAULT_COVER = 'https://kakuyomu.jp/images/brand/favicons/app-256.png';
var DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8',
};

function formatInt(num) {
  return String(Math.floor(Number(num) || 0)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',');
}

function cleanTitle(raw) {
  return String(raw || '')
    .replace(/[\\u200B-\\u200D\\uFEFF]/g, '')
    .replace(/[\\r\\n\\t\\u00A0\\u2000-\\u200A\\u202F\\u205F\\u3000]+/g, ' ')
    .replace(/[\\u2010-\\u2015\\u2212\\uFF0D]/g, '-')
    .replace(/\\s{2,}/g, ' ')
    .trim();
}

var GENRE_LABELS = {
  FANTASY: '異世界ファンタジー',
  ACTION: '現代ファンタジー',
  SF: 'SF',
  LOVE_STORY: '恋愛',
  ROMANCE: 'ラブコメ',
  DRAMA: '現代ドラマ',
  HORROR: 'ホラー',
  MYSTERY: 'ミステリー',
  NONFICTION: 'エッセイ・ノンフィクション',
  HISTORY: '歴史・時代・伝奇',
  CRITICISM: '創作論・評論',
  OTHERS: '詩・童話・その他',
  MAHO: '魔法のiらんど',
  FAN_FICTION: '二次創作',
};

var ORDER_VALUE_MAP = {
  weekly_ranking: 'weekly_ranking',
  'Weekly Ranking': 'weekly_ranking',
  '週間ランキング': 'weekly_ranking',
  popular: 'popular',
  'All-Time Popular': 'popular',
  '累計ランキング': 'popular',
  last_episode_published_at: 'last_episode_published_at',
  'Recently Updated': 'last_episode_published_at',
  '更新順': 'last_episode_published_at',
  published_at: 'published_at',
  'Newly Published': 'published_at',
  '新作順': 'published_at',
};

var STATUS_VALUE_MAP = {
  '': '',
  All: '',
  'すべて': '',
  running: 'running',
  Ongoing: 'running',
  '連載中': 'running',
  completed: 'completed',
  Completed: 'completed',
  '完結済': 'completed',
};

var CHAR_RANGE_VALUE_MAP = {
  '': '',
  'Any length': '',
  '-10000': '-10000',
  'Up to 10k chars': '-10000',
  '10000-50000': '10000-50000',
  '10k - 50k chars': '10000-50000',
  '50000-100000': '50000-100000',
  '50k - 100k chars': '50000-100000',
  '100000-500000': '100000-500000',
  '100k - 500k chars': '100000-500000',
  '500000-1000000': '500000-1000000',
  '500k - 1M chars': '500000-1000000',
  '1000000-': '1000000-',
  '1M+ chars': '1000000-',
};

var DATE_RANGE_VALUE_MAP = {
  '': '',
  'Any time': '',
  '1days': '1days',
  'Past 24 hours': '1days',
  '7days': '7days',
  'Past 7 days': '7days',
  '1months': '1months',
  'Past month': '1months',
  '3months': '3months',
  'Past 3 months': '3months',
  '1years': '1years',
  'Past year': '1years',
};

var GENRE_VALUE_MAP = {
  fantasy: 'fantasy',
  'Isekai Fantasy (異世界ファンタジー)': 'fantasy',
  action: 'action',
  'Modern Fantasy (現代ファンタジー)': 'action',
  sf: 'sf',
  'Sci-Fi (SF)': 'sf',
  love_story: 'love_story',
  'Romance (恋愛)': 'love_story',
  romance: 'romance',
  'Rom-Com (ラブコメ)': 'romance',
  drama: 'drama',
  'Modern Drama (現代ドラマ)': 'drama',
  horror: 'horror',
  'Horror (ホラー)': 'horror',
  mystery: 'mystery',
  'Mystery (ミステリー)': 'mystery',
  nonfiction: 'nonfiction',
  'Essay & Nonfiction (エッセイ)': 'nonfiction',
  history: 'history',
  'History & Period (歴史・時代)': 'history',
  criticism: 'criticism',
  'Criticism (創作論・評論)': 'criticism',
  others: 'others',
  'Poetry & Others (詩・童話)': 'others',
  maho: 'maho',
  'Maho no i-land (魔法のiらんど)': 'maho',
  fan_fiction: 'fan_fiction',
  'Fan Fiction (二次創作)': 'fan_fiction',
};

var CONDITION_VALUE_MAP = {
  cruel: 'cruel',
  'Cruel Depictions (残酷描写)': 'cruel',
  violent: 'violent',
  'Violent Depictions (暴力描写)': 'violent',
  sexual: 'sexual',
  'Sexual Depictions (性描写)': 'sexual',
  has_publication: 'has_publication',
  'Published / Adapted (書籍化)': 'has_publication',
  contest_awarded: 'contest_awarded',
  'Contest Awarded (コンテスト受賞)': 'contest_awarded',
  next: 'next',
  'Kakuyomu Next (ネクスト掲載)': 'next',
  feature: 'feature',
  'Featured Work (特集)': 'feature',
};

function extractNextData(html) {
  if (!html) return null;
  var marker = '<script id="__NEXT_DATA__"';
  var startIdx = html.indexOf(marker);
  if (startIdx === -1) return null;
  var openEnd = html.indexOf('>', startIdx);
  if (openEnd === -1) return null;
  var closeIdx = html.indexOf('</script>', openEnd + 1);
  if (closeIdx === -1) return null;
  var rawJson = html.slice(openEnd + 1, closeIdx);
  try {
    return JSON.parse(rawJson);
  } catch (e) {
    return null;
  }
}

function getFilterValue(filters, keys) {
  if (!filters) return undefined;
  for (var i = 0; i < keys.length; i++) {
    var entry = filters[keys[i]];
    if (entry !== undefined && entry !== null) {
      if (typeof entry === 'object' && !Array.isArray(entry) && 'value' in entry) {
        return entry.value;
      }
      return entry;
    }
  }
  return undefined;
}

function mapArrayValues(raw, valueMap) {
  if (!Array.isArray(raw)) return [];
  var out = [];
  for (var i = 0; i < raw.length; i++) {
    var item = raw[i];
    var mapped = valueMap[item] || String(item).toLowerCase();
    if (mapped && out.indexOf(mapped) === -1) out.push(mapped);
  }
  return out;
}

function parseInlineQuery(rawSearchTerm) {
  var tokens = String(rawSearchTerm || '').trim().split(/\\s+/).filter(Boolean);
  var includeTerms = [];
  var excludeTerms = [];
  var parsed = {
    genres: [],
    status: '',
    order: '',
    minChars: '',
    maxChars: '',
    minStars: '',
    updated: '',
  };

  for (var i = 0; i < tokens.length; i++) {
    var tk = tokens[i];
    var lower = tk.toLowerCase();
    if (lower.indexOf('genre:') === 0) {
      var g = lower.slice(6);
      if (g) parsed.genres.push(g);
    } else if (lower.indexOf('status:') === 0) {
      var st = lower.slice(7);
      if (st === 'ongoing' || st === 'running') parsed.status = 'running';
      if (st === 'completed') parsed.status = 'completed';
    } else if (lower.indexOf('order:') === 0) {
      parsed.order = ORDER_VALUE_MAP[lower.slice(6)] || '';
    } else if (lower.indexOf('min:') === 0) {
      parsed.minChars = lower.slice(4).replace(/[^0-9]/g, '');
    } else if (lower.indexOf('max:') === 0) {
      parsed.maxChars = lower.slice(4).replace(/[^0-9]/g, '');
    } else if (lower.indexOf('stars:') === 0) {
      parsed.minStars = lower.slice(6).replace(/[^0-9]/g, '');
    } else if (lower.indexOf('updated:') === 0) {
      parsed.updated = lower.slice(8);
    } else if (tk.indexOf('-') === 0 && tk.length > 1) {
      excludeTerms.push(tk.slice(1));
    } else {
      includeTerms.push(tk);
    }
  }

  return {
    q: includeTerms.join(' '),
    exQ: excludeTerms.join(' '),
    parsed: parsed,
  };
}

function buildSearchUrl(page, showLatestNovels, filters, searchTerm) {
  var params = [];
  function pushParam(k, v) {
    if (v !== undefined && v !== null && String(v) !== '') {
      params.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(v)));
    }
  }

  var inline = parseInlineQuery(searchTerm);
  var rawKeyword = getFilterValue(filters, ['keyword', 'include_keywords']);
  var q = inline.q || (rawKeyword ? String(rawKeyword).trim() : '');
  pushParam('q', q);

  var rawExQ = getFilterValue(filters, ['exclude_keywords', 'exclude_keyword']);
  var exQ = [inline.exQ, rawExQ ? String(rawExQ).trim() : ''].filter(Boolean).join(' ');
  pushParam('ex_q', exQ);

  var rawOrder = getFilterValue(filters, ['order', 'sort_order']);
  var order = inline.parsed.order ||
    (showLatestNovels ? 'last_episode_published_at' : (ORDER_VALUE_MAP[rawOrder] || '${defaultOrder}'));
  pushParam('order', order);

  var rawGenres = getFilterValue(filters, ['genres', 'genre']);
  var genres = inline.parsed.genres.length > 0
    ? inline.parsed.genres
    : mapArrayValues(rawGenres, GENRE_VALUE_MAP);
  if (genres.length > 0) {
    pushParam('genre_name', genres.join(','));
  }

  var rawStatus = getFilterValue(filters, ['status', 'serial_status']);
  var status = inline.parsed.status || (STATUS_VALUE_MAP[rawStatus] || '');
  if (status) {
    pushParam('serial_status', status);
  }

  var rawCharRange = getFilterValue(filters, ['character_count', 'char_count']);
  var minChars = inline.parsed.minChars || String(getFilterValue(filters, ['min_characters']) || '').replace(/[^0-9]/g, '');
  var maxChars = inline.parsed.maxChars || String(getFilterValue(filters, ['max_characters']) || '').replace(/[^0-9]/g, '');
  if (minChars || maxChars) {
    pushParam('total_character_count_range', 'custom');
    if (minChars) pushParam('total_character_count_min', minChars);
    if (maxChars) pushParam('total_character_count_max', maxChars);
  } else {
    var charRange = CHAR_RANGE_VALUE_MAP[rawCharRange] || '';
    if (charRange) pushParam('total_character_count_range', charRange);
  }

  var minStars = inline.parsed.minStars || String(getFilterValue(filters, ['min_review_points', 'min_stars']) || '').replace(/[^0-9]/g, '');
  if (minStars) {
    pushParam('total_review_point_range', 'custom');
    pushParam('total_review_point_min', minStars);
  }

  var rawUpdated = inline.parsed.updated || DATE_RANGE_VALUE_MAP[getFilterValue(filters, ['last_updated', 'updated_within'])] || '';
  if (rawUpdated) {
    pushParam('last_episode_published_date_range', rawUpdated);
  }

  var rawPublished = DATE_RANGE_VALUE_MAP[getFilterValue(filters, ['published_within', 'published_date'])] || '';
  if (rawPublished) {
    pushParam('published_date_range', rawPublished);
  }

  var includeConds = mapArrayValues(
    getFilterValue(filters, ['include_conditions']),
    CONDITION_VALUE_MAP,
  );
  if (includeConds.length > 0) {
    pushParam('inclusion_conditions', includeConds.join(','));
  }

  var excludeConds = mapArrayValues(
    getFilterValue(filters, ['exclude_conditions']),
    CONDITION_VALUE_MAP,
  );
  var flagSet = { cruel: true, violent: true, sexual: true };
  var otherExcludes = [];
  for (var i = 0; i < excludeConds.length; i++) {
    var c = excludeConds[i];
    if (flagSet[c]) {
      pushParam('exclusion_flag_name', c);
    } else {
      otherExcludes.push(c);
    }
  }
  if (otherExcludes.length > 0) {
    pushParam('exclusion_conditions', otherExcludes.join(','));
  }

  if (page && page > 1) {
    pushParam('page', page);
  }

  return SITE + '/search' + (params.length > 0 ? '?' + params.join('&') : '');
}

function parseSearchResults(html) {
  var nextData = extractNextData(html);
  if (!nextData || !nextData.props || !nextData.props.pageProps || !nextData.props.pageProps.__APOLLO_STATE__) {
    return [];
  }
  var apollo = nextData.props.pageProps.__APOLLO_STATE__;
  var root = apollo.ROOT_QUERY || {};
  var searchConnection = null;
  var rootKeys = Object.keys(root);
  for (var i = 0; i < rootKeys.length; i++) {
    if (rootKeys[i].indexOf('searchWorks(') === 0) {
      searchConnection = root[rootKeys[i]];
      break;
    }
  }
  if (!searchConnection || !Array.isArray(searchConnection.nodes)) {
    return [];
  }

  var novels = [];
  for (var j = 0; j < searchConnection.nodes.length; j++) {
    var refObj = searchConnection.nodes[j];
    var workKey = refObj && refObj.__ref ? refObj.__ref : null;
    var work = workKey ? apollo[workKey] : null;
    if (!work || !work.id) continue;

    var authorRef = work.author && work.author.__ref ? apollo[work.author.__ref] : null;
    var authorName = (authorRef && authorRef.activityName) || (authorRef && authorRef.name) || '';
    var genreLabel = GENRE_LABELS[work.genre] || work.genre || 'カクヨム';
    var statusText = work.serialStatus === 'COMPLETED' ? 'Completed' : 'Ongoing';
    var chars = work.totalCharacterCount || 0;
    var stars = work.totalReviewPoint || 0;
    var eps = work.publicEpisodeCount || 0;
    var statsLine = genreLabel + ' · ' + eps + '話 · ' + formatInt(chars) + '字 · ★' + formatInt(stars);
    var summaryParts = [statsLine];
    if (work.catchphrase) summaryParts.push(work.catchphrase);
    if (work.introduction) summaryParts.push(work.introduction);

    novels.push({
      name: cleanTitle(work.title) || ('Work ' + work.id),
      path: 'works/' + work.id,
      cover: work.adminCoverImageUrl || DEFAULT_COVER,
      author: authorName,
      genres: genreLabel,
      status: statusText,
      summary: summaryParts.join('\\n\\n'),
    });
  }
  return novels;
}

function KakuyomuPlugin() {
  this.id = '${safeId}';
  this.name = '${safeName}';
  this.icon = DEFAULT_COVER;
  this.site = SITE;
  this.version = '${safeVersion}';
  this.filters = {
    sort_order: {
      label: 'Sort Order',
      value: '${defaultOrder}',
      type: 'Picker',
      options: [
        { label: 'Weekly Ranking', value: 'weekly_ranking' },
        { label: 'All-Time Popular', value: 'popular' },
        { label: 'Recently Updated', value: 'last_episode_published_at' },
        { label: 'Newly Published', value: 'published_at' },
      ],
    },
    serial_status: {
      label: 'Serial Status',
      value: '',
      type: 'Picker',
      options: [
        { label: 'All', value: '' },
        { label: 'Ongoing', value: 'running' },
        { label: 'Completed', value: 'completed' },
      ],
    },
    character_count: {
      label: 'Character Count',
      value: '',
      type: 'Picker',
      options: [
        { label: 'Any length', value: '' },
        { label: 'Up to 10k chars', value: '-10000' },
        { label: '10k - 50k chars', value: '10000-50000' },
        { label: '50k - 100k chars', value: '50000-100000' },
        { label: '100k - 500k chars', value: '100000-500000' },
        { label: '500k - 1M chars', value: '500000-1000000' },
        { label: '1M+ chars', value: '1000000-' },
      ],
    },
    min_characters: {
      label: 'Min Characters',
      value: '',
      type: 'TextInput',
    },
    max_characters: {
      label: 'Max Characters',
      value: '',
      type: 'TextInput',
    },
    min_stars: {
      label: 'Min Stars',
      value: '',
      type: 'TextInput',
    },
    last_updated: {
      label: 'Last Updated',
      value: '',
      type: 'Picker',
      options: [
        { label: 'Any time', value: '' },
        { label: 'Past 24 hours', value: '1days' },
        { label: 'Past 7 days', value: '7days' },
        { label: 'Past month', value: '1months' },
        { label: 'Past 3 months', value: '3months' },
        { label: 'Past year', value: '1years' },
      ],
    },
    published_within: {
      label: 'Published Within',
      value: '',
      type: 'Picker',
      options: [
        { label: 'Any time', value: '' },
        { label: 'Past 24 hours', value: '1days' },
        { label: 'Past 7 days', value: '7days' },
        { label: 'Past month', value: '1months' },
        { label: 'Past 3 months', value: '3months' },
        { label: 'Past year', value: '1years' },
      ],
    },
    exclude_keywords: {
      label: 'Exclude Keywords',
      value: '',
      type: 'TextInput',
    },
    genres: {
      label: 'Genres',
      value: [],
      type: 'CheckboxGroup',
      options: [
        { label: 'Isekai Fantasy (異世界ファンタジー)', value: 'fantasy' },
        { label: 'Modern Fantasy (現代ファンタジー)', value: 'action' },
        { label: 'Sci-Fi (SF)', value: 'sf' },
        { label: 'Romance (恋愛)', value: 'love_story' },
        { label: 'Rom-Com (ラブコメ)', value: 'romance' },
        { label: 'Modern Drama (現代ドラマ)', value: 'drama' },
        { label: 'Horror (ホラー)', value: 'horror' },
        { label: 'Mystery (ミステリー)', value: 'mystery' },
        { label: 'Essay & Nonfiction (エッセイ)', value: 'nonfiction' },
        { label: 'History & Period (歴史・時代)', value: 'history' },
        { label: 'Criticism (創作論・評論)', value: 'criticism' },
        { label: 'Poetry & Others (詩・童話)', value: 'others' },
        { label: 'Maho no i-land (魔法のiらんど)', value: 'maho' },
        { label: 'Fan Fiction (二次創作)', value: 'fan_fiction' },
      ],
    },
    include_conditions: {
      label: 'Include Conditions',
      value: [],
      type: 'CheckboxGroup',
      options: [
        { label: 'Published / Adapted (書籍化)', value: 'has_publication' },
        { label: 'Contest Awarded (コンテスト受賞)', value: 'contest_awarded' },
        { label: 'Kakuyomu Next (ネクスト掲載)', value: 'next' },
        { label: 'Featured Work (特集)', value: 'feature' },
        { label: 'Cruel Depictions (残酷描写)', value: 'cruel' },
        { label: 'Violent Depictions (暴力描写)', value: 'violent' },
        { label: 'Sexual Depictions (性描写)', value: 'sexual' },
      ],
    },
    exclude_conditions: {
      label: 'Exclude Conditions',
      value: ${defaultExcludeCruel ? "['Cruel Depictions (残酷描写)']" : '[]'},
      type: 'CheckboxGroup',
      options: [
        { label: 'Cruel Depictions (残酷描写)', value: 'cruel' },
        { label: 'Violent Depictions (暴力描写)', value: 'violent' },
        { label: 'Sexual Depictions (性描写)', value: 'sexual' },
        { label: 'Published / Adapted (書籍化)', value: 'has_publication' },
        { label: 'Contest Awarded (コンテスト受賞)', value: 'contest_awarded' },
      ],
    },
  };
}

KakuyomuPlugin.prototype.popularNovels = async function (pageNo, options) {
  var opts = options || {};
  var url = buildSearchUrl(pageNo || 1, !!opts.showLatestNovels, opts.filters || this.filters, '');
  var res = await fetchApi(url, { headers: DEFAULT_HEADERS });
  var html = await res.text();
  return parseSearchResults(html);
};

KakuyomuPlugin.prototype.searchNovels = async function (searchTerm, pageNo) {
  var url = buildSearchUrl(pageNo || 1, false, this.filters, searchTerm || '');
  var res = await fetchApi(url, { headers: DEFAULT_HEADERS });
  var html = await res.text();
  return parseSearchResults(html);
};

KakuyomuPlugin.prototype.parseNovel = async function (novelPath) {
  var cleanPath = String(novelPath || '').replace(/^\\/+/, '').replace(/^https?:\\/\\/kakuyomu\\.jp\\//, '');
  var workId = cleanPath.replace(/^works\\//, '').split('/')[0];
  var url = SITE + '/works/' + workId;
  var res = await fetchApi(url, { headers: DEFAULT_HEADERS });
  var html = await res.text();

  var nextData = extractNextData(html);
  var apollo = nextData && nextData.props && nextData.props.pageProps && nextData.props.pageProps.__APOLLO_STATE__;
  var work = apollo ? apollo['Work:' + workId] : null;

  var title = cleanTitle(work && work.title) || ('Work ' + workId);
  var authorRef = work && work.author && work.author.__ref ? apollo[work.author.__ref] : null;
  var author = (authorRef && (authorRef.activityName || authorRef.name)) || '';
  var genreLabel = (work && GENRE_LABELS[work.genre]) || (work && work.genre) || 'カクヨム';
  var status = work && work.serialStatus === 'COMPLETED' ? 'Completed' : 'Ongoing';

  var tags = (work && Array.isArray(work.tagLabels) ? work.tagLabels : []).join(', ');
  var summaryLines = [];
  if (work && work.catchphrase) summaryLines.push(work.catchphrase);
  if (work && work.introduction) summaryLines.push(work.introduction);
  ${includeStats ? `if (work) {
    var stats = [
      '文字数: ' + formatInt(work.totalCharacterCount || 0) + '字',
      '話数: ' + Number(work.publicEpisodeCount || 0) + '話',
      '評価: ★' + formatInt(work.totalReviewPoint || 0),
    ];
    if (tags) stats.push('タグ: ' + tags);
    summaryLines.push(stats.join(' / '));
  }` : ''}

  var chapters = [];
  if (apollo) {
    var tocUnions = (work && (work.tableOfContentsV2 || work.tableOfContents)) || [];
    var seen = {};
    var epIndex = 0;

    for (var i = 0; i < tocUnions.length; i++) {
      var tocRef = tocUnions[i] && tocUnions[i].__ref ? apollo[tocUnions[i].__ref] : null;
      if (!tocRef) continue;
      var chapterObj = tocRef.chapter && tocRef.chapter.__ref ? apollo[tocRef.chapter.__ref] : null;
      var sectionName = chapterObj && chapterObj.title ? cleanTitle(chapterObj.title) : undefined;
      var epRefs = tocRef.episodeUnions || [];
      for (var j = 0; j < epRefs.length; j++) {
        var ep = epRefs[j] && epRefs[j].__ref ? apollo[epRefs[j].__ref] : null;
        if (!ep || !ep.id || seen[ep.id]) continue;
        seen[ep.id] = true;
        epIndex += 1;
        chapters.push({
          name: cleanTitle(ep.title) || ('Episode ' + epIndex),
          path: 'works/' + workId + '/episodes/' + ep.id,
          releaseTime: ep.publishedAt || undefined,
          chapterNumber: epIndex,
          scanlator: sectionName,
        });
      }
    }

    if (chapters.length === 0) {
      var keys = Object.keys(apollo);
      for (var k = 0; k < keys.length; k++) {
        if (keys[k].indexOf('Episode:') === 0) {
          var ep2 = apollo[keys[k]];
          if (ep2 && ep2.id && !seen[ep2.id]) {
            seen[ep2.id] = true;
            epIndex += 1;
            chapters.push({
              name: cleanTitle(ep2.title) || ('Episode ' + epIndex),
              path: 'works/' + workId + '/episodes/' + ep2.id,
              releaseTime: ep2.publishedAt || undefined,
              chapterNumber: epIndex,
            });
          }
        }
      }
    }
  }

  return {
    path: 'works/' + workId,
    name: title,
    cover: (work && work.adminCoverImageUrl) || DEFAULT_COVER,
    author: author,
    genres: [genreLabel, tags].filter(Boolean).join(', '),
    status: status,
    summary: summaryLines.join('\\n\\n'),
    chapters: chapters,
  };
};

KakuyomuPlugin.prototype.parseChapter = async function (chapterPath) {
  var cleanPath = String(chapterPath || '').replace(/^\\/+/, '').replace(/^https?:\\/\\/kakuyomu\\.jp\\//, '');
  var url = SITE + '/' + cleanPath;
  var res = await fetchApi(url, { headers: DEFAULT_HEADERS });
  var html = await res.text();
  var $ = cheerio.load(html);

  var episodeTitle = $('.widget-episodeTitle').first().text().trim();
  var body = $('.widget-episodeBody').first();
  if (!body || body.length === 0) {
    return '<p>Failed to extract episode body from Kakuyomu.</p>';
  }

  ${stripRuby ? `body.find('rt, rp').remove();` : ''}

  var paragraphs = [];
  if (episodeTitle) {
    paragraphs.push('<h2>' + episodeTitle + '</h2>');
  }
  body.find('p').each(function () {
    var el = $(this);
    if (el.hasClass('blank')) {
      paragraphs.push('<p><br/></p>');
    } else {
      var inner = el.html();
      if (inner !== null && inner !== undefined) {
        paragraphs.push('<p>' + inner + '</p>');
      }
    }
  });

  if (paragraphs.length === 0) {
    return body.html() || '';
  }
  return paragraphs.join('\\n');
};

exports.default = KakuyomuPlugin;
`;
}

export interface ChimahonPluginDescriptor {
  id: string;
  name: string;
  site: string;
  lang: string;
  version: string;
  url: string;
  codeUrl: string;
  iconUrl: string;
  sha256: string;
}

export function buildChimahonManifest(
  origin: string,
  opts: PluginBuildOptions,
  sha256: string,
): ChimahonPluginDescriptor[] {
  const base = origin.replace(/\/+$/, '');
  const query = new URLSearchParams({
    pluginId: opts.pluginId,
    pluginName: opts.pluginName,
    version: opts.version,
    defaultOrder: opts.defaultOrder,
    rubyMode: opts.rubyMode,
    includeStatsInSummary: String(opts.includeStatsInSummary),
    defaultExcludeCruel: String(opts.defaultExcludeCruel),
  });
  const codeUrl = `${base}/chimahon/kakuyomu-advanced.js?${query.toString()}`;
  return [
    {
      id: opts.pluginId,
      name: opts.pluginName,
      site: 'https://kakuyomu.jp',
      lang: 'Japanese',
      version: opts.version,
      url: codeUrl,
      codeUrl,
      iconUrl: 'https://kakuyomu.jp/images/brand/favicons/app-256.png',
      sha256,
    },
  ];
}

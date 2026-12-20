'use strict';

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
  return String(Math.floor(Number(num) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function cleanTitle(raw) {
  return String(raw || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\r\n\t\u00A0\u2000-\u200A\u202F\u205F\u3000]+/g, ' ')
    .replace(/[\u2010-\u2015\u2212\uFF0D]/g, '-')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanDate(raw) {
  var s = String(raw || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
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
  '-20000': '-20000',
  'Up to 20k chars': '-20000',
  '20000-100000': '20000-100000',
  '20k - 100k chars': '20000-100000',
  '100000-': '100000-',
  '100k+ chars': '100000-',
  '500000-': '500000-',
  '500k+ chars': '500000-',
  // Legacy preset compatibility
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

var REVIEW_RANGE_VALUE_MAP = {
  '': '',
  'Any stars': '',
  '-9': '-9',
  '0 - 9 stars': '-9',
  '10-': '10-',
  '10+ stars': '10-',
  '100-': '100-',
  '100+ stars': '100-',
  '1000-': '1000-',
  '1,000+ stars': '1000-',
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
  '6months': '6months',
  'Past 6 months': '6months',
  '1years': '1years',
  'Past year': '1years',
};

var CONTEST_VALUE_MAP = {
  "": "",
  "Any contest": "",
  "yokohama_2026": "yokohama_2026",
  "横浜市×カクヨム「横浜から生まれる物語」コンテスト": "yokohama_2026",
  "kakuyomu_contest_12": "kakuyomu_contest_12",
  "カクヨムコンテスト12": "kakuyomu_contest_12",
  "kakuyomu_contest_short_12": "kakuyomu_contest_short_12",
  "カクヨムコンテスト12【短編】": "kakuyomu_contest_short_12",
  "earthstar_2026": "earthstar_2026",
  "第１回アース・スター文庫キャラクター小説大賞": "earthstar_2026",
  "tokimeku2026": "tokimeku2026",
  "カクヨムときめく小説大賞【ナツガタリ'26】": "tokimeku2026",
  "kadocomi_2026": "kadocomi_2026",
  "カドコミ漫画原作コンテスト【ナツガタリ'26】": "kadocomi_2026",
  "mystery_horror_2026": "mystery_horror_2026",
  "カクヨムミステリー＆ホラー小説コンテスト【ナツガタリ'26】": "mystery_horror_2026",
  "sharedworld_kantei_2026": "sharedworld_kantei_2026",
  "カクヨムシェアワールド「神格鑑定局」小説コンテスト【ナツガタリ'26】": "sharedworld_kantei_2026",
  "tanka_2026": "tanka_2026",
  "第2回カクヨム短歌賞【ナツガタリ'26】": "tanka_2026"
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
  'Cruel Depictions (残酷描写有り)': 'cruel',
  'Cruel Depictions (残酷描写)': 'cruel',
  violent: 'violent',
  'Violent Depictions (暴力描写有り)': 'violent',
  'Violent Depictions (暴力描写)': 'violent',
  sexual: 'sexual',
  'Sexual Depictions (性描写有り)': 'sexual',
  'Sexual Depictions (性描写)': 'sexual',
  feature: 'feature',
  'Featured Work (特集ピックアップ)': 'feature',
  'Featured Work (特集)': 'feature',
  next: 'next',
  'Kakuyomu Next (ネクスト掲載)': 'next',
  has_publication: 'has_publication',
  'Published / Adapted (書籍化・メディアミックス)': 'has_publication',
  'Published / Adapted (書籍化)': 'has_publication',
  contest_awarded: 'contest_awarded',
  'Contest Awarded (コンテスト受賞)': 'contest_awarded',
  following: 'following',
  'Following Works (フォロー中・要ログイン)': 'following',
  read: 'read',
  'Already Read (閲覧済み・要ログイン)': 'read',
};

var VALID_CONDITIONS = {
  cruel: true,
  violent: true,
  sexual: true,
  feature: true,
  next: true,
  has_publication: true,
  contest_awarded: true,
  following: true,
  read: true,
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

function mergeUnique(base, extra) {
  var out = base.slice();
  for (var i = 0; i < extra.length; i++) {
    if (extra[i] && out.indexOf(extra[i]) === -1) out.push(extra[i]);
  }
  return out;
}

function parseInlineQuery(rawSearchTerm) {
  var tokens = String(rawSearchTerm || '').trim().split(/\s+/).filter(Boolean);
  var includeTerms = [];
  var excludeTerms = [];
  var parsed = {
    genres: [],
    status: '',
    order: '',
    minChars: '',
    maxChars: '',
    minStars: '',
    maxStars: '',
    updated: '',
    updatedFrom: '',
    updatedTo: '',
    published: '',
    publishedFrom: '',
    publishedTo: '',
    contest: '',
    contestCategory: '',
    includeConditions: [],
    excludeConditions: [],
  };

  for (var i = 0; i < tokens.length; i++) {
    var tk = tokens[i];
    var lower = tk.toLowerCase();
    if (lower.indexOf('genre:') === 0) {
      var gs = lower.slice(6).split(',');
      for (var gi = 0; gi < gs.length; gi++) {
        if (gs[gi] && parsed.genres.indexOf(gs[gi]) === -1) parsed.genres.push(gs[gi]);
      }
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
    } else if (lower.indexOf('stars:') === 0 || lower.indexOf('minstars:') === 0) {
      parsed.minStars = lower.slice(lower.indexOf(':') + 1).replace(/[^0-9]/g, '');
    } else if (lower.indexOf('maxstars:') === 0) {
      parsed.maxStars = lower.slice(9).replace(/[^0-9]/g, '');
    } else if (lower.indexOf('updated:') === 0) {
      parsed.updated = lower.slice(8);
    } else if (lower.indexOf('updfrom:') === 0) {
      parsed.updatedFrom = cleanDate(tk.slice(8));
    } else if (lower.indexOf('updto:') === 0) {
      parsed.updatedTo = cleanDate(tk.slice(6));
    } else if (lower.indexOf('pub:') === 0) {
      parsed.published = lower.slice(4);
    } else if (lower.indexOf('pubfrom:') === 0) {
      parsed.publishedFrom = cleanDate(tk.slice(8));
    } else if (lower.indexOf('pubto:') === 0) {
      parsed.publishedTo = cleanDate(tk.slice(6));
    } else if (lower.indexOf('contest:') === 0) {
      parsed.contest = tk.slice(8).trim();
    } else if (lower.indexOf('contestcat:') === 0) {
      parsed.contestCategory = tk.slice(11).replace(/[^0-9]/g, '');
    } else if (lower.indexOf('inc:') === 0) {
      var incs = lower.slice(4).split(',');
      for (var ii = 0; ii < incs.length; ii++) {
        if (VALID_CONDITIONS[incs[ii]] && parsed.includeConditions.indexOf(incs[ii]) === -1) {
          parsed.includeConditions.push(incs[ii]);
        }
      }
    } else if (lower.indexOf('exc:') === 0) {
      var excs = lower.slice(4).split(',');
      for (var ei = 0; ei < excs.length; ei++) {
        if (VALID_CONDITIONS[excs[ei]] && parsed.excludeConditions.indexOf(excs[ei]) === -1) {
          parsed.excludeConditions.push(excs[ei]);
        }
      }
    } else if (lower.indexOf('ex:') === 0 && tk.length > 3) {
      excludeTerms.push(tk.slice(3));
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
  var rawKeyword = getFilterValue(filters, ['include_keywords', 'keyword']);
  var baseTerms = [inline.q, rawKeyword ? String(rawKeyword).trim() : '']
    .join(' ')
    .split(/\s+/)
    .filter(Boolean);
  var recGroups = [
    getFilterValue(filters, ['character_keywords']),
    getFilterValue(filters, ['story_keywords']),
    getFilterValue(filters, ['other_keywords']),
  ];
  for (var rg = 0; rg < recGroups.length; rg++) {
    var arr = recGroups[rg];
    if (Array.isArray(arr)) {
      for (var ri = 0; ri < arr.length; ri++) {
        var kw = String(arr[ri] || '').trim();
        if (kw && baseTerms.indexOf(kw) === -1) baseTerms.push(kw);
      }
    }
  }
  var q = baseTerms.join(' ');
  pushParam('q', q);

  var rawExQ = getFilterValue(filters, ['exclude_keywords', 'exclude_keyword']);
  var exQ = [inline.exQ, rawExQ ? String(rawExQ).trim() : ''].filter(Boolean).join(' ');
  pushParam('ex_q', exQ);

  var rawOrder = getFilterValue(filters, ['sort_order', 'order']);
  var order = inline.parsed.order ||
    (showLatestNovels ? 'last_episode_published_at' : (ORDER_VALUE_MAP[rawOrder] || 'weekly_ranking'));
  pushParam('order', order);

  var rawGenres = getFilterValue(filters, ['genres', 'genre']);
  var genres = inline.parsed.genres.length > 0
    ? inline.parsed.genres
    : mapArrayValues(rawGenres, GENRE_VALUE_MAP);
  if (genres.length > 0) {
    pushParam('genre_name', genres.join(','));
  }

  var rawStatus = getFilterValue(filters, ['serial_status', 'status']);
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

  var rawReviewRange = getFilterValue(filters, ['review_points', 'review_point']);
  var minStars = inline.parsed.minStars || String(getFilterValue(filters, ['min_stars', 'min_review_points']) || '').replace(/[^0-9]/g, '');
  var maxStars = inline.parsed.maxStars || String(getFilterValue(filters, ['max_stars', 'max_review_points']) || '').replace(/[^0-9]/g, '');
  if (minStars || maxStars) {
    pushParam('total_review_point_range', 'custom');
    if (minStars) pushParam('total_review_point_min', minStars);
    if (maxStars) pushParam('total_review_point_max', maxStars);
  } else {
    var reviewRange = REVIEW_RANGE_VALUE_MAP[rawReviewRange] || '';
    if (reviewRange) pushParam('total_review_point_range', reviewRange);
  }

  var updFrom = inline.parsed.updatedFrom || cleanDate(getFilterValue(filters, ['updated_from']));
  var updTo = inline.parsed.updatedTo || cleanDate(getFilterValue(filters, ['updated_to']));
  if (updFrom || updTo) {
    pushParam('last_episode_published_date_range', 'custom');
    if (updFrom) pushParam('last_episode_published_date_start', updFrom);
    if (updTo) pushParam('last_episode_published_date_end', updTo);
  } else {
    var rawUpdated = inline.parsed.updated || DATE_RANGE_VALUE_MAP[getFilterValue(filters, ['last_updated', 'updated_within'])] || '';
    if (DATE_RANGE_VALUE_MAP[rawUpdated]) {
      pushParam('last_episode_published_date_range', DATE_RANGE_VALUE_MAP[rawUpdated]);
    }
  }

  var pubFrom = inline.parsed.publishedFrom || cleanDate(getFilterValue(filters, ['published_from']));
  var pubTo = inline.parsed.publishedTo || cleanDate(getFilterValue(filters, ['published_to']));
  if (pubFrom || pubTo) {
    pushParam('published_date_range', 'custom');
    if (pubFrom) pushParam('published_date_start', pubFrom);
    if (pubTo) pushParam('published_date_end', pubTo);
  } else {
    var rawPublished = inline.parsed.published || DATE_RANGE_VALUE_MAP[getFilterValue(filters, ['published_within', 'published_date'])] || '';
    if (DATE_RANGE_VALUE_MAP[rawPublished]) {
      pushParam('published_date_range', DATE_RANGE_VALUE_MAP[rawPublished]);
    }
  }

  var rawContestPicker = getFilterValue(filters, ['contest']);
  var rawContestPath = String(getFilterValue(filters, ['contest_path', 'contest_path_segment']) || '').trim();
  var contestPath = inline.parsed.contest || rawContestPath || CONTEST_VALUE_MAP[rawContestPicker] || '';
  if (contestPath) {
    pushParam('contest_path_segment', contestPath);
    var contestCat = inline.parsed.contestCategory || String(getFilterValue(filters, ['contest_category', 'contest_category_number']) || '').replace(/[^0-9]/g, '');
    if (contestCat) {
      pushParam('contest_category_number', contestCat);
    }
  }

  var includeConds = mergeUnique(
    mapArrayValues(getFilterValue(filters, ['include_conditions']), CONDITION_VALUE_MAP),
    inline.parsed.includeConditions,
  );
  if (includeConds.length > 0) {
    pushParam('inclusion_conditions', includeConds.join(','));
  }

  var excludeConds = mergeUnique(
    mapArrayValues(getFilterValue(filters, ['exclude_conditions']), CONDITION_VALUE_MAP),
    inline.parsed.excludeConditions,
  );
  var flagSet = { cruel: true, violent: true, sexual: true };
  var otherExcludes = [];
  for (var i = 0; i < excludeConds.length; i++) {
    var c = excludeConds[i];
    if (flagSet[c]) {
      pushParam('exclusion_flag_name', c);
    } else if (VALID_CONDITIONS[c]) {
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
    var authorName = (authorRef && (authorRef.activityName || authorRef.name)) || '';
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
      summary: summaryParts.join('\n\n'),
    });
  }
  return novels;
}

function KakuyomuPlugin() {
  this.id = 'kakuyomu-advanced';
  this.name = 'Kakuyomu (Fixed)';
  this.icon = DEFAULT_COVER;
  this.site = SITE;
  this.version = '1.3.1';
  this.filters = {
    include_keywords: {
      label: 'Include Keywords',
      value: '',
      type: 'TextInput',
    },
    exclude_keywords: {
      label: 'Exclude Keywords',
      value: '',
      type: 'TextInput',
    },
    sort_order: {
      label: 'Sort Order',
      value: 'weekly_ranking',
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
        { label: 'Up to 20k chars', value: '-20000' },
        { label: '20k - 100k chars', value: '20000-100000' },
        { label: '100k+ chars', value: '100000-' },
        { label: '500k+ chars', value: '500000-' },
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
    review_points: {
      label: 'Review Points',
      value: '',
      type: 'Picker',
      options: [
        { label: 'Any stars', value: '' },
        { label: '0 - 9 stars', value: '-9' },
        { label: '10+ stars', value: '10-' },
        { label: '100+ stars', value: '100-' },
        { label: '1,000+ stars', value: '1000-' },
      ],
    },
    min_stars: {
      label: 'Min Stars',
      value: '',
      type: 'TextInput',
    },
    max_stars: {
      label: 'Max Stars',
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
        { label: 'Past 6 months', value: '6months' },
        { label: 'Past year', value: '1years' },
      ],
    },
    updated_from: {
      label: 'Updated From',
      value: '',
      type: 'TextInput',
    },
    updated_to: {
      label: 'Updated To',
      value: '',
      type: 'TextInput',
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
        { label: 'Past 6 months', value: '6months' },
        { label: 'Past year', value: '1years' },
      ],
    },
    published_from: {
      label: 'Published From',
      value: '',
      type: 'TextInput',
    },
    published_to: {
      label: 'Published To',
      value: '',
      type: 'TextInput',
    },
    contest: {
      label: 'Contest',
      value: '',
      type: 'Picker',
      options: [
        {
                "label": "Any contest",
                "value": ""
        },
        {
                "label": "横浜市×カクヨム「横浜から生まれる物語」コンテスト",
                "value": "yokohama_2026"
        },
        {
                "label": "カクヨムコンテスト12",
                "value": "kakuyomu_contest_12"
        },
        {
                "label": "カクヨムコンテスト12【短編】",
                "value": "kakuyomu_contest_short_12"
        },
        {
                "label": "第１回アース・スター文庫キャラクター小説大賞",
                "value": "earthstar_2026"
        },
        {
                "label": "カクヨムときめく小説大賞【ナツガタリ'26】",
                "value": "tokimeku2026"
        },
        {
                "label": "カドコミ漫画原作コンテスト【ナツガタリ'26】",
                "value": "kadocomi_2026"
        },
        {
                "label": "カクヨムミステリー＆ホラー小説コンテスト【ナツガタリ'26】",
                "value": "mystery_horror_2026"
        },
        {
                "label": "カクヨムシェアワールド「神格鑑定局」小説コンテスト【ナツガタリ'26】",
                "value": "sharedworld_kantei_2026"
        },
        {
                "label": "第2回カクヨム短歌賞【ナツガタリ'26】",
                "value": "tanka_2026"
        }
],
    },
    contest_path: {
      label: 'Contest Path',
      value: '',
      type: 'TextInput',
    },
    contest_category: {
      label: 'Contest Category',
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
    character_keywords: {
      label: 'Character Keywords',
      value: [],
      type: 'CheckboxGroup',
      options: [
        {
                "label": "公女",
                "value": "公女"
        },
        {
                "label": "将官",
                "value": "将官"
        },
        {
                "label": "魔王",
                "value": "魔王"
        },
        {
                "label": "賢者",
                "value": "賢者"
        },
        {
                "label": "領主",
                "value": "領主"
        },
        {
                "label": "貴族",
                "value": "貴族"
        },
        {
                "label": "悪役令嬢",
                "value": "悪役令嬢"
        },
        {
                "label": "勇者",
                "value": "勇者"
        },
        {
                "label": "騎士",
                "value": "騎士"
        },
        {
                "label": "冒険者",
                "value": "冒険者"
        },
        {
                "label": "奴隷",
                "value": "奴隷"
        },
        {
                "label": "聖女",
                "value": "聖女"
        },
        {
                "label": "王子",
                "value": "王子"
        },
        {
                "label": "作家",
                "value": "作家"
        },
        {
                "label": "警察",
                "value": "警察"
        },
        {
                "label": "医者",
                "value": "医者"
        },
        {
                "label": "家庭教師",
                "value": "家庭教師"
        },
        {
                "label": "侍",
                "value": "侍"
        },
        {
                "label": "ヤクザ",
                "value": "ヤクザ"
        },
        {
                "label": "パーティ",
                "value": "パーティ"
        },
        {
                "label": "記者",
                "value": "記者"
        },
        {
                "label": "アイドル",
                "value": "アイドル"
        },
        {
                "label": "忍者",
                "value": "忍者"
        },
        {
                "label": "配信者",
                "value": "配信者"
        },
        {
                "label": "インフルエンサー",
                "value": "インフルエンサー"
        },
        {
                "label": "メイド",
                "value": "メイド"
        },
        {
                "label": "探偵",
                "value": "探偵"
        },
        {
                "label": "商人",
                "value": "商人"
        },
        {
                "label": "軍人",
                "value": "軍人"
        },
        {
                "label": "巫女",
                "value": "巫女"
        },
        {
                "label": "お嬢様",
                "value": "お嬢様"
        },
        {
                "label": "VTuber",
                "value": "VTuber"
        },
        {
                "label": "主婦",
                "value": "主婦"
        },
        {
                "label": "怪盗",
                "value": "怪盗"
        },
        {
                "label": "殺し屋",
                "value": "殺し屋"
        },
        {
                "label": "魔法少女",
                "value": "魔法少女"
        },
        {
                "label": "陰陽師",
                "value": "陰陽師"
        },
        {
                "label": "社畜",
                "value": "社畜"
        },
        {
                "label": "ハッカー",
                "value": "ハッカー"
        },
        {
                "label": "殺人鬼",
                "value": "殺人鬼"
        },
        {
                "label": "魔女",
                "value": "魔女"
        },
        {
                "label": "小学生",
                "value": "小学生"
        },
        {
                "label": "女主人公",
                "value": "女主人公"
        },
        {
                "label": "老人",
                "value": "老人"
        },
        {
                "label": "大学生",
                "value": "大学生"
        },
        {
                "label": "おっさん",
                "value": "おっさん"
        },
        {
                "label": "高校生",
                "value": "高校生"
        },
        {
                "label": "中学生",
                "value": "中学生"
        },
        {
                "label": "中年",
                "value": "中年"
        },
        {
                "label": "社会人",
                "value": "社会人"
        },
        {
                "label": "男主人公",
                "value": "男主人公"
        },
        {
                "label": "最強",
                "value": "最強"
        },
        {
                "label": "ブラコン",
                "value": "ブラコン"
        },
        {
                "label": "ヤンデレ",
                "value": "ヤンデレ"
        },
        {
                "label": "悪役",
                "value": "悪役"
        },
        {
                "label": "超能力",
                "value": "超能力"
        },
        {
                "label": "天才",
                "value": "天才"
        },
        {
                "label": "脇役",
                "value": "脇役"
        },
        {
                "label": "無能",
                "value": "無能"
        },
        {
                "label": "異能",
                "value": "異能"
        },
        {
                "label": "TS",
                "value": "TS"
        },
        {
                "label": "慎重",
                "value": "慎重"
        },
        {
                "label": "死にたがり",
                "value": "死にたがり"
        },
        {
                "label": "モブ",
                "value": "モブ"
        },
        {
                "label": "チート",
                "value": "チート"
        },
        {
                "label": "狂気",
                "value": "狂気"
        },
        {
                "label": "凡人",
                "value": "凡人"
        },
        {
                "label": "精霊",
                "value": "精霊"
        },
        {
                "label": "エルフ",
                "value": "エルフ"
        },
        {
                "label": "ロボット",
                "value": "ロボット"
        },
        {
                "label": "鬼",
                "value": "鬼"
        },
        {
                "label": "吸血鬼",
                "value": "吸血鬼"
        },
        {
                "label": "人外",
                "value": "人外"
        },
        {
                "label": "宇宙人",
                "value": "宇宙人"
        },
        {
                "label": "神",
                "value": "神"
        },
        {
                "label": "AI",
                "value": "AI"
        },
        {
                "label": "悪魔",
                "value": "悪魔"
        },
        {
                "label": "ゾンビ",
                "value": "ゾンビ"
        },
        {
                "label": "猫",
                "value": "猫"
        },
        {
                "label": "ドラゴン",
                "value": "ドラゴン"
        },
        {
                "label": "もふもふ",
                "value": "もふもふ"
        },
        {
                "label": "妖怪",
                "value": "妖怪"
        },
        {
                "label": "幽霊",
                "value": "幽霊"
        },
        {
                "label": "女神",
                "value": "女神"
        },
        {
                "label": "孫",
                "value": "孫"
        },
        {
                "label": "祖父",
                "value": "祖父"
        },
        {
                "label": "祖母",
                "value": "祖母"
        },
        {
                "label": "義妹",
                "value": "義妹"
        },
        {
                "label": "母",
                "value": "母"
        },
        {
                "label": "娘",
                "value": "娘"
        },
        {
                "label": "義理",
                "value": "義理"
        },
        {
                "label": "息子",
                "value": "息子"
        },
        {
                "label": "弟",
                "value": "弟"
        },
        {
                "label": "妹",
                "value": "妹"
        },
        {
                "label": "姉",
                "value": "姉"
        },
        {
                "label": "父",
                "value": "父"
        },
        {
                "label": "兄",
                "value": "兄"
        },
        {
                "label": "夫婦",
                "value": "夫婦"
        },
        {
                "label": "先生",
                "value": "先生"
        },
        {
                "label": "社長",
                "value": "社長"
        },
        {
                "label": "隣人",
                "value": "隣人"
        },
        {
                "label": "友達",
                "value": "友達"
        },
        {
                "label": "彼女",
                "value": "彼女"
        },
        {
                "label": "同級生",
                "value": "同級生"
        },
        {
                "label": "後輩",
                "value": "後輩"
        },
        {
                "label": "婚約者",
                "value": "婚約者"
        },
        {
                "label": "彼氏",
                "value": "彼氏"
        },
        {
                "label": "部下",
                "value": "部下"
        },
        {
                "label": "許嫁",
                "value": "許嫁"
        },
        {
                "label": "家族",
                "value": "家族"
        },
        {
                "label": "先輩",
                "value": "先輩"
        },
        {
                "label": "生徒",
                "value": "生徒"
        },
        {
                "label": "同僚",
                "value": "同僚"
        },
        {
                "label": "推し",
                "value": "推し"
        },
        {
                "label": "上司",
                "value": "上司"
        },
        {
                "label": "幼馴染",
                "value": "幼馴染"
        }
],
    },
    story_keywords: {
      label: 'Story Keywords',
      value: [],
      type: 'CheckboxGroup',
      options: [
        {
                "label": "スローライフ",
                "value": "スローライフ"
        },
        {
                "label": "推理",
                "value": "推理"
        },
        {
                "label": "異世界転生",
                "value": "異世界転生"
        },
        {
                "label": "下剋上",
                "value": "下剋上"
        },
        {
                "label": "メリーバッドエンド",
                "value": "メリーバッドエンド"
        },
        {
                "label": "ハッピーエンド",
                "value": "ハッピーエンド"
        },
        {
                "label": "裏切り",
                "value": "裏切り"
        },
        {
                "label": "異世界転移",
                "value": "異世界転移"
        },
        {
                "label": "ざまぁ",
                "value": "ざまぁ"
        },
        {
                "label": "バッドエンド",
                "value": "バッドエンド"
        },
        {
                "label": "成り上がり",
                "value": "成り上がり"
        },
        {
                "label": "タイムリープ",
                "value": "タイムリープ"
        },
        {
                "label": "復讐",
                "value": "復讐"
        },
        {
                "label": "貞操逆転",
                "value": "貞操逆転"
        },
        {
                "label": "お仕事",
                "value": "お仕事"
        },
        {
                "label": "成長",
                "value": "成長"
        },
        {
                "label": "主人公最強",
                "value": "主人公最強"
        },
        {
                "label": "婚約破棄",
                "value": "婚約破棄"
        },
        {
                "label": "追放",
                "value": "追放"
        },
        {
                "label": "意味がわかると怖い",
                "value": "意味がわかると怖い"
        },
        {
                "label": "ダーク",
                "value": "ダーク"
        },
        {
                "label": "シリアス",
                "value": "シリアス"
        },
        {
                "label": "残酷",
                "value": "残酷"
        },
        {
                "label": "コメディ",
                "value": "コメディ"
        },
        {
                "label": "日常",
                "value": "日常"
        },
        {
                "label": "ヒューマンドラマ",
                "value": "ヒューマンドラマ"
        },
        {
                "label": "切ない",
                "value": "切ない"
        },
        {
                "label": "ギャグ",
                "value": "ギャグ"
        },
        {
                "label": "青春",
                "value": "青春"
        },
        {
                "label": "ほのぼの",
                "value": "ほのぼの"
        },
        {
                "label": "ホラー",
                "value": "ホラー"
        },
        {
                "label": "ハードボイルド",
                "value": "ハードボイルド"
        },
        {
                "label": "サスペンス",
                "value": "サスペンス"
        },
        {
                "label": "感動",
                "value": "感動"
        },
        {
                "label": "無人島",
                "value": "無人島"
        },
        {
                "label": "ダンジョン",
                "value": "ダンジョン"
        },
        {
                "label": "宇宙",
                "value": "宇宙"
        },
        {
                "label": "クトゥルフ",
                "value": "クトゥルフ"
        },
        {
                "label": "ディストピア",
                "value": "ディストピア"
        },
        {
                "label": "後宮",
                "value": "後宮"
        },
        {
                "label": "魔界",
                "value": "魔界"
        },
        {
                "label": "喫茶店",
                "value": "喫茶店"
        },
        {
                "label": "和風",
                "value": "和風"
        },
        {
                "label": "ダークファンタジー",
                "value": "ダークファンタジー"
        },
        {
                "label": "学園",
                "value": "学園"
        },
        {
                "label": "山",
                "value": "山"
        },
        {
                "label": "迷宮",
                "value": "迷宮"
        },
        {
                "label": "中華",
                "value": "中華"
        },
        {
                "label": "グルメ",
                "value": "グルメ"
        },
        {
                "label": "デスゲーム",
                "value": "デスゲーム"
        },
        {
                "label": "生産",
                "value": "生産"
        },
        {
                "label": "怪異",
                "value": "怪異"
        },
        {
                "label": "戦記",
                "value": "戦記"
        },
        {
                "label": "ミリタリー",
                "value": "ミリタリー"
        },
        {
                "label": "配信",
                "value": "配信"
        },
        {
                "label": "開拓",
                "value": "開拓"
        },
        {
                "label": "内政",
                "value": "内政"
        },
        {
                "label": "音楽",
                "value": "音楽"
        },
        {
                "label": "錬金術",
                "value": "錬金術"
        },
        {
                "label": "ソシャゲ",
                "value": "ソシャゲ"
        },
        {
                "label": "ゲーム",
                "value": "ゲーム"
        },
        {
                "label": "乙女ゲーム",
                "value": "乙女ゲーム"
        },
        {
                "label": "VRMMO",
                "value": "VRMMO"
        },
        {
                "label": "ガチャ",
                "value": "ガチャ"
        },
        {
                "label": "RPG",
                "value": "RPG"
        },
        {
                "label": "ハーレム",
                "value": "ハーレム"
        },
        {
                "label": "イチャイチャ",
                "value": "イチャイチャ"
        },
        {
                "label": "女友達",
                "value": "女友達"
        },
        {
                "label": "ガールズラブ",
                "value": "ガールズラブ"
        },
        {
                "label": "甘々",
                "value": "甘々"
        },
        {
                "label": "結婚",
                "value": "結婚"
        },
        {
                "label": "夫婦",
                "value": "夫婦"
        },
        {
                "label": "失恋",
                "value": "失恋"
        },
        {
                "label": "溺愛",
                "value": "溺愛"
        },
        {
                "label": "三角関係",
                "value": "三角関係"
        },
        {
                "label": "元彼",
                "value": "元彼"
        },
        {
                "label": "オフィスラブ",
                "value": "オフィスラブ"
        },
        {
                "label": "百合",
                "value": "百合"
        },
        {
                "label": "遠距離",
                "value": "遠距離"
        },
        {
                "label": "嫉妬",
                "value": "嫉妬"
        },
        {
                "label": "婚約",
                "value": "婚約"
        },
        {
                "label": "修羅場",
                "value": "修羅場"
        },
        {
                "label": "ドロドロ",
                "value": "ドロドロ"
        },
        {
                "label": "年の差",
                "value": "年の差"
        },
        {
                "label": "初恋",
                "value": "初恋"
        },
        {
                "label": "ツンデレ",
                "value": "ツンデレ"
        },
        {
                "label": "離婚",
                "value": "離婚"
        },
        {
                "label": "元カノ",
                "value": "元カノ"
        },
        {
                "label": "浮気",
                "value": "浮気"
        },
        {
                "label": "不倫",
                "value": "不倫"
        },
        {
                "label": "同棲",
                "value": "同棲"
        },
        {
                "label": "純愛",
                "value": "純愛"
        },
        {
                "label": "片思い",
                "value": "片思い"
        },
        {
                "label": "BL",
                "value": "BL"
        }
],
    },
    other_keywords: {
      label: 'Other Keywords',
      value: [],
      type: 'CheckboxGroup',
      options: [
        {
                "label": "俳句",
                "value": "俳句"
        },
        {
                "label": "純文学",
                "value": "純文学"
        },
        {
                "label": "時代小説",
                "value": "時代小説"
        },
        {
                "label": "短歌",
                "value": "短歌"
        },
        {
                "label": "都市伝説",
                "value": "都市伝説"
        },
        {
                "label": "実話",
                "value": "実話"
        },
        {
                "label": "怪談",
                "value": "怪談"
        },
        {
                "label": "掲示板",
                "value": "掲示板"
        },
        {
                "label": "私小説",
                "value": "私小説"
        },
        {
                "label": "日記",
                "value": "日記"
        },
        {
                "label": "モキュメンタリー",
                "value": "モキュメンタリー"
        },
        {
                "label": "詩",
                "value": "詩"
        },
        {
                "label": "群像劇",
                "value": "群像劇"
        },
        {
                "label": "童話",
                "value": "童話"
        },
        {
                "label": "ショートショート",
                "value": "ショートショート"
        },
        {
                "label": "三国志",
                "value": "三国志"
        },
        {
                "label": "第二次世界大戦",
                "value": "第二次世界大戦"
        },
        {
                "label": "中世",
                "value": "中世"
        },
        {
                "label": "古代",
                "value": "古代"
        },
        {
                "label": "縄文",
                "value": "縄文"
        },
        {
                "label": "弥生",
                "value": "弥生"
        },
        {
                "label": "奈良",
                "value": "奈良"
        },
        {
                "label": "飛鳥",
                "value": "飛鳥"
        },
        {
                "label": "平安",
                "value": "平安"
        },
        {
                "label": "鎌倉",
                "value": "鎌倉"
        },
        {
                "label": "室町",
                "value": "室町"
        },
        {
                "label": "南北朝",
                "value": "南北朝"
        },
        {
                "label": "戦国",
                "value": "戦国"
        },
        {
                "label": "安土桃山",
                "value": "安土桃山"
        },
        {
                "label": "江戸",
                "value": "江戸"
        },
        {
                "label": "幕末",
                "value": "幕末"
        },
        {
                "label": "明治",
                "value": "明治"
        },
        {
                "label": "大正",
                "value": "大正"
        },
        {
                "label": "昭和",
                "value": "昭和"
        },
        {
                "label": "平成",
                "value": "平成"
        },
        {
                "label": "現代",
                "value": "現代"
        },
        {
                "label": "近未来",
                "value": "近未来"
        },
        {
                "label": "令和",
                "value": "令和"
        },
        {
                "label": "第13回角川文庫キャラクター小説大賞",
                "value": "第13回角川文庫キャラクター小説大賞"
        },
        {
                "label": "第34回電撃小説大賞",
                "value": "第34回電撃小説大賞"
        },
        {
                "label": "カクヨムオンリー",
                "value": "カクヨムオンリー"
        },
        {
                "label": "民俗学",
                "value": "民俗学"
        },
        {
                "label": "グルメ",
                "value": "グルメ"
        },
        {
                "label": "ブロマンス",
                "value": "ブロマンス"
        },
        {
                "label": "京都",
                "value": "京都"
        },
        {
                "label": "バディ",
                "value": "バディ"
        },
        {
                "label": "怪異",
                "value": "怪異"
        },
        {
                "label": "インターネット文学",
                "value": "インターネット文学"
        }
],
    },
    include_conditions: {
      label: 'Include Conditions',
      value: [],
      type: 'CheckboxGroup',
      options: [
        { label: 'Cruel Depictions (残酷描写有り)', value: 'cruel' },
        { label: 'Violent Depictions (暴力描写有り)', value: 'violent' },
        { label: 'Sexual Depictions (性描写有り)', value: 'sexual' },
        { label: 'Featured Work (特集ピックアップ)', value: 'feature' },
        { label: 'Kakuyomu Next (ネクスト掲載)', value: 'next' },
        { label: 'Published / Adapted (書籍化・メディアミックス)', value: 'has_publication' },
        { label: 'Contest Awarded (コンテスト受賞)', value: 'contest_awarded' },
        { label: 'Following Works (フォロー中・要ログイン)', value: 'following' },
        { label: 'Already Read (閲覧済み・要ログイン)', value: 'read' },
      ],
    },
    exclude_conditions: {
      label: 'Exclude Conditions',
      value: [],
      type: 'CheckboxGroup',
      options: [
        { label: 'Cruel Depictions (残酷描写有り)', value: 'cruel' },
        { label: 'Violent Depictions (暴力描写有り)', value: 'violent' },
        { label: 'Sexual Depictions (性描写有り)', value: 'sexual' },
        { label: 'Featured Work (特集ピックアップ)', value: 'feature' },
        { label: 'Kakuyomu Next (ネクスト掲載)', value: 'next' },
        { label: 'Published / Adapted (書籍化・メディアミックス)', value: 'has_publication' },
        { label: 'Contest Awarded (コンテスト受賞)', value: 'contest_awarded' },
        { label: 'Following Works (フォロー中・要ログイン)', value: 'following' },
        { label: 'Already Read (閲覧済み・要ログイン)', value: 'read' },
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
  var cleanPath = String(novelPath || '').replace(/^\/+/, '').replace(/^https?:\/\/kakuyomu\.jp\//, '');
  var workId = cleanPath.replace(/^works\//, '').split('/')[0];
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
  if (work) {
    var stats = [
      '文字数: ' + formatInt(work.totalCharacterCount || 0) + '字',
      '話数: ' + Number(work.publicEpisodeCount || 0) + '話',
      '評価: ★' + formatInt(work.totalReviewPoint || 0),
    ];
    if (tags) stats.push('タグ: ' + tags);
    summaryLines.push(stats.join(' / '));
  }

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
    summary: summaryLines.join('\n\n'),
    chapters: chapters,
  };
};

KakuyomuPlugin.prototype.parseChapter = async function (chapterPath) {
  var cleanPath = String(chapterPath || '').replace(/^\/+/, '').replace(/^https?:\/\/kakuyomu\.jp\//, '');
  var url = SITE + '/' + cleanPath;
  var res = await fetchApi(url, { headers: DEFAULT_HEADERS });
  var html = await res.text();
  var $ = cheerio.load(html);

  var episodeTitle = $('.widget-episodeTitle').first().text().trim();
  var body = $('.widget-episodeBody').first();
  if (!body || body.length === 0) {
    return '<p>Failed to extract episode body from Kakuyomu.</p>';
  }

  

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
  return paragraphs.join('\n');
};

exports.default = KakuyomuPlugin;

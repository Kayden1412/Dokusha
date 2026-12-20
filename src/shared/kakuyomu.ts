export interface KakuyomuGenre {
  id: string;
  urlValue: string;
  ja: string;
  en: string;
}

export const KAKUYOMU_GENRES: readonly KakuyomuGenre[] = [
  { id: 'FANTASY', urlValue: 'fantasy', ja: '異世界ファンタジー', en: 'Isekai Fantasy' },
  { id: 'ACTION', urlValue: 'action', ja: '現代ファンタジー', en: 'Modern Fantasy' },
  { id: 'SF', urlValue: 'sf', ja: 'SF', en: 'Sci-Fi' },
  { id: 'LOVE_STORY', urlValue: 'love_story', ja: '恋愛', en: 'Romance' },
  { id: 'ROMANCE', urlValue: 'romance', ja: 'ラブコメ', en: 'Rom-Com' },
  { id: 'DRAMA', urlValue: 'drama', ja: '現代ドラマ', en: 'Modern Drama' },
  { id: 'HORROR', urlValue: 'horror', ja: 'ホラー', en: 'Horror' },
  { id: 'MYSTERY', urlValue: 'mystery', ja: 'ミステリー', en: 'Mystery' },
  { id: 'NONFICTION', urlValue: 'nonfiction', ja: 'エッセイ・ノンフィクション', en: 'Essay & Nonfiction' },
  { id: 'HISTORY', urlValue: 'history', ja: '歴史・時代・伝奇', en: 'History & Period' },
  { id: 'CRITICISM', urlValue: 'criticism', ja: '創作論・評論', en: 'Criticism & Theory' },
  { id: 'OTHERS', urlValue: 'others', ja: '詩・童話・その他', en: 'Poetry & Others' },
  { id: 'MAHO', urlValue: 'maho', ja: '魔法のiらんど', en: 'Maho no i-land' },
  { id: 'FAN_FICTION', urlValue: 'fan_fiction', ja: '二次創作', en: 'Fan Fiction' },
] as const;

export type KakuyomuOrderValue =
  | 'weekly_ranking'
  | 'popular'
  | 'last_episode_published_at'
  | 'published_at';

export const KAKUYOMU_ORDERS: readonly {
  value: KakuyomuOrderValue;
  ja: string;
  en: string;
}[] = [
  { value: 'weekly_ranking', ja: '週間ランキング', en: 'Weekly Ranking' },
  { value: 'popular', ja: '累計ランキング', en: 'All-Time Popular' },
  { value: 'last_episode_published_at', ja: '更新順', en: 'Recently Updated' },
  { value: 'published_at', ja: '新作順', en: 'Newly Published' },
] as const;

export type KakuyomuSerialStatus = '' | 'running' | 'completed';

export const KAKUYOMU_STATUSES: readonly {
  value: KakuyomuSerialStatus;
  ja: string;
  en: string;
}[] = [
  { value: '', ja: 'すべて', en: 'All' },
  { value: 'running', ja: '連載中', en: 'Ongoing' },
  { value: 'completed', ja: '完結済', en: 'Completed' },
] as const;

// Exact official presets from https://kakuyomu.jp/search (total_character_count_range)
export const CHARACTER_COUNT_PRESETS: readonly {
  value: string;
  ja: string;
  en: string;
}[] = [
  { value: '', ja: '指定なし', en: 'Any length' },
  { value: '-20000', ja: '〜2万字', en: 'Up to 20k chars' },
  { value: '20000-100000', ja: '2万〜10万字', en: '20k – 100k chars' },
  { value: '100000-', ja: '10万字〜', en: '100k+ chars' },
  { value: '500000-', ja: '50万字〜', en: '500k+ chars' },
  { value: 'custom', ja: 'カスタム', en: 'Custom range' },
] as const;

// Exact official presets from https://kakuyomu.jp/search (total_review_point_range)
export const REVIEW_POINT_PRESETS: readonly {
  value: string;
  ja: string;
  en: string;
}[] = [
  { value: '', ja: '指定なし', en: 'Any stars' },
  { value: '-9', ja: '〜★9', en: '0 – 9 stars' },
  { value: '10-', ja: '★10〜', en: '10+ stars' },
  { value: '100-', ja: '★100〜', en: '100+ stars' },
  { value: '1000-', ja: '★1,000〜', en: '1,000+ stars' },
  { value: 'custom', ja: 'カスタム', en: 'Custom range' },
] as const;

// Exact official presets from https://kakuyomu.jp/search (published_date_range / last_episode_published_date_range)
export const DATE_RANGE_PRESETS: readonly {
  value: string;
  ja: string;
  en: string;
}[] = [
  { value: '', ja: '指定なし', en: 'Any time' },
  { value: '1days', ja: '24時間以内', en: 'Past 24 hours' },
  { value: '7days', ja: '1週間以内', en: 'Past 7 days' },
  { value: '1months', ja: '1ヶ月以内', en: 'Past month' },
  { value: '6months', ja: '6ヶ月以内', en: 'Past 6 months' },
  { value: '1years', ja: '1年以内', en: 'Past year' },
  { value: 'custom', ja: 'カスタム', en: 'Custom dates' },
] as const;

// Complete SearchWork_WorkCondition list from https://kakuyomu.jp/search
export const WORK_CONDITIONS: readonly {
  value: string;
  ja: string;
  en: string;
  kind: 'content' | 'badge' | 'account';
}[] = [
  { value: 'cruel', ja: '残酷描写有り', en: 'Cruel Depictions', kind: 'content' },
  { value: 'violent', ja: '暴力描写有り', en: 'Violent Depictions', kind: 'content' },
  { value: 'sexual', ja: '性描写有り', en: 'Sexual Depictions', kind: 'content' },
  { value: 'feature', ja: '特集にピックアップされた小説', en: 'Featured Work', kind: 'badge' },
  { value: 'next', ja: 'ネクスト掲載小説', en: 'Kakuyomu Next', kind: 'badge' },
  { value: 'has_publication', ja: '書籍化・メディアミックス', en: 'Published / Adapted', kind: 'badge' },
  { value: 'contest_awarded', ja: 'コンテスト受賞小説', en: 'Contest Awarded', kind: 'badge' },
  { value: 'following', ja: 'フォロー中の小説', en: 'Following Works', kind: 'account' },
  { value: 'read', ja: '閲覧した小説', en: 'Already Read', kind: 'account' },
] as const;

export interface KakuyomuContestCategory {
  number: number;
  name: string;
}

export interface KakuyomuContest {
  pathSegment: string;
  title: string;
  categories: KakuyomuContestCategory[];
}

export const KAKUYOMU_DEFAULT_CONTESTS: readonly KakuyomuContest[] = [
  {
    pathSegment: 'yokohama_2026',
    title: '横浜市×カクヨム「横浜から生まれる物語」コンテスト',
    categories: [
      { number: 1, name: '横浜×文芸部門' },
      { number: 2, name: '横浜×ファンタジー・SF部門' },
    ],
  },
  {
    pathSegment: 'kakuyomu_contest_12',
    title: 'カクヨムコンテスト12',
    categories: [
      { number: 1, name: 'エンタメ総合' },
      { number: 2, name: '恋愛・溺愛' },
      { number: 3, name: '異世界ファンタジー【女性主人公】' },
      { number: 4, name: 'ライト文芸' },
      { number: 5, name: '冒険ファンタジー' },
      { number: 6, name: 'スローライフファンタジー' },
      { number: 7, name: 'ホラー' },
      { number: 8, name: 'ラブコメ・美少女' },
      { number: 9, name: 'カクヨムプロ作家' },
    ],
  },
  {
    pathSegment: 'kakuyomu_contest_short_12',
    title: 'カクヨムコンテスト12【短編】',
    categories: [
      { number: 1, name: '短編小説' },
      { number: 2, name: 'エッセイ・評論' },
    ],
  },
  {
    pathSegment: 'earthstar_2026',
    title: '第１回アース・スター文庫キャラクター小説大賞',
    categories: [],
  },
  {
    pathSegment: 'tokimeku2026',
    title: "カクヨムときめく小説大賞【ナツガタリ'26】",
    categories: [
      { number: 1, name: '西洋・異世界ロマンス部門' },
      { number: 2, name: '中華・和風ロマンス部門' },
      { number: 3, name: 'BL部門' },
      { number: 4, name: '芯のあるヒロイン部門' },
      { number: 5, name: '仲間・絆の物語部門' },
      { number: 6, name: '短編【ビギナー】部門' },
    ],
  },
  {
    pathSegment: 'kadocomi_2026',
    title: "カドコミ漫画原作コンテスト【ナツガタリ'26】",
    categories: [
      { number: 1, name: 'カドコミ漫画原作コンテスト部門' },
      { number: 2, name: 'ワンシーンだけ挑戦！【ビギナー】部門' },
    ],
  },
  {
    pathSegment: 'mystery_horror_2026',
    title: "カクヨムミステリー＆ホラー小説コンテスト【ナツガタリ'26】",
    categories: [
      { number: 1, name: '長編ミステリー部門' },
      { number: 2, name: '長編ホラー部門' },
      { number: 3, name: '短編【ビギナー】部門' },
    ],
  },
  {
    pathSegment: 'sharedworld_kantei_2026',
    title: "カクヨムシェアワールド「神格鑑定局」小説コンテスト【ナツガタリ'26】",
    categories: [
      { number: 1, name: '一般部門' },
      { number: 2, name: 'ビギナー部門' },
    ],
  },
  {
    pathSegment: 'tanka_2026',
    title: "第2回カクヨム短歌賞【ナツガタリ'26】",
    categories: [
      { number: 1, name: '10首連作部門' },
      { number: 2, name: '1首部門' },
    ],
  },
] as const;

export interface KakuyomuSearchParams {
  q?: string;
  exQ?: string;
  order?: KakuyomuOrderValue;
  genres?: string[];
  serialStatus?: KakuyomuSerialStatus;
  charCountRange?: string;
  charCountMin?: string;
  charCountMax?: string;
  reviewPointRange?: string;
  reviewPointMin?: string;
  reviewPointMax?: string;
  publishedDateRange?: string;
  publishedDateStart?: string;
  publishedDateEnd?: string;
  lastEpisodeDateRange?: string;
  lastEpisodeDateStart?: string;
  lastEpisodeDateEnd?: string;
  contestPathSegment?: string;
  contestCategoryNumber?: string;
  inclusionConditions?: string[];
  exclusionConditions?: string[];
  page?: number;
}

export interface KakuyomuNovelSummary {
  id: string;
  path: string;
  url: string;
  title: string;
  catchphrase: string;
  introduction: string;
  authorId: string;
  authorName: string;
  genre: string;
  genreLabelJa: string;
  genreLabelEn: string;
  serialStatus: 'RUNNING' | 'COMPLETED' | string;
  publicEpisodeCount: number;
  totalCharacterCount: number;
  totalReviewPoint: number;
  publishedAt: string;
  lastEpisodePublishedAt: string;
  tagLabels: string[];
  flags: {
    isCruel: boolean;
    isViolent: boolean;
    isSexual: boolean;
    hasPublication: boolean;
  };
  firstEpisodePath: string | null;
}

export interface KakuyomuChapterItem {
  id: string;
  title: string;
  path: string;
  chapterSection: string;
  publishedAt: string;
  chapterNumber: number;
}

export interface KakuyomuNovelDetail extends KakuyomuNovelSummary {
  chapters: KakuyomuChapterItem[];
}

export interface KakuyomuChapterContent {
  workId: string;
  episodeId: string;
  workTitle: string;
  episodeTitle: string;
  publishedAt: string;
  html: string;
  plainText: string;
  characterCount: number;
  prevEpisodeId: string | null;
  nextEpisodeId: string | null;
}

const GENRE_MAP = new Map(KAKUYOMU_GENRES.map((g) => [g.id, g]));

export function getGenreDisplay(genreId: string): { ja: string; en: string } {
  const g = GENRE_MAP.get(genreId.toUpperCase());
  return g ? { ja: g.ja, en: g.en } : { ja: genreId || 'その他', en: genreId || 'Other' };
}

export function buildKakuyomuSearchUrl(params: KakuyomuSearchParams): string {
  const url = new URL('https://kakuyomu.jp/search');
  const q = params.q?.trim();
  if (q) url.searchParams.set('q', q);

  const exQ = params.exQ?.trim();
  if (exQ) url.searchParams.set('ex_q', exQ);

  if (params.order) {
    url.searchParams.set('order', params.order);
  }

  if (params.genres && params.genres.length > 0) {
    url.searchParams.set(
      'genre_name',
      params.genres.map((g) => g.toLowerCase()).join(','),
    );
  }

  if (params.serialStatus) {
    url.searchParams.set('serial_status', params.serialStatus);
  }

  if (params.charCountRange) {
    if (params.charCountRange === 'custom') {
      if (params.charCountMin || params.charCountMax) {
        url.searchParams.set('total_character_count_range', 'custom');
        if (params.charCountMin) {
          url.searchParams.set('total_character_count_min', params.charCountMin);
        }
        if (params.charCountMax) {
          url.searchParams.set('total_character_count_max', params.charCountMax);
        }
      }
    } else {
      url.searchParams.set('total_character_count_range', params.charCountRange);
    }
  }

  if (params.reviewPointRange) {
    if (params.reviewPointRange === 'custom') {
      if (params.reviewPointMin || params.reviewPointMax) {
        url.searchParams.set('total_review_point_range', 'custom');
        if (params.reviewPointMin) {
          url.searchParams.set('total_review_point_min', params.reviewPointMin);
        }
        if (params.reviewPointMax) {
          url.searchParams.set('total_review_point_max', params.reviewPointMax);
        }
      }
    } else {
      url.searchParams.set('total_review_point_range', params.reviewPointRange);
    }
  }

  if (params.publishedDateRange) {
    if (params.publishedDateRange === 'custom') {
      if (params.publishedDateStart || params.publishedDateEnd) {
        url.searchParams.set('published_date_range', 'custom');
        if (params.publishedDateStart) {
          url.searchParams.set('published_date_start', params.publishedDateStart);
        }
        if (params.publishedDateEnd) {
          url.searchParams.set('published_date_end', params.publishedDateEnd);
        }
      }
    } else {
      url.searchParams.set('published_date_range', params.publishedDateRange);
    }
  }

  if (params.lastEpisodeDateRange) {
    if (params.lastEpisodeDateRange === 'custom') {
      if (params.lastEpisodeDateStart || params.lastEpisodeDateEnd) {
        url.searchParams.set('last_episode_published_date_range', 'custom');
        if (params.lastEpisodeDateStart) {
          url.searchParams.set('last_episode_published_date_start', params.lastEpisodeDateStart);
        }
        if (params.lastEpisodeDateEnd) {
          url.searchParams.set('last_episode_published_date_end', params.lastEpisodeDateEnd);
        }
      }
    } else {
      url.searchParams.set('last_episode_published_date_range', params.lastEpisodeDateRange);
    }
  }

  const contestPath = params.contestPathSegment?.trim();
  if (contestPath) {
    url.searchParams.set('contest_path_segment', contestPath);
    const contestCategory = params.contestCategoryNumber?.trim();
    if (contestCategory && /^[0-9]+$/.test(contestCategory)) {
      url.searchParams.set('contest_category_number', contestCategory);
    }
  }

  if (params.inclusionConditions && params.inclusionConditions.length > 0) {
    url.searchParams.set(
      'inclusion_conditions',
      params.inclusionConditions.map((c) => c.toLowerCase()).join(','),
    );
  }

  if (params.exclusionConditions && params.exclusionConditions.length > 0) {
    const contentFlags = new Set(['cruel', 'violent', 'sexual']);
    const flagExcludes = params.exclusionConditions
      .map((c) => c.toLowerCase())
      .filter((c) => contentFlags.has(c));
    const otherExcludes = params.exclusionConditions
      .map((c) => c.toLowerCase())
      .filter((c) => !contentFlags.has(c));

    for (const f of flagExcludes) {
      url.searchParams.append('exclusion_flag_name', f);
    }
    if (otherExcludes.length > 0) {
      url.searchParams.set('exclusion_conditions', otherExcludes.join(','));
    }
  }

  if (params.page && params.page > 1) {
    url.searchParams.set('page', String(params.page));
  }

  return url.toString();
}

export function formatJapaneseChars(count: number): string {
  if (count >= 10000) {
    const man = (count / 10000).toFixed(count >= 100000 ? 0 : 1);
    return `${man}万字`;
  }
  return `${count.toLocaleString('en-US')}字`;
}

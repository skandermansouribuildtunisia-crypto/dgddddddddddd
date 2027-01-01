export type AdStatus = 'draft' | 'published' | 'paused';
export type AdFormat = 'search' | 'banner' | 'sidebar' | 'strip';
export type HeadlinePin = 'any' | '1' | '2' | '3';
export type MatchType = 'broad' | 'phrase' | 'exact';
export type AdFont = 'sans' | 'display' | 'serif' | 'mono';

export interface AdHeadline {
  id: string;
  text: string;
  pin: HeadlinePin;
}

export interface AdDescription {
  id: string;
  text: string;
}

export interface AdSitelink {
  id: string;
  text: string;
  desc1: string;
  desc2: string;
  url: string;
}

export interface AdKeyword {
  id: string;
  text: string;
  matchType: MatchType;
}

export interface StructuredSnippet {
  enabled: boolean;
  header: 'Services' | 'Types' | 'Features' | 'Styles' | 'Courses' | 'Brands' | 'Destinations';
  values: string[];
}

export interface AdPromotion {
  enabled: boolean;
  occasion: string;
  discountType: 'percent' | 'amount' | 'free';
  discountValue: string;
  code: string;
  expires: string;
}

export interface AdUtm {
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
}

export interface AdSchedule {
  days: number[]; // 0 = Sun ... 6 = Sat
  startHour: number; // 0-23
  endHour: number; // 1-24
}

export interface AdStyle {
  format: AdFormat;
  preset: string;
  bgColor: string;
  borderColor: string;
  titleColor: string;
  urlColor: string;
  textColor: string;
  accentColor: string;
  ctaTextColor: string;
  labelColor: string;
  borderRadius: number;
  borderWidth: number;
  padding: number;
  shadow: boolean;
  fontFamily: AdFont;
  badgeText: string;
  ctaLabel: string;
  showBadge: boolean;
  showFavicon: boolean;
  showSitelinks: boolean;
  showCallouts: boolean;
  showSnippet: boolean;
  showPromotion: boolean;
  showCta: boolean;
}

export interface SiteAd {
  id: string;
  campaignName: string;
  status: AdStatus;
  createdAt: string;
  updatedAt: string;

  // Website & identity
  siteName: string;
  finalUrl: string;
  path1: string;
  path2: string;
  faviconText: string;
  faviconBg: string;
  faviconColor: string;
  category: string;
  utm: AdUtm;

  // Ad copy (Google RSA style)
  headlines: AdHeadline[];
  descriptions: AdDescription[];

  // Extensions
  sitelinks: AdSitelink[];
  callouts: string[];
  snippet: StructuredSnippet;
  promotion: AdPromotion;

  // Targeting & keywords
  keywords: AdKeyword[];
  negativeKeywords: string[];
  locations: string[];
  languages: string[];
  schedule: AdSchedule;

  // Visual customizer
  style: AdStyle;
}

export const THEME_PRESETS: {
  id: string;
  name: string;
  values: Partial<AdStyle>;
}[] = [
  {
    id: 'google-light',
    name: 'Search Light',
    values: {
      bgColor: '#FFFFFF',
      borderColor: '#E2E8F0',
      titleColor: '#1A0DAB',
      urlColor: '#202124',
      textColor: '#4D5156',
      accentColor: '#1D4ED8',
      ctaTextColor: '#FFFFFF',
      labelColor: '#202124',
      shadow: false,
      borderWidth: 1,
      borderRadius: 10,
    },
  },
  {
    id: 'dark-slate',
    name: 'Dark Slate',
    values: {
      bgColor: '#0F172A',
      borderColor: '#334155',
      titleColor: '#93C5FD',
      urlColor: '#CBD5E1',
      textColor: '#94A3B8',
      accentColor: '#2563EB',
      ctaTextColor: '#FFFFFF',
      labelColor: '#E2E8F0',
      shadow: true,
      borderWidth: 1,
      borderRadius: 12,
    },
  },
  {
    id: 'emerald-editorial',
    name: 'Clean Forest',
    values: {
      bgColor: '#F8FAF9',
      borderColor: '#CBD5D0',
      titleColor: '#065F46',
      urlColor: '#334155',
      textColor: '#475569',
      accentColor: '#047857',
      ctaTextColor: '#FFFFFF',
      labelColor: '#065F46',
      shadow: false,
      borderWidth: 1,
      borderRadius: 8,
    },
  },
  {
    id: 'minimal-sharp',
    name: 'Sharp Minimal',
    values: {
      bgColor: '#FFFFFF',
      borderColor: '#0F172A',
      titleColor: '#0F172A',
      urlColor: '#475569',
      textColor: '#334155',
      accentColor: '#0F172A',
      ctaTextColor: '#FFFFFF',
      labelColor: '#0F172A',
      shadow: false,
      borderWidth: 1,
      borderRadius: 0,
    },
  },
  {
    id: 'cobalt-promo',
    name: 'Cobalt Card',
    values: {
      bgColor: '#EFF6FF',
      borderColor: '#BFDBFE',
      titleColor: '#1E3A8A',
      urlColor: '#1D4ED8',
      textColor: '#334155',
      accentColor: '#1D4ED8',
      ctaTextColor: '#FFFFFF',
      labelColor: '#1E40AF',
      shadow: false,
      borderWidth: 1,
      borderRadius: 14,
    },
  },
];

export const SNIPPET_HEADERS: StructuredSnippet['header'][] = [
  'Services',
  'Types',
  'Features',
  'Styles',
  'Courses',
  'Brands',
  'Destinations',
];

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

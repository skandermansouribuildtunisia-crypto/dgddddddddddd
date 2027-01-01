import { AdFont, AdHeadline, SiteAd } from '../types/ad';

const STORAGE_KEY = 'siteads_studio_campaigns_v1';

export function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createBlankAd(): SiteAd {
  const now = new Date().toISOString();
  return {
    id: makeId('ad'),
    campaignName: 'New Website Campaign',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    siteName: '',
    finalUrl: 'https://',
    path1: '',
    path2: '',
    faviconText: 'S',
    faviconBg: '#1D4ED8',
    faviconColor: '#FFFFFF',
    category: 'Website',
    utm: {
      source: 'siteads',
      medium: 'cpc',
      campaign: '',
      term: '',
      content: '',
    },
    headlines: [
      { id: makeId('h'), text: '', pin: '1' },
      { id: makeId('h'), text: '', pin: '2' },
      { id: makeId('h'), text: '', pin: 'any' },
    ],
    descriptions: [
      { id: makeId('d'), text: '' },
      { id: makeId('d'), text: '' },
    ],
    sitelinks: [],
    callouts: [],
    snippet: {
      enabled: false,
      header: 'Services',
      values: [],
    },
    promotion: {
      enabled: false,
      occasion: '',
      discountType: 'percent',
      discountValue: '20',
      code: '',
      expires: '',
    },
    keywords: [],
    negativeKeywords: [],
    locations: ['Worldwide'],
    languages: ['English'],
    schedule: {
      days: [0, 1, 2, 3, 4, 5, 6],
      startHour: 0,
      endHour: 24,
    },
    style: {
      format: 'search',
      preset: 'google-light',
      bgColor: '#FFFFFF',
      borderColor: '#E2E8F0',
      titleColor: '#1A0DAB',
      urlColor: '#202124',
      textColor: '#4D5156',
      accentColor: '#1D4ED8',
      ctaTextColor: '#FFFFFF',
      labelColor: '#202124',
      borderRadius: 10,
      borderWidth: 1,
      padding: 20,
      shadow: false,
      fontFamily: 'sans',
      badgeText: 'Sponsored',
      ctaLabel: 'Visit Site',
      showBadge: true,
      showFavicon: true,
      showSitelinks: true,
      showCallouts: true,
      showSnippet: true,
      showPromotion: true,
      showCta: false,
    },
  };
}

export function createStarterTemplateAd(): SiteAd {
  const now = new Date().toISOString();
  return {
    id: makeId('ad'),
    campaignName: 'Website Launch Search Ad',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
    siteName: 'Your Site Name',
    finalUrl: 'https://example.com',
    path1: 'services',
    path2: 'start',
    faviconText: 'YS',
    faviconBg: '#1D4ED8',
    faviconColor: '#FFFFFF',
    category: 'Technology',
    utm: {
      source: 'siteads',
      medium: 'search',
      campaign: 'website-launch',
      term: '',
      content: 'ad-v1',
    },
    headlines: [
      { id: makeId('h'), text: 'Your Site Name — Official', pin: '1' },
      { id: makeId('h'), text: 'Fast, Simple Web Solutions', pin: '2' },
      { id: makeId('h'), text: 'Start Free Today', pin: 'any' },
    ],
    descriptions: [
      {
        id: makeId('d'),
        text: 'Replace this copy with your core website offer, clear benefit, and call to action.',
      },
      {
        id: makeId('d'),
        text: 'Customize headlines, URL paths, sitelinks, colors, and embed code for any site.',
      },
    ],
    sitelinks: [
      {
        id: makeId('sl'),
        text: 'Pricing Plans',
        desc1: 'Compare free and paid tiers.',
        desc2: 'No hidden fees or setup costs.',
        url: 'https://example.com/pricing',
      },
      {
        id: makeId('sl'),
        text: 'Features Overview',
        desc1: 'Explore every tool included.',
        desc2: 'Built for modern websites.',
        url: 'https://example.com/features',
      },
    ],
    callouts: ['Free to start', 'Custom styling', 'Instant setup', 'Mobile friendly'],
    snippet: {
      enabled: true,
      header: 'Features',
      values: ['Custom Themes', 'Live Preview', 'CSV Export', 'HTML Embed'],
    },
    promotion: {
      enabled: false,
      occasion: 'Launch Offer',
      discountType: 'percent',
      discountValue: '25',
      code: 'LAUNCH25',
      expires: '',
    },
    keywords: [
      { id: makeId('kw'), text: 'website builder', matchType: 'phrase' },
      { id: makeId('kw'), text: 'free site ads', matchType: 'broad' },
      { id: makeId('kw'), text: 'example.com', matchType: 'exact' },
    ],
    negativeKeywords: ['torrent', 'crack'],
    locations: ['Worldwide'],
    languages: ['English', 'French'],
    schedule: {
      days: [0, 1, 2, 3, 4, 5, 6],
      startHour: 0,
      endHour: 24,
    },
    style: {
      format: 'search',
      preset: 'google-light',
      bgColor: '#FFFFFF',
      borderColor: '#E2E8F0',
      titleColor: '#1A0DAB',
      urlColor: '#202124',
      textColor: '#4D5156',
      accentColor: '#1D4ED8',
      ctaTextColor: '#FFFFFF',
      labelColor: '#202124',
      borderRadius: 10,
      borderWidth: 1,
      padding: 20,
      shadow: false,
      fontFamily: 'sans',
      badgeText: 'Sponsored',
      ctaLabel: 'Visit Site',
      showBadge: true,
      showFavicon: true,
      showSitelinks: true,
      showCallouts: true,
      showSnippet: true,
      showPromotion: true,
      showCta: false,
    },
  };
}

export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'https://' || trimmed === 'http://') return '';
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidWebsiteUrl(raw: string): boolean {
  const safe = sanitizeUrl(raw);
  if (!safe) return false;
  try {
    const parsed = new URL(safe);
    return parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function getDisplayDomain(raw: string): string {
  const safe = sanitizeUrl(raw);
  if (!safe) return 'yourdomain.com';
  try {
    const parsed = new URL(safe);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return 'yourdomain.com';
  }
}

export function buildDestinationUrl(ad: SiteAd): string {
  const base = sanitizeUrl(ad.finalUrl);
  if (!base) return '';
  try {
    const url = new URL(base);
    if (ad.utm.source.trim()) url.searchParams.set('utm_source', ad.utm.source.trim());
    if (ad.utm.medium.trim()) url.searchParams.set('utm_medium', ad.utm.medium.trim());
    if (ad.utm.campaign.trim()) url.searchParams.set('utm_campaign', ad.utm.campaign.trim());
    if (ad.utm.term.trim()) url.searchParams.set('utm_term', ad.utm.term.trim());
    if (ad.utm.content.trim()) url.searchParams.set('utm_content', ad.utm.content.trim());
    return url.href;
  } catch {
    return base;
  }
}

export function getOrderedHeadlines(headlines: AdHeadline[], count = 3): string[] {
  const valid = headlines.filter((h) => h.text.trim().length > 0);
  if (valid.length === 0) return [];

  const slots: (string | null)[] = [null, null, null];
  const unpinned: string[] = [];

  for (const h of valid) {
    if (h.pin === '1' && slots[0] === null) slots[0] = h.text.trim();
    else if (h.pin === '2' && slots[1] === null) slots[1] = h.text.trim();
    else if (h.pin === '3' && slots[2] === null) slots[2] = h.text.trim();
    else unpinned.push(h.text.trim());
  }

  let uIdx = 0;
  for (let i = 0; i < Math.min(count, 3); i++) {
    if (slots[i] === null && uIdx < unpinned.length) {
      slots[i] = unpinned[uIdx++];
    }
  }

  return slots.filter((s): s is string => Boolean(s));
}

export function formatFontStack(font: AdFont): string {
  switch (font) {
    case 'display':
      return '"Plus Jakarta Sans", system-ui, sans-serif';
    case 'serif':
      return 'Georgia, "Times New Roman", serif';
    case 'mono':
      return '"IBM Plex Mono", ui-monospace, monospace';
    default:
      return '"DM Sans", system-ui, sans-serif';
  }
}

export function formatPromotionText(ad: SiteAd): string {
  const p = ad.promotion;
  if (!p.enabled) return '';
  let offer = '';
  if (p.discountType === 'percent' && p.discountValue.trim()) {
    offer = `${p.discountValue.trim()}% off`;
  } else if (p.discountType === 'amount' && p.discountValue.trim()) {
    offer = `$${p.discountValue.trim()} off`;
  } else if (p.discountType === 'free') {
    offer = 'Free trial / offer';
  }
  const parts: string[] = [];
  if (offer) parts.push(offer);
  if (p.occasion.trim()) parts.push(p.occasion.trim());
  if (p.code.trim()) parts.push(`Code: ${p.code.trim()}`);
  if (p.expires.trim()) parts.push(`Ends ${p.expires.trim()}`);
  return parts.join(' · ');
}

export function loadCampaigns(): SiteAd[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SiteAd[];
  } catch {
    return [];
  }
}

export function saveCampaigns(campaigns: SiteAd[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));
  } catch {
    // Ignore storage quota errors
  }
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateEmbedHtml(ad: SiteAd): string {
  const s = ad.style;
  const href = buildDestinationUrl(ad) || 'https://example.com';
  const domain = getDisplayDomain(ad.finalUrl);
  const paths = [ad.path1.trim(), ad.path2.trim()].filter(Boolean);
  const displayUrl = paths.length > 0 ? `${domain} › ${paths.join(' › ')}` : domain;
  const headlineLine = getOrderedHeadlines(ad.headlines, 3).join(' | ') || ad.siteName || 'Your Website';
  const descLine = ad.descriptions
    .map((d) => d.text.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' ');
  const fontStack = formatFontStack(s.fontFamily);
  const shadowCss = s.shadow ? '0 8px 24px rgba(15, 23, 42, 0.08)' : 'none';
  const promoText = s.showPromotion ? formatPromotionText(ad) : '';
  const isHorizontal = s.format === 'banner' || s.format === 'strip';

  const sitelinksHtml =
    s.showSitelinks && ad.sitelinks.length > 0
      ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid ${escapeHtml(s.borderColor)};">${ad.sitelinks
          .slice(0, 4)
          .map(
            (sl) =>
              `<a href="${escapeHtml(sanitizeUrl(sl.url) || href)}" target="_blank" rel="noopener sponsored" style="text-decoration:none;color:${escapeHtml(s.titleColor)};font-size:13px;font-weight:600;display:block;">${escapeHtml(sl.text)}${
                sl.desc1.trim()
                  ? `<span style="display:block;font-weight:400;font-size:12px;color:${escapeHtml(s.textColor)};margin-top:2px;">${escapeHtml(sl.desc1)}</span>`
                  : ''
              }</a>`
          )
          .join('')}</div>`
      : '';

  const calloutsHtml =
    s.showCallouts && ad.callouts.length > 0
      ? `<div style="margin-top:8px;font-size:12px;color:${escapeHtml(s.textColor)};">${ad.callouts
          .filter((c) => c.trim())
          .map((c) => escapeHtml(c.trim()))
          .join(' · ')}</div>`
      : '';

  const snippetHtml =
    s.showSnippet && ad.snippet.enabled && ad.snippet.values.length > 0
      ? `<div style="margin-top:6px;font-size:12px;color:${escapeHtml(s.textColor)};"><strong style="font-weight:600;">${escapeHtml(ad.snippet.header)}:</strong> ${ad.snippet.values
          .filter((v) => v.trim())
          .map((v) => escapeHtml(v.trim()))
          .join(', ')}</div>`
      : '';

  const promoHtml = promoText
    ? `<div style="margin-top:8px;font-size:12px;font-weight:600;color:${escapeHtml(s.accentColor)};">${escapeHtml(promoText)}</div>`
    : '';

  const ctaHtml = s.showCta
    ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener sponsored" style="display:inline-flex;align-items:center;justify-content:center;padding:9px 18px;background:${escapeHtml(s.accentColor)};color:${escapeHtml(s.ctaTextColor)};font-size:13px;font-weight:600;border-radius:${Math.min(s.borderRadius, 10)}px;text-decoration:none;white-space:nowrap;flex-shrink:0;">${escapeHtml(s.ctaLabel || 'Visit Site')}</a>`
    : '';

  const faviconHtml = s.showFavicon
    ? `<span style="width:28px;height:28px;border-radius:999px;background:${escapeHtml(ad.faviconBg)};color:${escapeHtml(ad.faviconColor)};display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;">${escapeHtml((ad.faviconText || 'S').slice(0, 2).toUpperCase())}</span>`
    : '';

  return `<div style="box-sizing:border-box;font-family:${escapeHtml(fontStack)};background:${escapeHtml(s.bgColor)};border:${s.borderWidth}px solid ${escapeHtml(s.borderColor)};border-radius:${s.borderRadius}px;padding:${s.padding}px;box-shadow:${shadowCss};max-width:${s.format === 'sidebar' ? '340px' : '100%'};color:${escapeHtml(s.textColor)};line-height:1.5;">
  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
    <div style="flex:1;min-width:220px;">
      ${s.showBadge ? `<div style="font-size:11px;font-weight:700;color:${escapeHtml(s.labelColor)};margin-bottom:6px;">${escapeHtml(s.badgeText || 'Sponsored')}</div>` : ''}
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
        ${faviconHtml}
        <div style="min-width:0;">
          ${ad.siteName.trim() ? `<div style="font-size:13px;font-weight:600;color:${escapeHtml(s.urlColor)};line-height:1.25;">${escapeHtml(ad.siteName)}</div>` : ''}
          <div style="font-size:12px;color:${escapeHtml(s.urlColor)};opacity:0.85;word-break:break-all;">${escapeHtml(displayUrl)}</div>
        </div>
      </div>
      <a href="${escapeHtml(href)}" target="_blank" rel="noopener sponsored" style="display:inline-block;font-size:${s.format === 'strip' ? '16px' : '19px'};font-weight:600;color:${escapeHtml(s.titleColor)};text-decoration:none;line-height:1.3;margin-top:2px;">${escapeHtml(headlineLine)}</a>
      ${descLine ? `<p style="margin:6px 0 0;font-size:13px;color:${escapeHtml(s.textColor)};">${escapeHtml(descLine)}</p>` : ''}
      ${!isHorizontal ? promoHtml + calloutsHtml + snippetHtml : ''}
    </div>
    ${ctaHtml}
  </div>
  ${isHorizontal ? promoHtml + calloutsHtml + snippetHtml : ''}
  ${sitelinksHtml}
</div>`;
}

function csvCell(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}

export function generateGoogleAdsCsv(ads: SiteAd[]): string {
  const headers = [
    'Campaign',
    'Campaign Status',
    'Final URL',
    'Path 1',
    'Path 2',
    ...Array.from({ length: 15 }, (_, i) => `Headline ${i + 1}`),
    ...Array.from({ length: 4 }, (_, i) => `Description ${i + 1}`),
    'Keywords',
    'Negative Keywords',
    'Sitelinks',
    'Callouts',
    'Locations',
  ];

  const rows = ads.map((ad) => {
    const headlineCols = Array.from({ length: 15 }, (_, i) => ad.headlines[i]?.text.trim() ?? '');
    const descCols = Array.from({ length: 4 }, (_, i) => ad.descriptions[i]?.text.trim() ?? '');
    const kwCol = ad.keywords
      .map((k) => {
        const t = k.text.trim();
        if (!t) return '';
        if (k.matchType === 'exact') return `[${t}]`;
        if (k.matchType === 'phrase') return `"${t}"`;
        return t;
      })
      .filter(Boolean)
      .join('; ');
    const negCol = ad.negativeKeywords.filter(Boolean).join('; ');
    const sitelinkCol = ad.sitelinks
      .map((sl) => `${sl.text} (${sl.url})`)
      .filter(Boolean)
      .join('; ');

    return [
      ad.campaignName,
      ad.status === 'published' ? 'Enabled' : ad.status === 'paused' ? 'Paused' : 'Paused',
      buildDestinationUrl(ad) || ad.finalUrl,
      ad.path1,
      ad.path2,
      ...headlineCols,
      ...descCols,
      kwCol,
      negCol,
      sitelinkCol,
      ad.callouts.filter(Boolean).join('; '),
      ad.locations.filter(Boolean).join('; '),
    ]
      .map((c) => csvCell(String(c)))
      .join(',');
  });

  return [headers.map(csvCell).join(','), ...rows].join('\n');
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Matches published site ads against a search query using keyword match types,
 * negative keyword exclusions, and copy/domain relevance scoring.
 */
export function matchAdToQuery(ad: SiteAd, rawQuery: string): { matched: boolean; score: number; reason: string } {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return { matched: true, score: 1, reason: 'Published site' };
  }

  // Negative keyword exclusion
  for (const neg of ad.negativeKeywords) {
    const n = neg.trim().toLowerCase();
    if (n && q.includes(n)) {
      return { matched: false, score: 0, reason: `Excluded by -${neg}` };
    }
  }

  let bestScore = 0;
  let reason = '';

  for (const kw of ad.keywords) {
    const k = kw.text.trim().toLowerCase();
    if (!k) continue;

    if (kw.matchType === 'exact' && q === k) {
      if (100 > bestScore) {
        bestScore = 100;
        reason = `Exact match: [${kw.text}]`;
      }
    } else if (kw.matchType === 'phrase' && q.includes(k)) {
      if (80 > bestScore) {
        bestScore = 80;
        reason = `Phrase match: "${kw.text}"`;
      }
    } else if (kw.matchType === 'broad') {
      const tokens = k.split(/\s+/).filter(Boolean);
      const hits = tokens.filter((t) => q.includes(t)).length;
      if (hits > 0) {
        const s = Math.round((hits / tokens.length) * 60);
        if (s > bestScore) {
          bestScore = s;
          reason = `Broad match: ${kw.text}`;
        }
      }
    }
  }

  // Fallback match against site name, domain, headlines, descriptions, category
  if (bestScore === 0) {
    const haystack = [
      ad.siteName,
      getDisplayDomain(ad.finalUrl),
      ad.category,
      ...ad.headlines.map((h) => h.text),
      ...ad.descriptions.map((d) => d.text),
    ]
      .join(' ')
      .toLowerCase();

    const qTokens = q.split(/\s+/).filter((t) => t.length > 1);
    if (haystack.includes(q)) {
      bestScore = 45;
      reason = 'Matched ad copy / site domain';
    } else if (qTokens.length > 0) {
      const hits = qTokens.filter((t) => haystack.includes(t)).length;
      if (hits > 0) {
        bestScore = Math.round((hits / qTokens.length) * 35);
        reason = 'Partial site match';
      }
    }
  }

  return { matched: bestScore > 0, score: bestScore, reason };
}

import { SiteAd } from '../types/ad';
import {
  escapeHtml,
  getDisplayDomain,
  getOrderedHeadlines,
  sanitizeUrl,
} from './adUtils';

export function generateIndexNowKey(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function getIndexableUrls(ad: SiteAd): string[] {
  const urls = new Set<string>();
  const main = sanitizeUrl(ad.finalUrl);
  if (main) urls.add(main);
  for (const sl of ad.sitelinks) {
    const u = sanitizeUrl(sl.url);
    if (u) urls.add(u);
  }
  return Array.from(urls);
}

export function getPrimaryTitle(ad: SiteAd): string {
  const headlines = getOrderedHeadlines(ad.headlines, 2);
  if (headlines.length > 0) return headlines.join(' | ');
  return ad.siteName.trim() || getDisplayDomain(ad.finalUrl);
}

export function getPrimaryDescription(ad: SiteAd): string {
  return ad.descriptions
    .map((d) => d.text.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(' ')
    .slice(0, 160);
}

export function generateSeoHeadTags(ad: SiteAd): string {
  const title = getPrimaryTitle(ad);
  const description = getPrimaryDescription(ad);
  const canonical = sanitizeUrl(ad.finalUrl) || 'https://example.com/';
  const siteName = ad.siteName.trim() || getDisplayDomain(ad.finalUrl);
  const keywords = ad.keywords
    .map((k) => k.text.trim())
    .filter(Boolean)
    .join(', ');

  const lines = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    keywords ? `<meta name="keywords" content="${escapeHtml(keywords)}" />` : '',
    `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  ].filter(Boolean);

  return lines.join('\n');
}

export function generateJsonLd(ad: SiteAd): string {
  const canonical = sanitizeUrl(ad.finalUrl) || 'https://example.com/';
  const siteName = ad.siteName.trim() || getDisplayDomain(ad.finalUrl);
  const title = getPrimaryTitle(ad);
  const description = getPrimaryDescription(ad);

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${canonical}#website`,
      url: canonical,
      name: siteName,
      description,
    },
    {
      '@type': 'Organization',
      '@id': `${canonical}#organization`,
      name: siteName,
      url: canonical,
    },
    {
      '@type': 'WebPage',
      '@id': `${canonical}#webpage`,
      url: canonical,
      name: title,
      description,
      isPartOf: { '@id': `${canonical}#website` },
    },
  ];

  const validSitelinks = ad.sitelinks.filter((sl) => sl.text.trim() && sanitizeUrl(sl.url));
  if (validSitelinks.length > 0) {
    graph.push({
      '@type': 'ItemList',
      name: `${siteName} Quick Links`,
      itemListElement: validSitelinks.map((sl, index) => ({
        '@type': 'SiteNavigationElement',
        position: index + 1,
        name: sl.text.trim(),
        description: sl.desc1.trim() || undefined,
        url: sanitizeUrl(sl.url),
      })),
    });
  }

  if (ad.promotion.enabled && ad.promotion.occasion.trim()) {
    graph.push({
      '@type': 'Offer',
      name: ad.promotion.occasion.trim(),
      url: canonical,
      validThrough: ad.promotion.expires || undefined,
      description:
        ad.promotion.discountType === 'percent'
          ? `${ad.promotion.discountValue}% off${ad.promotion.code ? ` (Code: ${ad.promotion.code})` : ''}`
          : ad.promotion.discountType === 'amount'
            ? `$${ad.promotion.discountValue} off${ad.promotion.code ? ` (Code: ${ad.promotion.code})` : ''}`
            : 'Free promotional offer',
    });
  }

  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

export function generateSitemapXml(ad: SiteAd): string {
  const urls = getIndexableUrls(ad);
  const today = new Date().toISOString().slice(0, 10);
  const list = urls.length > 0 ? urls : ['https://example.com/'];
  const entries = list
    .map(
      (url, idx) => `  <url>
    <loc>${escapeHtml(url)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${idx === 0 ? 'weekly' : 'monthly'}</changefreq>
    <priority>${idx === 0 ? '1.0' : '0.8'}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>`;
}

export function generateRobotsTxt(ad: SiteAd): string {
  const canonical = sanitizeUrl(ad.finalUrl) || 'https://example.com/';
  let origin = 'https://example.com';
  try {
    origin = new URL(canonical).origin;
  } catch {
    origin = 'https://example.com';
  }
  return `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml`;
}

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Send,
} from 'lucide-react';
import { SiteAd } from '../types/ad';
import {
  downloadTextFile,
  generateGoogleAdsCsv,
  getDisplayDomain,
  isValidWebsiteUrl,
  sanitizeUrl,
} from '../utils/adUtils';
import {
  generateIndexNowKey,
  generateJsonLd,
  generateRobotsTxt,
  generateSeoHeadTags,
  generateSitemapXml,
  getIndexableUrls,
} from '../utils/seoUtils';

import SearchConsolePanel from './SearchConsolePanel';

interface SearchEnginesViewProps {
  activeAd: SiteAd;
  campaigns: SiteAd[];
  onSelectAd: (ad: SiteAd) => void;
  accessToken: string | null;
  onUnauthorized: () => void;
}

interface SeoCheckResult {
  checkedAt: string;
  requestedUrl: string;
  finalUrl: string;
  pageStatus: number;
  pageOk: boolean;
  seo: {
    title: string;
    description: string;
    robots: string;
    canonical: string;
    ogTitle: string;
    ogDescription: string;
    hasJsonLd: boolean;
    blocksIndexing: boolean;
  } | null;
  robotsTxt: {
    status: number;
    found: boolean;
    blocksAll: boolean;
  };
  sitemapXml: {
    status: number;
    found: boolean;
    urlCount: number;
  };
  error: string | null;
}

interface IndexNowResponse {
  ok: boolean;
  status: number;
  submittedCount?: number;
  keyLocation?: string;
  summary?: string;
  error?: string;
}

type AssetTab = 'head' | 'jsonld' | 'sitemap' | 'robots';

export default function SearchEnginesView({
  activeAd,
  campaigns,
  onSelectAd,
  accessToken,
  onUnauthorized,
}: SearchEnginesViewProps) {
  const [checkUrl, setCheckUrl] = useState(activeAd.finalUrl);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [checkResult, setCheckResult] = useState<SeoCheckResult | null>(null);

  const [indexNowKey, setIndexNowKey] = useState(() => generateIndexNowKey());
  const [submittingIndexNow, setSubmittingIndexNow] = useState(false);
  const [indexNowResult, setIndexNowResult] = useState<IndexNowResponse | null>(null);

  const [assetTab, setAssetTab] = useState<AssetTab>('head');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setCheckUrl(activeAd.finalUrl);
    setCheckResult(null);
    setCheckError('');
    setIndexNowResult(null);
  }, [activeAd.id, activeAd.finalUrl]);

  const domain = getDisplayDomain(activeAd.finalUrl);
  const validUrl = isValidWebsiteUrl(activeAd.finalUrl);
  const canonicalUrl = sanitizeUrl(activeAd.finalUrl) || '';
  const indexableUrls = useMemo(() => getIndexableUrls(activeAd), [activeAd]);

  const headTags = useMemo(() => generateSeoHeadTags(activeAd), [activeAd]);
  const jsonLd = useMemo(() => generateJsonLd(activeAd), [activeAd]);
  const sitemapXml = useMemo(() => generateSitemapXml(activeAd), [activeAd]);
  const robotsTxt = useMemo(() => generateRobotsTxt(activeAd), [activeAd]);

  const activeAssetCode =
    assetTab === 'head'
      ? headTags
      : assetTab === 'jsonld'
        ? jsonLd
        : assetTab === 'sitemap'
          ? sitemapXml
          : robotsTxt;

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(id);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  function downloadActiveAsset() {
    if (assetTab === 'head') {
      downloadTextFile(`${domain}-head-tags.html`, headTags, 'text/html;charset=utf-8');
    } else if (assetTab === 'jsonld') {
      downloadTextFile(`${domain}-schema-jsonld.html`, jsonLd, 'text/html;charset=utf-8');
    } else if (assetTab === 'sitemap') {
      downloadTextFile('sitemap.xml', sitemapXml, 'application/xml;charset=utf-8');
    } else {
      downloadTextFile('robots.txt', robotsTxt, 'text/plain;charset=utf-8');
    }
  }

  async function handleRunSeoCheck() {
    setChecking(true);
    setCheckError('');
    setCheckResult(null);

    try {
      const res = await fetch('/api/seo-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: checkUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCheckError(json.error || 'Could not inspect this website.');
      } else {
        setCheckResult(json as SeoCheckResult);
      }
    } catch {
      setCheckError('Network error while contacting the SEO checker.');
    } finally {
      setChecking(false);
    }
  }

  async function handleSubmitIndexNow() {
    if (!validUrl) {
      setIndexNowResult({
        ok: false,
        status: 0,
        error: 'Enter a valid public website URL in your ad first.',
      });
      return;
    }

    let host = '';
    try {
      host = new URL(canonicalUrl).hostname.toLowerCase();
    } catch {
      setIndexNowResult({ ok: false, status: 0, error: 'Invalid URL host.' });
      return;
    }

    const hostUrls = indexableUrls.filter((u) => {
      try {
        return new URL(u).hostname.toLowerCase() === host;
      } catch {
        return false;
      }
    });

    setSubmittingIndexNow(true);
    setIndexNowResult(null);
    try {
      const res = await fetch('/api/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          host,
          key: indexNowKey,
          urlList: hostUrls.length > 0 ? hostUrls : [canonicalUrl],
        }),
      });
      const json = await res.json();
      setIndexNowResult(json as IndexNowResponse);
    } catch {
      setIndexNowResult({
        ok: false,
        status: 0,
        error: 'Network error while reaching the IndexNow endpoint.',
      });
    } finally {
      setSubmittingIndexNow(false);
    }
  }

  const realHost = useMemo(() => {
    try {
      return canonicalUrl ? new URL(canonicalUrl).hostname : domain;
    } catch {
      return domain;
    }
  }, [canonicalUrl, domain]);

  const googleSiteSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(`site:${realHost}`)}`;
  const richResultsTestUrl = canonicalUrl
    ? `https://search.google.com/test/rich-results?url=${encodeURIComponent(canonicalUrl)}`
    : 'https://search.google.com/test/rich-results';

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 space-y-8">
      {/* Header row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A] mb-1.5">
            Publish to Real Search Engines
          </h1>
          <p className="text-sm text-[#475569] max-w-[66ch]">
            Google Ads are always paid, while organic listings on Google, Bing, DuckDuckGo, and Yandex are free. Use the live tools below to audit your website, ping IndexNow, generate real SEO files, and open each search engine&apos;s official console.
          </p>
        </div>

        {campaigns.length > 0 && (
          <div className="w-full md:w-64 shrink-0">
            <label htmlFor="se-campaign-select" className="block text-xs font-semibold text-[#475569] mb-1">
              Active site campaign
            </label>
            <select
              id="se-campaign-select"
              value={activeAd.id}
              onChange={(e) => {
                const match = campaigns.find((c) => c.id === e.target.value);
                if (match) onSelectAd(match);
              }}
              className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#0F172A]"
            >
              {!campaigns.some((c) => c.id === activeAd.id) && (
                <option value={activeAd.id}>
                  {activeAd.campaignName || 'Current draft'} (unsaved)
                </option>
              )}
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.campaignName || getDisplayDomain(c.finalUrl)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {accessToken && (
        <SearchConsolePanel
          token={accessToken}
          activeAd={activeAd}
          onUnauthorized={onUnauthorized}
        />
      )}

      {/* Step 1: Live Website SEO Check */}
      <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              01. Live Website Check
            </h2>
            <p className="text-sm text-[#475569]">
              Inspects your live domain right now to see what Google and Bing bots read.
            </p>
          </div>
          <a
            href={googleSiteSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
          >
            <span>Check Google Index (site:{realHost})</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Globe className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="url"
              value={checkUrl}
              onChange={(e) => setCheckUrl(e.target.value)}
              placeholder="https://yourdomain.com"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8]"
            />
          </div>
          <button
            type="button"
            disabled={checking || !checkUrl.trim()}
            onClick={() => void handleRunSeoCheck()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>{checking ? 'Checking…' : 'Check Live Site'}</span>
          </button>
        </div>

        {checkError && (
          <p className="text-sm text-[#B91C1C] flex items-center gap-2" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{checkError}</span>
          </p>
        )}

        {checkResult && (
          <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0] bg-[#F8F9FB]">
            <div className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#0F172A] break-all">
                {checkResult.finalUrl}
              </span>
              <span className={`font-mono font-semibold ${checkResult.pageOk ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                HTTP {checkResult.pageStatus || 'Unreachable'}
              </span>
            </div>

            {checkResult.error && (
              <p className="p-4 text-sm text-[#B91C1C]">{checkResult.error}</p>
            )}

            <dl className="divide-y divide-[#E2E8F0] text-sm">
              <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-[#64748B]">Page &lt;title&gt;</dt>
                <dd className="sm:col-span-2 text-[#0F172A] break-words">
                  {checkResult.seo?.title || <span className="text-[#B91C1C]">Missing title tag</span>}
                </dd>
              </div>
              <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-[#64748B]">Meta description</dt>
                <dd className="sm:col-span-2 text-[#0F172A] break-words">
                  {checkResult.seo?.description || <span className="text-[#B45309]">Missing description tag</span>}
                </dd>
              </div>
              <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-[#64748B]">Indexing directive</dt>
                <dd className="sm:col-span-2 font-medium">
                  {checkResult.seo?.blocksIndexing ? (
                    <span className="text-[#B91C1C]">Blocked (contains noindex)</span>
                  ) : (
                    <span className="text-[#15803D]">Allowed for indexing</span>
                  )}
                </dd>
              </div>
              <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-[#64748B]">robots.txt</dt>
                <dd className="sm:col-span-2">
                  {checkResult.robotsTxt.found ? (
                    checkResult.robotsTxt.blocksAll ? (
                      <span className="text-[#B91C1C] font-medium">Found, but blocks crawlers (Disallow: /)</span>
                    ) : (
                      <span className="text-[#15803D] font-medium">Found (HTTP {checkResult.robotsTxt.status})</span>
                    )
                  ) : (
                    <span className="text-[#64748B]">Not found (HTTP {checkResult.robotsTxt.status || '—'})</span>
                  )}
                </dd>
              </div>
              <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-[#64748B]">sitemap.xml</dt>
                <dd className="sm:col-span-2">
                  {checkResult.sitemapXml.found ? (
                    <span className="text-[#15803D] font-medium">
                      Found · {checkResult.sitemapXml.urlCount} URL{checkResult.sitemapXml.urlCount === 1 ? '' : 's'} listed
                    </span>
                  ) : (
                    <span className="text-[#B45309] font-medium">Not found — upload the generated file below</span>
                  )}
                </dd>
              </div>
              <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <dt className="text-[#64748B]">Structured data (JSON-LD)</dt>
                <dd className="sm:col-span-2">
                  {checkResult.seo?.hasJsonLd ? (
                    <span className="text-[#15803D] font-medium">Detected</span>
                  ) : (
                    <span className="text-[#64748B]">Not detected</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </section>

      {/* Step 2: Real IndexNow Submission */}
      <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            02. Real Live Submission via IndexNow (Bing, Yandex, Seznam, Naver, Yep)
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            IndexNow is a real open protocol that notifies multiple search engines immediately when your site is live. Download the verification file below, upload it to your site root (<span className="font-mono text-xs">https://{realHost}/{indexNowKey}.txt</span>), then click Submit to send the real request.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 bg-[#F8F9FB] border border-[#E2E8F0] rounded-lg">
          <div className="flex-1 min-w-0">
            <span className="block text-[11px] font-semibold text-[#64748B] mb-0.5">
              Generated verification key file
            </span>
            <p className="font-mono text-xs text-[#0F172A] truncate">
              {indexNowKey}.txt
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIndexNowKey(generateIndexNowKey())}
              className="px-3 py-1.5 text-xs font-semibold text-[#475569] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
            >
              Regenerate Key
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${indexNowKey}.txt`, indexNowKey, 'text/plain;charset=utf-8')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {indexNowKey.slice(0, 6)}….txt</span>
            </button>
            <button
              type="button"
              disabled={submittingIndexNow || !validUrl}
              onClick={() => void handleSubmitIndexNow()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
            >
              {submittingIndexNow ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{submittingIndexNow ? 'Submitting…' : 'Submit to IndexNow'}</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-[#64748B]">
          URLs queued ({indexableUrls.length}):{' '}
          <span className="font-mono text-[#334155]">
            {indexableUrls.length > 0 ? indexableUrls.join(', ') : 'Set a valid Final URL in Ad Builder'}
          </span>
        </p>

        {indexNowResult && (
          <div
            className={`p-4 rounded-lg border text-sm flex items-start gap-2.5 ${
              indexNowResult.ok
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
            }`}
          >
            {indexNowResult.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
            )}
            <div className="space-y-1">
              <p className="font-semibold">
                {indexNowResult.status > 0 ? `HTTP ${indexNowResult.status} — ` : ''}
                {indexNowResult.summary || indexNowResult.error}
              </p>
              {indexNowResult.keyLocation && !indexNowResult.ok && (
                <p className="text-xs opacity-90">
                  Expected verification file URL: <span className="font-mono">{indexNowResult.keyLocation}</span>
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Step 3: Generated Search Engine Files */}
      <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              03. Generated SEO Files for Your Website
            </h2>
            <p className="text-sm text-[#475569]">
              Built directly from your customized headlines, descriptions, sitelinks, and promotions.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void copyText(assetTab, activeAssetCode)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
            >
              {copiedKey === assetTab ? (
                <Check className="w-3.5 h-3.5 text-[#15803D]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === assetTab ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={downloadActiveAsset}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F8F9FB] border border-[#E2E8F0] rounded-lg w-fit overflow-x-auto max-w-full">
          {(
            [
              { id: 'head', label: 'SEO <head> Tags' },
              { id: 'jsonld', label: 'JSON-LD Schema' },
              { id: 'sitemap', label: 'sitemap.xml' },
              { id: 'robots', label: 'robots.txt' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setAssetTab(t.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                assetTab === t.id
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <pre className="p-4 rounded-lg bg-[#0F172A] text-[#E2E8F0] font-mono text-xs leading-relaxed overflow-x-auto max-h-[360px]">
          {activeAssetCode}
        </pre>
      </section>

      {/* Step 4: Official Search Engine Consoles */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            04. Submit Directly to Official Search Engines
          </h2>
          <p className="text-sm text-[#475569]">
            Google requires domain ownership verification inside Search Console before indexing requests are accepted.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: 'Google Search Console',
              cost: 'Free organic indexing',
              desc: 'Verify ownership, submit sitemap.xml, and click Request Indexing for your homepage and sitelinks.',
              href: 'https://search.google.com/search-console',
              cta: 'Open Search Console',
            },
            {
              title: 'Google Rich Results Test',
              cost: 'Free verification',
              desc: 'Test your live website’s structured data (JSON-LD) to confirm eligibility for enhanced Google listings.',
              href: richResultsTestUrl,
              cta: 'Test Live URL',
            },
            {
              title: 'Bing Webmaster Tools',
              cost: 'Free organic indexing',
              desc: 'Also feeds Yahoo, DuckDuckGo, and Ecosia. Submit sitemap.xml or import directly from Search Console.',
              href: 'https://www.bing.com/webmasters',
              cta: 'Open Bing Webmaster',
            },
            {
              title: 'Yandex Webmaster',
              cost: 'Free organic indexing',
              desc: 'Add your site and submit sitemap.xml for indexing in Yandex Search.',
              href: 'https://webmaster.yandex.com',
              cta: 'Open Yandex Webmaster',
            },
            {
              title: 'Check Google Index',
              cost: 'Live Google search',
              desc: `See which pages from ${realHost} are currently indexed in Google Search right now.`,
              href: googleSiteSearchUrl,
              cta: 'View site: Results',
            },
            {
              title: 'Google Ads (Sponsored)',
              cost: 'Paid auction platform',
              desc: 'Want a "Sponsored" badge at the top of Google? Download your CSV and import into Google Ads Editor.',
              href: 'https://ads.google.com',
              cta: 'Open Google Ads',
              csvAction: true,
            },
          ].map((card) => (
            <div
              key={card.title}
              className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-xs text-[#64748B] mb-1">{card.cost}</p>
                <h3 className="font-display text-base font-semibold text-[#0F172A] mb-1.5">
                  {card.title}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">{card.desc}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#F1F5F9]">
                <a
                  href={card.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  <span>{card.cta}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {card.csvAction && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        `${domain}-google-ads.csv`,
                        generateGoogleAdsCsv([activeAd]),
                        'text/csv;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

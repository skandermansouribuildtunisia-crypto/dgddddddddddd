import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { SiteAd } from '../types/ad';
import { downloadTextFile, isValidWebsiteUrl, sanitizeUrl } from '../utils/adUtils';
import {
  GoogleApiError,
  SearchAnalyticsSummary,
  SearchConsoleSite,
  SearchConsoleSitemap,
  UrlInspectionResult,
  VerificationMethod,
  VerificationTokenResponse,
  addSearchConsoleSite,
  deleteSearchConsoleSite,
  fetchSearchAnalytics,
  getSiteVerificationToken,
  inspectUrlIndex,
  listSearchConsoleSites,
  listSitemaps,
  submitSitemap,
  verifySiteOwnership,
} from '../lib/googleSearchApi';
import ConfirmDialog from './ConfirmDialog';

interface SearchConsolePanelProps {
  token: string;
  activeAd: SiteAd;
  onUnauthorized: () => void;
}

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  action: () => Promise<void>;
}

export default function SearchConsolePanel({
  token,
  activeAd,
  onUnauthorized,
}: SearchConsolePanelProps) {
  const [sites, setSites] = useState<SearchConsoleSite[]>([]);
  const [loadingSites, setLoadingSites] = useState(true);
  const [sitesError, setSitesError] = useState('');
  const [selectedSiteUrl, setSelectedSiteUrl] = useState('');

  const [sitemaps, setSitemaps] = useState<SearchConsoleSitemap[]>([]);
  const [loadingSitemaps, setLoadingSitemaps] = useState(false);
  const [sitemapInput, setSitemapInput] = useState('');

  const [analytics, setAnalytics] = useState<SearchAnalyticsSummary | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const [inspectionUrl, setInspectionUrl] = useState('');
  const [inspecting, setInspecting] = useState(false);
  const [inspectionResult, setInspectionResult] = useState<UrlInspectionResult | null>(null);

  // Site Verification state
  const [verifyMethod, setVerifyMethod] = useState<VerificationMethod>('FILE');
  const [verifyToken, setVerifyToken] = useState<VerificationTokenResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [gettingToken, setGettingToken] = useState(false);

  const [actionMessage, setActionMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  const activeCanonical = sanitizeUrl(activeAd.finalUrl);
  const activeUrlValid = isValidWebsiteUrl(activeAd.finalUrl);
  const activeOrigin = (() => {
    try {
      return activeCanonical ? `${new URL(activeCanonical).origin}/` : '';
    } catch {
      return '';
    }
  })();

  const handleApiError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof GoogleApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      const msg = err instanceof Error ? err.message : fallback;
      setActionMessage({ ok: false, text: msg });
    },
    [onUnauthorized]
  );

  const loadSites = useCallback(async () => {
    setLoadingSites(true);
    setSitesError('');
    try {
      const list = await listSearchConsoleSites(token);
      setSites(list);
      setSelectedSiteUrl((prev) => {
        if (prev && list.some((s) => s.siteUrl === prev)) return prev;
        const match = activeOrigin && list.find((s) => s.siteUrl === activeOrigin);
        return match ? match.siteUrl : list[0]?.siteUrl ?? '';
      });
    } catch (err) {
      if (err instanceof GoogleApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setSitesError(err instanceof Error ? err.message : 'Unable to load Search Console sites.');
    } finally {
      setLoadingSites(false);
    }
  }, [token, activeOrigin, onUnauthorized]);

  useEffect(() => {
    void loadSites();
  }, [loadSites]);

  useEffect(() => {
    if (!selectedSiteUrl) {
      setSitemaps([]);
      setAnalytics(null);
      setInspectionResult(null);
      return;
    }

    const baseHttp = selectedSiteUrl.startsWith('sc-domain:')
      ? `https://${selectedSiteUrl.replace(/^sc-domain:/, '')}/`
      : selectedSiteUrl;
    setSitemapInput(`${baseHttp}sitemap.xml`);
    setInspectionUrl(baseHttp);
    setInspectionResult(null);

    let cancelled = false;
    setLoadingSitemaps(true);
    setLoadingAnalytics(true);

    listSitemaps(token, selectedSiteUrl)
      .then((res) => {
        if (!cancelled) setSitemaps(res);
      })
      .catch((err) => {
        if (!cancelled) handleApiError(err, 'Could not fetch sitemaps.');
      })
      .finally(() => {
        if (!cancelled) setLoadingSitemaps(false);
      });

    fetchSearchAnalytics(token, selectedSiteUrl)
      .then((res) => {
        if (!cancelled) setAnalytics(res);
      })
      .catch(() => {
        if (!cancelled) setAnalytics(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingAnalytics(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSiteUrl, token, handleApiError]);

  async function handleCopy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  function requestAddSite() {
    if (!activeOrigin) return;
    setPendingConfirm({
      title: 'Add site to Google Search Console?',
      description: `This will add ${activeOrigin} as a property in your connected Google Search Console account.`,
      confirmLabel: 'Add Property',
      action: async () => {
        try {
          await addSearchConsoleSite(token, activeOrigin);
          setActionMessage({ ok: true, text: `Added ${activeOrigin} to Google Search Console.` });
          await loadSites();
          setSelectedSiteUrl(activeOrigin);
        } catch (err) {
          handleApiError(err, 'Failed to add site to Search Console.');
        }
      },
    });
  }

  function requestDeleteSite(siteUrl: string) {
    setPendingConfirm({
      title: 'Remove property from Search Console?',
      description: `This will permanently remove ${siteUrl} from your Google Search Console account list.`,
      confirmLabel: 'Remove Property',
      destructive: true,
      action: async () => {
        try {
          await deleteSearchConsoleSite(token, siteUrl);
          setActionMessage({ ok: true, text: `Removed ${siteUrl} from Search Console.` });
          await loadSites();
        } catch (err) {
          handleApiError(err, 'Failed to remove property.');
        }
      },
    });
  }

  function requestSubmitSitemap() {
    if (!selectedSiteUrl || !sitemapInput.trim()) return;
    const feedpath = sitemapInput.trim();
    setPendingConfirm({
      title: 'Submit sitemap to Google?',
      description: `This will submit ${feedpath} directly to Google Search Console for ${selectedSiteUrl}.`,
      confirmLabel: 'Submit Sitemap',
      action: async () => {
        try {
          await submitSitemap(token, selectedSiteUrl, feedpath);
          setActionMessage({ ok: true, text: `Submitted ${feedpath} to Google Search Console.` });
          const updated = await listSitemaps(token, selectedSiteUrl);
          setSitemaps(updated);
        } catch (err) {
          handleApiError(err, 'Failed to submit sitemap.');
        }
      },
    });
  }

  async function handleInspectUrl() {
    if (!selectedSiteUrl || !inspectionUrl.trim()) return;
    setInspecting(true);
    setActionMessage(null);
    setInspectionResult(null);
    try {
      const res = await inspectUrlIndex(token, selectedSiteUrl, inspectionUrl.trim());
      setInspectionResult(res);
    } catch (err) {
      handleApiError(err, 'URL inspection failed.');
    } finally {
      setInspecting(false);
    }
  }

  async function handleGetVerificationToken() {
    if (!activeOrigin) return;
    setGettingToken(true);
    setActionMessage(null);
    try {
      const res = await getSiteVerificationToken(token, activeOrigin, verifyMethod);
      setVerifyToken(res);
      setActionMessage({
        ok: true,
        text: `Generated Google ${verifyMethod} verification token for ${activeOrigin}.`,
      });
    } catch (err) {
      handleApiError(err, 'Could not fetch verification token.');
    } finally {
      setGettingToken(false);
    }
  }

  function requestVerifyOwnership() {
    if (!activeOrigin) return;
    setPendingConfirm({
      title: 'Verify website ownership with Google?',
      description: `Google will check ${activeOrigin} for the ${verifyMethod} verification token and mark your Google account as a verified owner if found.`,
      confirmLabel: 'Verify Ownership',
      action: async () => {
        setVerifying(true);
        try {
          const verified = await verifySiteOwnership(token, activeOrigin, verifyMethod);
          setActionMessage({
            ok: true,
            text: `Verified ownership of ${verified.site.identifier}. You can now add & submit sitemaps directly.`,
          });
          await addSearchConsoleSite(token, activeOrigin).catch(() => undefined);
          await loadSites();
        } catch (err) {
          handleApiError(err, 'Google could not confirm ownership yet. Ensure the verification file/tag/DNS record is live.');
        } finally {
          setVerifying(false);
        }
      },
    });
  }

  const activeSite = sites.find((s) => s.siteUrl === selectedSiteUrl);
  const idxStatus = inspectionResult?.inspectionResult?.indexStatusResult;

  return (
    <section className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              Google Search Console (Connected)
            </h2>
            <p className="text-sm text-[#475569]">
              Live properties, direct sitemap submissions, URL indexing checks, and 28-day search stats from your Google account.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadSites()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSites ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            {activeUrlValid && activeOrigin && !sites.some((s) => s.siteUrl === activeOrigin) && (
              <button
                type="button"
                onClick={requestAddSite}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add {activeOrigin}</span>
              </button>
            )}
          </div>
        </div>

        {actionMessage && (
          <div
            role={actionMessage.ok ? 'status' : 'alert'}
            className={`p-3.5 rounded-md border text-xs flex items-start gap-2 ${
              actionMessage.ok
                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
            }`}
          >
            {actionMessage.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
            )}
            <span>{actionMessage.text}</span>
          </div>
        )}

        {sitesError && (
          <div className="p-4 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B] flex items-center justify-between gap-3">
            <span>{sitesError}</span>
            <button
              type="button"
              onClick={() => void loadSites()}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {loadingSites ? (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-10 bg-[#F1F5F9] rounded-md w-full" />
            <div className="h-10 bg-[#F1F5F9] rounded-md w-full" />
          </div>
        ) : sites.length === 0 ? (
          <div className="border border-dashed border-[#CBD5E1] rounded-lg p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[#0F172A]">
              No websites found in this Google Search Console account yet
            </p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Add your active ad&apos;s website below or verify ownership in the next card to start submitting sitemaps straight to Google.
            </p>
            {activeUrlValid && activeOrigin && (
              <button
                type="button"
                onClick={requestAddSite}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add {activeOrigin} to Search Console</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1">
                <label htmlFor="gsc-property" className="block text-xs font-semibold text-[#475569] mb-1">
                  Selected Search Console property
                </label>
                <select
                  id="gsc-property"
                  value={selectedSiteUrl}
                  onChange={(e) => setSelectedSiteUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#0F172A]"
                >
                  {sites.map((s) => (
                    <option key={s.siteUrl} value={s.siteUrl}>
                      {s.siteUrl} ({s.permissionLevel})
                    </option>
                  ))}
                </select>
              </div>
              {activeSite && (
                <button
                  type="button"
                  onClick={() => requestDeleteSite(activeSite.siteUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FFFFFF] border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            {/* 28-Day Performance */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  label: 'Clicks (28d)',
                  val: loadingAnalytics ? '—' : analytics ? analytics.clicks.toLocaleString() : '—',
                },
                {
                  label: 'Impressions (28d)',
                  val: loadingAnalytics ? '—' : analytics ? analytics.impressions.toLocaleString() : '—',
                },
                {
                  label: 'CTR',
                  val: loadingAnalytics ? '—' : analytics ? `${(analytics.ctr * 100).toFixed(1)}%` : '—',
                },
                {
                  label: 'Avg position',
                  val:
                    loadingAnalytics
                      ? '—'
                      : analytics && analytics.position > 0
                        ? analytics.position.toFixed(1)
                        : '—',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#F8F9FB] border border-[#E2E8F0] rounded-lg px-4 py-3"
                >
                  <p className="text-xs text-[#64748B]">{stat.label}</p>
                  <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums mt-0.5">
                    {stat.val}
                  </p>
                </div>
              ))}
            </div>

            {analytics && analytics.topQueries.length > 0 && (
              <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F8F9FB] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                      <th className="py-2.5 px-4">Top Google query</th>
                      <th className="py-2.5 px-4 text-right">Clicks</th>
                      <th className="py-2.5 px-4 text-right">Impressions</th>
                      <th className="py-2.5 px-4 text-right">Position</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {analytics.topQueries.map((q) => (
                      <tr key={q.query}>
                        <td className="py-2.5 px-4 font-medium text-[#0F172A]">{q.query}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{q.clicks}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{q.impressions}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{q.position.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Direct Sitemap Submission */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Direct Sitemap Submission
              </h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={sitemapInput}
                  onChange={(e) => setSitemapInput(e.target.value)}
                  placeholder="https://yourdomain.com/sitemap.xml"
                  className="flex-1 px-3 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#0F172A]"
                />
                <button
                  type="button"
                  disabled={!sitemapInput.trim()}
                  onClick={requestSubmitSitemap}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Submit to Google</span>
                </button>
              </div>

              {loadingSitemaps ? (
                <p className="text-xs text-[#64748B]">Loading submitted sitemaps…</p>
              ) : sitemaps.length > 0 ? (
                <ul className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md text-xs">
                  {sitemaps.map((sm) => (
                    <li key={sm.path} className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[#0F172A] break-all">{sm.path}</span>
                      <span className="text-[#64748B]">
                        {sm.isPending ? 'Pending' : `Errors: ${sm.errors ?? 0} · Warnings: ${sm.warnings ?? 0}`}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#64748B]">No sitemaps submitted for this property yet.</p>
              )}
            </div>

            {/* URL Inspection */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Google URL Indexing Check
              </h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={inspectionUrl}
                  onChange={(e) => setInspectionUrl(e.target.value)}
                  placeholder="https://yourdomain.com/"
                  className="flex-1 px-3 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#0F172A]"
                />
                <button
                  type="button"
                  disabled={inspecting || !inspectionUrl.trim()}
                  onClick={() => void handleInspectUrl()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-[#F8F9FB] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {inspecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  <span>{inspecting ? 'Inspecting…' : 'Inspect URL'}</span>
                </button>
              </div>

              {idxStatus && (
                <dl className="bg-[#F8F9FB] border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0] text-xs">
                  <div className="px-3.5 py-2.5 flex justify-between gap-4">
                    <dt className="text-[#64748B]">Verdict</dt>
                    <dd className="font-semibold text-[#0F172A]">{idxStatus.verdict || '—'}</dd>
                  </div>
                  <div className="px-3.5 py-2.5 flex justify-between gap-4">
                    <dt className="text-[#64748B]">Coverage state</dt>
                    <dd className="text-[#0F172A] text-right">{idxStatus.coverageState || '—'}</dd>
                  </div>
                  <div className="px-3.5 py-2.5 flex justify-between gap-4">
                    <dt className="text-[#64748B]">Robots.txt state</dt>
                    <dd className="text-[#0F172A]">{idxStatus.robotsTxtState || '—'}</dd>
                  </div>
                  <div className="px-3.5 py-2.5 flex justify-between gap-4">
                    <dt className="text-[#64748B]">Last crawl</dt>
                    <dd className="font-mono text-[#0F172A]">
                      {idxStatus.lastCrawlTime ? idxStatus.lastCrawlTime.slice(0, 10) : '—'}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Automatic Site Ownership Verification */}
      <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Automatic Website Verification (Google Site Verification)
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Generate your official Google verification token for{' '}
            <span className="font-mono text-xs text-[#0F172A]">
              {activeOrigin || 'your website URL'}
            </span>
            , place the file/tag/DNS record on your site, then click Verify Ownership to finish verification automatically inside your Google account.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F8F9FB] border border-[#E2E8F0] rounded-lg">
            {(
              [
                { id: 'FILE', label: 'HTML File' },
                { id: 'META', label: 'Meta Tag' },
                { id: 'DNS_TXT', label: 'DNS TXT' },
              ] as { id: VerificationMethod; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setVerifyMethod(m.id);
                  setVerifyToken(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  verifyMethod === m.id
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!activeUrlValid || gettingToken}
            onClick={() => void handleGetVerificationToken()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-[#F8F9FB] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] disabled:opacity-50 cursor-pointer"
          >
            {gettingToken ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>Get Verification Token</span>
          </button>

          <button
            type="button"
            disabled={!activeUrlValid || verifying}
            onClick={requestVerifyOwnership}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
          >
            {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>Verify Ownership Now</span>
          </button>
        </div>

        {verifyToken && (
          <div className="p-4 bg-[#F8F9FB] border border-[#E2E8F0] rounded-lg space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0F172A]">
                {verifyToken.method === 'FILE'
                  ? `Upload ${verifyToken.token} to your site root:`
                  : verifyToken.method === 'META'
                    ? 'Paste this tag inside your site <head>:'
                    : 'Add this TXT record to your domain DNS:'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy('verify-token', verifyToken.token)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md cursor-pointer"
                >
                  {copiedId === 'verify-token' ? <Check className="w-3 h-3 text-[#15803D]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === 'verify-token' ? 'Copied' : 'Copy'}</span>
                </button>
                {verifyToken.method === 'FILE' && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        verifyToken.token,
                        `google-site-verification: ${verifyToken.token}`,
                        'text/html;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download File</span>
                  </button>
                )}
              </div>
            </div>
            <pre className="p-3 rounded-md bg-[#0F172A] text-[#E2E8F0] font-mono text-xs overflow-x-auto break-all whitespace-pre-wrap">
              {verifyToken.token}
            </pre>
          </div>
        )}
      </div>

      {pendingConfirm && (
        <ConfirmDialog
          title={pendingConfirm.title}
          description={pendingConfirm.description}
          confirmLabel={pendingConfirm.confirmLabel}
          destructive={pendingConfirm.destructive}
          onCancel={() => setPendingConfirm(null)}
          onConfirm={() => {
            const fn = pendingConfirm.action;
            setPendingConfirm(null);
            void fn();
          }}
        />
      )}
    </section>
  );
}

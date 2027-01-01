/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Code2,
  Eye,
  Globe,
  Loader2,
  Monitor,
  RotateCcw,
  Save,
  Send,
  Smartphone,
} from 'lucide-react';
import Header, { WorkspaceView } from './components/Header';
import AdEditorPanel, { EditorTab } from './components/AdEditorPanel';
import AdCardPreview from './components/AdCardPreview';
import ExportEmbedModal from './components/ExportEmbedModal';
import DirectoryView from './components/DirectoryView';
import CampaignsView from './components/CampaignsView';
import SearchEnginesView from './components/SearchEnginesView';
import SignedOutLanding from './components/SignedOutLanding';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/firebaseAuth';
import { AdStatus, SiteAd } from './types/ad';
import {
  buildDestinationUrl,
  createBlankAd,
  createStarterTemplateAd,
  isValidWebsiteUrl,
  loadCampaigns,
  makeId,
  saveCampaigns,
} from './utils/adUtils';

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [campaigns, setCampaigns] = useState<SiteAd[]>(() => loadCampaigns());
  const [draft, setDraft] = useState<SiteAd>(() => {
    const saved = loadCampaigns();
    return saved.length > 0 ? saved[0] : createStarterTemplateAd();
  });
  const [activeView, setActiveView] = useState<WorkspaceView>('builder');
  const [editorTab, setEditorTab] = useState<EditorTab>('copy');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [showSearchChrome, setShowSearchChrome] = useState(true);
  const [exportTarget, setExportTarget] = useState<SiteAd | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
    } catch {
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
  };

  const handleUnauthorized = useCallback(() => {
    clearAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice('Your Google session expired. Please sign in again to continue.');
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const persistList = useCallback((next: SiteAd[]) => {
    setCampaigns(next);
    saveCampaigns(next);
  }, []);

  function updateDraft(updater: (prev: SiteAd) => SiteAd) {
    setDraft((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  }

  function saveDraftWithStatus(status: AdStatus) {
    const urlValid = isValidWebsiteUrl(draft.finalUrl);
    const hasHeadline = draft.headlines.some((h) => h.text.trim().length > 0);
    if (status === 'published' && (!urlValid || !hasHeadline)) {
      showToast('Add a valid website URL and at least one headline before publishing.');
      setEditorTab('copy');
      return;
    }

    const updated: SiteAd = {
      ...draft,
      status,
      updatedAt: new Date().toISOString(),
    };
    setDraft(updated);

    const exists = campaigns.some((c) => c.id === updated.id);
    const next = exists
      ? campaigns.map((c) => (c.id === updated.id ? updated : c))
      : [updated, ...campaigns];
    persistList(next);

    showToast(
      status === 'published'
        ? 'Site ad published to your free directory.'
        : 'Campaign draft saved locally.'
    );
  }

  function handleNewAd() {
    setDraft(createBlankAd());
    setEditorTab('copy');
    setActiveView('builder');
    showToast('Started a new blank website ad.');
  }

  function handleLoadStarter() {
    setDraft(createStarterTemplateAd());
    setEditorTab('copy');
    setActiveView('builder');
    showToast('Loaded editable website ad template.');
  }

  function handleEditAd(ad: SiteAd) {
    setDraft(ad);
    setEditorTab('copy');
    setActiveView('builder');
  }

  function handleDuplicateAd(ad: SiteAd) {
    const now = new Date().toISOString();
    const copy: SiteAd = {
      ...JSON.parse(JSON.stringify(ad)),
      id: makeId('ad'),
      campaignName: `${ad.campaignName} (Copy)`,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    persistList([copy, ...campaigns]);
    showToast('Duplicated campaign as draft.');
  }

  function handleToggleStatus(id: string, nextStatus: AdStatus) {
    const next = campaigns.map((c) =>
      c.id === id ? { ...c, status: nextStatus, updatedAt: new Date().toISOString() } : c
    );
    persistList(next);
    if (draft.id === id) {
      setDraft((prev) => ({ ...prev, status: nextStatus }));
    }
    showToast(nextStatus === 'published' ? 'Campaign published.' : 'Campaign paused.');
  }

  function handleDeleteAd(id: string) {
    const next = campaigns.filter((c) => c.id !== id);
    persistList(next);
    if (draft.id === id) {
      setDraft(next.length > 0 ? next[0] : createBlankAd());
    }
    showToast('Deleted campaign.');
  }

  function handleImportCampaigns(imported: SiteAd[]) {
    const now = new Date().toISOString();
    const normalized = imported.map((item) => ({
      ...item,
      id: item.id || makeId('ad'),
      updatedAt: now,
    }));
    const existingIds = new Set(campaigns.map((c) => c.id));
    const merged = [
      ...normalized.filter((c) => !existingIds.has(c.id)),
      ...campaigns,
    ];
    persistList(merged);
    if (normalized[0]) {
      setDraft(normalized[0]);
    }
    showToast(`Imported ${normalized.length} ${normalized.length === 1 ? 'campaign' : 'campaigns'}.`);
  }

  const publishedCount = campaigns.filter((c) => c.status === 'published').length;
  const filledHeadlines = draft.headlines.filter((h) => h.text.trim().length > 0).length;
  const filledDescriptions = draft.descriptions.filter((d) => d.text.trim().length > 0).length;
  const urlValid = isValidWebsiteUrl(draft.finalUrl);
  const fullDestUrl = buildDestinationUrl(draft);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB]">
        <div className="flex items-center gap-2.5 text-sm text-[#475569]">
          <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
          <span>Checking Google sign-in…</span>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <SignedOutLanding
        onSignIn={() => void handleLogin()}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#0F172A]">
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        onNewAd={handleNewAd}
        publishedCount={publishedCount}
        userEmail={user?.email}
        onLogout={() => void handleLogout()}
      />

      <main className="flex-1">
        {activeView === 'builder' && (
          <div className="max-w-[1440px] mx-auto px-6 py-8">
            <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
                  Website Ad Builder
                </h1>
                <p className="text-sm text-[#475569] mt-0.5">
                  Customize every detail of your site ad. Google Search ads require paid billing, so publish free to your directory, embed HTML on any website, or export a Google Ads Editor CSV.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleLoadStarter}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Template</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveDraftWithStatus('draft')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('search')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Submit to Search</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExportTarget(draft)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-md hover:bg-[#DBEAFE] cursor-pointer whitespace-nowrap"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Export / Embed</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveDraftWithStatus('published')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Publish Site Ad</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Editor Column */}
              <div className="lg:col-span-7">
                <AdEditorPanel
                  ad={draft}
                  activeTab={editorTab}
                  onTabChange={setEditorTab}
                  onChange={updateDraft}
                />
              </div>

              {/* Right Sticky Live Preview Column */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
                <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8F9FB] flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                      <Eye className="w-3.5 h-3.5 text-[#64748B]" />
                      <span>Live Preview</span>
                    </span>

                    <div className="flex items-center gap-2">
                      {draft.style.format === 'search' && (
                        <button
                          type="button"
                          onClick={() => setShowSearchChrome((p) => !p)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                            showSearchChrome
                              ? 'bg-[#FFFFFF] text-[#0F172A] border-[#CBD5E1]'
                              : 'text-[#64748B] border-transparent hover:text-[#0F172A]'
                          }`}
                        >
                          Search Bar
                        </button>
                      )}
                      <div className="flex items-center gap-0.5 p-0.5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-md">
                        <button
                          type="button"
                          onClick={() => setPreviewDevice('desktop')}
                          aria-label="Desktop preview"
                          className={`px-2 py-1 rounded text-xs inline-flex items-center gap-1 cursor-pointer ${
                            previewDevice === 'desktop'
                              ? 'bg-[#0F172A] text-white'
                              : 'text-[#64748B] hover:text-[#0F172A]'
                          }`}
                        >
                          <Monitor className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewDevice('mobile')}
                          aria-label="Mobile preview"
                          className={`px-2 py-1 rounded text-xs inline-flex items-center gap-1 cursor-pointer ${
                            previewDevice === 'mobile'
                              ? 'bg-[#0F172A] text-white'
                              : 'text-[#64748B] hover:text-[#0F172A]'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 bg-[#F1F5F9]/70 min-h-[260px] flex items-center justify-center">
                    <AdCardPreview
                      ad={draft}
                      device={previewDevice}
                      showSearchChrome={showSearchChrome}
                    />
                  </div>
                </div>

                {/* Factual Checklist */}
                <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                    <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                      Ad Checklist
                    </h2>
                    <span className="text-xs font-medium capitalize text-[#64748B]">
                      Status: {draft.status}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Website URL</dt>
                      <dd className={`font-semibold ${urlValid ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>
                        {urlValid ? 'Valid' : 'Required'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Headlines</dt>
                      <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                        {filledHeadlines}/15
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Descriptions</dt>
                      <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                        {filledDescriptions}/4
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Sitelinks</dt>
                      <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                        {draft.sitelinks.length}/6
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Keywords</dt>
                      <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                        {draft.keywords.length}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Format</dt>
                      <dd className="font-medium text-[#0F172A] capitalize">
                        {draft.style.format}
                      </dd>
                    </div>
                  </dl>

                  {fullDestUrl && (
                    <div className="pt-3 border-t border-[#E2E8F0]">
                      <span className="block text-[11px] font-semibold text-[#64748B] mb-1">
                        Final destination URL (with UTM)
                      </span>
                      <p className="font-mono text-[11px] text-[#334155] break-all leading-relaxed">
                        {fullDestUrl}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeView === 'search' && (
          <SearchEnginesView
            activeAd={draft}
            campaigns={campaigns}
            onSelectAd={(ad) => setDraft(ad)}
            accessToken={token}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeView === 'directory' && (
          <DirectoryView
            campaigns={campaigns}
            onEditAd={handleEditAd}
            onExportAd={(ad) => setExportTarget(ad)}
            onCreateNew={handleNewAd}
            onLoadStarter={handleLoadStarter}
          />
        )}

        {activeView === 'campaigns' && (
          <CampaignsView
            campaigns={campaigns}
            onCreateNew={handleNewAd}
            onEditAd={handleEditAd}
            onDuplicateAd={handleDuplicateAd}
            onToggleStatus={handleToggleStatus}
            onDeleteAd={handleDeleteAd}
            onExportAd={(ad) => setExportTarget(ad)}
            onImportCampaigns={handleImportCampaigns}
          />
        )}
      </main>

      {exportTarget && (
        <ExportEmbedModal
          ad={exportTarget}
          onClose={() => setExportTarget(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 bg-[#0F172A] text-white text-sm font-medium rounded-lg shadow-lg"
        >
          <Check className="w-4 h-4 text-[#60A5FA]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

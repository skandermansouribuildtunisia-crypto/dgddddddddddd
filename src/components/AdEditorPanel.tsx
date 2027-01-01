import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AdFont,
  AdFormat,
  DAY_LABELS,
  HeadlinePin,
  MatchType,
  SNIPPET_HEADERS,
  SiteAd,
  StructuredSnippet,
  THEME_PRESETS,
} from '../types/ad';
import { isValidWebsiteUrl, makeId } from '../utils/adUtils';

export type EditorTab = 'copy' | 'extensions' | 'targeting' | 'design';

interface AdEditorPanelProps {
  ad: SiteAd;
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  onChange: (updater: (prev: SiteAd) => SiteAd) => void;
}

const INPUT_CLS =
  'w-full px-3 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] transition-colors';

const LABEL_CLS = 'block text-xs font-semibold text-[#334155] mb-1';

export default function AdEditorPanel({
  ad,
  activeTab,
  onTabChange,
  onChange,
}: AdEditorPanelProps) {
  const [newCallout, setNewCallout] = useState('');
  const [newKeyword, setNewKeyword] = useState('');
  const [newKeywordMatch, setNewKeywordMatch] = useState<MatchType>('phrase');
  const [newNegative, setNewNegative] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newLanguage, setNewLanguage] = useState('');

  const urlValid = isValidWebsiteUrl(ad.finalUrl);

  const tabs: { id: EditorTab; label: string }[] = [
    { id: 'copy', label: 'Copy & Site' },
    { id: 'extensions', label: 'Extensions' },
    { id: 'targeting', label: 'Keywords' },
    { id: 'design', label: 'Design' },
  ];

  function addHeadline() {
    if (ad.headlines.length >= 15) return;
    onChange((prev) => ({
      ...prev,
      headlines: [...prev.headlines, { id: makeId('h'), text: '', pin: 'any' }],
    }));
  }

  function addDescription() {
    if (ad.descriptions.length >= 4) return;
    onChange((prev) => ({
      ...prev,
      descriptions: [...prev.descriptions, { id: makeId('d'), text: '' }],
    }));
  }

  function addSitelink() {
    if (ad.sitelinks.length >= 6) return;
    onChange((prev) => ({
      ...prev,
      sitelinks: [
        ...prev.sitelinks,
        { id: makeId('sl'), text: '', desc1: '', desc2: '', url: '' },
      ],
    }));
  }

  function addCallout() {
    const val = newCallout.trim().slice(0, 25);
    if (!val || ad.callouts.length >= 8) return;
    onChange((prev) => ({ ...prev, callouts: [...prev.callouts, val] }));
    setNewCallout('');
  }

  function addKeyword() {
    const val = newKeyword.trim();
    if (!val) return;
    onChange((prev) => ({
      ...prev,
      keywords: [
        ...prev.keywords,
        { id: makeId('kw'), text: val, matchType: newKeywordMatch },
      ],
    }));
    setNewKeyword('');
  }

  function addNegative() {
    const val = newNegative.trim();
    if (!val || ad.negativeKeywords.includes(val)) return;
    onChange((prev) => ({
      ...prev,
      negativeKeywords: [...prev.negativeKeywords, val],
    }));
    setNewNegative('');
  }

  function addLocation() {
    const val = newLocation.trim();
    if (!val || ad.locations.includes(val)) return;
    onChange((prev) => ({ ...prev, locations: [...prev.locations, val] }));
    setNewLocation('');
  }

  function addLanguage() {
    const val = newLanguage.trim();
    if (!val || ad.languages.includes(val)) return;
    onChange((prev) => ({ ...prev, languages: [...prev.languages, val] }));
    setNewLanguage('');
  }

  function toggleDay(day: number) {
    onChange((prev) => {
      const exists = prev.schedule.days.includes(day);
      const nextDays = exists
        ? prev.schedule.days.filter((d) => d !== day)
        : [...prev.schedule.days, day].sort((a, b) => a - b);
      return { ...prev, schedule: { ...prev.schedule, days: nextDays } };
    });
  }

  return (
    <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8F9FB]">
        <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`flex-1 min-w-fit px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 md:p-6 space-y-6">
        {activeTab === 'copy' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ad-campaign-name" className={LABEL_CLS}>
                  Campaign name
                </label>
                <input
                  id="ad-campaign-name"
                  type="text"
                  value={ad.campaignName}
                  onChange={(e) => onChange((prev) => ({ ...prev, campaignName: e.target.value }))}
                  placeholder="Summer Site Launch"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="ad-category" className={LABEL_CLS}>
                  Website category
                </label>
                <input
                  id="ad-category"
                  type="text"
                  value={ad.category}
                  onChange={(e) => onChange((prev) => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g. SaaS, Store, Blog, Agency"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 space-y-4">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Website Identity & URL
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ad-site-name" className={LABEL_CLS}>
                    Site name
                  </label>
                  <input
                    id="ad-site-name"
                    type="text"
                    value={ad.siteName}
                    onChange={(e) => onChange((prev) => ({ ...prev, siteName: e.target.value }))}
                    placeholder="Your Website"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label htmlFor="ad-final-url" className={LABEL_CLS}>
                    Final website URL
                  </label>
                  <input
                    id="ad-final-url"
                    type="url"
                    value={ad.finalUrl}
                    onChange={(e) => onChange((prev) => ({ ...prev, finalUrl: e.target.value }))}
                    placeholder="https://yoursite.com"
                    className={`${INPUT_CLS} ${
                      ad.finalUrl.trim() && ad.finalUrl.trim() !== 'https://' && !urlValid
                        ? 'border-[#DC2626]'
                        : ''
                    }`}
                  />
                  {ad.finalUrl.trim() && ad.finalUrl.trim() !== 'https://' && !urlValid && (
                    <p className="text-xs text-[#DC2626] mt-1">Enter a valid website domain (e.g. https://example.com).</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="ad-path1" className="text-xs font-semibold text-[#334155]">
                      Display path 1
                    </label>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {ad.path1.length}/15
                    </span>
                  </div>
                  <input
                    id="ad-path1"
                    type="text"
                    maxLength={15}
                    value={ad.path1}
                    onChange={(e) => onChange((prev) => ({ ...prev, path1: e.target.value }))}
                    placeholder="features"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="ad-path2" className="text-xs font-semibold text-[#334155]">
                      Display path 2
                    </label>
                    <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                      {ad.path2.length}/15
                    </span>
                  </div>
                  <input
                    id="ad-path2"
                    type="text"
                    maxLength={15}
                    value={ad.path2}
                    onChange={(e) => onChange((prev) => ({ ...prev, path2: e.target.value }))}
                    placeholder="pricing"
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 items-end">
                <div>
                  <label htmlFor="ad-favicon-text" className={LABEL_CLS}>
                    Icon letters
                  </label>
                  <input
                    id="ad-favicon-text"
                    type="text"
                    maxLength={2}
                    value={ad.faviconText}
                    onChange={(e) => onChange((prev) => ({ ...prev, faviconText: e.target.value }))}
                    placeholder="YS"
                    className={INPUT_CLS}
                  />
                </div>
                <div>
                  <label htmlFor="ad-favicon-bg" className={LABEL_CLS}>
                    Icon background
                  </label>
                  <input
                    id="ad-favicon-bg"
                    type="color"
                    value={ad.faviconBg}
                    onChange={(e) => onChange((prev) => ({ ...prev, faviconBg: e.target.value }))}
                    className="w-full h-9 p-1 bg-[#FFFFFF] border border-[#CBD5E1] rounded-md cursor-pointer"
                  />
                </div>
                <div>
                  <label htmlFor="ad-favicon-color" className={LABEL_CLS}>
                    Icon text
                  </label>
                  <input
                    id="ad-favicon-color"
                    type="color"
                    value={ad.faviconColor}
                    onChange={(e) => onChange((prev) => ({ ...prev, faviconColor: e.target.value }))}
                    className="w-full h-9 p-1 bg-[#FFFFFF] border border-[#CBD5E1] rounded-md cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Headlines (up to 15 like Google Ads) */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                    Headlines
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Up to 15 headlines (30 chars max). Pin to lock position 1, 2, or 3.
                  </p>
                </div>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {ad.headlines.length}/15
                </span>
              </div>

              <div className="space-y-2.5">
                {ad.headlines.map((h, idx) => (
                  <div key={h.id} className="flex items-center gap-2">
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        maxLength={30}
                        value={h.text}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            headlines: prev.headlines.map((item) =>
                              item.id === h.id ? { ...item, text: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder={`Headline ${idx + 1}`}
                        className={`${INPUT_CLS} pr-12`}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[#64748B] tabular-nums">
                        {h.text.length}/30
                      </span>
                    </div>
                    <select
                      aria-label={`Pin position for headline ${idx + 1}`}
                      value={h.pin}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          headlines: prev.headlines.map((item) =>
                            item.id === h.id
                              ? { ...item, pin: e.target.value as HeadlinePin }
                              : item
                          ),
                        }))
                      }
                      className="px-2 py-2 text-xs bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#334155] shrink-0"
                    >
                      <option value="any">Auto</option>
                      <option value="1">Pin 1</option>
                      <option value="2">Pin 2</option>
                      <option value="3">Pin 3</option>
                    </select>
                    <button
                      type="button"
                      disabled={ad.headlines.length <= 1}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          headlines: prev.headlines.filter((item) => item.id !== h.id),
                        }))
                      }
                      aria-label={`Remove headline ${idx + 1}`}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-30 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {ad.headlines.length < 15 && (
                <button
                  type="button"
                  onClick={addHeadline}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Headline</span>
                </button>
              )}
            </div>

            {/* Descriptions (up to 4 like Google Ads) */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                    Descriptions
                  </h3>
                  <p className="text-xs text-[#64748B]">Up to 4 descriptions (90 chars max).</p>
                </div>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {ad.descriptions.length}/4
                </span>
              </div>

              <div className="space-y-2.5">
                {ad.descriptions.map((d, idx) => (
                  <div key={d.id} className="flex items-start gap-2">
                    <div className="flex-1">
                      <textarea
                        rows={2}
                        maxLength={90}
                        value={d.text}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            descriptions: prev.descriptions.map((item) =>
                              item.id === d.id ? { ...item, text: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder={`Description ${idx + 1}`}
                        className={`${INPUT_CLS} resize-none`}
                      />
                      <span className="block text-right font-mono text-[11px] text-[#64748B] tabular-nums mt-0.5">
                        {d.text.length}/90
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={ad.descriptions.length <= 1}
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          descriptions: prev.descriptions.filter((item) => item.id !== d.id),
                        }))
                      }
                      aria-label={`Remove description ${idx + 1}`}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-30 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {ad.descriptions.length < 4 && (
                <button
                  type="button"
                  onClick={addDescription}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Description</span>
                </button>
              )}
            </div>

            {/* UTM Parameters */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                UTM Tracking Parameters
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'source', label: 'utm_source', placeholder: 'siteads' },
                  { key: 'medium', label: 'utm_medium', placeholder: 'cpc' },
                  { key: 'campaign', label: 'utm_campaign', placeholder: 'launch' },
                  { key: 'content', label: 'utm_content', placeholder: 'variant-a' },
                ].map((f) => (
                  <div key={f.key}>
                    <label htmlFor={`utm-${f.key}`} className="block font-mono text-[11px] text-[#475569] mb-1">
                      {f.label}
                    </label>
                    <input
                      id={`utm-${f.key}`}
                      type="text"
                      value={ad.utm[f.key as keyof SiteAd['utm']]}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          utm: { ...prev.utm, [f.key]: e.target.value },
                        }))
                      }
                      placeholder={f.placeholder}
                      className={INPUT_CLS}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'extensions' && (
          <>
            {/* Sitelinks */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                    Sitelinks
                  </h3>
                  <p className="text-xs text-[#64748B]">Add up to 6 deep links to pages on your website.</p>
                </div>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {ad.sitelinks.length}/6
                </span>
              </div>

              <div className="space-y-3">
                {ad.sitelinks.map((sl, idx) => (
                  <div
                    key={sl.id}
                    className="p-4 bg-[#F8F9FB] border border-[#E2E8F0] rounded-lg space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#475569]">
                        Sitelink {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            sitelinks: prev.sitelinks.filter((item) => item.id !== sl.id),
                          }))
                        }
                        className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        maxLength={25}
                        value={sl.text}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            sitelinks: prev.sitelinks.map((item) =>
                              item.id === sl.id ? { ...item, text: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Link text (e.g. Pricing)"
                        className={INPUT_CLS}
                      />
                      <input
                        type="url"
                        value={sl.url}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            sitelinks: prev.sitelinks.map((item) =>
                              item.id === sl.id ? { ...item, url: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="https://yoursite.com/pricing"
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        maxLength={35}
                        value={sl.desc1}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            sitelinks: prev.sitelinks.map((item) =>
                              item.id === sl.id ? { ...item, desc1: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Description line 1"
                        className={INPUT_CLS}
                      />
                      <input
                        type="text"
                        maxLength={35}
                        value={sl.desc2}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            sitelinks: prev.sitelinks.map((item) =>
                              item.id === sl.id ? { ...item, desc2: e.target.value } : item
                            ),
                          }))
                        }
                        placeholder="Description line 2"
                        className={INPUT_CLS}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {ad.sitelinks.length < 6 && (
                <button
                  type="button"
                  onClick={addSitelink}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Sitelink</span>
                </button>
              )}
            </div>

            {/* Callouts */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">Callouts</h3>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {ad.callouts.length}/8
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={25}
                  value={newCallout}
                  onChange={(e) => setNewCallout(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCallout();
                    }
                  }}
                  placeholder="e.g. Free SSL included"
                  className={INPUT_CLS}
                />
                <button
                  type="button"
                  onClick={addCallout}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
                >
                  Add
                </button>
              </div>
              {ad.callouts.length > 0 && (
                <ul className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
                  {ad.callouts.map((c, idx) => (
                    <li key={`${c}-${idx}`} className="px-3 py-2 flex items-center justify-between text-sm">
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            callouts: prev.callouts.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-xs text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Structured Snippet */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Structured Snippet
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ad.snippet.enabled}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        snippet: { ...prev.snippet, enabled: e.target.checked },
                      }))
                    }
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              {ad.snippet.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="snippet-header" className={LABEL_CLS}>
                      Header
                    </label>
                    <select
                      id="snippet-header"
                      value={ad.snippet.header}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          snippet: {
                            ...prev.snippet,
                            header: e.target.value as StructuredSnippet['header'],
                          },
                        }))
                      }
                      className={INPUT_CLS}
                    >
                      {SNIPPET_HEADERS.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="snippet-values" className={LABEL_CLS}>
                      Values (comma separated)
                    </label>
                    <input
                      id="snippet-values"
                      type="text"
                      value={ad.snippet.values.join(', ')}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          snippet: {
                            ...prev.snippet,
                            values: e.target.value.split(',').map((v) => v.trimStart()),
                          },
                        }))
                      }
                      placeholder="Design, Hosting, SEO, Analytics"
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Promotion */}
            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Promotion Line
                </h3>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ad.promotion.enabled}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        promotion: { ...prev.promotion, enabled: e.target.checked },
                      }))
                    }
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              {ad.promotion.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="promo-type" className={LABEL_CLS}>
                      Discount type
                    </label>
                    <select
                      id="promo-type"
                      value={ad.promotion.discountType}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          promotion: {
                            ...prev.promotion,
                            discountType: e.target.value as SiteAd['promotion']['discountType'],
                          },
                        }))
                      }
                      className={INPUT_CLS}
                    >
                      <option value="percent">Percent off (%)</option>
                      <option value="amount">Monetary amount ($)</option>
                      <option value="free">Free offer / trial</option>
                    </select>
                  </div>
                  {ad.promotion.discountType !== 'free' && (
                    <div>
                      <label htmlFor="promo-val" className={LABEL_CLS}>
                        Value
                      </label>
                      <input
                        id="promo-val"
                        type="text"
                        value={ad.promotion.discountValue}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            promotion: { ...prev.promotion, discountValue: e.target.value },
                          }))
                        }
                        placeholder="20"
                        className={INPUT_CLS}
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="promo-occasion" className={LABEL_CLS}>
                      Occasion
                    </label>
                    <input
                      id="promo-occasion"
                      type="text"
                      value={ad.promotion.occasion}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          promotion: { ...prev.promotion, occasion: e.target.value },
                        }))
                      }
                      placeholder="Launch Special"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="promo-code" className={LABEL_CLS}>
                      Promo code
                    </label>
                    <input
                      id="promo-code"
                      type="text"
                      value={ad.promotion.code}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          promotion: { ...prev.promotion, code: e.target.value },
                        }))
                      }
                      placeholder="SAVE20"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="promo-exp" className={LABEL_CLS}>
                      End date
                    </label>
                    <input
                      id="promo-exp"
                      type="date"
                      value={ad.promotion.expires}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          promotion: { ...prev.promotion, expires: e.target.value },
                        }))
                      }
                      className={INPUT_CLS}
                    />
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'targeting' && (
          <>
            <div className="space-y-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Target Keywords
                </h3>
                <p className="text-xs text-[#64748B]">
                  Controls matching inside the free Site Search directory and exports to Google Ads CSV.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addKeyword();
                    }
                  }}
                  placeholder="Enter a keyword phrase"
                  className={INPUT_CLS}
                />
                <select
                  aria-label="Keyword match type"
                  value={newKeywordMatch}
                  onChange={(e) => setNewKeywordMatch(e.target.value as MatchType)}
                  className="px-3 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#334155] shrink-0"
                >
                  <option value="broad">Broad</option>
                  <option value="phrase">Phrase (&quot;&quot;)</option>
                  <option value="exact">Exact ([])</option>
                </select>
                <button
                  type="button"
                  onClick={addKeyword}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
                >
                  Add
                </button>
              </div>

              {ad.keywords.length > 0 && (
                <ul className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
                  {ad.keywords.map((kw) => {
                    const formatted =
                      kw.matchType === 'exact'
                        ? `[${kw.text}]`
                        : kw.matchType === 'phrase'
                          ? `"${kw.text}"`
                          : kw.text;
                    return (
                      <li key={kw.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs text-[#0F172A] truncate">{formatted}</span>
                          <span className="text-xs text-[#64748B] capitalize">{kw.matchType}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              keywords: prev.keywords.filter((item) => item.id !== kw.id),
                            }))
                          }
                          className="text-xs text-[#DC2626] hover:underline cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Negative Keywords
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNegative}
                  onChange={(e) => setNewNegative(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addNegative();
                    }
                  }}
                  placeholder="Exclude search terms (e.g. crack, spam)"
                  className={INPUT_CLS}
                />
                <button
                  type="button"
                  onClick={addNegative}
                  className="px-4 py-2 text-xs font-semibold text-[#334155] bg-[#F8F9FB] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] whitespace-nowrap cursor-pointer"
                >
                  Exclude
                </button>
              </div>
              {ad.negativeKeywords.length > 0 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-[#475569]">
                  {ad.negativeKeywords.map((neg) => (
                    <span key={neg} className="inline-flex items-center gap-1.5 font-mono">
                      -{neg}
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            negativeKeywords: prev.negativeKeywords.filter((n) => n !== neg),
                          }))
                        }
                        className="text-[#DC2626] hover:underline cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Locations
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addLocation();
                      }
                    }}
                    placeholder="Country or city"
                    className={INPUT_CLS}
                  />
                  <button
                    type="button"
                    onClick={addLocation}
                    className="px-3 py-2 text-xs font-semibold text-[#334155] bg-[#F8F9FB] border border-[#CBD5E1] rounded-md cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <p className="text-xs text-[#475569]">
                  {ad.locations.map((loc, idx) => (
                    <span key={loc}>
                      {idx > 0 && ' · '}
                      {loc}{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            locations: prev.locations.filter((l) => l !== loc),
                          }))
                        }
                        className="text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                        aria-label={`Remove ${loc}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Languages
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addLanguage();
                      }
                    }}
                    placeholder="e.g. Arabic, French"
                    className={INPUT_CLS}
                  />
                  <button
                    type="button"
                    onClick={addLanguage}
                    className="px-3 py-2 text-xs font-semibold text-[#334155] bg-[#F8F9FB] border border-[#CBD5E1] rounded-md cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <p className="text-xs text-[#475569]">
                  {ad.languages.map((lang, idx) => (
                    <span key={lang}>
                      {idx > 0 && ' · '}
                      {lang}{' '}
                      <button
                        type="button"
                        onClick={() =>
                          onChange((prev) => ({
                            ...prev,
                            languages: prev.languages.filter((l) => l !== lang),
                          }))
                        }
                        className="text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                        aria-label={`Remove ${lang}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </p>
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Ad Schedule
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {DAY_LABELS.map((day, idx) => {
                  const active = ad.schedule.days.includes(idx);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#FFFFFF] text-[#475569] border-[#CBD5E1] hover:border-[#94A3B8]'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-4 max-w-xs">
                <div>
                  <label htmlFor="sched-start" className={LABEL_CLS}>
                    Start hour
                  </label>
                  <select
                    id="sched-start"
                    value={ad.schedule.startHour}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        schedule: { ...prev.schedule, startHour: Number(e.target.value) },
                      }))
                    }
                    className={INPUT_CLS}
                  >
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="sched-end" className={LABEL_CLS}>
                    End hour
                  </label>
                  <select
                    id="sched-end"
                    value={ad.schedule.endHour}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        schedule: { ...prev.schedule, endHour: Number(e.target.value) },
                      }))
                    }
                    className={INPUT_CLS}
                  >
                    {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}:00
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'design' && (
          <>
            <div className="space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Ad Layout Format
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'search', label: 'Search Result' },
                    { id: 'banner', label: 'Site Banner' },
                    { id: 'sidebar', label: 'Sidebar Card' },
                    { id: 'strip', label: 'Strip Bar' },
                  ] as { id: AdFormat; label: string }[]
                ).map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        style: {
                          ...prev.style,
                          format: fmt.id,
                          showCta: fmt.id === 'banner' || fmt.id === 'strip' ? true : prev.style.showCta,
                        },
                      }))
                    }
                    className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      ad.style.format === fmt.id
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-[#FFFFFF] text-[#475569] border-[#CBD5E1] hover:border-[#94A3B8]'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Theme Presets
              </h3>
              <div className="flex flex-wrap gap-2">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        style: {
                          ...prev.style,
                          ...preset.values,
                          preset: preset.id,
                        },
                      }))
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      ad.style.preset === preset.id
                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                        : 'bg-[#F8F9FB] text-[#334155] border-[#CBD5E1] hover:border-[#94A3B8]'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                Custom Colors
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    { key: 'bgColor', label: 'Background' },
                    { key: 'borderColor', label: 'Border' },
                    { key: 'titleColor', label: 'Headline' },
                    { key: 'urlColor', label: 'Site URL' },
                    { key: 'textColor', label: 'Body text' },
                    { key: 'accentColor', label: 'CTA / Accent' },
                    { key: 'ctaTextColor', label: 'CTA text' },
                    { key: 'labelColor', label: 'Badge label' },
                  ] as { key: keyof SiteAd['style']; label: string }[]
                ).map((c) => (
                  <div key={c.key}>
                    <label htmlFor={`color-${c.key}`} className="block text-[11px] font-medium text-[#475569] mb-1">
                      {c.label}
                    </label>
                    <div className="flex items-center gap-2 border border-[#CBD5E1] rounded-md px-2 py-1 bg-[#FFFFFF]">
                      <input
                        id={`color-${c.key}`}
                        type="color"
                        value={ad.style[c.key] as string}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            style: {
                              ...prev.style,
                              preset: 'custom',
                              [c.key]: e.target.value,
                            },
                          }))
                        }
                        className="w-6 h-6 border-0 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="font-mono text-[11px] text-[#334155] uppercase truncate">
                        {ad.style[c.key] as string}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="style-radius" className="font-semibold text-[#334155]">
                    Corner radius
                  </label>
                  <span className="font-mono text-[#64748B] tabular-nums">{ad.style.borderRadius}px</span>
                </div>
                <input
                  id="style-radius"
                  type="range"
                  min={0}
                  max={24}
                  value={ad.style.borderRadius}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      style: { ...prev.style, borderRadius: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#1D4ED8]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="style-border" className="font-semibold text-[#334155]">
                    Border width
                  </label>
                  <span className="font-mono text-[#64748B] tabular-nums">{ad.style.borderWidth}px</span>
                </div>
                <input
                  id="style-border"
                  type="range"
                  min={0}
                  max={3}
                  value={ad.style.borderWidth}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      style: { ...prev.style, borderWidth: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#1D4ED8]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="style-padding" className="font-semibold text-[#334155]">
                    Inner padding
                  </label>
                  <span className="font-mono text-[#64748B] tabular-nums">{ad.style.padding}px</span>
                </div>
                <input
                  id="style-padding"
                  type="range"
                  min={12}
                  max={36}
                  value={ad.style.padding}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      style: { ...prev.style, padding: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#1D4ED8]"
                />
              </div>

              <div>
                <label htmlFor="style-font" className={LABEL_CLS}>
                  Typography
                </label>
                <select
                  id="style-font"
                  value={ad.style.fontFamily}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      style: { ...prev.style, fontFamily: e.target.value as AdFont },
                    }))
                  }
                  className={INPUT_CLS}
                >
                  <option value="sans">DM Sans (Search Default)</option>
                  <option value="display">Plus Jakarta Sans (Modern)</option>
                  <option value="serif">Georgia (Editorial Serif)</option>
                  <option value="mono">IBM Plex Mono (Technical)</option>
                </select>
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="style-badge-text" className={LABEL_CLS}>
                  Label text
                </label>
                <input
                  id="style-badge-text"
                  type="text"
                  maxLength={20}
                  value={ad.style.badgeText}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      style: { ...prev.style, badgeText: e.target.value },
                    }))
                  }
                  placeholder="Sponsored"
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label htmlFor="style-cta-label" className={LABEL_CLS}>
                  CTA button text
                </label>
                <input
                  id="style-cta-label"
                  type="text"
                  maxLength={24}
                  value={ad.style.ctaLabel}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      style: { ...prev.style, ctaLabel: e.target.value },
                    }))
                  }
                  placeholder="Visit Site"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  { key: 'showBadge', label: 'Show label' },
                  { key: 'showFavicon', label: 'Show icon' },
                  { key: 'showCta', label: 'Show button' },
                  { key: 'shadow', label: 'Drop shadow' },
                  { key: 'showSitelinks', label: 'Sitelinks' },
                  { key: 'showCallouts', label: 'Callouts' },
                  { key: 'showSnippet', label: 'Snippets' },
                  { key: 'showPromotion', label: 'Promotion' },
                ] as { key: keyof SiteAd['style']; label: string }[]
              ).map((toggle) => (
                <label
                  key={toggle.key}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(ad.style[toggle.key])}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        style: { ...prev.style, [toggle.key]: e.target.checked },
                      }))
                    }
                    className="rounded border-[#CBD5E1]"
                  />
                  <span>{toggle.label}</span>
                </label>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

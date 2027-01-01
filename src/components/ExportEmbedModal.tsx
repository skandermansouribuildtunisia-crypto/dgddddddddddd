import { useEffect, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { SiteAd } from '../types/ad';
import {
  downloadTextFile,
  generateEmbedHtml,
  generateGoogleAdsCsv,
} from '../utils/adUtils';

interface ExportEmbedModalProps {
  ad: SiteAd;
  onClose: () => void;
}

type ExportTab = 'embed' | 'csv' | 'json';

export default function ExportEmbedModal({ ad, onClose }: ExportEmbedModalProps) {
  const [tab, setTab] = useState<ExportTab>('embed');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const slug = (ad.siteName || ad.campaignName || 'site-ad')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'site-ad';

  const embedCode = generateEmbedHtml(ad);
  const csvCode = generateGoogleAdsCsv([ad]);
  const jsonCode = JSON.stringify(ad, null, 2);

  const activeCode = tab === 'embed' ? embedCode : tab === 'csv' ? csvCode : jsonCode;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  }

  function handleDownload() {
    if (tab === 'embed') {
      downloadTextFile(`${slug}-ad.html`, embedCode, 'text/html;charset=utf-8');
    } else if (tab === 'csv') {
      downloadTextFile(`${slug}-google-ads.csv`, csvCode, 'text/csv;charset=utf-8');
    } else {
      downloadTextFile(`${slug}-ad.json`, jsonCode, 'application/json;charset=utf-8');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F172A]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Export and embed website ad"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Export & Embed Ad
            </h2>
            <p className="text-xs text-[#64748B]">
              Paste HTML onto any website for free, or import the CSV directly into Google Ads Editor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[#E2E8F0] bg-[#F8F9FB] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg">
            {(
              [
                { id: 'embed', label: 'HTML Embed' },
                { id: 'csv', label: 'Google Ads CSV' },
                { id: 'json', label: 'JSON Config' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setCopied(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {tab === 'csv' && (
            <p className="text-xs text-[#475569] bg-[#F8F9FB] border border-[#E2E8F0] rounded-md px-3.5 py-2.5">
              Google Search ads require a paid Google Ads account to run on Google.com. You can upload this CSV into Google Ads Editor to load your headlines, descriptions, paths, keywords, and sitelinks in one step.
            </p>
          )}
          {tab === 'embed' && (
            <p className="text-xs text-[#475569] bg-[#F8F9FB] border border-[#E2E8F0] rounded-md px-3.5 py-2.5">
              Self-contained HTML & inline CSS with no external scripts required. Paste it directly into any website, blog, Webflow, WordPress Custom HTML block, or partner page for free.
            </p>
          )}

          <pre className="p-4 rounded-lg bg-[#0F172A] text-[#E2E8F0] font-mono text-xs leading-relaxed overflow-x-auto max-h-[50vh] whitespace-pre-wrap break-all">
            {activeCode}
          </pre>
        </div>
      </div>
    </div>
  );
}

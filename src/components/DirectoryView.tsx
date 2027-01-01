import { useMemo, useState } from 'react';
import { Code2, Monitor, Pencil, Plus, Search, Smartphone } from 'lucide-react';
import { SiteAd } from '../types/ad';
import { matchAdToQuery } from '../utils/adUtils';
import AdCardPreview from './AdCardPreview';

interface DirectoryViewProps {
  campaigns: SiteAd[];
  onEditAd: (ad: SiteAd) => void;
  onExportAd: (ad: SiteAd) => void;
  onCreateNew: () => void;
  onLoadStarter: () => void;
}

export default function DirectoryView({
  campaigns,
  onEditAd,
  onExportAd,
  onCreateNew,
  onLoadStarter,
}: DirectoryViewProps) {
  const [query, setQuery] = useState('');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  const publishedAds = useMemo(
    () => campaigns.filter((c) => c.status === 'published'),
    [campaigns]
  );

  const results = useMemo(() => {
    return publishedAds
      .map((ad) => ({ ad, match: matchAdToQuery(ad, query) }))
      .filter((item) => item.match.matched)
      .sort((a, b) => b.match.score - a.match.score);
  }, [publishedAds, query]);

  return (
    <div className="max-w-[1040px] mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A] mb-1.5">
            Free Site Search Directory
          </h1>
          <p className="text-sm text-[#475569] max-w-[60ch]">
            Test how your published website ads match user searches using your Exact, Phrase, Broad, and negative keyword rules.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              device === 'desktop'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              device === 'mobile'
                ? 'bg-[#0F172A] text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile</span>
          </button>
        </div>
      </div>

      {/* Google-style Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search keywords, site names, or domains to test ad matching…"
          className="w-full pl-12 pr-4 py-3.5 text-base bg-[#FFFFFF] border border-[#CBD5E1] rounded-full text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] transition-colors"
        />
      </div>

      {publishedAds.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-dashed border-[#CBD5E1] rounded-xl p-10 text-center space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            No published site ads yet
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            Design your website ad in the Builder and click Publish Site Ad to list it here for free search testing.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Site Ad</span>
            </button>
            <button
              type="button"
              onClick={onLoadStarter}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-[#334155] bg-[#F8F9FB] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
            >
              <span>Load Editable Template</span>
            </button>
          </div>
        </div>
      ) : results.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-8 text-center">
          <p className="text-sm font-medium text-[#0F172A] mb-1">
            No published site ads match “{query}”
          </p>
          <p className="text-xs text-[#64748B]">
            Try another keyword or clear the search box to browse all {publishedAds.length} published sites.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-xs text-[#64748B] font-mono tabular-nums">
            Showing {results.length} of {publishedAds.length} published{' '}
            {publishedAds.length === 1 ? 'site' : 'sites'}
            {query.trim() ? ` for "${query.trim()}"` : ''}
          </p>

          <div className="space-y-6">
            {results.map(({ ad, match }) => (
              <div key={ad.id} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] px-1">
                  <span>
                    {ad.campaignName} · {match.reason}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEditAd(ad)}
                      className="inline-flex items-center gap-1 font-medium text-[#334155] hover:text-[#0F172A] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportAd(ad)}
                      className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                    >
                      <Code2 className="w-3 h-3" />
                      <span>Embed / CSV</span>
                    </button>
                  </div>
                </div>
                <AdCardPreview ad={ad} device={device} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Copy,
  Download,
  FileUp,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AdStatus, SiteAd } from '../types/ad';
import {
  downloadTextFile,
  generateGoogleAdsCsv,
  getDisplayDomain,
  getOrderedHeadlines,
} from '../utils/adUtils';

interface CampaignsViewProps {
  campaigns: SiteAd[];
  onCreateNew: () => void;
  onEditAd: (ad: SiteAd) => void;
  onDuplicateAd: (ad: SiteAd) => void;
  onToggleStatus: (id: string, nextStatus: AdStatus) => void;
  onDeleteAd: (id: string) => void;
  onExportAd: (ad: SiteAd) => void;
  onImportCampaigns: (ads: SiteAd[]) => void;
}

export default function CampaignsView({
  campaigns,
  onCreateNew,
  onEditAd,
  onDuplicateAd,
  onToggleStatus,
  onDeleteAd,
  onExportAd,
  onImportCampaigns,
}: CampaignsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | AdStatus>('all');
  const [search, setSearch] = useState('');
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        c.campaignName,
        c.siteName,
        c.finalUrl,
        c.category,
        ...c.headlines.map((h) => h.text),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [campaigns, statusFilter, search]);

  function handleExportAllCsv() {
    if (campaigns.length === 0) return;
    const csv = generateGoogleAdsCsv(campaigns);
    downloadTextFile('siteads-all-campaigns.csv', csv, 'text/csv;charset=utf-8');
  }

  function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : [parsed];
        const valid = list.filter(
          (item) => item && typeof item === 'object' && typeof item.finalUrl === 'string' && Array.isArray(item.headlines)
        ) as SiteAd[];
        if (valid.length === 0) {
          setImportError('File does not contain valid SiteAds JSON records.');
          return;
        }
        setImportError('');
        onImportCampaigns(valid);
      } catch {
        setImportError('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  const publishedCount = campaigns.filter((c) => c.status === 'published').length;
  const draftCount = campaigns.filter((c) => c.status === 'draft').length;
  const pausedCount = campaigns.filter((c) => c.status === 'paused').length;

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[#0F172A] mb-1">
            Site Campaigns
          </h1>
          <p className="text-sm text-[#475569] tabular-nums">
            {campaigns.length} total · {publishedCount} published · {pausedCount} paused · {draftCount} draft
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] cursor-pointer whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            disabled={campaigns.length === 0}
            onClick={handleExportAllCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#334155] bg-[#FFFFFF] border border-[#CBD5E1] rounded-md hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export All CSV</span>
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Site Ad</span>
          </button>
        </div>
      </div>

      {importError && (
        <p className="text-sm font-medium text-[#DC2626]" role="alert">
          {importError}
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg w-fit">
          {(['all', 'published', 'paused', 'draft'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#0F172A] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or domain"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#94A3B8]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-dashed border-[#CBD5E1] rounded-lg p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#0F172A]">
            {campaigns.length === 0
              ? 'You have not saved any website ad campaigns yet.'
              : 'No campaigns match the current filter.'}
          </p>
          {campaigns.length === 0 && (
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Site Ad</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8F9FB] text-xs font-semibold text-[#475569]">
                  <th className="py-3 px-4">Campaign / Headline</th>
                  <th className="py-3 px-4">Website</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Headlines</th>
                  <th className="py-3 px-4 text-right">Keywords</th>
                  <th className="py-3 px-4 text-right">Updated</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((c) => {
                  const primaryHeadline = getOrderedHeadlines(c.headlines, 1)[0] || c.siteName || 'Untitled Ad';
                  const statusColor =
                    c.status === 'published'
                      ? 'text-[#15803D]'
                      : c.status === 'paused'
                        ? 'text-[#B45309]'
                        : 'text-[#64748B]';
                  return (
                    <tr key={c.id} className="hover:bg-[#F8F9FB] transition-colors">
                      <td className="py-3.5 px-4 max-w-[260px]">
                        <div className="font-semibold text-[#0F172A] truncate">
                          {c.campaignName || 'Untitled Campaign'}
                        </div>
                        <div className="text-xs text-[#64748B] truncate">{primaryHeadline}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#334155] whitespace-nowrap">
                        {getDisplayDomain(c.finalUrl)}
                      </td>
                      <td className={`py-3.5 px-4 text-xs font-semibold capitalize whitespace-nowrap ${statusColor}`}>
                        {c.status}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#0F172A] text-right tabular-nums">
                        {c.headlines.filter((h) => h.text.trim()).length}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#0F172A] text-right tabular-nums">
                        {c.keywords.length}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#64748B] text-right tabular-nums whitespace-nowrap">
                        {c.updatedAt.slice(0, 10)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              onToggleStatus(c.id, c.status === 'published' ? 'paused' : 'published')
                            }
                            aria-label={c.status === 'published' ? 'Pause campaign' : 'Publish campaign'}
                            title={c.status === 'published' ? 'Pause' : 'Publish'}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 cursor-pointer"
                          >
                            {c.status === 'published' ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditAd(c)}
                            aria-label="Edit campaign"
                            title="Edit"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateAd(c)}
                            aria-label="Duplicate campaign"
                            title="Duplicate"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onExportAd(c)}
                            aria-label="Export or embed"
                            title="Embed / CSV"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAd(c.id)}
                            aria-label="Delete campaign"
                            title="Delete"
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md text-[#475569] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

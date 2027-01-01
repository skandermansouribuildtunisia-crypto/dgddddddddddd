import { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';

export type WorkspaceView = 'builder' | 'search' | 'directory' | 'campaigns';

interface HeaderProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  onNewAd: () => void;
  publishedCount: number;
  userEmail?: string | null;
  onLogout: () => void;
}

export default function Header({
  activeView,
  onSelectView,
  onNewAd,
  publishedCount,
  userEmail,
  onLogout,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: WorkspaceView; label: string }[] = [
    { id: 'builder', label: 'Ad Builder' },
    { id: 'search', label: 'Search Engines' },
    { id: 'directory', label: `Directory (${publishedCount})` },
    { id: 'campaigns', label: 'Campaigns' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectView('builder')}
          className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          SiteAds Studio
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 ${
                activeView === item.id
                  ? 'text-[#0F172A] font-semibold underline underline-offset-8 decoration-2 decoration-[#1D4ED8]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onNewAd}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            New Site Ad
          </button>

          <button
            type="button"
            onClick={onLogout}
            title={userEmail ? `Sign out (${userEmail})` : 'Sign out'}
            aria-label="Sign out"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-md transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#0F172A] rounded-md hover:bg-[#F1F5F9] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E2E8F0] bg-[#FFFFFF] px-6 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                setMobileOpen(false);
              }}
              className={`w-full text-left py-2.5 text-sm font-medium border-b border-[#F1F5F9] cursor-pointer ${
                activeView === item.id ? 'text-[#1D4ED8] font-semibold' : 'text-[#334155]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                onNewAd();
                setMobileOpen(false);
              }}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] cursor-pointer"
            >
              New Site Ad
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onLogout();
              }}
              className="w-full py-2 text-xs font-semibold text-[#475569] border border-[#CBD5E1] rounded-md cursor-pointer"
            >
              Sign out{userEmail ? ` (${userEmail})` : ''}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

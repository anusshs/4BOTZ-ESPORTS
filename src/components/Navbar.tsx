import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PublicPage, WebsiteSettings } from '../types/esports';
import { SafeImage } from './SafeImage';
import { BRAND_ASSETS } from '../data/demoSeedData';

interface NavbarProps {
  currentPage: PublicPage;
  onNavigate: (page: PublicPage) => void;
  settings: WebsiteSettings;
  isAdmin: boolean;
}

const NAV_ITEMS: { id: PublicPage; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'scrims', label: 'Scrims' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'results', label: 'Results' },
];

export function Navbar({ currentPage, onNavigate, settings, isAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (page: PublicPage) => {
    onNavigate(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#09090b]/92 backdrop-blur-md border-b border-white/8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand lockup */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded"
          aria-label="4B ESPORTS Home"
        >
          <SafeImage
            src={settings.logoUrl || BRAND_ASSETS.logoMark}
            alt="4B ESPORTS emblem"
            className="w-8 h-8 rounded object-cover border border-white/10"
          />
          <span className="font-display text-2xl font-bold tracking-wider text-white uppercase">
            {settings.brandName || '4B ESPORTS'}
          </span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-gradient-to-r from-red-600 to-orange-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('admin')}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              currentPage === 'admin'
                ? 'bg-orange-500 text-zinc-950'
                : 'bg-red-600 hover:bg-red-500 text-white'
            }`}
          >
            {isAdmin ? 'Admin Console' : 'Admin Login'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 text-zinc-300 hover:text-white border border-white/10 rounded-md cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          className="md:hidden border-t border-white/8 bg-[#0c0c0f] px-4 py-3 flex flex-col gap-1"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-red-600/15 text-red-400'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}

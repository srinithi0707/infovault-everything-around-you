import { useEffect, useState } from 'react';
import { Download, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  activeSection: string;
  onNavigateHome: () => void;
  onJumpToSection: (sectionId: string) => void;
  announcementBanner?: string;
}

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'download', label: 'Download App' },
  { id: 'features', label: 'Features' },
  { id: 'benefits', label: 'Benefits' },
  { id: 'updates', label: 'Updates' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({
  activeSection,
  onNavigateHome,
  onJumpToSection,
  announcementBanner,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    if (id === 'home') {
      onNavigateHome();
    } else {
      onJumpToSection(id);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full">
        <div className="w-full bg-white/95 backdrop-blur-md border-b border-[#E5E5E7]">
          {announcementBanner?.trim() && (
            <div className="bg-[#0B0B0C] text-white text-xs py-2 px-4 text-center font-medium break-words">
              <span className="text-[#FF6B00] font-semibold mr-2">Update</span>
              <span>{announcementBanner}</span>
            </div>
          )}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-6">
            {/* Zone 1: Brand mark & wordmark */}
            <button
              type="button"
              onClick={() => handleLinkClick('home')}
              className="cursor-pointer focus-visible:outline-none rounded-lg shrink-0 min-h-[44px] inline-flex items-center"
              aria-label="InfoVault Home"
            >
              <BrandLogo variant="light" size="sm" />
            </button>

            {/* Zone 2: Clean single-line text nav links */}
            <nav
              className="hidden lg:flex items-center gap-6"
              aria-label="Primary navigation"
            >
              {NAV_LINKS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLinkClick(item.id)}
                    className={`text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer py-2 border-b-2 transition-colors ${
                      isActive
                        ? 'text-[#0D0D0D] border-[#FF6B00]'
                        : 'text-[#52525B] border-transparent hover:text-[#0D0D0D]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Single primary Download CTA + Mobile hamburger */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleLinkClick('download')}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#FF6B00] hover:bg-[#E65D00] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                Download App
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E5E5E7] text-[#0D0D0D] hover:bg-[#F6F6F7] transition-colors cursor-pointer"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav-drawer"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileOpen && (
            <div
              id="mobile-nav-drawer"
              className="lg:hidden bg-white border-t border-[#E5E5E7] px-4 py-4 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain shadow-lg"
            >
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                {NAV_LINKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleLinkClick(item.id)}
                    className={`w-full text-left px-3.5 min-h-[44px] flex items-center rounded-lg text-base font-medium transition-colors cursor-pointer ${
                      activeSection === item.id
                        ? 'bg-[#FFF3E8] text-[#FF6B00]'
                        : 'text-[#0D0D0D] hover:bg-[#F6F6F7]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleLinkClick('download')}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 min-h-[48px] rounded-xl bg-[#FF6B00] text-white text-base font-semibold hover:bg-[#E65D00] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  Download App
                </button>
              </nav>
            </div>
          )}
        </div>
      </header>

      {/* Full-viewport backdrop outside header */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 z-40 touch-none"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}
    </>
  );
}

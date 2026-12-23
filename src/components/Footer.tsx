import { Lock } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onJumpToSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
}

export function Footer({ onJumpToSection, onOpenAdmin }: FooterProps) {
  return (
    <footer className="bg-[#0B0B0C] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 pb-8 sm:pb-10 border-b border-white/10">
          <div className="md:col-span-5">
            <BrandLogo variant="dark" size="md" />
            <p className="text-sm text-[#A1A1AA] mt-4 max-w-sm leading-relaxed">
              Everything Around You. Official website and Android APK download portal for discovering local businesses, portfolios, emergency services, and upcoming features.
            </p>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold text-white mb-3">Navigation</p>
            <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-[#A1A1AA]">
              {[
                { id: 'home', label: 'Home' },
                { id: 'download', label: 'Download App' },
                { id: 'features', label: 'Features' },
                { id: 'benefits', label: 'Benefits' },
                { id: 'updates', label: 'Upcoming Updates' },
                { id: 'reviews', label: 'Reviews' },
                { id: 'contact', label: 'Contact Us' },
              ].map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onJumpToSection(link.id)}
                  className="text-left min-h-[44px] inline-flex items-center hover:text-white transition-colors cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-white mb-3">Administration</p>
            <p className="text-xs text-[#A1A1AA] leading-relaxed mb-4">
              Authorized InfoVault administrators can sign in to publish Android APK releases, moderate reviews, and manage inquiries.
            </p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg border border-white/15 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
              Admin Portal
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 text-xs text-[#A1A1AA] text-center sm:text-left">
          <p>© {new Date().getFullYear()} InfoVault. All rights reserved.</p>
          <p>Official InfoVault Web &amp; Android Release Portal</p>
        </div>
      </div>
    </footer>
  );
}

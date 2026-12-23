import { ArrowUpRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { UpcomingUpdateItem } from '../types/portal';

interface UpcomingUpdatesSectionProps {
  updates: UpcomingUpdateItem[];
  loading: boolean;
}

export function UpcomingUpdatesSection({
  updates,
  loading,
}: UpcomingUpdatesSectionProps) {
  const visibleUpdates = updates
    .filter((u) => u.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section id="updates" className="bg-[#0B0B0C] text-white py-12 sm:py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 sm:mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#FF6B00] mb-2">Product Roadmap</p>
            <h2 className="font-display font-bold text-[clamp(1.625rem,3.5vw,2.25rem)] leading-[1.15] tracking-tight text-white">
              More Powerful Features Are Coming to InfoVault
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA] mt-3 leading-relaxed">
              We are continuously improving InfoVault to provide more value to our users. All items below are planned or upcoming releases and are not yet active in the current build.
            </p>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 px-4 sm:px-5 py-3.5 max-w-md">
            <p className="text-sm font-semibold text-white inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF6B00] shrink-0" />
              All Future Updates Will Be Free
            </p>
            <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
              Applies to the announced free core roadmap updates below, subject to published feature terms. Optional future premium services may have separate terms.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl bg-[#141417] border border-white/10"
              />
            ))}
          </div>
        ) : visibleUpdates.length === 0 ? (
          <div className="rounded-2xl bg-[#141417] border border-white/10 p-8 sm:p-10 text-center text-[#A1A1AA] text-sm">
            No upcoming updates are currently published. Check back soon for roadmap announcements.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {visibleUpdates.map((item, idx) => (
              <article
                key={item.id}
                className={`rounded-2xl bg-[#141417] border border-white/10 p-5 sm:p-6 flex flex-col justify-between hover:border-[#FF6B00]/50 transition-colors min-w-0 ${
                  idx === 0 && visibleUpdates.length === 5 ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-3 text-xs text-[#A1A1AA] mb-4">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="break-words">{item.category}</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FF6B00]/15 border border-[#FF6B00]/30 text-[#FF6B00] font-medium whitespace-nowrap">
                        {item.statusLabel}
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#A1A1AA] shrink-0 mt-0.5" />
                  </div>

                  <h3 className="font-display font-bold text-lg sm:text-xl text-white mb-2 break-words">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed mb-5 break-words">
                    {item.summary}
                  </p>

                  <ul
                    className={`grid gap-2 text-sm text-[#E4E4E7] ${
                      idx === 0 && visibleUpdates.length === 5 ? 'sm:grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    {item.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                        <span className="break-words">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10 text-xs text-[#A1A1AA] flex items-center justify-between">
                  <span>{item.isFreeUpdate ? 'Announced free update' : 'Optional future service'}</span>
                  <span className="font-mono tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

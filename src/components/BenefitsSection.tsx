import {
  Briefcase,
  Compass,
  Layers,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Store,
  TrendingUp,
} from 'lucide-react';

const BENEFITS = [
  {
    icon: Layers,
    title: 'Multiple Services in One App',
    description:
      'Access business profiles, portfolios, emergency info, shops, transport, and civic guides without juggling separate apps.',
  },
  {
    icon: Compass,
    title: 'Local Business Discovery',
    description:
      'Find nearby shops and dependable service providers organized clearly by category and contact information.',
  },
  {
    icon: Briefcase,
    title: 'Professional Identity Creation',
    description:
      'Present your skills, work history, certificates, and resume in a structured profile ready for clients and employers.',
  },
  {
    icon: ShieldCheck,
    title: 'Easy Access to Essential Info',
    description:
      'Keep emergency contacts, hospitals, local transport info, and useful application details close at hand.',
  },
  {
    icon: TrendingUp,
    title: 'Business Growth Opportunities',
    description:
      'Strengthen visibility around your neighborhood and prepare for upcoming product catalog showcase features.',
  },
  {
    icon: Store,
    title: 'Convenient Local Discovery',
    description:
      'Connect directly with local businesses by phone or social channels and support your surrounding community.',
  },
  {
    icon: RefreshCw,
    title: 'Continuous Improvements',
    description:
      'Receive regular Android updates with new roadmap features, performance gains, and strengthened security.',
  },
  {
    icon: Smartphone,
    title: 'Simple, User-Friendly Interface',
    description:
      'Designed for fast navigation across Android devices with clear typography and intuitive category layouts.',
  },
];

export function BenefitsSection() {
  return (
    <section id="benefits" className="bg-[#F6F6F7] py-12 sm:py-16 lg:py-24 border-b border-[#E5E5E7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8 sm:mb-12">
          <p className="text-sm font-semibold text-[#FF6B00] mb-2">Value & Convenience</p>
          <h2 className="font-display font-bold text-[clamp(1.625rem,3.5vw,2.25rem)] leading-[1.15] tracking-tight text-[#0D0D0D]">
            Why Choose InfoVault?
          </h2>
          <p className="text-sm sm:text-base text-[#52525B] mt-3 leading-relaxed">
            Built to simplify how individuals discover local resources and how small businesses and professionals get found nearby.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E5E5E7] border border-[#E5E5E7] rounded-2xl overflow-hidden">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-white p-5 sm:p-6 lg:p-7 flex flex-col min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center mb-4 shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base text-[#0D0D0D] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-[#52525B] leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

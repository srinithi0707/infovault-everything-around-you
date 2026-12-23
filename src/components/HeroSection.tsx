import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Bus,
  Landmark,
  Search,
  ShieldAlert,
  Store,
  Users,
} from 'lucide-react';
import { BRAND_LOGO_URL, MEDIA_ASSETS } from '../lib/defaults';
import type { ApkRelease } from '../types/portal';

interface HeroSectionProps {
  latestRelease: ApkRelease | null;
  onDownloadClick: () => void;
  onExploreFeatures: () => void;
}

const PREVIEW_MODULES = [
  {
    id: 'business',
    label: 'Businesses',
    title: 'Local Business Profiles',
    description: 'Browse nearby shops, workshops, hours, phone numbers, and social accounts.',
    icon: Building2,
    sampleItems: [
      { name: 'Hardware & Repair', meta: 'Shops & Services · Verified listing' },
      { name: 'Home Maintenance', meta: 'Service Provider · Direct call' },
      { name: 'Neighborhood Cafe', meta: 'Local Shop · Contact ready' },
    ],
  },
  {
    id: 'portfolio',
    label: 'Portfolios',
    title: 'Professional Portfolios',
    description: 'Showcase skills, experience, certificates, and resumes in one structured profile.',
    icon: Briefcase,
    sampleItems: [
      { name: 'Skills & Experience', meta: 'Portfolio Profile · Shareable' },
      { name: 'Work Certificates', meta: 'Document section · Planned upgrade' },
      { name: 'Resume Showcase', meta: 'Client & employer ready' },
    ],
  },
  {
    id: 'emergency',
    label: 'Emergency',
    title: 'Emergency Services',
    description: 'Quick access to hospitals, ambulance info, police stations, and fire stations.',
    icon: ShieldAlert,
    sampleItems: [
      { name: 'Hospitals & Clinics', meta: 'Emergency directory · Local info' },
      { name: 'Police & Fire Stations', meta: 'Contact numbers · Fast access' },
      { name: 'Ambulance Contacts', meta: 'Directory listing · GPS planned' },
    ],
  },
];

export function HeroSection({
  latestRelease,
  onDownloadClick,
  onExploreFeatures,
}: HeroSectionProps) {
  const [activeTab, setActiveTab] = useState<'business' | 'portfolio' | 'emergency'>('business');
  const shouldReduceMotion = useReducedMotion();
  const activePreview = PREVIEW_MODULES.find((m) => m.id === activeTab) || PREVIEW_MODULES[0];

  return (
    <section
      id="home"
      className="relative bg-[#0B0B0C] text-white overflow-hidden"
    >
      {/* Subtle branded dark arch backdrop */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={MEDIA_ASSETS.ogBanner}
          alt=""
          aria-hidden="true"
          decoding="async"
          className="w-full h-full object-cover opacity-40"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0C]/60 via-[#0B0B0C]/70 to-[#0B0B0C]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Left Copy Block */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 min-w-0"
          >
            <p className="text-xs sm:text-sm font-medium text-[#FF6B00] mb-3 tracking-wide">
              Everything Around You
              {latestRelease ? ` · Android v${latestRelease.version}` : ' · Official Android Portal'}
            </p>

            <h1 className="font-display font-extrabold text-[clamp(1.875rem,5.2vw,3.5rem)] leading-[1.12] tracking-tight text-white max-w-[16ch] sm:max-w-2xl mb-4 sm:mb-5">
              Discover Everything Around You with InfoVault
            </h1>

            <p className="text-sm sm:text-lg text-[#A1A1AA] leading-relaxed max-w-xl mb-6 sm:mb-8">
              One powerful platform to discover businesses, create professional profiles, explore opportunities and access essential local services.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 max-w-xl">
              <button
                type="button"
                onClick={onDownloadClick}
                className="w-full sm:w-auto sm:min-w-[220px] inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 min-h-[48px] rounded-xl bg-[#FF6B00] hover:bg-[#E65D00] text-white text-sm sm:text-base font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 shrink-0 fill-current"
                  aria-hidden="true"
                >
                  <path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993.0004.5511-.4482.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.5511 0 .9993.4482.9993.9993 0 .5511-.4482.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0223 3.503C15.5902 8.2439 13.8533 7.8508 12 7.8508s-3.5902.3931-5.1367 1.0989L4.841 5.4467a.4161.4161 0 00-.5677-.1521.4157.4157 0 00-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3435-4.1021-2.6892-7.5743-6.1185-9.4396" />
                </svg>
                <span>Download for Android</span>
              </button>

              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-full sm:w-auto sm:min-w-[220px] inline-flex items-center justify-center gap-2.5 px-5 sm:px-6 min-h-[48px] rounded-xl bg-white/[0.04] border border-white/15 text-[#A1A1AA] text-sm sm:text-base font-semibold cursor-not-allowed whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0 fill-current"
                  aria-hidden="true"
                >
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.08-.52 2.72-1.3" />
                </svg>
                <span>iOS – Coming Soon</span>
              </button>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={onExploreFeatures}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer py-1"
              >
                <span>Explore Features</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {/* Quiet factual metadata row */}
            <div className="mt-6 sm:mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 max-w-xl">
              <div className="min-w-0">
                <p className="text-xs text-[#A1A1AA] mb-1">Platform</p>
                <p className="font-display font-semibold text-sm text-white">Android APK</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#A1A1AA] mb-1">Core Categories</p>
                <p className="font-display font-semibold text-sm text-white tabular-nums">7 Local Modules</p>
              </div>
              <div className="col-span-2 sm:col-span-1 min-w-0">
                <p className="text-xs text-[#A1A1AA] mb-1">Google Play Store</p>
                <p className="font-display font-semibold text-sm text-[#FF6B00]">Coming Soon</p>
              </div>
            </div>
          </motion.div>

          {/* Right Interactive Mobile App Mockup */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex justify-center lg:justify-end min-w-0"
          >
            <div className="w-full max-w-[320px] sm:max-w-[330px] mx-auto lg:mx-0 rounded-[2.25rem] sm:rounded-[2.5rem] bg-[#141417] border-[5px] sm:border-[6px] border-[#26262A] p-2.5 sm:p-3 shadow-2xl">
              {/* Notch */}
              <div className="w-20 sm:w-24 h-3.5 sm:h-4 bg-[#0B0B0C] rounded-full mx-auto mb-2.5 sm:mb-3" />

              {/* App screen */}
              <div className="bg-white rounded-[1.5rem] sm:rounded-[1.75rem] p-3 sm:p-4 text-[#0D0D0D] overflow-hidden">
                {/* App Header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white border border-[#E5E5E7] overflow-hidden shrink-0 p-0.5">
                      <img
                        src={BRAND_LOGO_URL}
                        alt="InfoVault app icon"
                        width={36}
                        height={36}
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="leading-none min-w-0">
                      <p className="font-display font-extrabold text-sm truncate">
                        <span className="text-[#FF6B00]">INFO</span>VAULT
                      </p>
                      <p className="text-[10px] text-[#52525B] mt-0.5 truncate">Everything Around You</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-[#52525B] shrink-0">
                    {latestRelease ? `v${latestRelease.version}` : 'Preview'}
                  </span>
                </div>

                {/* Search bar */}
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F6F6F7] border border-[#E5E5E7] text-xs text-[#71717A] mb-3">
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Search shops, services, emergency...</span>
                </div>

                {/* Category Grid */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mb-3">
                  {[
                    { icon: Building2, label: 'Business' },
                    { icon: Briefcase, label: 'Portfolio' },
                    { icon: ShieldAlert, label: 'Emergency' },
                    { icon: Store, label: 'Shops' },
                    { icon: Bus, label: 'Transport' },
                    { icon: Landmark, label: 'Govt Info' },
                  ].map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <div
                        key={cat.label}
                        className="rounded-xl bg-[#F6F6F7] p-2 text-center border border-[#EFEFF1]"
                      >
                        <Icon className="w-4 h-4 text-[#FF6B00] mx-auto mb-1" />
                        <p className="text-[10px] font-semibold text-[#0D0D0D] leading-tight truncate">
                          {cat.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Interactive Switcher */}
                <div className="flex items-center gap-1 p-1 bg-[#F6F6F7] rounded-lg mb-3" role="tablist" aria-label="App module preview">
                  {PREVIEW_MODULES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === m.id}
                      onClick={() => setActiveTab(m.id as 'business' | 'portfolio' | 'emergency')}
                      className={`flex-1 min-h-[34px] px-1 text-[10px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === m.id
                          ? 'bg-[#0D0D0D] text-white'
                          : 'text-[#52525B] hover:text-[#0D0D0D]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Dynamic Preview List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-display font-bold text-[#0D0D0D]">
                      {activePreview.title}
                    </p>
                    <Users className="w-3.5 h-3.5 text-[#71717A]" />
                  </div>
                  {activePreview.sampleItems.map((item) => (
                    <div
                      key={item.name}
                      className="rounded-lg border border-[#E5E5E7] px-2.5 py-2 flex items-center justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#0D0D0D] truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-[#52525B] truncate">{item.meta}</p>
                      </div>
                      <ArrowRight className="w-3 h-3 text-[#FF6B00] shrink-0 ml-2" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Home indicator */}
              <div className="w-24 h-1 bg-white/25 rounded-full mx-auto mt-3" />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

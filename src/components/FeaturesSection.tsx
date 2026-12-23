import {
  Briefcase,
  Building2,
  Bus,
  CheckCircle2,
  Clock,
  Landmark,
  MapPin,
  ShieldAlert,
  Store,
  Users,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../lib/defaults';

function FeatureImage({
  src,
  alt,
  fallbackLabel,
}: {
  src: string;
  alt: string;
  fallbackLabel: string;
}) {
  return (
    <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[340px] rounded-2xl overflow-hidden bg-[#141417] border border-[#E5E5E7]">
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#141417] to-[#262629] text-white/40 text-sm font-medium p-6 text-center">
        {fallbackLabel}
      </div>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="relative z-10 w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
    </div>
  );
}

export function FeaturesSection() {
  return (
    <section id="features" className="bg-white py-12 sm:py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 sm:mb-16">
          <p className="text-sm font-semibold text-[#FF6B00] mb-2">Platform Features</p>
          <h2 className="font-display font-bold text-[clamp(1.625rem,3.5vw,2.25rem)] leading-[1.15] tracking-tight text-[#0D0D0D]">
            Built for Local Discovery, Business Growth, and Everyday Access
          </h2>
          <p className="text-sm sm:text-base text-[#52525B] mt-3 leading-relaxed">
            Explore current InfoVault modules available today alongside planned upgrades clearly labeled for upcoming releases.
          </p>
        </div>

        {/* A. Business Profile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-12 sm:pb-16 lg:pb-24 border-b border-[#E5E5E7]">
          <div className="lg:col-span-6">
            <FeatureImage
              src={MEDIA_ASSETS.businessGrowth}
              alt="Small business owner assisting a customer inside a modern local workshop"
              fallbackLabel="Business Profile Showcase"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D0D0D] mb-3">
              <Building2 className="w-4 h-4 text-[#FF6B00]" />
              <span>Business Profile · Available Now</span>
            </div>
            <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#0D0D0D] mb-4">
              Grow Your Business with InfoVault
            </h3>
            <p className="text-[#52525B] leading-relaxed mb-6">
              Give small shops and local service providers a clear digital presence where nearby customers can find contact details, understand offerings, and reach out directly without relying solely on word of mouth.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[#0D0D0D] mb-6">
              {[
                'Create a professional business profile',
                'Showcase your shop or service',
                'Display key business information',
                'Add phone & social media accounts',
                'Improve local visibility nearby',
                'Build customer trust & enquiries',
              ].map((benefit) => (
                <div key={benefit} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>

            <div className="pt-5 border-t border-[#E5E5E7] flex items-start gap-2.5 text-xs text-[#52525B]">
              <Clock className="w-4 h-4 text-[#0D0D0D] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <span className="font-semibold text-[#0D0D0D]">Planned for upcoming versions:</span>{' '}
                Full product listing functionality allowing businesses to add product photos, descriptions, and prices directly on their profiles.
              </p>
            </div>
          </div>
        </div>

        {/* B. Portfolio Profile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch py-12 sm:py-16 lg:py-24 border-b border-[#E5E5E7]">
          <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D0D0D] mb-3">
              <Briefcase className="w-4 h-4 text-[#FF6B00]" />
              <span>Portfolio Profile · Available Now</span>
            </div>
            <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#0D0D0D] mb-4">
              Build Your Professional Identity
            </h3>
            <p className="text-[#52525B] leading-relaxed mb-6">
              Present your background, skills, and verified work clearly so potential clients, collaborators, and employers can evaluate your experience at a glance.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[#0D0D0D] mb-6">
              {[
                'Create a professional portfolio',
                'Showcase skills and achievements',
                'Display work experience clearly',
                'Upload certificates & resume',
                'Improve professional presentation',
                'Get discovered by clients & employers',
              ].map((benefit) => (
                <div key={benefit} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>

            <div className="pt-5 border-t border-[#E5E5E7] text-xs text-[#52525B] leading-relaxed">
              <p className="font-semibold text-[#0D0D0D] mb-1 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Upcoming Portfolio Improvements (Planned)
              </p>
              <p>
                Advanced profile designs, higher profile limits, premium portfolio templates, resume design and formatting assistance, dedicated certificate showcases, and profile review assistance.
              </p>
            </div>
          </div>
          <div className="lg:col-span-6 order-1 lg:order-2">
            <FeatureImage
              src={MEDIA_ASSETS.portfolioIdentity}
              alt="Independent professional displaying a structured portfolio on a tablet"
              fallbackLabel="Portfolio Profile Showcase"
            />
          </div>
        </div>

        {/* C. Emergency Services */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch py-12 sm:py-16 lg:py-24 border-b border-[#E5E5E7]">
          <div className="lg:col-span-6">
            <FeatureImage
              src={MEDIA_ASSETS.emergencyServices}
              alt="Modern city hospital emergency entrance at golden hour"
              fallbackLabel="Emergency Services Directory"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-center min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0D0D0D] mb-3">
              <ShieldAlert className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <span>Emergency Services · Directory Available</span>
            </div>
            <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#0D0D0D] mb-4">
              Find Emergency Services When You Need Them
            </h3>
            <p className="text-[#52525B] leading-relaxed mb-6">
              Access essential local emergency contact information quickly in one organized directory—keeping hospitals, ambulance numbers, police stations, and fire stations easy to reach.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[#0D0D0D] mb-6">
              {[
                'Ambulance contact info',
                'Local hospitals directory',
                'Police station numbers',
                'Fire station contacts',
                'Organized local listings',
                'Fast contact access',
              ].map((benefit) => (
                <div key={benefit} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>

            <div className="pt-5 border-t border-[#E5E5E7] space-y-2 text-xs text-[#52525B]">
              <p className="leading-relaxed">
                <span className="font-semibold text-[#0D0D0D] inline-flex items-center gap-1 mr-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
                  Upcoming GPS Functionality:
                </span>
                Tap Find Nearby, grant location permission, browse nearby emergency service listings on a map, and access available contact and navigation options.
              </p>
              <p className="text-[#52525B]">
                Note: InfoVault provides emergency directory listings and does not offer live ambulance tracking or real-time vehicle availability. Always dial your official local emergency number directly in life-threatening situations.
              </p>
            </div>
          </div>
        </div>

        {/* D–G. Four Supporting Local Modules */}
        <div className="pt-12 sm:pt-16 lg:pt-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col gap-6 min-w-0">
            <div>
              <p className="text-sm font-semibold text-[#FF6B00] mb-2">More Around You</p>
              <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#0D0D0D]">
                Everyday Services in One Organized Platform
              </h3>
              <p className="text-[#52525B] mt-3 text-sm leading-relaxed">
                Beyond business profiles, portfolios, and emergency contacts, InfoVault connects residents with essential neighborhood categories.
              </p>
            </div>
            <div className="flex-1">
              <FeatureImage
                src={MEDIA_ASSETS.localDiscovery}
                alt="Bustling neighborhood commercial street with local shops and transit"
                fallbackLabel="Local Discovery"
              />
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {[
              {
                icon: Store,
                title: 'Shops and Services',
                description:
                  'Discover local retail stores and nearby service providers across everyday categories with direct contact details.',
                points: [
                  'Browse categorized local shops',
                  'Find verified service contact info',
                  'Connect directly to support local business',
                ],
              },
              {
                icon: Bus,
                title: 'Transport and Travels',
                description:
                  'Locate regional transport services, travel agencies, and local commuter contact details without searching scattered directories.',
                points: [
                  'Discover transport & travel providers',
                  'Access local booking contact info',
                  'Explore available travel options',
                ],
              },
              {
                icon: Landmark,
                title: 'Government Applications',
                description:
                  'Explore organized guidance and helpful information on public and government-related application services in one place.',
                points: [
                  'Discover application service info',
                  'Structured reference details',
                  'Centralized quick-access hub',
                ],
              },
              {
                icon: Users,
                title: 'Community & Local Discovery',
                description:
                  'Stay connected to nearby opportunities, local communities, and practical neighborhood resources tailored to where you live.',
                points: [
                  'Explore local opportunities',
                  'Connect with people & businesses',
                  'Useful neighborhood information',
                ],
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-2xl bg-[#F6F6F7] border border-[#E5E5E7] p-5 sm:p-6 flex flex-col justify-between min-w-0"
                >
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E5E7] flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-[#FF6B00]" />
                    </div>
                    <h4 className="font-display font-bold text-lg text-[#0D0D0D] mb-2">
                      {mod.title}
                    </h4>
                    <p className="text-sm text-[#52525B] leading-relaxed mb-4">
                      {mod.description}
                    </p>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#0D0D0D] pt-4 border-t border-[#E5E5E7]">
                    {mod.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="text-[#FF6B00] font-bold">·</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

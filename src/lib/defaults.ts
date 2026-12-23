import type { UpcomingUpdateItem, WebsiteSettings } from '../types/portal';

export const BRAND_LOGO_URL = '/assets/infovault-mark.png';
export const BRAND_FULL_LOGO_URL = '/assets/infovault-logo.png';

export const MEDIA_ASSETS = {
  businessGrowth: '/src/assets/images/feature_business_growth_1797868953802.jpg',
  portfolioIdentity: '/src/assets/images/feature_portfolio_identity_1797868953779.jpg',
  emergencyServices: '/src/assets/images/feature_emergency_services_1797868952889.jpg',
  localDiscovery: '/src/assets/images/feature_local_discovery_1797868953238.jpg',
  ogBanner: '/src/assets/images/infovault_og_banner_1797868952780.jpg',
};

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  contactEmail: '',
  whatsappNumber: '',
  companyName: 'InfoVault',
  companyLocation: '',
  supportHours: '',
  announcementBanner: '',
  playStoreStatus: 'coming_soon',
  playStoreUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  linkedinUrl: '',
  xUrl: '',
};

// Planned upcoming updates explicitly outlined for the InfoVault roadmap
export const DEFAULT_UPCOMING_UPDATES: UpcomingUpdateItem[] = [
  {
    id: 'upd_business_growth',
    title: 'Upcoming Update 1 – Business Growth',
    category: 'Business Profiles',
    summary: 'Expand your storefront profile with direct product catalogs designed to help nearby customers browse offerings.',
    features: [
      'Add products to business profiles',
      'Upload product images',
      'Add product descriptions and pricing',
      'Showcase products to customers',
      'Improve business visibility',
    ],
    statusLabel: 'Planned',
    isFreeUpdate: true,
    sortOrder: 1,
    isVisible: true,
  },
  {
    id: 'upd_advanced_portfolio',
    title: 'Upcoming Update 2 – Advanced Portfolio',
    category: 'Portfolios',
    summary: 'Higher profile limits, refined portfolio layouts, and structured presentation tools for independent professionals.',
    features: [
      'Increased profile limitations',
      'Advanced profile designs',
      'Certificate uploads',
      'Resume uploads',
      'Professional resume design assistance',
      'More customization options',
    ],
    statusLabel: 'Planned',
    isFreeUpdate: true,
    sortOrder: 2,
    isVisible: true,
  },
  {
    id: 'upd_smart_emergency_gps',
    title: 'Upcoming Update 3 – Smart Emergency GPS',
    category: 'Emergency Services',
    summary: 'Location-based discovery to quickly surface nearby emergency facilities, contacts, and map navigation options.',
    features: [
      'Nearby ambulance discovery',
      'Nearby hospital discovery',
      'Location-based emergency services',
      'Map-based discovery',
      'Faster access to local emergency contacts',
    ],
    statusLabel: 'Planned',
    isFreeUpdate: true,
    sortOrder: 3,
    isVisible: true,
  },
  {
    id: 'upd_advanced_reviews',
    title: 'Upcoming Update 4 – Advanced Reviews',
    category: 'Trust & Feedback',
    summary: 'Richer feedback workflows across business profiles and portfolios to strengthen community trust.',
    features: [
      'Improved review system',
      'Customer feedback',
      'Business profile ratings',
      'Portfolio feedback',
      'Better trust and credibility features',
    ],
    statusLabel: 'Planned',
    isFreeUpdate: true,
    sortOrder: 4,
    isVisible: true,
  },
  {
    id: 'upd_app_expansion',
    title: 'Upcoming Update 5 – App Expansion',
    category: 'Platform',
    summary: 'Official store distribution alongside ongoing performance, security, and usability improvements.',
    features: [
      'Google Play Store publication',
      'Apple App Store publication',
      'Improved app performance',
      'Better security',
      'New features & improved user experience',
    ],
    statusLabel: 'Coming Soon',
    isFreeUpdate: true,
    sortOrder: 5,
    isVisible: true,
  },
];

export function formatIsoDate(value?: string): string {
  if (!value) return 'Not yet set';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getOrCreateDownloadSessionId(): string {
  const key = 'infovault_dl_sid';
  try {
    let existing = sessionStorage.getItem(key);
    if (!existing || !/^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      const randomBytes = new Uint8Array(12);
      crypto.getRandomValues(randomBytes);
      existing = `dl_${Array.from(randomBytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
      sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `dl_${Date.now().toString(36)}`;
  }
}

export function isValidSafeHttpsUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

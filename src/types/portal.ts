export type AdminRole = 'super_admin' | 'release_manager' | 'moderator';
export type AdminSlot = 'admin_one' | 'admin_two' | 'admin_three';

export interface AdminSessionUser {
  slot: AdminSlot | 'google_admin';
  label: string;
  email: string;
  role: AdminRole;
  permissions: string[];
  authMethod: 'credentials' | 'firebase';
}

export interface AdminSlotStatus {
  slot: AdminSlot;
  label: string;
  role: AdminRole;
  permissions: string[];
  configured: boolean;
  source: 'env' | 'claimed' | 'unset';
  emailHint: string;
}

export interface ApkRelease {
  id: string;
  version: string;
  releaseNotes: string;
  originalFileName?: string;
  fileName?: string;
  fileSizeBytes: number;
  fileSizeLabel: string;
  minAndroidVersion: string;
  releaseDate: string;
  sha256: string;
  isPublished: boolean;
  isLatest: boolean;
  playStoreStatus: 'coming_soon' | 'published';
  downloadCount: number;
  hasBinary?: boolean;
  uploadedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewItem {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  profileImageUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  displayDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  isRead: boolean;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpcomingUpdateItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  features: string[];
  statusLabel: 'Planned' | 'In Development' | 'Coming Soon';
  isFreeUpdate: boolean;
  sortOrder: number;
  isVisible: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface WebsiteSettings {
  contactEmail: string;
  whatsappNumber: string;
  companyName: string;
  companyLocation: string;
  supportHours: string;
  announcementBanner: string;
  playStoreStatus: 'coming_soon' | 'published';
  playStoreUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  xUrl: string;
}

export interface ActivityEntry {
  id: string;
  actor: string;
  action: string;
  timestamp: string;
}

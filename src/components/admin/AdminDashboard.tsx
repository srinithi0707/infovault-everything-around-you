import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { BrandLogo } from '../BrandLogo';
import { ApkManagerPanel } from './ApkManagerPanel';
import { auth, db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  DEFAULT_UPCOMING_UPDATES,
  DEFAULT_WEBSITE_SETTINGS,
  formatIsoDate,
} from '../../lib/defaults';
import type {
  ActivityEntry,
  AdminSessionUser,
  AdminSlotStatus,
  ApkRelease,
  ContactMessageItem,
  ReviewItem,
  UpcomingUpdateItem,
  WebsiteSettings,
} from '../../types/portal';

type AdminTab =
  | 'overview'
  | 'apks'
  | 'reviews'
  | 'messages'
  | 'updates'
  | 'settings'
  | 'roles';

interface AdminDashboardProps {
  token: string;
  admin: AdminSessionUser;
  onLogout: () => void;
  onBackToSite: () => void;
  onPublicDataChanged: () => Promise<void>;
}

export function AdminDashboard({
  token,
  admin,
  onLogout,
  onBackToSite,
  onPublicDataChanged,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Server APK state
  const [releases, setReleases] = useState<ApkRelease[]>([]);
  const [totalDownloads, setTotalDownloads] = useState(0);
  const [latestRelease, setLatestRelease] = useState<ApkRelease | null>(null);
  const [activityLog, setActivityLog] = useState<ActivityEntry[]>([]);
  const [adminSlots, setAdminSlots] = useState<AdminSlotStatus[]>([]);
  const [loadingServer, setLoadingServer] = useState(true);

  // Firestore state
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [updates, setUpdates] = useState<UpcomingUpdateItem[]>([]);
  const [settingsForm, setSettingsForm] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);
  const [loadingFirestore, setLoadingFirestore] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalSuccess, setGlobalSuccess] = useState<string | null>(null);

  // Filters
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [messageFilter, setMessageFilter] = useState<'all' | 'unread' | 'read'>('all');

  // New/edit update form
  const [newUpdateTitle, setNewUpdateTitle] = useState('');
  const [newUpdateCategory, setNewUpdateCategory] = useState('Business Profiles');
  const [newUpdateSummary, setNewUpdateSummary] = useState('');
  const [newUpdateFeatures, setNewUpdateFeatures] = useState('');
  const [newUpdateStatus, setNewUpdateStatus] = useState<'Planned' | 'In Development' | 'Coming Soon'>('Planned');
  const [newUpdateFree, setNewUpdateFree] = useState(true);

  const canManageApks = admin.permissions.includes('apk_manage');
  const canModerate = admin.permissions.includes('reviews_moderate');
  const canManageMessages = admin.permissions.includes('messages_manage');
  const canManageUpdates = admin.permissions.includes('updates_manage');
  const canManageSettings = admin.permissions.includes('settings_manage');
  const isFirebaseAuthed = admin.authMethod === 'firebase';

  const loadServerOverview = useCallback(async () => {
    setLoadingServer(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      if (!res.ok) throw new Error('Failed to load APK overview');
      const data = (await res.json()) as {
        releases: ApkRelease[];
        totalDownloads: number;
        latestRelease: ApkRelease | null;
        activityLog: ActivityEntry[];
        adminSlots: AdminSlotStatus[];
      };
      setReleases(data.releases || []);
      setTotalDownloads(data.totalDownloads || 0);
      setLatestRelease(data.latestRelease || null);
      setActivityLog(data.activityLog || []);
      setAdminSlots(data.adminSlots || []);
    } catch {
      setGlobalError('Could not load server APK release overview.');
    } finally {
      setLoadingServer(false);
    }
  }, [token, onLogout]);

  const loadFirestoreCollections = useCallback(async () => {
    if (!isFirebaseAuthed) return;
    setLoadingFirestore(true);
    try {
      const [revSnap, msgSnap, updSnap, setSnap] = await Promise.all([
        getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'upcoming_updates'), orderBy('sortOrder', 'asc'), limit(50))),
        getDocs(query(collection(db, 'website_settings'), limit(5))),
      ]);

      setReviews(
        revSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userName: String(data.userName || ''),
            rating: Number(data.rating || 5),
            comment: String(data.comment || ''),
            profileImageUrl: data.profileImageUrl ? String(data.profileImageUrl) : undefined,
            status: (data.status || 'pending') as 'pending' | 'approved' | 'rejected',
            displayDate: String(data.displayDate || ''),
            createdAt: data.createdAt?.toDate?.()?.toISOString?.() || '',
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || '',
          };
        }),
      );

      setMessages(
        msgSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            email: String(data.email || ''),
            phone: String(data.phone || ''),
            subject: String(data.subject || ''),
            message: String(data.message || ''),
            isRead: Boolean(data.isRead),
            adminNote: data.adminNote ? String(data.adminNote) : '',
            createdAt: data.createdAt?.toDate?.()?.toISOString?.() || '',
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || '',
          };
        }),
      );

      setUpdates(
        updSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            category: String(data.category || ''),
            summary: String(data.summary || ''),
            features: Array.isArray(data.features) ? data.features.map(String) : [],
            statusLabel: (data.statusLabel || 'Planned') as 'Planned' | 'In Development' | 'Coming Soon',
            isFreeUpdate: Boolean(data.isFreeUpdate),
            sortOrder: Number(data.sortOrder || 0),
            isVisible: Boolean(data.isVisible),
          };
        }),
      );

      const portalDoc = setSnap.docs.find((d) => d.id === 'portal');
      if (portalDoc) {
        const s = portalDoc.data();
        setSettingsForm({
          contactEmail: String(s.contactEmail || ''),
          whatsappNumber: String(s.whatsappNumber || ''),
          companyName: String(s.companyName || 'InfoVault'),
          companyLocation: String(s.companyLocation || ''),
          supportHours: String(s.supportHours || ''),
          announcementBanner: String(s.announcementBanner || ''),
          playStoreStatus: s.playStoreStatus === 'published' ? 'published' : 'coming_soon',
          playStoreUrl: String(s.playStoreUrl || ''),
          instagramUrl: String(s.instagramUrl || ''),
          youtubeUrl: String(s.youtubeUrl || ''),
          linkedinUrl: String(s.linkedinUrl || ''),
          xUrl: String(s.xUrl || ''),
        });
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'admin_dashboard');
      } catch {
        setGlobalError('Could not load Firestore moderation records. Verify Google Admin sign-in.');
      }
    } finally {
      setLoadingFirestore(false);
    }
  }, [isFirebaseAuthed]);

  useEffect(() => {
    void loadServerOverview();
    void loadFirestoreCollections();
  }, [loadServerOverview, loadFirestoreCollections]);

  const handleSignOut = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore network errors on sign out
    }
    if (auth.currentUser) {
      await signOut(auth);
    }
    onLogout();
  };

  // Review actions
  const handleReviewStatus = async (rev: ReviewItem, status: 'approved' | 'rejected') => {
    setGlobalError(null);
    setGlobalSuccess(null);
    try {
      await updateDoc(doc(db, 'reviews', rev.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setReviews((prev) => prev.map((r) => (r.id === rev.id ? { ...r, status } : r)));
      setGlobalSuccess(`Marked review by ${rev.userName} as ${status}.`);
      await onPublicDataChanged();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `reviews/${rev.id}`);
      } catch {
        setGlobalError('Failed to update review status.');
      }
    }
  };

  const handleDeleteReview = async (rev: ReviewItem) => {
    setGlobalError(null);
    try {
      await deleteDoc(doc(db, 'reviews', rev.id));
      setReviews((prev) => prev.filter((r) => r.id !== rev.id));
      setGlobalSuccess('Review deleted.');
      await onPublicDataChanged();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `reviews/${rev.id}`);
      } catch {
        setGlobalError('Failed to delete review.');
      }
    }
  };

  // Message actions
  const handleToggleMessageRead = async (msg: ContactMessageItem) => {
    try {
      const next = !msg.isRead;
      await updateDoc(doc(db, 'contact_messages', msg.id), {
        isRead: next,
        updatedAt: serverTimestamp(),
      });
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: next } : m)));
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `contact_messages/${msg.id}`);
      } catch {
        setGlobalError('Could not update message state.');
      }
    }
  };

  const handleDeleteMessage = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'contact_messages', id));
      setMessages((prev) => prev.filter((m) => m.id !== id));
      setGlobalSuccess('Message deleted.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `contact_messages/${id}`);
      } catch {
        setGlobalError('Could not delete message.');
      }
    }
  };

  // Upcoming updates CRUD
  const handleCreateUpdate = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError(null);
    setGlobalSuccess(null);
    const featuresList = newUpdateFeatures
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (featuresList.length === 0) {
      setGlobalError('Add at least one planned feature bullet (one per line).');
      return;
    }

    try {
      await addDoc(collection(db, 'upcoming_updates'), {
        title: newUpdateTitle.trim(),
        category: newUpdateCategory.trim(),
        summary: newUpdateSummary.trim(),
        features: featuresList,
        statusLabel: newUpdateStatus,
        isFreeUpdate: newUpdateFree,
        sortOrder: updates.length + 1,
        isVisible: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewUpdateTitle('');
      setNewUpdateSummary('');
      setNewUpdateFeatures('');
      setGlobalSuccess('Upcoming update card added.');
      await loadFirestoreCollections();
      await onPublicDataChanged();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'upcoming_updates');
      } catch {
        setGlobalError('Could not save upcoming update.');
      }
    }
  };

  const handleSeedDefaultUpdates = async () => {
    setGlobalError(null);
    setGlobalSuccess(null);
    try {
      for (const item of DEFAULT_UPCOMING_UPDATES) {
        await setDoc(doc(db, 'upcoming_updates', item.id), {
          title: item.title,
          category: item.category,
          summary: item.summary,
          features: item.features,
          statusLabel: item.statusLabel,
          isFreeUpdate: item.isFreeUpdate,
          sortOrder: item.sortOrder,
          isVisible: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setGlobalSuccess('Default 5 planned roadmap updates saved to database.');
      await loadFirestoreCollections();
      await onPublicDataChanged();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'upcoming_updates');
      } catch {
        setGlobalError('Failed to save default updates.');
      }
    }
  };

  const handleToggleUpdateVisible = async (item: UpcomingUpdateItem) => {
    try {
      await updateDoc(doc(db, 'upcoming_updates', item.id), {
        isVisible: !item.isVisible,
        updatedAt: serverTimestamp(),
      });
      setUpdates((prev) =>
        prev.map((u) => (u.id === item.id ? { ...u, isVisible: !u.isVisible } : u)),
      );
      await onPublicDataChanged();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `upcoming_updates/${item.id}`);
      } catch {
        setGlobalError('Failed to toggle visibility.');
      }
    }
  };

  const handleDeleteUpdate = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'upcoming_updates', id));
      setUpdates((prev) => prev.filter((u) => u.id !== id));
      setGlobalSuccess('Roadmap update removed.');
      await onPublicDataChanged();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `upcoming_updates/${id}`);
      } catch {
        setGlobalError('Failed to delete update.');
      }
    }
  };

  // Website settings save
  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setGlobalError(null);
    setGlobalSuccess(null);
    try {
      await setDoc(doc(db, 'website_settings', 'portal'), {
        ...settingsForm,
        updatedAt: serverTimestamp(),
      });
      setGlobalSuccess('Official website settings saved and published.');
      await onPublicDataChanged();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'website_settings/portal');
      } catch {
        setGlobalError('Failed to save settings. Check that URLs start with https://.');
      }
    }
  };

  // Derived metrics
  const approvedReviews = useMemo(() => reviews.filter((r) => r.status === 'approved'), [reviews]);
  const pendingReviews = useMemo(() => reviews.filter((r) => r.status === 'pending'), [reviews]);
  const unreadMessages = useMemo(() => messages.filter((m) => !m.isRead), [messages]);
  const filteredReviews = useMemo(
    () => (reviewFilter === 'all' ? reviews : reviews.filter((r) => r.status === reviewFilter)),
    [reviews, reviewFilter],
  );
  const filteredMessages = useMemo(
    () =>
      messageFilter === 'all'
        ? messages
        : messageFilter === 'unread'
          ? messages.filter((m) => !m.isRead)
          : messages.filter((m) => m.isRead),
    [messages, messageFilter],
  );

  const ratingChartData = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((stars) => ({
        label: `${stars}★`,
        count: approvedReviews.filter((r) => r.rating === stars).length,
      })),
    [approvedReviews],
  );

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'apks', label: 'APK Releases', icon: Upload },
    { id: 'reviews', label: 'Reviews', icon: Star, badge: pendingReviews.length || undefined },
    { id: 'messages', label: 'Messages', icon: Mail, badge: unreadMessages.length || undefined },
    { id: 'updates', label: 'Upcoming Updates', icon: Sparkles },
    { id: 'settings', label: 'Site Settings', icon: Settings },
    { id: 'roles', label: 'Admin Roles', icon: Shield },
  ];

  const requireFirebaseNotice = (
    <div className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/30 p-6 text-sm text-[#0D0D0D]">
      <p className="font-display font-bold mb-1">Google Admin Sign-In Required for Cloud Records</p>
      <p className="text-[#52525B] leading-relaxed">
        You are currently authenticated with server APK credentials ({admin.label}). APK upload, replace, publish, and download tracking work immediately. To moderate reviews, read private contact inquiries, edit roadmap updates, or save global site settings stored in Firestore, sign out and use <span className="font-semibold text-[#0D0D0D]">Sign in with Google Admin</span>.
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F6F7] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#0B0B0C] text-white border-r border-white/10">
        <div className="h-16 px-5 border-b border-white/10 flex items-center">
          <BrandLogo variant="dark" size="sm" />
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-[#A1A1AA] hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-white' : 'text-[#FF6B00]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white">{admin.label}</p>
            <p className="text-[#A1A1AA] truncate">{admin.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToSite}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-white hover:bg-white/10 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Site
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-[#E5E5E7] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg border border-[#E5E5E7] text-[#0D0D0D] cursor-pointer"
              aria-label="Toggle admin menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <p className="font-display font-bold text-base sm:text-lg text-[#0D0D0D] truncate">
              Admin Console
              <span className="text-[#A1A1AA] font-normal mx-2">/</span>
              <span className="text-[#52525B] font-medium">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void loadServerOverview();
              void loadFirestoreCollections();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E5E5E7] text-xs font-semibold text-[#0D0D0D] hover:bg-[#F6F6F7] cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Data
          </button>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0B0B0C] text-white p-3 space-y-1 border-b border-white/10">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm cursor-pointer ${
                    activeTab === item.id ? 'bg-[#FF6B00] text-white' : 'text-[#A1A1AA]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && <span className="font-mono text-xs">{item.badge}</span>}
                </button>
              );
            })}
            <div className="flex gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={onBackToSite}
                className="flex-1 py-2 rounded-lg border border-white/15 text-xs text-white cursor-pointer"
              >
                Public Site
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex-1 py-2 rounded-lg border border-white/15 text-xs text-white cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {globalError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center justify-between gap-2">
              <span>{globalError}</span>
              <button type="button" onClick={() => setGlobalError(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
          {globalSuccess && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {globalSuccess}
              </span>
              <button type="button" onClick={() => setGlobalSuccess(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {loadingServer || loadingFirestore ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-28 rounded-2xl bg-white border border-[#E5E5E7]" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-white border border-[#E5E5E7] p-5">
                    <p className="text-xs text-[#52525B] mb-1">Total APK Downloads</p>
                    <p className="font-display font-extrabold text-3xl text-[#0D0D0D] tabular-nums">
                      {totalDownloads.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Session-deduplicated</p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E5E5E7] p-5">
                    <p className="text-xs text-[#52525B] mb-1">Current APK Version</p>
                    <p className="font-mono font-bold text-2xl text-[#0D0D0D] tabular-nums">
                      {latestRelease ? `v${latestRelease.version}` : 'None'}
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">
                      {latestRelease ? formatIsoDate(latestRelease.releaseDate) : 'Upload required'}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E5E5E7] p-5">
                    <p className="text-xs text-[#52525B] mb-1">Reviews (Approved / Pending)</p>
                    <p className="font-display font-extrabold text-3xl text-[#0D0D0D] tabular-nums">
                      {approvedReviews.length}
                      <span className="text-lg font-semibold text-[#FF6B00] ml-1.5">
                        / {pendingReviews.length}
                      </span>
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">Moderated feedback</p>
                  </div>
                  <div className="rounded-2xl bg-white border border-[#E5E5E7] p-5">
                    <p className="text-xs text-[#52525B] mb-1">Contact Messages</p>
                    <p className="font-display font-extrabold text-3xl text-[#0D0D0D] tabular-nums">
                      {messages.length}
                    </p>
                    <p className="text-xs text-[#FF6B00] font-medium mt-1 tabular-nums">
                      {unreadMessages.length} unread
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5E5E7] p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="font-display font-bold text-base text-[#0D0D0D] inline-flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-[#FF6B00]" />
                      Approved Rating Distribution
                    </h2>
                    <span className="text-xs text-[#52525B] tabular-nums">
                      {approvedReviews.length} approved
                    </span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ratingChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E7" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#52525B' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#52525B' }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#FF6B00" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E5E5E7] p-6">
                  <h2 className="font-display font-bold text-base text-[#0D0D0D] mb-4">
                    Recent Portal Activity
                  </h2>
                  {activityLog.length === 0 ? (
                    <p className="text-sm text-[#52525B] py-8 text-center">
                      No administrative activity recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {activityLog.slice(0, 7).map((entry) => (
                        <div
                          key={entry.id}
                          className="pb-3 border-b border-[#E5E5E7] last:border-b-0 last:pb-0"
                        >
                          <p className="text-xs font-semibold text-[#0D0D0D]">{entry.action}</p>
                          <p className="text-[11px] text-[#52525B] mt-0.5 tabular-nums">
                            {entry.actor} · {formatIsoDate(entry.timestamp)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* APK RELEASES TAB */}
          {activeTab === 'apks' && (
            <ApkManagerPanel
              token={token}
              releases={releases}
              canManage={canManageApks}
              onRefresh={loadServerOverview}
              onPublicReleaseChanged={onPublicDataChanged}
            />
          )}

          {/* REVIEWS TAB */}
          {activeTab === 'reviews' &&
            (!isFirebaseAuthed ? (
              requireFirebaseNotice
            ) : !canModerate ? (
              <div className="rounded-2xl bg-white border border-[#E5E5E7] p-8 text-sm text-[#52525B]">
                Your role does not have review moderation permissions.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2 p-1 bg-white border border-[#E5E5E7] rounded-xl w-fit">
                  {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReviewFilter(f)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        reviewFilter === f
                          ? 'bg-[#0D0D0D] text-white'
                          : 'text-[#52525B] hover:text-[#0D0D0D]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                {filteredReviews.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-[#E5E5E7] p-10 text-center text-sm text-[#52525B]">
                    <MessageSquare className="w-7 h-7 mx-auto mb-2 text-[#A1A1AA]" />
                    No {reviewFilter === 'all' ? '' : reviewFilter} reviews found.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-2xl bg-white border border-[#E5E5E7] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#52525B] mb-1.5">
                            <span className="font-semibold text-[#0D0D0D] text-sm">
                              {rev.userName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#FF6B00] font-semibold">
                              {rev.rating} ★
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{rev.displayDate}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                rev.status === 'approved'
                                  ? 'text-emerald-700 font-semibold'
                                  : rev.status === 'rejected'
                                    ? 'text-red-600 font-semibold'
                                    : 'text-[#FF6B00] font-semibold'
                              }
                            >
                              {rev.status}
                            </span>
                          </div>
                          <p className="text-sm text-[#0D0D0D] leading-relaxed">{rev.comment}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {rev.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => void handleReviewStatus(rev, 'approved')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0D0D0D] text-white text-xs font-semibold hover:bg-[#262629] cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Approve
                            </button>
                          )}
                          {rev.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => void handleReviewStatus(rev, 'rejected')}
                              className="px-3 py-1.5 rounded-lg border border-[#E5E5E7] text-xs font-semibold text-[#52525B] hover:bg-[#F6F6F7] cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteReview(rev)}
                            className="p-2 rounded-lg border border-[#E5E5E7] text-red-600 hover:bg-red-50 cursor-pointer"
                            aria-label="Delete review"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

          {/* MESSAGES TAB */}
          {activeTab === 'messages' &&
            (!isFirebaseAuthed ? (
              requireFirebaseNotice
            ) : !canManageMessages ? (
              <div className="rounded-2xl bg-white border border-[#E5E5E7] p-8 text-sm text-[#52525B]">
                Your role does not have contact message permissions.
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center gap-2 p-1 bg-white border border-[#E5E5E7] rounded-xl w-fit">
                  {(['all', 'unread', 'read'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setMessageFilter(f)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        messageFilter === f
                          ? 'bg-[#0D0D0D] text-white'
                          : 'text-[#52525B] hover:text-[#0D0D0D]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                {filteredMessages.length === 0 ? (
                  <div className="rounded-2xl bg-white border border-[#E5E5E7] p-10 text-center text-sm text-[#52525B]">
                    No contact messages in this view.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className="rounded-2xl bg-white border border-[#E5E5E7] p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-display font-bold text-base text-[#0D0D0D]">
                              {msg.subject}
                              {!msg.isRead && (
                                <span className="ml-2 text-xs font-semibold text-[#FF6B00]">
                                  · Unread
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#52525B] mt-0.5">
                              {msg.name} · {msg.email}
                              {msg.phone ? ` · ${msg.phone}` : ''}
                              {msg.createdAt ? ` · ${formatIsoDate(msg.createdAt)}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <a
                              href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                              className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#E65D00]"
                            >
                              Reply Email
                            </a>
                            <button
                              type="button"
                              onClick={() => void handleToggleMessageRead(msg)}
                              className="px-3 py-1.5 rounded-lg border border-[#E5E5E7] text-xs font-semibold text-[#0D0D0D] hover:bg-[#F6F6F7] cursor-pointer"
                            >
                              {msg.isRead ? 'Mark Unread' : 'Mark Read'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteMessage(msg.id)}
                              className="p-1.5 rounded-lg border border-[#E5E5E7] text-red-600 hover:bg-red-50 cursor-pointer"
                              aria-label="Delete message"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-[#0D0D0D] leading-relaxed whitespace-pre-line pt-2 border-t border-[#E5E5E7]">
                          {msg.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

          {/* UPCOMING UPDATES TAB */}
          {activeTab === 'updates' &&
            (!isFirebaseAuthed ? (
              requireFirebaseNotice
            ) : !canManageUpdates ? (
              <div className="rounded-2xl bg-white border border-[#E5E5E7] p-8 text-sm text-[#52525B]">
                Your role does not have roadmap management permissions.
              </div>
            ) : (
              <div className="space-y-6">
                <form
                  onSubmit={handleCreateUpdate}
                  className="rounded-2xl bg-white border border-[#E5E5E7] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display font-bold text-base text-[#0D0D0D]">
                      Add Upcoming Roadmap Update
                    </h2>
                    {updates.length === 0 && (
                      <button
                        type="button"
                        onClick={() => void handleSeedDefaultUpdates()}
                        className="text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                      >
                        Load 5 Default InfoVault Roadmap Cards
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      value={newUpdateTitle}
                      onChange={(e) => setNewUpdateTitle(e.target.value)}
                      placeholder="Update Title"
                      className="rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={newUpdateCategory}
                      onChange={(e) => setNewUpdateCategory(e.target.value)}
                      placeholder="Category"
                      className="rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                    <select
                      value={newUpdateStatus}
                      onChange={(e) =>
                        setNewUpdateStatus(
                          e.target.value as 'Planned' | 'In Development' | 'Coming Soon',
                        )
                      }
                      className="rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm bg-white focus:border-[#FF6B00] focus:outline-none"
                    >
                      <option value="Planned">Planned</option>
                      <option value="In Development">In Development</option>
                      <option value="Coming Soon">Coming Soon</option>
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={newUpdateSummary}
                    onChange={(e) => setNewUpdateSummary(e.target.value)}
                    placeholder="Short description of what this update brings"
                    className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    required
                    value={newUpdateFeatures}
                    onChange={(e) => setNewUpdateFeatures(e.target.value)}
                    placeholder="One planned feature per line (up to 10 lines)"
                    className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:outline-none resize-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[#0D0D0D] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newUpdateFree}
                        onChange={(e) => setNewUpdateFree(e.target.checked)}
                        className="w-4 h-4 accent-[#FF6B00]"
                      />
                      Announced free update
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65D00] text-white text-sm font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      Add Update Card
                    </button>
                  </div>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {updates.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl bg-white border border-[#E5E5E7] p-5 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-[#52525B] mb-1">
                          {u.category} · {u.statusLabel} ·{' '}
                          {u.isVisible ? 'Visible' : 'Hidden'}
                        </p>
                        <h3 className="font-display font-bold text-base text-[#0D0D0D]">
                          {u.title}
                        </h3>
                        <p className="text-xs text-[#52525B] mt-1 leading-relaxed">{u.summary}</p>
                      </div>
                      <div className="flex items-center gap-2 pt-3 border-t border-[#E5E5E7]">
                        <button
                          type="button"
                          onClick={() => void handleToggleUpdateVisible(u)}
                          className="px-3 py-1.5 rounded-lg border border-[#E5E5E7] text-xs font-semibold text-[#0D0D0D] hover:bg-[#F6F6F7] cursor-pointer"
                        >
                          {u.isVisible ? 'Hide' : 'Show'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUpdate(u.id)}
                          className="p-1.5 rounded-lg border border-[#E5E5E7] text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {/* SITE SETTINGS TAB */}
          {activeTab === 'settings' &&
            (!isFirebaseAuthed ? (
              requireFirebaseNotice
            ) : !canManageSettings ? (
              <div className="rounded-2xl bg-white border border-[#E5E5E7] p-8 text-sm text-[#52525B]">
                Only Admin One (Super Admin) can edit website settings.
              </div>
            ) : (
              <form
                onSubmit={handleSaveSettings}
                className="rounded-2xl bg-white border border-[#E5E5E7] p-6 space-y-5"
              >
                <div>
                  <h2 className="font-display font-bold text-lg text-[#0D0D0D]">
                    Official Website &amp; Contact Settings
                  </h2>
                  <p className="text-xs text-[#52525B] mt-0.5">
                    Configure real contact channels, store links, and announcement banner without hardcoding placeholders.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Official Contact Email
                    </label>
                    <input
                      type="email"
                      value={settingsForm.contactEmail}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, contactEmail: e.target.value }))
                      }
                      placeholder="support@yourdomain.com"
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      WhatsApp Number
                    </label>
                    <input
                      type="text"
                      value={settingsForm.whatsappNumber}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, whatsappNumber: e.target.value }))
                      }
                      placeholder="+91 ..."
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={settingsForm.companyName}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, companyName: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Support Hours
                    </label>
                    <input
                      type="text"
                      value={settingsForm.supportHours}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, supportHours: e.target.value }))
                      }
                      placeholder="Mon – Sat, 9 AM – 6 PM"
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Company Location
                    </label>
                    <input
                      type="text"
                      value={settingsForm.companyLocation}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, companyLocation: e.target.value }))
                      }
                      placeholder="City, State, Country"
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Top Announcement Banner (leave blank to hide)
                    </label>
                    <input
                      type="text"
                      maxLength={300}
                      value={settingsForm.announcementBanner}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, announcementBanner: e.target.value }))
                      }
                      placeholder="Optional notice shown above navigation bar"
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Google Play Store Status
                    </label>
                    <select
                      value={settingsForm.playStoreStatus}
                      onChange={(e) =>
                        setSettingsForm((s) => ({
                          ...s,
                          playStoreStatus: e.target.value as 'coming_soon' | 'published',
                        }))
                      }
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm bg-white focus:border-[#FF6B00] focus:outline-none"
                    >
                      <option value="coming_soon">Coming Soon</option>
                      <option value="published">Published</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Google Play Store URL (https://)
                    </label>
                    <input
                      type="url"
                      value={settingsForm.playStoreUrl}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, playStoreUrl: e.target.value }))
                      }
                      placeholder="https://play.google.com/store/apps/..."
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      Instagram URL (https://)
                    </label>
                    <input
                      type="url"
                      value={settingsForm.instagramUrl}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, instagramUrl: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      YouTube URL (https://)
                    </label>
                    <input
                      type="url"
                      value={settingsForm.youtubeUrl}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, youtubeUrl: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      LinkedIn URL (https://)
                    </label>
                    <input
                      type="url"
                      value={settingsForm.linkedinUrl}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, linkedinUrl: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0D0D0D] mb-1">
                      X / Twitter URL (https://)
                    </label>
                    <input
                      type="url"
                      value={settingsForm.xUrl}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, xUrl: e.target.value }))
                      }
                      className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65D00] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  Save Settings
                </button>
              </form>
            ))}

          {/* ADMIN ROLES TAB */}
          {activeTab === 'roles' && (
            <div className="rounded-2xl bg-white border border-[#E5E5E7] overflow-hidden">
              <div className="px-6 py-5 border-b border-[#E5E5E7]">
                <h2 className="font-display font-bold text-lg text-[#0D0D0D]">
                  Administrator Accounts &amp; RBAC
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Individual role slots configured on the server via environment secrets or first-run scrypt claim.
                </p>
              </div>
              <div className="divide-y divide-[#E5E5E7]">
                {adminSlots.map((s) => (
                  <div
                    key={s.slot}
                    className="px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-display font-bold text-base text-[#0D0D0D]">
                        {s.label}
                        <span className="ml-2 text-xs font-mono text-[#52525B]">{s.role}</span>
                      </p>
                      <p className="text-xs text-[#52525B] mt-1">
                        Permissions: {s.permissions.join(' · ')}
                      </p>
                    </div>
                    <div className="text-xs font-semibold">
                      {s.configured ? (
                        <span className="text-emerald-700">
                          Configured ({s.source === 'env' ? 'Environment Secret' : 'Claimed Hash'})
                        </span>
                      ) : (
                        <span className="text-[#FF6B00]">Pending first-run setup</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { DownloadSection } from './components/DownloadSection';
import { FeaturesSection } from './components/FeaturesSection';
import { UpcomingUpdatesSection } from './components/UpcomingUpdatesSection';
import { BenefitsSection } from './components/BenefitsSection';
import { ReviewsSection } from './components/ReviewsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { db } from './lib/firebase';
import {
  DEFAULT_UPCOMING_UPDATES,
  DEFAULT_WEBSITE_SETTINGS,
  getOrCreateDownloadSessionId,
} from './lib/defaults';
import type {
  AdminSessionUser,
  ApkRelease,
  ReviewItem,
  UpcomingUpdateItem,
  WebsiteSettings,
} from './types/portal';

function isAdminPath(): boolean {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return path === '/admin' || hash === '#admin';
}

function InfoVaultPortal() {
  const [view, setView] = useState<'public' | 'admin'>(() =>
    isAdminPath() ? 'admin' : 'public',
  );
  const [activeSection, setActiveSection] = useState('home');

  // Public portal data
  const [latestRelease, setLatestRelease] = useState<ApkRelease | null>(null);
  const [totalDownloads, setTotalDownloads] = useState(0);
  const [apkLoading, setApkLoading] = useState(true);
  const [apkError, setApkError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);

  const [approvedReviews, setApprovedReviews] = useState<ReviewItem[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);

  const [upcomingUpdates, setUpcomingUpdates] = useState<UpcomingUpdateItem[]>(
    DEFAULT_UPCOMING_UPDATES,
  );
  const [updatesLoading, setUpdatesLoading] = useState(true);

  const [settings, setSettings] = useState<WebsiteSettings>(DEFAULT_WEBSITE_SETTINGS);

  // Admin in-memory session (never stored in localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(null);

  // Sync browser back/forward navigation
  useEffect(() => {
    const handlePop = () => setView(isAdminPath() ? 'admin' : 'public');
    window.addEventListener('popstate', handlePop);
    window.addEventListener('hashchange', handlePop);
    return () => {
      window.removeEventListener('popstate', handlePop);
      window.removeEventListener('hashchange', handlePop);
    };
  }, []);

  const loadApkSummary = useCallback(async () => {
    setApkLoading(true);
    setApkError(null);
    try {
      const res = await fetch('/api/public/apk-summary');
      if (!res.ok) throw new Error('Unable to fetch APK summary');
      const data = (await res.json()) as {
        latestRelease: ApkRelease | null;
        totalDownloads: number;
      };
      setLatestRelease(data.latestRelease || null);
      setTotalDownloads(Number(data.totalDownloads) || 0);
    } catch {
      setApkError('Could not load release status from the server.');
    } finally {
      setApkLoading(false);
    }
  }, []);

  const loadPublicFirestoreData = useCallback(async () => {
    setReviewsLoading(true);
    setUpdatesLoading(true);
    setReviewsError(null);
    try {
      const [revResult, updResult, setResult] = await Promise.allSettled([
        getDocs(
          query(
            collection(db, 'reviews'),
            where('status', '==', 'approved'),
            limit(50),
          ),
        ),
        getDocs(
          query(
            collection(db, 'upcoming_updates'),
            where('isVisible', '==', true),
            limit(20),
          ),
        ),
        getDoc(doc(db, 'website_settings', 'portal')),
      ]);

      if (revResult.status === 'fulfilled') {
        const items: ReviewItem[] = revResult.value.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userName: String(data.userName || ''),
            rating: Number(data.rating || 5),
            comment: String(data.comment || ''),
            profileImageUrl: data.profileImageUrl ? String(data.profileImageUrl) : undefined,
            status: 'approved',
            displayDate: String(data.displayDate || ''),
            createdAt: data.createdAt?.toDate?.()?.toISOString?.() || '',
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() || '',
          };
        });
        items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setApprovedReviews(items);
      } else {
        setApprovedReviews([]);
      }

      if (updResult.status === 'fulfilled' && updResult.value.docs.length > 0) {
        const items: UpcomingUpdateItem[] = updResult.value.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            category: String(data.category || ''),
            summary: String(data.summary || ''),
            features: Array.isArray(data.features) ? data.features.map(String) : [],
            statusLabel: (data.statusLabel || 'Planned') as
              | 'Planned'
              | 'In Development'
              | 'Coming Soon',
            isFreeUpdate: Boolean(data.isFreeUpdate),
            sortOrder: Number(data.sortOrder || 0),
            isVisible: true,
          };
        });
        items.sort((a, b) => a.sortOrder - b.sortOrder);
        setUpcomingUpdates(items);
      } else {
        setUpcomingUpdates(DEFAULT_UPCOMING_UPDATES);
      }

      if (setResult.status === 'fulfilled' && setResult.value.exists()) {
        const s = setResult.value.data();
        setSettings({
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
    } catch {
      setReviewsError('Reviews are temporarily unavailable.');
    } finally {
      setReviewsLoading(false);
      setUpdatesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApkSummary();
    void loadPublicFirestoreData();
  }, [loadApkSummary, loadPublicFirestoreData]);

  // Subtle active section highlight while scrolling
  useEffect(() => {
    if (view !== 'public') return;
    const ids = ['home', 'download', 'features', 'updates', 'benefits', 'reviews', 'contact'];
    const handleScroll = () => {
      const y = window.scrollY + 140;
      for (let i = ids.length - 1; i >= 0; i--) {
        const el = document.getElementById(ids[i]);
        if (el && el.offsetTop <= y) {
          setActiveSection(ids[i]);
          break;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [view]);

  const refreshAllPublicData = useCallback(async () => {
    await Promise.all([loadApkSummary(), loadPublicFirestoreData()]);
  }, [loadApkSummary, loadPublicFirestoreData]);

  const averageRating = useMemo(() => {
    if (approvedReviews.length === 0) return null;
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / approvedReviews.length;
  }, [approvedReviews]);

  const jumpToSection = (sectionId: string) => {
    setView('public');
    window.history.pushState({}, '', `/#${sectionId}`);
    setTimeout(() => {
      const target = document.getElementById(sectionId);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  const openAdmin = () => {
    setView('admin');
    window.history.pushState({}, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const backToSite = () => {
    setView('public');
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'auto' });
    void refreshAllPublicData();
  };

  const handleStartDownload = async (release: ApkRelease) => {
    setDownloading(true);
    setDownloadFeedback(null);
    try {
      const sid = getOrCreateDownloadSessionId();
      const url = `/api/apks/download/${encodeURIComponent(release.id)}?sid=${encodeURIComponent(sid)}`;
      const res = await fetch(url, {
        headers: { 'X-Download-Session': sid },
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setDownloadFeedback(errData.error || 'APK package is currently unavailable.');
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `InfoVault-v${release.version}.apk`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

      setDownloadFeedback(
        `Downloading InfoVault v${release.version} (${release.fileSizeLabel}). SHA-256 verified.`,
      );
      await loadApkSummary();
    } catch {
      setDownloadFeedback('Download interrupted. Please check your connection and try again.');
    } finally {
      setDownloading(false);
    }
  };

  if (view === 'admin') {
    if (!adminToken || !adminUser) {
      return (
        <AdminLogin
          onBackToSite={backToSite}
          onAuthenticated={(token, user) => {
            setAdminToken(token);
            setAdminUser(user);
          }}
        />
      );
    }

    return (
      <AdminDashboard
        token={adminToken}
        admin={adminUser}
        onLogout={() => {
          setAdminToken(null);
          setAdminUser(null);
        }}
        onBackToSite={backToSite}
        onPublicDataChanged={refreshAllPublicData}
      />
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-white">
      <Navbar
        activeSection={activeSection}
        onNavigateHome={() => jumpToSection('home')}
        onJumpToSection={jumpToSection}
        announcementBanner={settings.announcementBanner}
      />

      <main className="flex-1 w-full min-w-0">
        <HeroSection
          latestRelease={latestRelease}
          onDownloadClick={() => jumpToSection('download')}
          onExploreFeatures={() => jumpToSection('features')}
        />

        <DownloadSection
          latestRelease={latestRelease}
          totalDownloads={totalDownloads}
          approvedReviewCount={approvedReviews.length}
          averageRating={averageRating}
          loading={apkLoading}
          error={apkError}
          settings={settings}
          onStartDownload={handleStartDownload}
          downloading={downloading}
          downloadFeedback={downloadFeedback}
        />

        <FeaturesSection />

        <UpcomingUpdatesSection updates={upcomingUpdates} loading={updatesLoading} />

        <BenefitsSection />

        <ReviewsSection
          approvedReviews={approvedReviews}
          loading={reviewsLoading}
          error={reviewsError}
        />

        <ContactSection settings={settings} />
      </main>

      <Footer onJumpToSection={jumpToSection} onOpenAdmin={openAdmin} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <InfoVaultPortal />
    </ErrorBoundary>
  );
}

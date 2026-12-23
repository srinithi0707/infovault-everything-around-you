import { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Download,
  Lock,
  ShieldCheck,
  Smartphone,
  Star,
} from 'lucide-react';
import { BRAND_LOGO_URL, formatIsoDate } from '../lib/defaults';
import type { ApkRelease, WebsiteSettings } from '../types/portal';

interface DownloadSectionProps {
  latestRelease: ApkRelease | null;
  totalDownloads: number;
  approvedReviewCount: number;
  averageRating: number | null;
  loading: boolean;
  error: string | null;
  settings: WebsiteSettings;
  onStartDownload: (release: ApkRelease) => Promise<void>;
  downloading: boolean;
  downloadFeedback: string | null;
}

export function DownloadSection({
  latestRelease,
  totalDownloads,
  approvedReviewCount,
  averageRating,
  loading,
  error,
  settings,
  onStartDownload,
  downloading,
  downloadFeedback,
}: DownloadSectionProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  const playStoreLive =
    settings.playStoreStatus === 'published' && Boolean(settings.playStoreUrl.trim());

  const handleCopySha = async () => {
    if (!latestRelease?.sha256) return;
    try {
      await navigator.clipboard.writeText(latestRelease.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <section id="download" className="bg-[#F6F6F7] py-12 sm:py-16 lg:py-24 border-b border-[#E5E5E7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8 sm:mb-10">
          <p className="text-sm font-semibold text-[#FF6B00] mb-2">Official Release Portal</p>
          <h2 className="font-display font-bold text-[clamp(1.625rem,3.5vw,2.25rem)] leading-[1.15] tracking-tight text-[#0D0D0D]">
            Download InfoVault for Android
          </h2>
          <p className="text-sm sm:text-base text-[#52525B] mt-3 leading-relaxed">
            Get the latest administrator-published InfoVault Android APK directly from the official portal. Every release includes automatic size and integrity verification.
          </p>
        </div>

        {loading ? (
          <div className="bg-white border border-[#E5E5E7] rounded-2xl p-5 sm:p-8 animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-[#E5E5E7]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-6 w-40 bg-[#E5E5E7] rounded" />
                    <div className="h-4 w-72 bg-[#E5E5E7] rounded" />
                  </div>
                </div>
                <div className="h-20 bg-[#F6F6F7] rounded-xl" />
              </div>
              <div className="lg:col-span-5 space-y-4">
                <div className="h-28 bg-[#F6F6F7] rounded-xl" />
              </div>
            </div>
            <div className="h-14 bg-[#E5E5E7] rounded-xl mt-8" />
          </div>
        ) : (
          <div className="bg-white border border-[#E5E5E7] rounded-2xl p-5 sm:p-8 lg:p-10">
            {error && (
              <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700" role="alert">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-8 border-b border-[#E5E5E7]">
              {/* Left side: App Identity & Specs */}
              <div className="lg:col-span-7 min-w-0">
                <div className="flex items-start gap-4 sm:gap-5 mb-6">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border border-[#E5E5E7] overflow-hidden shrink-0 p-1.5">
                    <img
                      src={BRAND_LOGO_URL}
                      alt="InfoVault official application icon"
                      width={80}
                      height={80}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-[#0D0D0D]">
                      InfoVault
                    </h3>
                    <p className="text-sm text-[#52525B] mt-1 leading-relaxed max-w-md">
                      Everything Around You — local businesses, professional portfolios, emergency contacts, transport, and essential civic information in one Android app.
                    </p>
                    <p className="text-xs text-[#52525B] mt-2">
                      Android Application
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      Direct Official APK
                    </p>
                  </div>
                </div>

                {/* Spec Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 pt-6 border-t border-[#E5E5E7]">
                  <div className="min-w-0">
                    <p className="text-xs text-[#52525B] mb-1">Version</p>
                    <p className="font-mono font-semibold text-sm text-[#0D0D0D] tabular-nums break-words">
                      {latestRelease ? `v${latestRelease.version}` : 'Pending'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#52525B] mb-1">Last Updated</p>
                    <p className="font-medium text-sm text-[#0D0D0D] tabular-nums break-words">
                      {latestRelease ? formatIsoDate(latestRelease.releaseDate) : 'Not released'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#52525B] mb-1">File Size</p>
                    <p className="font-mono font-semibold text-sm text-[#0D0D0D] tabular-nums break-words">
                      {latestRelease ? latestRelease.fileSizeLabel : '—'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-[#52525B] mb-1">Compatibility</p>
                    <p className="font-medium text-sm text-[#0D0D0D] break-words">
                      {latestRelease ? latestRelease.minAndroidVersion : 'Android 8.0+'}
                    </p>
                  </div>
                </div>

                {latestRelease?.releaseNotes && (
                  <div className="mt-6 pt-5 border-t border-[#E5E5E7]">
                    <p className="text-xs font-semibold text-[#0D0D0D] mb-1.5">Release Notes</p>
                    <p className="text-sm text-[#52525B] leading-relaxed whitespace-pre-line break-words">
                      {latestRelease.releaseNotes}
                    </p>
                  </div>
                )}
              </div>

              {/* Right side: Play Store Status + Verified Real Stats */}
              <div className="lg:col-span-5 min-w-0 flex flex-col justify-between gap-6 pt-6 border-t border-[#E5E5E7] lg:pt-0 lg:border-t-0 lg:border-l lg:border-[#E5E5E7] lg:pl-10">
                {/* Google Play Store Block */}
                <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#E5E5E7]">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#0B0B0C] flex items-center justify-center shrink-0">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-6 h-6"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M3.6 2.3C3.2 2.7 3 3.3 3 4.1v15.8c0 .8.2 1.4.6 1.8l.1.1 8.8-8.8v-.2L3.7 2.2l-.1.1z"
                        />
                        <path
                          fill="#34A853"
                          d="M15.4 15.9l-2.9-2.9v-.2l2.9-2.9.1.1 3.5 2c1 .6 1 1.5 0 2.1l-3.6 1.8z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M15.5 15.8L12.5 12.8 3.6 21.7c.3.3.9.4 1.5 0l10.4-5.9z"
                        />
                        <path
                          fill="#EA4335"
                          d="M15.5 8.2L5.1 2.3C4.5 1.9 3.9 2 3.6 2.3l8.9 8.9 3-3z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs text-[#52525B]">Google Play Store</p>
                      <p className="font-display font-bold text-base text-[#0D0D0D]">
                        {playStoreLive ? 'Available Now' : 'Coming Soon'}
                      </p>
                      <p className="text-xs text-[#52525B] mt-0.5">
                        {playStoreLive
                          ? 'Published on Google Play'
                          : 'Direct APK release until store approval'}
                      </p>
                    </div>
                  </div>
                  {playStoreLive && (
                    <a
                      href={settings.playStoreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#FF6B00] hover:underline whitespace-nowrap shrink-0 mt-1"
                    >
                      Open Store
                    </a>
                  )}
                </div>

                {/* Real User Rating & Download Counters */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-xs text-[#52525B] mb-1">User Rating</p>
                    {averageRating !== null && approvedReviewCount > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-extrabold text-2xl text-[#0D0D0D] tabular-nums">
                          {averageRating.toFixed(1)}
                        </span>
                        <Star className="w-5 h-5 fill-[#FF6B00] text-[#FF6B00]" />
                      </div>
                    ) : (
                      <p className="font-display font-semibold text-base text-[#0D0D0D]">
                        No ratings yet
                      </p>
                    )}
                    <p className="text-xs text-[#52525B] mt-1 tabular-nums">
                      {approvedReviewCount} approved {approvedReviewCount === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#52525B] mb-1">Total Downloads</p>
                    <p className="font-display font-extrabold text-2xl text-[#0D0D0D] tabular-nums">
                      {totalDownloads.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#52525B] mt-1">
                      Session-verified APK counts
                    </p>
                  </div>
                </div>

                {/* Package Checksum */}
                <div className="pt-5 border-t border-[#E5E5E7] min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#52525B] inline-flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      {latestRelease ? 'SHA-256 Package Integrity' : 'Official Release Status'}
                    </span>
                    {latestRelease?.sha256 && (
                      <button
                        type="button"
                        onClick={handleCopySha}
                        className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#FF6B00] hover:bg-[#FFF3E8] hover:text-[#E65D00] cursor-pointer shrink-0 transition-colors"
                      >
                        {copiedHash ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy Hash
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="font-mono text-xs text-[#52525B] mt-1 truncate">
                    {latestRelease?.sha256
                      ? latestRelease.sha256
                      : 'Awaiting first official APK upload by InfoVault admin.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="pt-6 sm:pt-8 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
                {latestRelease && latestRelease.hasBinary !== false ? (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => void onStartDownload(latestRelease)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 sm:px-8 min-h-[48px] py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65D00] disabled:opacity-60 text-white text-sm sm:text-base font-bold transition-colors cursor-pointer text-center"
                  >
                    <Download className="w-5 h-5 shrink-0" />
                    <span className="break-words">
                      {downloading
                        ? 'Preparing Download...'
                        : `Download for Android (v${latestRelease.version})`}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 sm:px-8 min-h-[48px] py-3.5 rounded-xl bg-[#0D0D0D]/10 text-[#52525B] text-sm sm:text-base font-semibold cursor-not-allowed text-center"
                  >
                    <Clock className="w-5 h-5 shrink-0" />
                    <span>No Official APK Published Yet</span>
                  </button>
                )}

                <div className="text-xs text-[#52525B] leading-relaxed min-w-0">
                  {latestRelease ? (
                    <>
                      <p className="font-semibold text-[#0D0D0D] tabular-nums break-words">
                        Latest version v{latestRelease.version} · {latestRelease.fileSizeLabel}
                      </p>
                      <p>Released {formatIsoDate(latestRelease.releaseDate)}</p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-[#0D0D0D]">Administrator Upload Required</p>
                      <p>Only verified APK files uploaded by authorized admins appear here.</p>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs text-[#52525B] max-w-sm">
                <ShieldCheck className="w-4 h-4 text-[#0D0D0D] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Official direct download verified with package header validation and SHA-256 checksum. Enable <span className="font-medium text-[#0D0D0D]">Install from this source</span> on Android if prompted.
                </p>
              </div>
            </div>

            {downloadFeedback && (
              <div className="mt-5 rounded-xl bg-[#FFF3E8] border border-[#FF6B00]/25 px-4 py-3 text-sm text-[#0D0D0D] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span>{downloadFeedback}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

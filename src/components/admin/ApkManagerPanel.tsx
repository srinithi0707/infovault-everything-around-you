import { FormEvent, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileArchive,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatIsoDate } from '../../lib/defaults';
import type { ApkRelease } from '../../types/portal';

interface ApkManagerPanelProps {
  token: string;
  releases: ApkRelease[];
  canManage: boolean;
  onRefresh: () => Promise<void>;
  onPublicReleaseChanged: () => Promise<void>;
}

export function ApkManagerPanel({
  token,
  releases,
  canManage,
  onRefresh,
  onPublicReleaseChanged,
}: ApkManagerPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [version, setVersion] = useState('');
  const [minAndroidVersion, setMinAndroidVersion] = useState('Android 8.0+');
  const [releaseDate, setReleaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [releaseNotes, setReleaseNotes] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [playStoreStatus, setPlayStoreStatus] = useState<'coming_soon' | 'published'>('coming_soon');
  const [replaceTarget, setReplaceTarget] = useState<ApkRelease | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const resetForm = () => {
    setSelectedFile(null);
    if (fileRef.current) fileRef.current.value = '';
    setVersion('');
    setReleaseNotes('');
    setMinAndroidVersion('Android 8.0+');
    setReleaseDate(new Date().toISOString().slice(0, 10));
    setIsPublished(true);
    setPlayStoreStatus('coming_soon');
    setReplaceTarget(null);
  };

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!selectedFile) {
      setError('Please select a valid Android .apk file.');
      return;
    }
    if (!selectedFile.name.toLowerCase().endsWith('.apk')) {
      setError('Only .apk files are permitted.');
      return;
    }
    if (!version.trim()) {
      setError('Enter the application version number (for example: 1.0.0).');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('apkFile', selectedFile);
      formData.append('version', version.trim());
      formData.append('releaseNotes', releaseNotes.trim());
      formData.append('minAndroidVersion', minAndroidVersion.trim() || 'Android 8.0+');
      formData.append('releaseDate', releaseDate);
      formData.append('isPublished', String(isPublished));
      formData.append('playStoreStatus', playStoreStatus);
      if (replaceTarget) {
        formData.append('replaceReleaseId', replaceTarget.id);
      }

      const res = await fetch('/api/admin/apks/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = (await res.json()) as { release?: ApkRelease; error?: string };
      if (!res.ok || !data.release) {
        setError(data.error || 'APK upload failed.');
        return;
      }

      setSuccess(
        replaceTarget
          ? `Replaced APK binary for InfoVault v${data.release.version} (${data.release.fileSizeLabel}).`
          : `Uploaded InfoVault v${data.release.version} (${data.release.fileSizeLabel}). Public download portal updated.`,
      );
      resetForm();
      await onRefresh();
      await onPublicReleaseChanged();
    } catch {
      setError('Network error during APK upload.');
    } finally {
      setUploading(false);
    }
  };

  const handlePatch = async (
    releaseId: string,
    payload: { isPublished?: boolean; makeLatest?: boolean },
  ) => {
    setBusyId(releaseId);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/apks/${releaseId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not update release.');
        return;
      }
      await onRefresh();
      await onPublicReleaseChanged();
    } catch {
      setError('Failed to update release status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rel: ApkRelease) => {
    setBusyId(rel.id);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/apks/${rel.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Failed to delete release.');
        return;
      }
      setSuccess(`Deleted InfoVault v${rel.version}.`);
      await onRefresh();
      await onPublicReleaseChanged();
    } catch {
      setError('Failed to delete release.');
    } finally {
      setBusyId(null);
    }
  };

  const startReplace = (rel: ApkRelease) => {
    setReplaceTarget(rel);
    setVersion(rel.version);
    setReleaseNotes(rel.releaseNotes);
    setMinAndroidVersion(rel.minAndroidVersion);
    setReleaseDate(rel.releaseDate.slice(0, 10));
    setIsPublished(rel.isPublished);
    setPlayStoreStatus(rel.playStoreStatus);
    setError(null);
    setSuccess(null);
  };

  return (
    <div className="space-y-8">
      {/* Upload / Replace Form */}
      {canManage ? (
        <div className="rounded-2xl bg-white border border-[#E5E5E7] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display font-bold text-lg text-[#0D0D0D]">
                {replaceTarget
                  ? `Replace APK for v${replaceTarget.version}`
                  : 'Upload New Android APK Release'}
              </h2>
              <p className="text-xs text-[#52525B] mt-0.5">
                File size, ZIP/APK magic bytes, and SHA-256 checksum are verified automatically on the server.
              </p>
            </div>
            {replaceTarget && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[#52525B] hover:text-[#0D0D0D] underline cursor-pointer"
              >
                Cancel Replace
              </button>
            )}
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0D0D0D] mb-1.5">
                  Version Number *
                </label>
                <input
                  type="text"
                  required
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="1.0.0"
                  className="w-full rounded-xl border border-[#E5E5E7] px-3 py-2 text-sm font-mono focus:border-[#FF6B00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0D0D0D] mb-1.5">
                  Minimum Android *
                </label>
                <input
                  type="text"
                  required
                  value={minAndroidVersion}
                  onChange={(e) => setMinAndroidVersion(e.target.value)}
                  placeholder="Android 8.0+"
                  className="w-full rounded-xl border border-[#E5E5E7] px-3 py-2 text-sm focus:border-[#FF6B00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0D0D0D] mb-1.5">
                  Release Date *
                </label>
                <input
                  type="date"
                  required
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E5E7] px-3 py-2 text-sm tabular-nums focus:border-[#FF6B00] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0D0D0D] mb-1.5">
                  Play Store Status
                </label>
                <select
                  value={playStoreStatus}
                  onChange={(e) =>
                    setPlayStoreStatus(e.target.value as 'coming_soon' | 'published')
                  }
                  className="w-full rounded-xl border border-[#E5E5E7] px-3 py-2 text-sm bg-white focus:border-[#FF6B00] focus:outline-none"
                >
                  <option value="coming_soon">Coming Soon</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D0D0D] mb-1.5">
                Android Package (.apk) *
              </label>
              <label className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#D4D4D8] hover:border-[#FF6B00] bg-[#F6F6F7] px-5 py-4 cursor-pointer transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <FileArchive className="w-5 h-5 text-[#FF6B00] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0D0D0D] truncate">
                      {selectedFile ? selectedFile.name : 'Choose an .apk file from your device'}
                    </p>
                    <p className="text-xs text-[#52525B] tabular-nums">
                      {selectedFile
                        ? `Detected size: ${formatBytes(selectedFile.size)}`
                        : 'Only valid Android .apk ZIP archives accepted'}
                    </p>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-lg bg-[#0D0D0D] text-white text-xs font-semibold whitespace-nowrap shrink-0">
                  Browse APK
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".apk,application/vnd.android.package-archive"
                  className="hidden"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0D0D0D] mb-1.5">
                Release Notes
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={releaseNotes}
                onChange={(e) => setReleaseNotes(e.target.value)}
                placeholder="Describe what changed in this release..."
                className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2.5 text-sm focus:border-[#FF6B00] focus:outline-none resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <label className="inline-flex items-center gap-2 text-sm text-[#0D0D0D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 accent-[#FF6B00]"
                />
                Publish immediately as the active public download
              </label>

              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65D00] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                {uploading
                  ? 'Uploading & Verifying...'
                  : replaceTarget
                    ? 'Replace APK Binary'
                    : isPublished
                      ? 'Upload & Publish APK'
                      : 'Upload as Draft'}
              </button>
            </div>

            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {error}
              </p>
            )}
            {success && (
              <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {success}
              </p>
            )}
          </form>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#FFF3E8] border border-[#FF6B00]/30 p-5 text-sm text-[#0D0D0D]">
          Your administrator role has read-only access to APK releases. Contact Admin One or Admin Two to upload or replace APK builds.
        </div>
      )}

      {/* Release History Table */}
      <div className="rounded-2xl bg-white border border-[#E5E5E7] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E5E7] flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-[#0D0D0D]">
              Release Version History
            </h3>
            <p className="text-xs text-[#52525B] tabular-nums">
              {releases.length} total {releases.length === 1 ? 'release' : 'releases'} stored securely
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B] hover:text-[#0D0D0D] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
        </div>

        {releases.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#52525B]">
            No APK releases uploaded yet. Upload your first official InfoVault Android APK above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F6F6F7] text-xs font-semibold text-[#52525B] border-b border-[#E5E5E7]">
                <tr>
                  <th className="px-5 py-3">Version</th>
                  <th className="px-5 py-3">Size</th>
                  <th className="px-5 py-3">Release Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Downloads</th>
                  {canManage && <th className="px-5 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E7]">
                {releases.map((rel) => (
                  <tr key={rel.id} className="hover:bg-[#FAFAFB]">
                    <td className="px-5 py-3.5">
                      <p className="font-mono font-semibold text-[#0D0D0D]">
                        v{rel.version}
                        {rel.isLatest && (
                          <span className="ml-2 font-body text-xs font-semibold text-[#FF6B00]">
                            · Latest
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#52525B] font-mono truncate max-w-[200px]">
                        {rel.sha256?.slice(0, 16)}…
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#0D0D0D] tabular-nums whitespace-nowrap">
                      {rel.fileSizeLabel}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#52525B] tabular-nums whitespace-nowrap">
                      {formatIsoDate(rel.releaseDate)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          rel.isPublished ? 'text-emerald-700' : 'text-[#71717A]'
                        }
                      >
                        {rel.isPublished ? 'Published' : 'Unpublished'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-[#0D0D0D] tabular-nums">
                      {rel.downloadCount.toLocaleString()}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === rel.id}
                            onClick={() => startReplace(rel)}
                            className="px-2.5 py-1 rounded-lg border border-[#E5E5E7] text-xs font-medium text-[#0D0D0D] hover:bg-[#F6F6F7] cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            disabled={busyId === rel.id}
                            onClick={() =>
                              void handlePatch(rel.id, { isPublished: !rel.isPublished })
                            }
                            title={rel.isPublished ? 'Unpublish' : 'Publish'}
                            className="p-1.5 rounded-lg border border-[#E5E5E7] text-[#52525B] hover:text-[#0D0D0D] hover:bg-[#F6F6F7] cursor-pointer"
                          >
                            {rel.isPublished ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {rel.isPublished && !rel.isLatest && (
                            <button
                              type="button"
                              disabled={busyId === rel.id}
                              onClick={() =>
                                void handlePatch(rel.id, { makeLatest: true })
                              }
                              title="Set as Latest"
                              className="p-1.5 rounded-lg border border-[#E5E5E7] text-[#FF6B00] hover:bg-[#FFF3E8] cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === rel.id}
                            onClick={() => void handleDelete(rel)}
                            title="Delete Release"
                            className="p-1.5 rounded-lg border border-[#E5E5E7] text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

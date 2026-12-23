import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

// Initialize Firebase Admin solely for stateless verifyIdToken (zero IAM required)
if (getApps().length === 0) {
  initializeApp({
    projectId: process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  });
}
const adminAuth = getAuth();

const BOOTSTRAP_ADMIN_EMAIL = 'karunyadevaranjani143@gmail.com';
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Storage directories (strictly resolved & confined)
const ROOT_DIR = process.cwd();
const APK_STORAGE_DIR = path.resolve(process.env.APK_STORAGE_DIR || path.join(ROOT_DIR, 'uploads', 'apks'));
const DATA_DIR = path.resolve(path.join(ROOT_DIR, 'data'));
const META_FILE = path.join(DATA_DIR, 'apk-portal.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
const MAX_APK_BYTES = Math.max(10, Math.min(500, Number(process.env.APK_MAX_SIZE_MB) || 150)) * 1024 * 1024;

fs.mkdirSync(APK_STORAGE_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

// Types
type AdminRole = 'super_admin' | 'release_manager' | 'moderator';
type AdminSlot = 'admin_one' | 'admin_two' | 'admin_three';

interface AdminSession {
  token: string;
  slot: AdminSlot | 'google_admin';
  label: string;
  email: string;
  role: AdminRole;
  authMethod: 'credentials' | 'firebase';
  expiresAt: number;
}

interface StoredAdminHash {
  slot: AdminSlot;
  email: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

interface ApkReleaseRecord {
  id: string;
  version: string;
  releaseNotes: string;
  storedFileName: string;
  originalFileName: string;
  fileSizeBytes: number;
  fileSizeLabel: string;
  minAndroidVersion: string;
  releaseDate: string;
  sha256: string;
  isPublished: boolean;
  isLatest: boolean;
  playStoreStatus: 'coming_soon' | 'published';
  downloadCount: number;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
}

interface DownloadEventRecord {
  id: string;
  releaseId: string;
  version: string;
  sessionKey: string;
  platform: string;
  downloadedAt: string;
}

interface PortalMetaStore {
  releases: ApkReleaseRecord[];
  downloads: DownloadEventRecord[];
  activityLog: { id: string; actor: string; action: string; timestamp: string }[];
}

const ADMIN_SLOTS: Record<AdminSlot, { label: string; role: AdminRole; envEmailKey: string; envPasswordKey: string; permissions: string[] }> = {
  admin_one: {
    label: 'Admin One',
    role: 'super_admin',
    envEmailKey: 'ADMIN_ONE_EMAIL',
    envPasswordKey: 'ADMIN_ONE_PASSWORD',
    permissions: ['apk_manage', 'reviews_moderate', 'messages_manage', 'updates_manage', 'settings_manage', 'stats_view'],
  },
  admin_two: {
    label: 'Admin Two',
    role: 'release_manager',
    envEmailKey: 'ADMIN_TWO_EMAIL',
    envPasswordKey: 'ADMIN_TWO_PASSWORD',
    permissions: ['apk_manage', 'updates_manage', 'stats_view'],
  },
  admin_three: {
    label: 'Admin Three',
    role: 'moderator',
    envEmailKey: 'ADMIN_THREE_EMAIL',
    envPasswordKey: 'ADMIN_THREE_PASSWORD',
    permissions: ['reviews_moderate', 'messages_manage', 'stats_view'],
  },
};

// In-memory session store (bearer token held only in client JS memory)
const sessions = new Map<string, AdminSession>();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

// In-memory download deduplication cache: `${releaseId}:${sessionHash}` -> expiresAt
const downloadDedupe = new Map<string, number>();
const DEDUPE_TTL_MS = 24 * 60 * 60 * 1000;

// Safe JSON read/write helpers
function readMetaStore(): PortalMetaStore {
  try {
    if (!fs.existsSync(META_FILE)) {
      return { releases: [], downloads: [], activityLog: [] };
    }
    const raw = fs.readFileSync(META_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PortalMetaStore>;
    return {
      releases: Array.isArray(parsed.releases) ? parsed.releases : [],
      downloads: Array.isArray(parsed.downloads) ? parsed.downloads : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
    };
  } catch {
    return { releases: [], downloads: [], activityLog: [] };
  }
}

function writeMetaStore(store: PortalMetaStore): void {
  const tmpFile = `${META_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, META_FILE);
}

function recordActivity(store: PortalMetaStore, actor: string, action: string): void {
  store.activityLog.unshift({
    id: crypto.randomBytes(6).toString('hex'),
    actor: actor.slice(0, 80),
    action: action.slice(0, 200),
    timestamp: new Date().toISOString(),
  });
  store.activityLog = store.activityLog.slice(0, 40);
}

function readClaimedAdmins(): Record<string, StoredAdminHash> {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return {};
    return JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as Record<string, StoredAdminHash>;
  } catch {
    return {};
  }
}

function writeClaimedAdmins(data: Record<string, StoredAdminHash>): void {
  const tmpFile = `${ADMIN_AUTH_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, ADMIN_AUTH_FILE);
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function timingSafeMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function resolveSafeApkPath(fileName: string): string | null {
  const sanitized = path.basename(fileName);
  if (!sanitized || sanitized !== fileName || !sanitized.endsWith('.apk')) return null;
  const resolved = path.resolve(APK_STORAGE_DIR, sanitized);
  if (!resolved.startsWith(APK_STORAGE_DIR + path.sep)) return null;
  return resolved;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function computeSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function verifyApkMagicBytes(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, buffer, 0, 4, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;
    // Valid APK files are ZIP archives starting with PK\x03\x04
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  } catch {
    return false;
  }
}

function isSlotConfiguredViaEnv(slot: AdminSlot): boolean {
  const cfg = ADMIN_SLOTS[slot];
  return Boolean(process.env[cfg.envPasswordKey]?.trim());
}

function getSlotStatus(slot: AdminSlot) {
  const claimed = readClaimedAdmins();
  const envConfigured = isSlotConfiguredViaEnv(slot);
  const claimedRecord = claimed[slot];
  return {
    slot,
    label: ADMIN_SLOTS[slot].label,
    role: ADMIN_SLOTS[slot].role,
    permissions: ADMIN_SLOTS[slot].permissions,
    configured: envConfigured || Boolean(claimedRecord),
    source: envConfigured ? 'env' : claimedRecord ? 'claimed' : 'unset',
    emailHint: envConfigured
      ? (process.env[ADMIN_SLOTS[slot].envEmailKey] ? 'Configured via environment' : 'Optional')
      : claimedRecord?.email || '',
  };
}

// Express setup
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '200kb' }));

// Security headers (no X-Frame-Options so AI Studio preview iframe works seamlessly)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Rate limiters
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: { error: 'Too many authentication attempts. Please try again in 15 minutes.' },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
const downloadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});

app.use('/api', apiLimiter);

// Multer config for secure APK uploads
const apkStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, APK_STORAGE_DIR),
  filename: (_req, _file, cb) => {
    const safeName = `infovault-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.apk`;
    cb(null, safeName);
  },
});

const uploadApk = multer({
  storage: apkStorage,
  limits: { fileSize: MAX_APK_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.apk') {
      cb(new Error('Only Android package (.apk) files are accepted.'));
      return;
    }
    cb(null, true);
  },
});

// Authentication & RBAC middleware
interface AuthedRequest extends Request {
  adminSession?: AdminSession;
}

async function resolveAdminSession(req: Request): Promise<AdminSession | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;

  // 1. Check custom credential session
  const existing = sessions.get(token);
  if (existing) {
    if (existing.expiresAt > Date.now()) {
      return existing;
    }
    sessions.delete(token);
    return null;
  }

  // 2. Check Firebase ID token (stateless verifyIdToken)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (decoded.email_verified === true && decoded.email === BOOTSTRAP_ADMIN_EMAIL) {
      return {
        token,
        slot: 'google_admin',
        label: 'Admin One',
        email: decoded.email,
        role: 'super_admin',
        authMethod: 'firebase',
        expiresAt: (decoded.exp || 0) * 1000,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function requireAdmin(allowedRoles?: AdminRole[]) {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const session = await resolveAdminSession(req);
    if (!session) {
      res.status(401).json({ error: 'Authentication required. Please sign in as an authorized administrator.' });
      return;
    }
    if (allowedRoles && !allowedRoles.includes(session.role)) {
      res.status(403).json({ error: `Permission denied for role ${session.label}.` });
      return;
    }
    req.adminSession = session;
    next();
  };
}

// Validation schemas
const releaseMetadataSchema = z.object({
  version: z.string().trim().min(1).max(40).regex(/^[a-zA-Z0-9._-]+$/, 'Version may only contain letters, numbers, dots, underscores, and hyphens.'),
  releaseNotes: z.string().trim().max(2000).default(''),
  minAndroidVersion: z.string().trim().min(1).max(40).default('Android 8.0+'),
  releaseDate: z.string().trim().min(1).max(40),
  isPublished: z.union([z.boolean(), z.string()]).transform((v) => v === true || v === 'true'),
  playStoreStatus: z.enum(['coming_soon', 'published']).default('coming_soon'),
});

const loginSchema = z.object({
  slot: z.enum(['admin_one', 'admin_two', 'admin_three']),
  email: z.string().trim().email().max(160).optional().or(z.literal('')),
  password: z.string().min(6).max(160),
});

const setupSchema = z.object({
  slot: z.enum(['admin_one', 'admin_two', 'admin_three']),
  email: z.string().trim().email().max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(160),
});

function sanitizePublicRelease(rel: ApkReleaseRecord) {
  return {
    id: rel.id,
    version: rel.version,
    releaseNotes: rel.releaseNotes,
    originalFileName: rel.originalFileName,
    fileSizeBytes: rel.fileSizeBytes,
    fileSizeLabel: rel.fileSizeLabel,
    minAndroidVersion: rel.minAndroidVersion,
    releaseDate: rel.releaseDate,
    sha256: rel.sha256,
    isPublished: rel.isPublished,
    isLatest: rel.isLatest,
    playStoreStatus: rel.playStoreStatus,
    downloadCount: rel.downloadCount,
    createdAt: rel.createdAt,
    updatedAt: rel.updatedAt,
    hasBinary: Boolean(resolveSafeApkPath(rel.storedFileName) && fs.existsSync(resolveSafeApkPath(rel.storedFileName)!)),
  };
}

// ==========================================
// PUBLIC ENDPOINTS
// ==========================================

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'infovault-portal' });
});

app.get('/api/public/apk-summary', (_req: Request, res: Response) => {
  const store = readMetaStore();
  const published = store.releases.filter((r) => {
    const safePath = resolveSafeApkPath(r.storedFileName);
    return r.isPublished && safePath && fs.existsSync(safePath);
  });
  const latest = published.find((r) => r.isLatest) || published[0] || null;
  const totalDownloads = store.releases.reduce((sum, r) => sum + (Number(r.downloadCount) || 0), 0);
  res.json({
    latestRelease: latest ? sanitizePublicRelease(latest) : null,
    totalDownloads,
    publishedCount: published.length,
  });
});

app.get('/api/apks/download/:releaseId', downloadLimiter, (req: Request, res: Response) => {
  const releaseId = String(req.params.releaseId || '');
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(releaseId)) {
    res.status(400).json({ error: 'Invalid release identifier.' });
    return;
  }

  const store = readMetaStore();
  const release = releaseId === 'latest'
    ? store.releases.find((r) => r.isPublished && r.isLatest) || store.releases.find((r) => r.isPublished)
    : store.releases.find((r) => r.id === releaseId && r.isPublished);

  if (!release) {
    res.status(404).json({ error: 'No published APK release is currently available.' });
    return;
  }

  const filePath = resolveSafeApkPath(release.storedFileName);
  if (!filePath || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'The APK package file could not be found on the server.' });
    return;
  }

  // Session-deduplicated download count
  const clientSessionRaw = String(req.headers['x-download-session'] || req.query.sid || '').trim();
  const fallbackFingerprint = `${req.ip || 'unknown'}|${req.headers['user-agent'] || 'ua'}`;
  const sessionKey = crypto
    .createHash('sha256')
    .update(clientSessionRaw.length >= 8 ? clientSessionRaw : fallbackFingerprint)
    .digest('hex')
    .slice(0, 32);

  const dedupeKey = `${release.id}:${sessionKey}`;
  const now = Date.now();
  const prevExpiry = downloadDedupe.get(dedupeKey);

  // Clean up expired keys occasionally
  if (downloadDedupe.size > 5000) {
    for (const [k, exp] of downloadDedupe.entries()) {
      if (exp < now) downloadDedupe.delete(k);
    }
  }

  const shouldCount = !prevExpiry || prevExpiry < now;
  const safeDownloadName = `InfoVault-v${release.version.replace(/[^a-zA-Z0-9._-]/g, '')}.apk`;

  res.setHeader('Content-Type', 'application/vnd.android.package-archive');
  res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
  res.setHeader('Content-Length', String(release.fileSizeBytes));
  res.setHeader('X-Checksum-SHA256', release.sha256);
  res.setHeader('Cache-Control', 'no-store');

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to stream APK file.' });
    }
  });
  stream.on('end', () => {
    if (shouldCount) {
      downloadDedupe.set(dedupeKey, now + DEDUPE_TTL_MS);
      const latestStore = readMetaStore();
      const target = latestStore.releases.find((r) => r.id === release.id);
      if (target) {
        target.downloadCount = (Number(target.downloadCount) || 0) + 1;
        latestStore.downloads.unshift({
          id: crypto.randomBytes(6).toString('hex'),
          releaseId: target.id,
          version: target.version,
          sessionKey,
          platform: String(req.headers['user-agent'] || 'Android').slice(0, 60),
          downloadedAt: new Date().toISOString(),
        });
        latestStore.downloads = latestStore.downloads.slice(0, 500);
        writeMetaStore(latestStore);
      }
    }
  });
  stream.pipe(res);
});

// ==========================================
// ADMIN AUTHENTICATION ENDPOINTS
// ==========================================

app.get('/api/admin/auth-status', (_req: Request, res: Response) => {
  res.json({
    slots: [
      getSlotStatus('admin_one'),
      getSlotStatus('admin_two'),
      getSlotStatus('admin_three'),
    ],
    googleAdminEnabled: true,
    maxApkSizeMb: Math.round(MAX_APK_BYTES / (1024 * 1024)),
  });
});

app.post('/api/admin/setup', authLimiter, (req: Request, res: Response) => {
  const parsed = setupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup fields.' });
    return;
  }

  const { slot, email, password } = parsed.data;
  if (isSlotConfiguredViaEnv(slot)) {
    res.status(409).json({ error: `${ADMIN_SLOTS[slot].label} is already managed by server environment variables.` });
    return;
  }

  const claimed = readClaimedAdmins();
  if (claimed[slot]) {
    res.status(409).json({ error: `${ADMIN_SLOTS[slot].label} has already been configured. Please sign in.` });
    return;
  }

  const { salt, hash } = hashPassword(password);
  claimed[slot] = {
    slot,
    email: email.toLowerCase(),
    salt,
    hash,
    claimedAt: new Date().toISOString(),
  };
  writeClaimedAdmins(claimed);

  const token = crypto.randomBytes(32).toString('hex');
  const session: AdminSession = {
    token,
    slot,
    label: ADMIN_SLOTS[slot].label,
    email: email.toLowerCase(),
    role: ADMIN_SLOTS[slot].role,
    authMethod: 'credentials',
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessions.set(token, session);

  const store = readMetaStore();
  recordActivity(store, `${session.label}`, `Initialized administrator credentials`);
  writeMetaStore(store);

  res.status(201).json({
    token,
    admin: {
      slot: session.slot,
      label: session.label,
      email: session.email,
      role: session.role,
      permissions: ADMIN_SLOTS[slot].permissions,
      authMethod: session.authMethod,
    },
  });
});

app.post('/api/admin/login', authLimiter, (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid admin account and password.' });
    return;
  }

  const { slot, email, password } = parsed.data;
  const cfg = ADMIN_SLOTS[slot];
  const envPass = process.env[cfg.envPasswordKey]?.trim();
  const envEmail = process.env[cfg.envEmailKey]?.trim().toLowerCase();

  let verified = false;
  let resolvedEmail = envEmail || `${slot}@infovault.local`;

  if (envPass) {
    // Environment variable credentials override claimed fallback hashes
    const passMatches = timingSafeMatch(password, envPass);
    const emailMatches = !envEmail || (Boolean(email) && timingSafeMatch(email!.toLowerCase(), envEmail));
    verified = passMatches && emailMatches;
  } else {
    const claimed = readClaimedAdmins()[slot];
    if (!claimed) {
      res.status(403).json({ error: `${cfg.label} is not configured yet. Complete first-run setup first.` });
      return;
    }
    const candidate = hashPassword(password, claimed.salt).hash;
    const passMatches = timingSafeMatch(candidate, claimed.hash);
    const emailMatches = !email || timingSafeMatch(email.toLowerCase(), claimed.email);
    verified = passMatches && emailMatches;
    resolvedEmail = claimed.email;
  }

  if (!verified) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  const session: AdminSession = {
    token,
    slot,
    label: cfg.label,
    email: resolvedEmail,
    role: cfg.role,
    authMethod: 'credentials',
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessions.set(token, session);

  res.json({
    token,
    admin: {
      slot: session.slot,
      label: session.label,
      email: session.email,
      role: session.role,
      permissions: cfg.permissions,
      authMethod: session.authMethod,
    },
  });
});

app.post('/api/admin/logout', (req: Request, res: Response) => {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    sessions.delete(header.slice(7).trim());
  }
  res.json({ ok: true });
});

app.get('/api/admin/me', requireAdmin(), (req: AuthedRequest, res: Response) => {
  const s = req.adminSession!;
  const permissions = s.slot === 'google_admin'
    ? ADMIN_SLOTS.admin_one.permissions
    : ADMIN_SLOTS[s.slot].permissions;
  res.json({
    admin: {
      slot: s.slot,
      label: s.label,
      email: s.email,
      role: s.role,
      permissions,
      authMethod: s.authMethod,
    },
  });
});

// ==========================================
// ADMIN APK & STATISTICS ENDPOINTS
// ==========================================

app.get('/api/admin/overview', requireAdmin(), (_req: AuthedRequest, res: Response) => {
  const store = readMetaStore();
  const totalDownloads = store.releases.reduce((sum, r) => sum + (Number(r.downloadCount) || 0), 0);
  const latestPublished = store.releases.find((r) => r.isPublished && r.isLatest) || null;
  res.json({
    releases: store.releases.map(sanitizePublicRelease),
    totalDownloads,
    latestRelease: latestPublished ? sanitizePublicRelease(latestPublished) : null,
    recentDownloads: store.downloads.slice(0, 25),
    activityLog: store.activityLog.slice(0, 20),
    adminSlots: [
      getSlotStatus('admin_one'),
      getSlotStatus('admin_two'),
      getSlotStatus('admin_three'),
    ],
  });
});

app.post(
  '/api/admin/apks/upload',
  requireAdmin(['super_admin', 'release_manager']),
  (req: AuthedRequest, res: Response, next: NextFunction) => {
    uploadApk.single('apkFile')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'APK upload failed.';
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  async (req: AuthedRequest, res: Response) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select an Android .apk file to upload.' });
      return;
    }

    const uploadedPath = resolveSafeApkPath(file.filename);
    if (!uploadedPath || !verifyApkMagicBytes(uploadedPath)) {
      if (uploadedPath && fs.existsSync(uploadedPath)) {
        fs.unlinkSync(uploadedPath);
      }
      res.status(400).json({ error: 'Invalid APK file format. Uploaded file is not a valid Android ZIP/APK archive.' });
      return;
    }

    const parsed = releaseMetadataSchema.safeParse(req.body);
    if (!parsed.success) {
      fs.unlinkSync(uploadedPath);
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid release details.' });
      return;
    }

    try {
      const stat = fs.statSync(uploadedPath);
      const sha256 = await computeSha256(uploadedPath);
      const nowIso = new Date().toISOString();
      const replaceId = typeof req.body.replaceReleaseId === 'string' ? req.body.replaceReleaseId.trim() : '';

      const store = readMetaStore();
      let savedRecord: ApkReleaseRecord;

      if (replaceId) {
        const existingIdx = store.releases.findIndex((r) => r.id === replaceId);
        if (existingIdx === -1) {
          fs.unlinkSync(uploadedPath);
          res.status(404).json({ error: 'Release to replace was not found.' });
          return;
        }
        const prev = store.releases[existingIdx];
        const oldPath = resolveSafeApkPath(prev.storedFileName);
        if (oldPath && fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
        if (parsed.data.isPublished) {
          store.releases.forEach((r) => {
            r.isLatest = false;
          });
        }
        savedRecord = {
          ...prev,
          version: parsed.data.version,
          releaseNotes: parsed.data.releaseNotes,
          storedFileName: file.filename,
          originalFileName: path.basename(file.originalname).slice(0, 180),
          fileSizeBytes: stat.size,
          fileSizeLabel: formatFileSize(stat.size),
          minAndroidVersion: parsed.data.minAndroidVersion,
          releaseDate: parsed.data.releaseDate,
          sha256,
          isPublished: parsed.data.isPublished,
          isLatest: parsed.data.isPublished ? true : prev.isLatest,
          playStoreStatus: parsed.data.playStoreStatus,
          uploadedBy: req.adminSession!.label,
          updatedAt: nowIso,
        };
        store.releases[existingIdx] = savedRecord;
        recordActivity(store, req.adminSession!.label, `Replaced APK for v${savedRecord.version} (${savedRecord.fileSizeLabel})`);
      } else {
        if (parsed.data.isPublished) {
          store.releases.forEach((r) => {
            r.isLatest = false;
          });
        }
        savedRecord = {
          id: `rel_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          version: parsed.data.version,
          releaseNotes: parsed.data.releaseNotes,
          storedFileName: file.filename,
          originalFileName: path.basename(file.originalname).slice(0, 180),
          fileSizeBytes: stat.size,
          fileSizeLabel: formatFileSize(stat.size),
          minAndroidVersion: parsed.data.minAndroidVersion,
          releaseDate: parsed.data.releaseDate,
          sha256,
          isPublished: parsed.data.isPublished,
          isLatest: parsed.data.isPublished,
          playStoreStatus: parsed.data.playStoreStatus,
          downloadCount: 0,
          uploadedBy: req.adminSession!.label,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        store.releases.unshift(savedRecord);
        recordActivity(
          store,
          req.adminSession!.label,
          `${savedRecord.isPublished ? 'Published' : 'Uploaded draft'} InfoVault v${savedRecord.version} (${savedRecord.fileSizeLabel})`,
        );
      }

      writeMetaStore(store);
      res.status(201).json({ release: sanitizePublicRelease(savedRecord) });
    } catch {
      if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);
      res.status(500).json({ error: 'Failed to save APK release metadata.' });
    }
  },
);

app.patch('/api/admin/apks/:releaseId', requireAdmin(['super_admin', 'release_manager']), (req: AuthedRequest, res: Response) => {
  const releaseId = String(req.params.releaseId || '');
  const store = readMetaStore();
  const target = store.releases.find((r) => r.id === releaseId);
  if (!target) {
    res.status(404).json({ error: 'Release not found.' });
    return;
  }

  const patchSchema = z.object({
    isPublished: z.boolean().optional(),
    makeLatest: z.boolean().optional(),
    releaseNotes: z.string().trim().max(2000).optional(),
    minAndroidVersion: z.string().trim().min(1).max(40).optional(),
    playStoreStatus: z.enum(['coming_soon', 'published']).optional(),
  });
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload.' });
    return;
  }

  if (parsed.data.isPublished !== undefined) {
    target.isPublished = parsed.data.isPublished;
    if (!parsed.data.isPublished && target.isLatest) {
      target.isLatest = false;
      const nextPub = store.releases.find((r) => r.isPublished && r.id !== target.id);
      if (nextPub) nextPub.isLatest = true;
    }
  }
  if (parsed.data.makeLatest && target.isPublished) {
    store.releases.forEach((r) => {
      r.isLatest = r.id === target.id;
    });
  }
  if (parsed.data.releaseNotes !== undefined) target.releaseNotes = parsed.data.releaseNotes;
  if (parsed.data.minAndroidVersion !== undefined) target.minAndroidVersion = parsed.data.minAndroidVersion;
  if (parsed.data.playStoreStatus !== undefined) target.playStoreStatus = parsed.data.playStoreStatus;
  target.updatedAt = new Date().toISOString();

  recordActivity(
    store,
    req.adminSession!.label,
    `Updated release v${target.version} (${target.isPublished ? 'published' : 'unpublished'})`,
  );
  writeMetaStore(store);

  res.json({ release: sanitizePublicRelease(target) });
});

app.delete('/api/admin/apks/:releaseId', requireAdmin(['super_admin', 'release_manager']), (req: AuthedRequest, res: Response) => {
  const releaseId = String(req.params.releaseId || '');
  const store = readMetaStore();
  const idx = store.releases.findIndex((r) => r.id === releaseId);
  if (idx === -1) {
    res.status(404).json({ error: 'Release not found.' });
    return;
  }

  const removed = store.releases[idx];
  const filePath = resolveSafeApkPath(removed.storedFileName);
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  store.releases.splice(idx, 1);

  if (removed.isLatest) {
    const nextPub = store.releases.find((r) => r.isPublished);
    if (nextPub) nextPub.isLatest = true;
  }

  recordActivity(store, req.adminSession!.label, `Deleted release v${removed.version}`);
  writeMetaStore(store);

  res.json({ deletedId: releaseId });
});

// Unknown API routes -> JSON 404
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Mount Vite in dev or static dist/ in production
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`InfoVault portal listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start InfoVault server:', err);
  process.exit(1);
});

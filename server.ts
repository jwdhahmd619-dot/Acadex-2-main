import 'dotenv/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { store, saveStore, resetStore, getOrCreateUserChat } from './server/store.ts';
import { approveAndExecuteSafe, createApprovalRequest, generateEnrollmentPdfBuffer } from './server/tools.ts';
import { runAcadexAgent, runAcadexAgentStream, summarizeSubjectNotes } from './server/agent.ts';
import { createSupportRequest, listSupportRequests } from './server/firestore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const MOBILE_APP_ORIGINS = new Set(['capacitor://localhost', 'https://localhost', 'http://localhost']);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (!origin || !MOBILE_APP_ORIGINS.has(origin)) {
    next();
    return;
  }

  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Acadex-Token');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});
app.use(express.json({ limit: '8mb' }));

interface AuthSession {
  username: string;
  role: 'admin' | 'student';
  studentCode?: string;
  expiresAt: number;
}

interface AuthenticatedRequest extends express.Request {
  auth?: AuthSession;
}

const authSessions = new Map<string, AuthSession>();
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.AUTH_SESSION_SECRET?.trim() ||
  process.env.ADMIN_PASSCODE?.trim() ||
  'acadex-local-session-secret';

function createAuthToken(session: AuthSession): string {
  const payload = Buffer.from(JSON.stringify({
    username: session.username,
    role: session.role,
    studentCode: session.studentCode,
    expiresAt: session.expiresAt,
  }), 'utf8').toString('base64url');
  const signature = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyAuthToken(token: string): AuthSession | null {
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return null;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = createHmac('sha256', SESSION_SECRET).update(payload).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AuthSession;
    if (
      typeof parsed.username !== 'string' ||
      (parsed.role !== 'admin' && parsed.role !== 'student') ||
      typeof parsed.expiresAt !== 'number' ||
      parsed.expiresAt <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 20;

function isLoginRateLimited(req: express.Request): boolean {
  const key = req.ip || 'local';
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_LOGIN_ATTEMPTS;
}

function getAuthenticatedRequest(req: express.Request): AuthenticatedRequest {
  return req as AuthenticatedRequest;
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const token = String(req.header('x-acadex-token') || '').trim();
  const session = verifyAuthToken(token) || authSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) authSessions.delete(token);
    res.status(401).json({ ok: false, error: 'يرجى تسجيل الدخول مرة أخرى.' });
    return;
  }
  session.expiresAt = Date.now() + SESSION_TTL_MS;
  getAuthenticatedRequest(req).auth = session;
  next();
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction): void {
  const session = getAuthenticatedRequest(req).auth;
  if (!session || session.role !== 'admin') {
    res.status(403).json({ ok: false, error: 'هذه العملية متاحة للإدارة فقط.' });
    return;
  }
  next();
}

function toFiniteNum(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Auth routes
app.post('/api/auth/login', (req, res) => {
  if (isLoginRateLimited(req)) {
    res.status(429).json({
      ok: false,
      error: 'تم تجاوز محاولات الدخول. حاول مرة أخرى بعد ربع ساعة.',
    });
    return;
  }

  const { identifier, password } = req.body || {};
  const cleanId = String(identifier || '').trim();
  const cleanPass = String(password || '').trim();

  let matchedUser = null;
  for (const account of store.users.values()) {
    if (account.username === cleanId || account.email.toLowerCase() === cleanId.toLowerCase()) {
      matchedUser = account;
      break;
    }
  }

  if (!matchedUser || matchedUser.password !== cleanPass) {
    res.status(401).json({ ok: false, error: 'بيانات الدخول غير صحيحة.' });
    return;
  }

  loginAttempts.delete(req.ip || 'local');
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const session: AuthSession = {
    username: matchedUser.username,
    role: matchedUser.role,
    studentCode: matchedUser.student_code,
    expiresAt,
  };
  const token = createAuthToken(session);
  authSessions.set(token, session);

  res.json({
    ok: true,
    user: {
      username: matchedUser.username,
      role: matchedUser.role,
      email: matchedUser.email,
      studentCode: matchedUser.student_code,
      token,
    },
  });
});

app.post('/api/auth/forgot-password', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.status(503).json({
      ok: false,
      error: 'استعادة كلمة المرور غير مفعّلة في النسخة المنشورة.',
    });
    return;
  }

  const { email } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();

  let matchedUser = null;
  for (const account of store.users.values()) {
    if (account.email.toLowerCase() === cleanEmail) {
      matchedUser = account;
      break;
    }
  }

  if (!matchedUser) {
    res.status(404).json({ ok: false, error: 'لم يتم العثور على حساب مرتبط بهذا البريد.' });
    return;
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.resetCodes.set(cleanEmail, { code, username: matchedUser.username });

  res.json({
    ok: true,
    previewCode: code,
    message: `لم يتم ضبط SMTP في البيئة؛ تم عرض كود التحقق للمعاينة. | كود التحقق: ${code}`,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, code, newPassword } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();
  const cleanNew = String(newPassword || '').trim();

  const saved = store.resetCodes.get(cleanEmail);
  if (!saved || saved.code !== cleanCode || cleanNew.length < 4) {
    res.status(400).json({ ok: false, error: 'الكود غير صحيح أو كلمة المرور قصيرة.' });
    return;
  }

  const account = store.users.get(saved.username);
  if (account) {
    account.password = cleanNew;
    saveStore();
  }
  store.resetCodes.delete(cleanEmail);
  res.json({ ok: true, message: 'تم تحديث كلمة المرور بنجاح.' });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  const token = String(req.header('x-acadex-token') || '').trim();
  authSessions.delete(token);
  res.json({ ok: true });
});

if (process.env.NODE_ENV !== 'production') {
  app.post('/api/dev/capture-frame', (req, res) => {
    const index = Number(req.body?.index);
    const data = String(req.body?.data || '').replace(/^data:image\/png;base64,/, '');
    if (!Number.isInteger(index) || index < 1 || !data) {
      res.status(400).json({ ok: false });
      return;
    }
    const outputDir = path.resolve(
      process.env.USERPROFILE || process.cwd(),
      '.copilot/session-state/e917b89f-1f8b-45e2-b98d-3c923227e27e/files/acadex-tour-frames',
    );
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, `frame-${String(index).padStart(3, '0')}.png`), data, 'base64');
    res.json({ ok: true });
  });
}

app.use('/api', requireAuth);

// State route
app.get('/api/state', async (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const username = session.username;
  const role = session.role;
  const gov = String(req.query.gov || 'عمّان');

  const joinedSections = store.sections
    .map((s) => {
      const c = store.courses.find((course) => course.code === s.course_code);
      if (!c) return null;
      return {
        section_id: s.section_id,
        course_code: c.code,
        course_title: c.title,
        track_name: c.track_name,
        duration_weeks: c.duration_weeks,
        level: c.level,
        fee_jod: c.fee_jod,
        certificate_type: c.certificate_type,
        section_name: s.section_name,
        instructor: s.instructor || 'مجهول',
        training_mode: s.training_mode || 'حضوري',
        days_time: s.days_time,
        room: s.room,
        available_seats: s.available_seats,
        total_seats: s.total_seats,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.course_code.localeCompare(b.course_code) || a.section_id - b.section_id);

  const chatMessages = username ? getOrCreateUserChat(username, role, gov) : [];
  const savedCourses = username ? store.savedCourses[username] || [] : [];

  const isAdmin = role === 'admin';
  const studentCode = session.studentCode;
  const visibleStudents = isAdmin
    ? store.students
    : store.students.filter((student) => student.student_code === studentCode);
  const visibleApprovals = isAdmin
    ? store.approvals
    : store.approvals.filter((approval) => approval.student_code === studentCode);
  const visibleEnrollments = isAdmin
    ? store.enrollments
    : store.enrollments.filter((enrollment) => enrollment.student_code === studentCode);
  const journeyStudent = studentCode
    ? store.students.find((student) => student.student_code === studentCode)
    : undefined;
  const journeyEnrollments = visibleEnrollments.filter(
    (enrollment) => enrollment.student_code === studentCode,
  );
  const journeyApprovals = visibleApprovals.filter(
    (approval) => approval.student_code === studentCode,
  );
  const journeySavedCourses = savedCourses.length;
  const journeyXp =
    journeyEnrollments.length * 140 +
    journeyApprovals.filter((approval) => approval.status === 'APPROVED').length * 80 +
    journeyApprovals.filter((approval) => approval.status === 'PENDING').length * 20 +
    journeySavedCourses * 10;
  const journeyLevel = Math.max(1, Math.floor(journeyXp / 300) + 1);
  const journeyLevelStart = (journeyLevel - 1) * 300;
  const journeyNextLevelXp = journeyLevel * 300;
  const journeyLevelProgress = Math.min(
    100,
    Math.round(((journeyXp - journeyLevelStart) / (journeyNextLevelXp - journeyLevelStart)) * 100),
  );
  const journeyAchievements = [
    ...(journeySavedCourses > 0
      ? [{ id: 'curious', title: 'مستكشف المسارات', description: 'حفظت أول دورة في قائمتك.' }]
      : []),
    ...(journeyApprovals.length > 0
      ? [{ id: 'first-step', title: 'خطوة نحو التطور', description: 'رفعت طلب تسجيل لأول مرة.' }]
      : []),
    ...(journeyEnrollments.length > 0
      ? [{ id: 'learner', title: 'متعلم موثوق', description: 'بدأت رحلتك في دورة معتمدة.' }]
      : []),
  ];
  const smartRecommendations = store.courses
    .map((course) => {
      const trackMatch =
        journeyStudent &&
        (journeyStudent.academic_track.includes('برمج') ||
          journeyStudent.academic_track.includes('حاسوب')) &&
        course.track_name.includes('البرمجيات');
      const aiMatch =
        journeyStudent &&
        journeyStudent.academic_track.includes('نظم') &&
        course.track_name.includes('الذكاء');
      const matchScore = trackMatch ? 96 : aiMatch ? 92 : 82;
      return {
        courseCode: course.code,
        title: course.title,
        reason: trackMatch
          ? 'يتوافق مع خلفيتك البرمجية ويقوّي أساسياتك.'
          : aiMatch
            ? 'يدعم تخصصك في الأنظمة والبيانات.'
            : 'مسار عملي مناسب لبناء مهارات جديدة.',
        matchScore,
        level: course.level,
        fee: course.fee_jod,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3);
  const durableSupportRequests = await listSupportRequests();
  const allSupportRequests = [...durableSupportRequests, ...store.supportRequests].filter(
    (request, index, requests) =>
      requests.findIndex((candidate) => candidate.request_id === request.request_id) === index,
  ).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const visibleSupportRequests = isAdmin
    ? allSupportRequests
    : allSupportRequests.filter((request) => request.username === username);
  const visibleCalendarEvents = isAdmin
    ? store.calendarEvents
    : store.calendarEvents.filter((event) => event.username === username);

  res.json({
    courses: store.courses,
    sections: joinedSections,
    students: visibleStudents,
    approvals: visibleApprovals,
    enrollments: visibleEnrollments,
    savedCourses,
    settings: store.settings,
    chatMessages,
    journey:
      !isAdmin && journeyStudent
        ? {
            studentCode: journeyStudent.student_code,
            displayName: journeyStudent.display_label,
            level: journeyLevel,
            xp: journeyXp,
            nextLevelXp: journeyNextLevelXp,
            levelProgress: journeyLevelProgress,
            activeCourses: journeyEnrollments.length,
            completedCourses: 0,
            pendingRequests: journeyApprovals.filter((approval) => approval.status === 'PENDING').length,
            savedCourses: journeySavedCourses,
            achievements: journeyAchievements,
          }
        : undefined,
    smartRecommendations: isAdmin ? [] : smartRecommendations,
    supportRequests: visibleSupportRequests,
    calendarEvents: visibleCalendarEvents,
  });
});

app.post('/api/support', async (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const subject = String(req.body?.subject || '').trim();
  const message = String(req.body?.message || '').trim();
  if (!subject || message.length < 8) {
    res.status(400).json({ ok: false, error: 'أدخل موضوعًا ورسالة أوضح من 8 أحرف.' });
    return;
  }
  const request = {
    request_id: store.nextIds.supportRequest++,
    username: session.username,
    role: session.role,
    subject,
    message,
    status: 'NEW' as const,
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };
  store.supportRequests.unshift(request);
  saveStore();
  const persisted = await createSupportRequest(request);
  res.status(persisted ? 201 : 503).json({
    ok: persisted,
    persisted,
    request,
    error: persisted ? undefined : 'تعذر حفظ الاستفسار في التخزين الدائم. يرجى المحاولة مرة أخرى.',
  });
});

app.post('/api/calendar', (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const title = String(req.body?.title || '').trim();
  const startsAt = String(req.body?.starts_at || '').trim();
  const parsedDate = new Date(startsAt);
  if (!title || !startsAt || Number.isNaN(parsedDate.getTime())) {
    res.status(400).json({ ok: false, error: 'أدخل عنوانًا وتاريخًا ووقتًا صالحين.' });
    return;
  }
  const allowedColors = ['violet', 'cyan', 'rose', 'amber'] as const;
  const color = allowedColors.includes(req.body?.color) ? req.body.color : 'violet';
  const event = {
    event_id: store.nextIds.calendarEvent++,
    username: session.username,
    role: session.role,
    title,
    description: String(req.body?.description || '').trim(),
    starts_at: parsedDate.toISOString(),
    reminder_minutes: Math.max(0, Math.min(1440, Number(req.body?.reminder_minutes) || 10)),
    color,
    completed: false,
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };
  store.calendarEvents.unshift(event);
  saveStore();
  res.status(201).json({ ok: true, event });
});

app.patch('/api/calendar/:id', (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const eventId = Number(req.params.id);
  const event = store.calendarEvents.find((item) => item.event_id === eventId);
  if (!event) {
    res.status(404).json({ ok: false, error: 'الحدث غير موجود.' });
    return;
  }
  if (session.role !== 'admin' && event.username !== session.username) {
    res.status(403).json({ ok: false, error: 'لا يمكنك تعديل حدث مستخدم آخر.' });
    return;
  }
  if (typeof req.body?.completed === 'boolean') event.completed = req.body.completed;
  if (typeof req.body?.title === 'string' && req.body.title.trim()) {
    event.title = req.body.title.trim();
  }
  saveStore();
  res.json({ ok: true, event });
});

app.delete('/api/calendar/:id', (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const eventId = Number(req.params.id);
  const eventIndex = store.calendarEvents.findIndex((item) => item.event_id === eventId);
  if (eventIndex === -1) {
    res.status(404).json({ ok: false, error: 'الحدث غير موجود.' });
    return;
  }
  const event = store.calendarEvents[eventIndex];
  if (session.role !== 'admin' && event.username !== session.username) {
    res.status(403).json({ ok: false, error: 'لا يمكنك حذف حدث مستخدم آخر.' });
    return;
  }
  store.calendarEvents.splice(eventIndex, 1);
  saveStore();
  res.json({ ok: true });
});

// Chat routes
app.post('/api/chat', async (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const { gov, studyMode, prefsText, message } = req.body || {};
  const attachments = Array.isArray(req.body?.attachments) ? req.body.attachments : [];
  const cleanUser = session.username;
  const cleanMsg = String(message || '').trim();
  const userRole = session.role;
  const branch = String(gov || 'عمّان');

  if (!cleanUser || (!cleanMsg && attachments.length === 0)) {
    res.status(400).json({ ok: false, error: 'الرسالة أو المستخدم غير صالح.' });
    return;
  }

  const history = getOrCreateUserChat(cleanUser, userRole, branch);
  const historyClean = history.map((m) => ({ role: m.role, content: m.content }));

  history.push({
    role: 'user',
    content: cleanMsg || 'يرجى تحليل المرفقات المرسلة.',
    logs: [],
    attachments: attachments.map((attachment: { name?: unknown; mimeType?: unknown; size?: unknown }) => ({
      name: String(attachment.name || 'ملف'),
      mimeType: String(attachment.mimeType || 'application/octet-stream'),
      size: Number(attachment.size) || 0,
    })),
  });

  const roleTag = userRole === 'admin' ? 'المسؤول' : 'المتدرب';
  const contextPrefix =
    `[المتحدث: ${roleTag} (${cleanUser}) | الأكاديمية: ${store.settings.academy_name} | ` +
    `الفرع: ${branch} | الفترة: ${studyMode || 'مسائي'} | خيارات: ${prefsText || 'لا يوجد'} | السياسة: ${store.settings.academy_policy}]\n`;

  const agentResult = await runAcadexAgent(contextPrefix + cleanMsg, historyClean, {
    role: session.role,
    studentCode: session.studentCode,
  }, attachments);

  history.push({
    role: 'assistant',
    content: agentResult.reply,
    logs: agentResult.tool_logs,
    sources: agentResult.sources,
    searchQueries: agentResult.searchQueries,
    suggestedActions: agentResult.suggestedActions,
  });
  saveStore();

  res.json({
    ok: !agentResult.error,
    reply: agentResult.reply,
    logs: agentResult.tool_logs,
    sources: agentResult.sources,
    searchQueries: agentResult.searchQueries,
    suggestedActions: agentResult.suggestedActions,
    chatMessages: history,
  });
});

app.post('/api/chat/stream', async (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const { gov, studyMode, prefsText, message } = req.body || {};
  const attachments = Array.isArray(req.body?.attachments) ? req.body.attachments : [];
  const cleanUser = session.username;
  const cleanMsg = String(message || '').trim();
  const userRole = session.role;
  const branch = String(gov || 'عمّان');

  if (!cleanUser || (!cleanMsg && attachments.length === 0)) {
    res.status(400).json({ ok: false, error: 'الرسالة أو المستخدم غير صالح.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  req.socket?.setNoDelay?.(true);
  res.socket?.setNoDelay?.(true);
  res.flushHeaders?.();

  let clientClosed = false;
  res.on('close', () => {
    clientClosed = true;
  });

  const safeWriteSse = (payload: Record<string, unknown>) => {
    if (clientClosed || res.writableEnded || res.destroyed) return;
    try {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    } catch {
      clientClosed = true;
    }
  };

  const history = getOrCreateUserChat(cleanUser, userRole, branch);
  const historyClean = history.map((m) => ({ role: m.role, content: m.content }));
  history.push({
    role: 'user',
    content: cleanMsg || 'يرجى تحليل المرفقات المرسلة.',
    logs: [],
    attachments: attachments.map((attachment: { name?: unknown; mimeType?: unknown; size?: unknown }) => ({
      name: String(attachment.name || 'ملف'),
      mimeType: String(attachment.mimeType || 'application/octet-stream'),
      size: Number(attachment.size) || 0,
    })),
  });

  const roleTag = userRole === 'admin' ? 'إدارة' : 'متدرب';
  const contextPrefix = `[${roleTag}:${cleanUser}|${branch}|${studyMode || 'مسائي'}|${prefsText || 'عادي'}]\n`;

  const agentResult = await runAcadexAgentStream(
    contextPrefix + cleanMsg,
    historyClean,
    (delta) => {
      safeWriteSse({ type: 'delta', text: delta });
    },
    {
      role: session.role,
      studentCode: session.studentCode,
    },
    attachments,
  );

  history.push({
    role: 'assistant',
    content: agentResult.reply,
    logs: agentResult.tool_logs,
    sources: agentResult.sources,
    searchQueries: agentResult.searchQueries,
    suggestedActions: agentResult.suggestedActions,
  });
  saveStore();

  safeWriteSse({
    type: 'done',
    ok: !agentResult.error,
    chatMessages: history,
    toolUsed: agentResult.tool_logs.some((l) => 'tool' in l),
  });
  if (!res.writableEnded) {
    res.end();
  }
});

app.post('/api/chat/clear', (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const { gov } = req.body || {};
  const cleanUser = session.username;
  const userRole = session.role;
  const branch = String(gov || 'عمّان');
  if (!cleanUser) {
    res.status(400).json({ ok: false });
    return;
  }
  store.chatHistories.delete(cleanUser);
  const chatMessages = getOrCreateUserChat(cleanUser, userRole, branch);
  saveStore();
  res.json({ ok: true, chatMessages });
});

// Subject Summarizer route
app.post('/api/summarize', async (req, res) => {
  const { subjectTitle, notes } = req.body || {};
  const cleanNotes = String(notes || '').trim();
  if (!cleanNotes) {
    res.status(400).json({ ok: false, error: 'أدخل نص المادة أو الملاحظات المراد تلخيصها.' });
    return;
  }
  const result = await summarizeSubjectNotes(String(subjectTitle || '').trim(), cleanNotes);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

// Admin Course & Section Creation
app.post('/api/courses', requireAdmin, (req, res) => {
  const {
    code,
    title,
    track_name,
    duration_weeks,
    level,
    fee_jod,
    instructor,
    training_mode,
    section_name,
    days_time,
    room,
    total_seats,
  } = req.body || {};

  const cleanCode = String(code || '').trim().toUpperCase();
  const cleanTitle = String(title || '').trim();
  if (!cleanCode || !cleanTitle) {
    res.status(400).json({ ok: false, error: 'أدخل رمز الدورة واسمها.' });
    return;
  }

  const safeFee = Math.max(0, toFiniteNum(fee_jod, 75));
  const safeWeeks = Math.max(1, Math.round(toFiniteNum(duration_weeks, 6)));
  const existingCourse = store.courses.find((c) => c.code === cleanCode);
  if (existingCourse) {
    existingCourse.title = cleanTitle;
    existingCourse.level = String(level || 'مبتدئ');
    existingCourse.fee_jod = safeFee;
    existingCourse.duration_weeks = safeWeeks;
    existingCourse.track_name = String(track_name || 'قواعد البيانات والبيانات');
    existingCourse.certificate_type = 'شهادة إتمام معتمدة';
  } else {
    store.courses.push({
      course_id: store.nextIds.course++,
      code: cleanCode,
      title: cleanTitle,
      level: String(level || 'مبتدئ'),
      fee_jod: safeFee,
      duration_weeks: safeWeeks,
      track_name: String(track_name || 'قواعد البيانات والبيانات'),
      certificate_type: 'شهادة إتمام معتمدة',
    });
  }

  const seats = Math.max(1, Math.round(toFiniteNum(total_seats, 30)));
  store.sections.push({
    section_id: store.nextIds.section++,
    course_code: cleanCode,
    section_name: String(section_name || 'شعبة مسائية A').trim(),
    days_time: String(days_time || 'أحد وثلاثاء | 18:00 - 20:00').trim(),
    room: String(room || 'مختبر التدريب 1').trim(),
    total_seats: seats,
    available_seats: seats,
    instructor: String(instructor || 'مجهول').trim() || 'مجهول',
    training_mode: String(training_mode || 'حضوري'),
  });
  saveStore();

  res.json({ ok: true, message: 'تمت إضافة الدورة والشعبة بنجاح.' });
});

// Save / Unsave course per user (persisted until deleted by user)
app.post('/api/saved-courses', (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const { course_code } = req.body || {};
  const cleanUser = session.username;
  const cleanCode = String(course_code || '').trim().toUpperCase();
  if (!cleanUser || !cleanCode) {
    res.status(400).json({ ok: false, error: 'بيانات غير مكتملة.' });
    return;
  }
  const existing = store.savedCourses[cleanUser] || [];
  if (!existing.includes(cleanCode)) {
    store.savedCourses[cleanUser] = [cleanCode, ...existing];
    saveStore();
  }
  res.json({ ok: true, savedCourses: store.savedCourses[cleanUser] });
});

app.delete('/api/saved-courses/:code', (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const cleanCode = String(req.params.code || '').trim().toUpperCase();
  const cleanUser = session.username;
  if (!cleanUser || !cleanCode) {
    res.status(400).json({ ok: false, error: 'بيانات غير مكتملة.' });
    return;
  }
  const existing = store.savedCourses[cleanUser] || [];
  store.savedCourses[cleanUser] = existing.filter((c) => c !== cleanCode);
  saveStore();
  res.json({ ok: true, savedCourses: store.savedCourses[cleanUser] });
});

// Admin Delete Course (and its sections)
app.delete('/api/courses/:code', requireAdmin, (req, res) => {
  const cleanCode = String(req.params.code || '').trim().toUpperCase();
  const courseIdx = store.courses.findIndex((c) => c.code === cleanCode);
  if (courseIdx === -1) {
    res.status(404).json({ ok: false, error: 'الدورة غير موجودة.' });
    return;
  }

  const removedSectionIds = new Set(
    store.sections.filter((s) => s.course_code === cleanCode).map((s) => s.section_id),
  );
  store.courses.splice(courseIdx, 1);
  store.sections = store.sections.filter((s) => s.course_code !== cleanCode);
  store.approvals = store.approvals.filter((a) => !removedSectionIds.has(a.section_id));
  store.enrollments = store.enrollments.filter((e) => !removedSectionIds.has(e.section_id));
  for (const stu of store.students) {
    if (stu.enrolled_section_id !== null && removedSectionIds.has(stu.enrolled_section_id)) {
      stu.enrolled_section_id = null;
    }
  }
  for (const uname of Object.keys(store.savedCourses)) {
    store.savedCourses[uname] = (store.savedCourses[uname] || []).filter((c) => c !== cleanCode);
  }

  saveStore();
  res.json({ ok: true, message: `تم حذف الدورة ${cleanCode} بنجاح.` });
});

// Admin Delete Section (removes parent course too if no sections remain)
app.delete('/api/sections/:sectionId', requireAdmin, (req, res) => {
  const secId = Number(req.params.sectionId);
  if (!Number.isFinite(secId)) {
    res.status(400).json({ ok: false, error: 'معرّف الشعبة غير صالح.' });
    return;
  }
  const sec = store.sections.find((s) => s.section_id === secId);
  if (!sec) {
    res.status(404).json({ ok: false, error: 'الشعبة غير موجودة.' });
    return;
  }

  store.sections = store.sections.filter((s) => s.section_id !== secId);
  store.approvals = store.approvals.filter((a) => a.section_id !== secId);
  store.enrollments = store.enrollments.filter((e) => e.section_id !== secId);
  for (const stu of store.students) {
    if (stu.enrolled_section_id === secId) {
      stu.enrolled_section_id = null;
    }
  }

  const remainingForCourse = store.sections.some((s) => s.course_code === sec.course_code);
  if (!remainingForCourse) {
    store.courses = store.courses.filter((c) => c.code !== sec.course_code);
    for (const uname of Object.keys(store.savedCourses)) {
      store.savedCourses[uname] = (store.savedCourses[uname] || []).filter((c) => c !== sec.course_code);
    }
  }

  saveStore();
  res.json({ ok: true, message: `تم حذف الشعبة #${secId} بنجاح.` });
});

// Admin Student Update
app.put('/api/students/:code', requireAdmin, (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const student = store.students.find((s) => s.student_code === code);
  if (!student) {
    res.status(404).json({ ok: false, error: 'المتدرب غير موجود.' });
    return;
  }

  const { student_category, track_or_major, course_goal, payment_status, attendance_rate } = req.body || {};
  if (student_category !== undefined) student.student_category = String(student_category);
  if (track_or_major !== undefined) student.track_or_major = String(track_or_major);
  if (course_goal !== undefined) student.course_goal = String(course_goal);
  if (payment_status !== undefined) student.payment_status = String(payment_status);
  if (attendance_rate !== undefined) {
    const parsedRate = Number(attendance_rate);
    if (Number.isFinite(parsedRate)) {
      student.attendance_rate = Math.min(100, Math.max(0, parsedRate));
    }
  }
  saveStore();

  res.json({ ok: true, message: 'تم تحديث بيانات المتدرب.' });
});

// Student Direct Approval Request & Admin Approvals
app.post('/api/approvals', (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const { student_code, section_id, note } = req.body || {};
  const cleanCode = String(student_code || '').trim().toUpperCase();
  if (session.role === 'student' && cleanCode !== session.studentCode) {
    res.status(403).json({ ok: false, error: 'لا يمكنك إنشاء طلب باسم متدرب آخر.' });
    return;
  }
  const secId = Number(section_id);

  if (!cleanCode || !Number.isFinite(secId)) {
    res.status(400).json({ ok: false, error: 'حدد كود المتدرب والشعبة المطلوبة.' });
    return;
  }

  const sec = store.sections.find((s) => s.section_id === secId);
  const course = sec ? store.courses.find((c) => c.code === sec.course_code) : undefined;
  if (!sec || !course) {
    res.status(404).json({ ok: false, error: 'الشعبة المطلوبة غير موجودة.' });
    return;
  }
  if (sec.available_seats <= 0) {
    res.status(400).json({ ok: false, error: 'لا توجد مقاعد شاغرة متبقية في هذه الشعبة.' });
    return;
  }

  const alreadyEnrolled = store.enrollments.some(
    (e) => e.student_code === cleanCode && e.section_id === secId,
  );
  if (alreadyEnrolled) {
    res.status(400).json({
      ok: false,
      error: `المتدرب ${cleanCode} مسجل ومعتمد بالفعل في الشعبة #${secId}.`,
    });
    return;
  }

  const duplicatePending = store.approvals.find(
    (a) => a.student_code === cleanCode && a.section_id === secId && a.status === 'PENDING',
  );
  if (duplicatePending) {
    res.status(400).json({
      ok: false,
      error: `يوجد طلب معلق بالفعل (#${duplicatePending.approval_id}) لهذا المتدرب في نفس الشعبة.`,
    });
    return;
  }

  const cleanNote = String(note || '').trim();
  const summary = `طلب تسجيل ${cleanCode} في ${course.code} - ${course.title} (${sec.section_name})${cleanNote ? ` | ملاحظة: ${cleanNote}` : ''}`;
  const created = createApprovalRequest('ENROLLMENT', cleanCode, secId, course.fee_jod, summary);
  if (!created.ok) {
    res.status(400).json(created);
    return;
  }
  res.json({
    ok: true,
    approval_id: created.approval_id,
    message: `تم إرسال طلب التسجيل #${created.approval_id} إلى الإدارة بنجاح.`,
  });
});

// Admin Approvals & Receipts
app.post('/api/approvals/:id/approve', requireAdmin, (req, res) => {
  const approvalId = Number(req.params.id);
  if (!Number.isFinite(approvalId)) {
    res.status(400).json({ ok: false, error: 'رقم الطلب غير صالح.' });
    return;
  }
  const result = approveAndExecuteSafe(approvalId);
  if (!result.ok) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

app.post('/api/approvals/:id/reject', requireAdmin, (req, res) => {
  const approvalId = Number(req.params.id);
  if (!Number.isFinite(approvalId)) {
    res.status(400).json({ ok: false, error: 'رقم الطلب غير صالح.' });
    return;
  }
  const appr = store.approvals.find((a) => a.approval_id === approvalId);
  if (!appr) {
    res.status(404).json({ ok: false, error: 'طلب الموافقة غير موجود.' });
    return;
  }
  appr.status = 'REJECTED';
  saveStore();
  res.json({ ok: true, message: 'تم رفض الطلب.' });
});

app.delete('/api/approvals/:id', requireAdmin, (req, res) => {
  const approvalId = Number(req.params.id);
  if (!Number.isFinite(approvalId)) {
    res.status(400).json({ ok: false, error: 'رقم الطلب غير صالح.' });
    return;
  }
  const idx = store.approvals.findIndex((a) => a.approval_id === approvalId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: 'الطلب غير موجود.' });
    return;
  }
  store.approvals.splice(idx, 1);
  saveStore();
  res.json({ ok: true, message: `تم حذف الطلب #${approvalId}.` });
});

app.delete('/api/enrollments/:id', requireAdmin, (req, res) => {
  const enrollmentId = Number(req.params.id);
  if (!Number.isFinite(enrollmentId)) {
    res.status(400).json({ ok: false, error: 'رقم التسجيل غير صالح.' });
    return;
  }
  const idx = store.enrollments.findIndex((e) => e.enrollment_id === enrollmentId);
  if (idx === -1) {
    res.status(404).json({ ok: false, error: 'التسجيل غير موجود.' });
    return;
  }
  const [removed] = store.enrollments.splice(idx, 1);
  const sec = store.sections.find((s) => s.section_id === removed.section_id);
  if (sec && sec.available_seats < sec.total_seats) {
    sec.available_seats += 1;
  }
  const stu = store.students.find((s) => s.student_code === removed.student_code);
  if (stu && stu.enrolled_section_id === removed.section_id) {
    const nextEnr = store.enrollments.find((e) => e.student_code === removed.student_code);
    stu.enrolled_section_id = nextEnr ? nextEnr.section_id : null;
  }
  saveStore();
  res.json({ ok: true, message: `تم حذف التسجيل #${enrollmentId} بنجاح.` });
});

app.put('/api/enrollments/:id', requireAdmin, (req, res) => {
  const enrollmentId = Number(req.params.id);
  if (!Number.isFinite(enrollmentId)) {
    res.status(400).json({ ok: false, error: 'رقم التسجيل غير صالح.' });
    return;
  }
  const enrollment = store.enrollments.find((e) => e.enrollment_id === enrollmentId);
  if (!enrollment) {
    res.status(404).json({ ok: false, error: 'التسجيل غير موجود.' });
    return;
  }

  const {
    student_code,
    section_id,
    fee_jod,
    created_at,
    receipt_label,
    receipt_title,
    receipt_status,
    receipt_note,
    receipt_content,
  } = req.body || {};

  if (section_id !== undefined) {
    const newSecId = Number(section_id);
    if (!Number.isFinite(newSecId)) {
      res.status(400).json({ ok: false, error: 'رقم الشعبة غير صالح.' });
      return;
    }
    if (newSecId !== enrollment.section_id) {
      const newSec = store.sections.find((s) => s.section_id === newSecId);
      if (!newSec) {
        res.status(404).json({ ok: false, error: 'الشعبة المختارة غير موجودة.' });
        return;
      }
      if (newSec.available_seats <= 0) {
        res.status(400).json({ ok: false, error: 'لا توجد مقاعد شاغرة متبقية في الشعبة المختارة.' });
        return;
      }
      const oldSec = store.sections.find((s) => s.section_id === enrollment.section_id);
      if (oldSec && oldSec.available_seats < oldSec.total_seats) {
        oldSec.available_seats += 1;
      }
      newSec.available_seats -= 1;

      const oldStu = store.students.find((s) => s.student_code === enrollment.student_code);
      if (oldStu && oldStu.enrolled_section_id === enrollment.section_id) {
        oldStu.enrolled_section_id = newSecId;
      }
      enrollment.section_id = newSecId;
    }
  }

  if (student_code !== undefined) {
    const cleanCode = String(student_code).trim().toUpperCase();
    if (!cleanCode) {
      res.status(400).json({ ok: false, error: 'كود المتدرب لا يمكن أن يكون فارغاً.' });
      return;
    }
    enrollment.student_code = cleanCode;
  }

  if (fee_jod !== undefined) {
    const parsedFee = Number(fee_jod);
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      res.status(400).json({ ok: false, error: 'قيمة الرسوم غير صالحة.' });
      return;
    }
    enrollment.fee_jod = parsedFee;
  }

  if (created_at !== undefined) {
    const cleanDate = String(created_at).trim();
    if (cleanDate) {
      enrollment.created_at = cleanDate;
    }
  }

  if (receipt_label !== undefined) {
    enrollment.receipt_label = String(receipt_label).trim() || undefined;
  }
  if (receipt_title !== undefined) {
    enrollment.receipt_title = String(receipt_title).trim() || undefined;
  }
  if (receipt_status !== undefined) {
    enrollment.receipt_status = String(receipt_status).trim() || undefined;
  }
  if (receipt_note !== undefined) {
    enrollment.receipt_note = String(receipt_note).trim() || undefined;
  }
  if (receipt_content !== undefined) {
    enrollment.receipt_content = String(receipt_content).trim() ? String(receipt_content) : undefined;
  }

  saveStore();
  res.json({ ok: true, enrollment, message: `تم تحديث الإيصال والتسجيل #${enrollmentId} بنجاح.` });
});

app.get('/api/receipts/:enrollmentId/pdf', async (req, res) => {
  const session = getAuthenticatedRequest(req).auth!;
  const enrollmentId = Number(req.params.enrollmentId);
  if (!Number.isFinite(enrollmentId)) {
    res.status(400).json({ error: 'رقم التسجيل غير صالح.' });
    return;
  }
  const enrollment = store.enrollments.find((e) => e.enrollment_id === enrollmentId);
  if (!enrollment) {
    res.status(404).json({ error: 'الإيصال غير موجود.' });
    return;
  }
  if (session.role === 'student' && enrollment.student_code !== session.studentCode) {
    res.status(403).json({ error: 'لا يمكنك عرض إيصال متدرب آخر.' });
    return;
  }
  try {
    const pdfBuf = await generateEnrollmentPdfBuffer(enrollmentId);
    if (!pdfBuf) {
      res.status(404).json({ error: 'تعذر توليد الإيصال.' });
      return;
    }
    const filename = `acadex_receipt_approval_${enrollment.approval_id}_${enrollment.student_code}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuf);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'PDF generation failed' });
  }
});

// Admin Settings & Reset
app.put('/api/settings', requireAdmin, (req, res) => {
  const { academy_name, academy_policy, menu_labels } = req.body || {};
  if (typeof academy_name === 'string' && academy_name.trim()) {
    store.settings.academy_name = academy_name.trim();
  }
  if (typeof academy_policy === 'string') {
    store.settings.academy_policy = academy_policy;
  }
  if (menu_labels && typeof menu_labels === 'object') {
    store.settings.menu_labels = {
      ...store.settings.menu_labels,
      ...menu_labels,
    };
  }
  saveStore();
  res.json({ ok: true, settings: store.settings });
});

app.post('/api/admin/reset-db', requireAdmin, (_req, res) => {
  resetStore();
  res.json({ ok: true, message: 'تم إعادة بناء قاعدة البيانات وإضافة المواد الثمانية.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });

    const port = Number(process.env.PORT || 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be a valid TCP port.');
    }
    app.listen(port, '0.0.0.0', () => {
      console.log(`acadex server listening on port ${port}`);
    });
    return;
  }

  const port = Number(process.env.PORT || (isProd ? 3000 : 3443));

  if (isProd) {
    const httpServer = http.createServer(app);
    httpServer.listen(port, '0.0.0.0', () => {
      console.log(`acadex server running on http://0.0.0.0:${port}`);
    });
    return;
  }

  const pfxPath = path.resolve(process.cwd(), process.env.HTTPS_PFX_PATH || '.https/localhost.pfx');
  const pfxPassword = process.env.HTTPS_PFX_PASSWORD || 'acadex-local-https';

  if (!fs.existsSync(pfxPath)) {
    throw new Error(`HTTPS certificate not found: ${pfxPath}`);
  }

  const httpsServer = https.createServer(
    {
      pfx: fs.readFileSync(pfxPath),
      passphrase: pfxPassword,
    },
    app,
  );

  const httpServer = http.createServer((req, res) => {
    const host = String(req.headers.host || 'localhost').replace(/:\d+$/, '');
    const target = `https://${host}:3443${req.url || '/'}`;
    res.writeHead(308, {
      Location: target,
      'Cache-Control': 'no-store',
    });
    res.end();
  });

  httpServer.listen(3000, '127.0.0.1', () => {
    console.log('acadex HTTP redirect running on http://localhost:3000');
  });

  httpsServer.listen(3443, '127.0.0.1', () => {
    console.log('acadex server running on https://localhost:3443');
  });
}

export { app };
export default app;

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

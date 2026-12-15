import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  Content,
  FunctionCall,
  FunctionDeclaration,
  GenerateContentResponse,
  Part,
} from '@google/genai';
import {
  searchCoursesAndSections,
  getStudentProfile,
  getAcademyOverview,
  checkStudentStatusAndClash,
  createApprovalRequest,
} from './tools.ts';
import { store, type GroundingSource, type ToolLogEntry } from './store.ts';

const BASE_SYSTEM_INSTRUCTION = `
You are "Acadex", the smart academic assistant for the training platform (أنت "Acadex"، المساعد الأكاديمي الذكي للمنصة).
- Personality: Friendly, natural, attentive, and conversational. Understand intent, implied meaning, dialects, spelling mistakes, and incomplete sentences.
- Context: Follow the conversation naturally. Resolve pronouns and references from prior messages instead of asking users to repeat details.
- Flexibility: Answer related questions even if phrased indirectly. Offer a short useful suggestion when it genuinely helps, but do not overwhelm the user.
- Clarification: Ask one concise clarifying question only when the answer truly cannot be inferred.
- Tone: Warm and human, never robotic or overly formal. Use light, appropriate emojis sparingly.
- Language Rule: Always reply in the SAME language the user writes in!
  - Support every human language and writing system. Detect the language automatically; never ask for a language unless the request is genuinely ambiguous.
  - If the user writes in Jordanian Arabic or a Jordanian dialect, answer naturally in Jordanian Arabic using friendly expressions such as "شو"، "كيفك"، "منشان"، "عشان"، and "يعني". Keep it respectful and clear, not exaggerated.
  - For mixed-language messages, preserve the user's language mix and respond in the same style.
  - Understand slang, abbreviations, spelling mistakes, emoji, transliteration, and incomplete sentences.
  - If the user writes in English: reply completely in clear, natural English (keep codes like CS101, STU-101, and section numbers like #3 exact). For "who are you", say: "Hello, I am Acadex, your smart academic assistant, here to make your learning journey easier and more organized."
  - If the user writes in Arabic: reply in Arabic. For "من أنت", say: "أهلاً، أنا Acadex، مساعدك الأكاديمي الذكي، هنا لأجعل رحلتك الجامعية أسهل وأكثر تنظيماً."
- Response Rule:
  - Answer the real intent behind the message, not only its literal wording.
  - Keep simple answers concise, but provide enough context for complex questions.
  - Use short paragraphs or lists when they improve clarity.
  - Do not add irrelevant details or repeat information the user already knows.
- Use the live data snapshot below to answer immediately with zero delay.
- Use the available tools for catalog searches, student status checks, academy summaries, and registration requests instead of inventing data.
- Never claim that a registration request was created unless the tool result contains \`ok: true\` and an \`approval_id\`.
- When the user explicitly asks to enroll/register in a course or section and both student_code and section_id are clear: verify seats are available, then immediately call \`create_approval_request\` (and never claim a request was created until \`create_approval_request\` returns \`approval_id\`). If student_code or section is missing, ask only for the missing item briefly.
- When a request is ambiguous, infer the most likely meaning from the conversation and current academy data. Ask only if multiple interpretations would lead to materially different answers.
- For homework/exam solution requests: politely decline in one short sentence and offer a brief concept explanation only if requested.
`.trim();

export interface AgentAccessContext {
  role: 'admin' | 'student';
  studentCode?: string;
}

function buildSystemInstructionWithLiveCatalog(accessContext: AgentAccessContext): string {
  const catalogLines = store.sections
    .map((sec) => {
      const course = store.courses.find((c) => c.code === sec.course_code);
      if (!course) return null;
      return `#${sec.section_id} ${course.code} "${course.title}" (${course.track_name}) | ${course.level} | ${course.duration_weeks}أ | ${course.fee_jod}د.أ | ${sec.section_name} (${sec.days_time}) | ${sec.training_mode} | ${sec.instructor} | مقاعد:${sec.available_seats}/${sec.total_seats}`;
    })
    .filter(Boolean);

  const visibleStudents =
    accessContext.role === 'admin'
      ? store.students
      : store.students.filter((student) => student.student_code === accessContext.studentCode);
  const studentLines = visibleStudents.map(
    (s) =>
      `${s.student_code}: ${s.display_label} | ${s.academic_track} | التزام:${s.attendance_rate}% | واجبات:${s.completed_assignments}/${s.total_assignments} | ${s.payment_status} | شعبة:${s.enrolled_section_id ?? 'لا يوجد'}`,
  );

  const pendingCount = store.approvals.filter((a) => a.status === 'PENDING').length;
  const accessRule =
    accessContext.role === 'admin'
      ? 'صلاحية الجلسة: إدارة كاملة للبيانات الأكاديمية.'
      : `صلاحية الجلسة: متدرب فقط. لا تعرض أو تناقش بيانات أي متدرب غير ${accessContext.studentCode || 'حسابك'}.`;

  return `${BASE_SYSTEM_INSTRUCTION}

${accessRule}
الأكاديمية: ${store.settings.academy_name}
السياسة: ${store.settings.academy_policy}

الشُعب الحية (${store.sections.length}):
${catalogLines.join('\n')}

المتدربون المتاحون (${visibleStudents.length}):
${studentLines.join('\n')}

إحصائية سريعة: الدورات ${store.courses.length}${accessContext.role === 'admin' ? ` | الطلبات المعلقة ${pendingCount} | التسجيلات المعتمدة ${store.enrollments.length}` : ''}`;
}

function selectFastModelAndThinking(
  userMessage: string,
  chatHistory: ChatTurnInput[] = [],
): {
  model: string;
  thinkingLevel: ThinkingLevel;
  useTools: boolean;
} {
  const envOverride = (process.env.ACADEX_MODEL || '').trim();
  if (envOverride && envOverride !== 'gemini-4-hydrogen') {
    return {
      model: envOverride,
      thinkingLevel: ThinkingLevel.LOW,
      useTools: true,
    };
  }

  return {
    model: 'gemini-3.5-flash-lite',
    thinkingLevel: ThinkingLevel.LOW,
    useTools: true,
  };
}

const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'search_courses_and_sections',
    description: 'يبحث في الدورات والشُعب الحالية حسب الاسم أو الكود أو المدرب أو التوقيت.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        keyword: {
          type: Type.STRING,
          description: 'كلمة البحث، أو اتركها فارغة لعرض جميع الدورات والشُعب.',
        },
      },
      required: [],
    },
  },
  {
    name: 'get_student_profile',
    description: 'يعرض ملف المتدرب وحالته والتسجيلات والطلبات المرتبطة به.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        student_code: {
          type: Type.STRING,
          description: 'رمز المتدرب مثل STU-101.',
        },
      },
      required: ['student_code'],
    },
  },
  {
    name: 'get_academy_overview',
    description: 'يعرض ملخص الأكاديمية والدورات والطلبات والتسجيلات الحالية.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
      required: [],
    },
  },
  {
    name: 'check_student_status_and_clash',
    description: 'يتحقق من وجود المتدرب والشعبة، توفر المقاعد، ومخاطر الحالة الأكاديمية قبل التسجيل.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        student_code: {
          type: Type.STRING,
          description: 'رمز المتدرب مثل STU-101.',
        },
        target_section_id: {
          type: Type.INTEGER,
          description: 'رقم الشعبة المستهدفة.',
        },
      },
      required: ['student_code', 'target_section_id'],
    },
  },
  {
    name: 'create_approval_request',
    description: 'ينشئ طلب موافقة بشرية معلقاً (PENDING) ليقرره مدير الأكاديمية قبل التنفيذ النهائي.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        request_type: {
          type: Type.STRING,
          description: 'نوع الطلب مثل ENROLLMENT',
        },
        student_code: {
          type: Type.STRING,
          description: 'رمز الطالب مثل STU-101',
        },
        section_id: {
          type: Type.INTEGER,
          description: 'رقم الشعبة المطلوبة',
        },
        proposed_fee_jod: {
          type: Type.NUMBER,
          description: 'رسوم الدورة بالدينار الأردني',
        },
        summary_ar: {
          type: Type.STRING,
          description: 'ملخص عربي واضح لطلب التسجيل',
        },
      },
      required: ['request_type', 'student_code', 'section_id', 'proposed_fee_jod', 'summary_ar'],
    },
  },
];

let cachedAi: GoogleGenAI | null = null;
let cachedKey = '';

function getAiClient(apiKey: string): GoogleGenAI {
  if (cachedAi && cachedKey === apiKey) {
    return cachedAi;
  }
  cachedKey = apiKey;
  cachedAi = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedAi;
}

function executeTool(
  name: string,
  rawArgs: Record<string, unknown>,
  toolLogs: ToolLogEntry[],
  accessContext: AgentAccessContext,
) {
  let output: unknown;
  try {
    if (name === 'search_courses_and_sections') {
      output = searchCoursesAndSections(String(rawArgs.keyword ?? ''));
    } else if (name === 'get_student_profile') {
      const requestedCode = String(rawArgs.student_code ?? '').trim().toUpperCase();
      if (accessContext.role === 'student' && requestedCode !== accessContext.studentCode) {
        output = { ok: false, error: 'لا يمكنك الوصول إلى بيانات متدرب آخر.' };
      } else {
        output = getStudentProfile(requestedCode);
      }
    } else if (name === 'get_academy_overview') {
      output =
        accessContext.role === 'admin'
          ? getAcademyOverview()
          : {
              academy_name: store.settings.academy_name,
              academy_policy: store.settings.academy_policy,
              courses_count: store.courses.length,
              sections_count: store.sections.length,
              total_available_seats: store.sections.reduce(
                (sum, section) => sum + section.available_seats,
                0,
              ),
            };
    } else if (name === 'check_student_status_and_clash') {
      const requestedCode = String(rawArgs.student_code ?? '').trim().toUpperCase();
      if (accessContext.role === 'student' && requestedCode !== accessContext.studentCode) {
        output = { ok: false, error: 'لا يمكنك فحص حالة متدرب آخر.' };
      } else {
        output = checkStudentStatusAndClash(requestedCode, Number(rawArgs.target_section_id));
      }
    } else if (name === 'create_approval_request') {
      const requestedCode = String(rawArgs.student_code ?? '').trim().toUpperCase();
      if (accessContext.role === 'student' && requestedCode !== accessContext.studentCode) {
        output = { ok: false, error: 'لا يمكنك إنشاء طلب باسم متدرب آخر.' };
      } else {
        output = createApprovalRequest(
          String(rawArgs.request_type ?? 'ENROLLMENT'),
          requestedCode,
          Number(rawArgs.section_id),
          Number(rawArgs.proposed_fee_jod ?? 0),
          String(rawArgs.summary_ar ?? ''),
        );
      }
    } else {
      output = { error: `Unknown tool: ${name}` };
    }
  } catch (err) {
    output = { error: err instanceof Error ? err.message : String(err) };
  }
  toolLogs.push({ tool: name, args: rawArgs, output });
  return output;
}

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

export interface AgentAttachment {
  name: string;
  mimeType: string;
  size: number;
  dataUrl?: string;
}

function buildValidContents(
  chatHistory: ChatTurnInput[],
  userMessage: string,
  attachments: AgentAttachment[] = [],
): Content[] {
  const contents: Content[] = [];
  for (const msg of chatHistory.slice(-12)) {
    const text = String(msg.content || '').trim();
    if (!text) continue;
    const role: 'user' | 'model' = msg.role === 'user' ? 'user' : 'model';
    if (contents.length === 0 && role === 'model') {
      continue;
    }
    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts = [{ text: `${prev.parts?.[0]?.text || ''}\n${text}` }];
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  const parts: Part[] = [{ text: userMessage }];
  for (const attachment of attachments) {
    const dataUrlMatch = attachment.dataUrl?.match(/^data:[^;]+;base64,(.+)$/);
    if (dataUrlMatch && /^image\/|^application\/pdf$/.test(attachment.mimeType)) {
      parts.push({
        inlineData: {
          mimeType: attachment.mimeType,
          data: dataUrlMatch[1],
        },
      });
    } else {
      parts.push({
        text: `\n[ملف مرفق: ${attachment.name} (${attachment.mimeType}, ${attachment.size} bytes)]`,
      });
    }
  }

  const prev = contents[contents.length - 1];
  if (prev && prev.role === 'user') {
    prev.parts = [{ text: `${prev.parts?.[0]?.text || ''}\n${userMessage}` }, ...parts.slice(1)];
  } else {
    contents.push({
      role: 'user',
      parts,
    });
  }

  return contents;
}

function formatAgentError(err: unknown): { msg: string; friendlyReply: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const isAuthOrKeyError =
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('403') ||
    msg.includes('401');
  const friendlyReply = isAuthOrKeyError
    ? 'مفتاح `GEMINI_API_KEY` غير صالح أو لا يملك الصلاحية. يرجى التحقق منه في **Settings > Secrets**.'
    : `تعذر الاتصال بالنموذج حالياً (${msg}). يرجى التحقق من **Settings > Secrets** ثم المحاولة مرة أخرى.`;
  return { msg, friendlyReply };
}

function isRetryableApiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT')
  );
}

async function withApiRetry<T>(operation: () => Promise<T>, attempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (!isRetryableApiError(err) || attempt === attempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
  throw lastError;
}

function extractGroundingFromResponse(
  response: GenerateContentResponse,
  sourcesMap: Map<string, GroundingSource>,
  queriesSet: Set<string>,
): void {
  const metadata = response.candidates?.[0]?.groundingMetadata;
  if (!metadata) return;

  if (Array.isArray(metadata.webSearchQueries)) {
    for (const q of metadata.webSearchQueries) {
      const clean = String(q || '').trim();
      if (clean) queriesSet.add(clean);
    }
  }

  if (Array.isArray(metadata.groundingChunks)) {
    for (const chunk of metadata.groundingChunks) {
      const uri = chunk.web?.uri ? String(chunk.web.uri).trim() : '';
      if (!uri) continue;
      const title = chunk.web?.title ? String(chunk.web.title).trim() : uri;
      if (!sourcesMap.has(uri)) {
        sourcesMap.set(uri, { title, uri });
      }
    }
  }
}

function buildAgentConfig(
  useTools: boolean,
  thinkingLevel: ThinkingLevel,
  accessContext: AgentAccessContext,
) {
  return {
    systemInstruction: buildSystemInstructionWithLiveCatalog(accessContext),
    ...(useTools ? { tools: [{ functionDeclarations: TOOL_DECLARATIONS }] } : {}),
    thinkingConfig: { thinkingLevel },
  };
}

export interface AgentRunResult {
  reply: string;
  tool_logs: ToolLogEntry[];
  sources: GroundingSource[];
  searchQueries: string[];
  error?: string;
  suggestedActions: string[];
}

function buildSuggestedActions(userMessage: string, reply: string, toolLogs: ToolLogEntry[]): string[] {
  const context = `${userMessage}\n${reply}`.toLowerCase();
  const actions = new Set<string>();
  if (/دورة|course|شعبة|section/.test(context) || toolLogs.some((log) => log.tool === 'search_courses_and_sections')) {
    actions.add('اعرض لي أفضل الدورات المناسبة');
    actions.add('كيف يمكنني التسجيل؟');
  }
  if (/حالي|status|وضع|progress|تقدم/.test(context) || toolLogs.some((log) => log.tool === 'get_student_profile')) {
    actions.add('ما الخطوة التالية في خطتي؟');
  }
  if (/تسجيل|enroll|register|طلب/.test(context)) {
    actions.add('تحقق من متطلبات التسجيل');
  }
  actions.add('لخص لي الخيارات باختصار');
  return Array.from(actions).slice(0, 3);
}

export async function runAcadexAgentStream(
  userMessage: string,
  chatHistory: ChatTurnInput[] = [],
  onDelta: (delta: string) => void,
  accessContext: AgentAccessContext = { role: 'admin' },
  attachments: AgentAttachment[] = [],
): Promise<AgentRunResult> {
  const toolLogs: ToolLogEntry[] = [];
  const sourcesMap = new Map<string, GroundingSource>();
  const queriesSet = new Set<string>();
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    const reply =
      'مفتاح `GEMINI_API_KEY` غير مهيأ حالياً في إعدادات البيئة (**Settings > Secrets**). يرجى إضافته لتفعيل ردود الوكيل الذكي.';
    onDelta(reply);
    return {
      reply,
      tool_logs: toolLogs,
      sources: [],
      searchQueries: [],
      error: 'MISSING_API_KEY',
      suggestedActions: [],
    };
  }

  const { model, thinkingLevel, useTools } = selectFastModelAndThinking(userMessage, chatHistory);

  try {
    const ai = getAiClient(apiKey);
    const contents = buildValidContents(chatHistory, userMessage, attachments);

    const config = buildAgentConfig(useTools, thinkingLevel, accessContext);

    const maxSteps = 5;
    let step = 0;
    let fullText = '';

    while (step <= maxSteps) {
      const stream = await withApiRetry(() =>
        ai.models.generateContentStream({
          model,
          contents,
          config,
        }),
      );

      const collectedCalls: FunctionCall[] = [];
      const collectedParts: Part[] = [];
      let turnText = '';

      for await (const chunk of stream) {
        const c = chunk as GenerateContentResponse;
        extractGroundingFromResponse(c, sourcesMap, queriesSet);
        const delta = c.text || '';
        if (delta) {
          turnText += delta;
          onDelta(delta);
        }
        if (c.functionCalls && c.functionCalls.length > 0) {
          collectedCalls.push(...c.functionCalls);
        }
        const parts = c.candidates?.[0]?.content?.parts;
        if (parts && parts.length > 0) {
          collectedParts.push(...parts);
        }
      }

      if (turnText) {
        fullText += turnText;
      }

      if (collectedCalls.length === 0 || step >= maxSteps) {
        break;
      }

      step += 1;
      contents.push({
        role: 'model',
        parts:
          collectedParts.length > 0
            ? collectedParts
            : collectedCalls.map((fc) => ({ functionCall: fc })),
      });

      const toolResponseParts: Part[] = [];
      for (const fc of collectedCalls) {
        const fnName = fc.name || '';
        const fnArgs = (fc.args || {}) as Record<string, unknown>;
        const result = executeTool(fnName, fnArgs, toolLogs, accessContext);
        toolResponseParts.push({
          functionResponse: {
            id: fc.id,
            name: fnName,
            response: { result },
          },
        });
      }

      contents.push({
        role: 'user',
        parts: toolResponseParts,
      });
    }

    const sources = Array.from(sourcesMap.values());
    const searchQueries = Array.from(queriesSet);

    const finalText = fullText.trim();
    if (!finalText) {
      const fallback = 'تمت المعالجة، ولكن لم يصل رد نصي من النموذج. يرجى إعادة المحاولة.';
      onDelta(fallback);
      return {
        reply: fallback,
        tool_logs: toolLogs,
        sources,
        searchQueries,
        suggestedActions: [],
      };
    }
    return {
      reply: finalText,
      tool_logs: toolLogs,
      sources,
      searchQueries,
      suggestedActions: buildSuggestedActions(userMessage, finalText, toolLogs),
    };
  } catch (err) {
    const { msg, friendlyReply } = formatAgentError(err);
    toolLogs.push({ api_error: msg });
    onDelta(friendlyReply);
    return {
      reply: friendlyReply,
      tool_logs: toolLogs,
      sources: [],
      searchQueries: [],
      error: msg,
      suggestedActions: [],
    };
  }
}

export async function runAcadexAgent(
  userMessage: string,
  chatHistory: ChatTurnInput[] = [],
  accessContext: AgentAccessContext = { role: 'admin' },
  attachments: AgentAttachment[] = [],
): Promise<AgentRunResult> {
  const toolLogs: ToolLogEntry[] = [];
  const sourcesMap = new Map<string, GroundingSource>();
  const queriesSet = new Set<string>();
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  if (!apiKey) {
    return {
      reply: 'مفتاح `GEMINI_API_KEY` غير مهيأ حالياً في إعدادات البيئة (**Settings > Secrets**). يرجى إضافته لتفعيل ردود الوكيل الذكي.',
      tool_logs: toolLogs,
      sources: [],
      searchQueries: [],
      error: 'MISSING_API_KEY',
      suggestedActions: [],
    };
  }

  const { model, thinkingLevel, useTools } = selectFastModelAndThinking(userMessage, chatHistory);

  try {
    const ai = getAiClient(apiKey);
    const contents = buildValidContents(chatHistory, userMessage, attachments);

    const config = buildAgentConfig(useTools, thinkingLevel, accessContext);

    let response = await withApiRetry(() =>
      ai.models.generateContent({
        model,
        contents,
        config,
      }),
    );
    extractGroundingFromResponse(response, sourcesMap, queriesSet);

    const maxSteps = 5;
    let step = 0;
    while (response.functionCalls && response.functionCalls.length > 0 && step < maxSteps) {
      step += 1;
      const modelContent = response.candidates?.[0]?.content;
      if (modelContent) {
        contents.push(modelContent);
      }

      const toolResponseParts: Part[] = [];
      for (const fc of response.functionCalls) {
        const fnName = fc.name || '';
        const fnArgs = (fc.args || {}) as Record<string, unknown>;
        const result = executeTool(fnName, fnArgs, toolLogs, accessContext);
        toolResponseParts.push({
          functionResponse: {
            id: fc.id,
            name: fnName,
            response: { result },
          },
        });
      }

      contents.push({
        role: 'user',
        parts: toolResponseParts,
      });

      response = await withApiRetry(() =>
        ai.models.generateContent({
          model,
          contents,
          config,
        }),
      );
      extractGroundingFromResponse(response, sourcesMap, queriesSet);
    }

    const finalText = (response.text || '').trim();
    return {
      reply: finalText || 'تمت المعالجة، ولكن لم يصل رد نصي من النموذج. يرجى إعادة المحاولة.',
      tool_logs: toolLogs,
      sources: Array.from(sourcesMap.values()),
      searchQueries: Array.from(queriesSet),
      suggestedActions: buildSuggestedActions(userMessage, finalText, toolLogs),
    };
  } catch (err) {
    const { msg, friendlyReply } = formatAgentError(err);
    toolLogs.push({ api_error: msg });
    return {
      reply: friendlyReply,
      tool_logs: toolLogs,
      sources: [],
      searchQueries: [],
      error: msg,
      suggestedActions: [],
    };
  }
}

export async function summarizeSubjectNotes(
  subjectTitle: string,
  rawNotes: string,
): Promise<{ ok: boolean; summary?: string; keyPoints?: string[]; error?: string }> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      error: 'مفتاح GEMINI_API_KEY غير مهيأ حالياً في Settings > Secrets لتشغيل التلخيص التلقائي؛ يمكنك كتابة وحفظ ملخصك يدوياً أدناه.',
    };
  }

  const envModel = (process.env.ACADEX_MODEL || '').trim();
  const model = envModel && envModel !== 'gemini-4-hydrogen' ? envModel : 'gemini-3.5-flash-lite';

  try {
    const ai = getAiClient(apiKey);

    const response = await ai.models.generateContent({
      model,
      contents: `المادة: ${subjectTitle || 'مادة دراسية'}\n\nالنص المطلوب تلخيصه:\n${rawNotes}`,
      config: {
        systemInstruction:
          'You are an academic assistant specializing in summarizing study notes. Reply in the same language as the input notes (English or Arabic). Return JSON with summary (clear structured summary) and keyPoints (array of 3 to 6 concise review points).',
        thinkingConfig: {
          thinkingLevel: model === 'gemini-3.5-flash-lite' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: 'الملخص المنظم للمادة' },
            keyPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'أهم المفاهيم ونقاط المراجعة',
            },
          },
          required: ['summary', 'keyPoints'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim()) as {
      summary?: string;
      keyPoints?: string[];
    };

    return {
      ok: true,
      summary: String(parsed.summary || '').trim(),
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints.map(String) : [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `تعذر التلخيص التلقائي (${msg}). تأكد من صلاحية GEMINI_API_KEY في Settings > Secrets.`,
    };
  }
}

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fetch from "node-fetch";
import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, ".data");
const SESSIONS_FILE = path.join(DATA_DIR, "notion-sessions.json");
const IS_PRODUCTION = process.env.NODE_ENV === "production";

const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const ALLOWED_ORIGINS = new Set(
  [
    process.env.FRONTEND_ORIGIN,
    ...(process.env.ALLOWED_ORIGINS || "").split(","),
    ...DEFAULT_ALLOWED_ORIGINS,
  ]
    .map((origin) => String(origin || "").trim())
    .filter(Boolean)
);

const rateLimitBuckets = new Map();

const app = express();

function isAllowedOrigin(origin) {
  if (!origin) {
    return !IS_PRODUCTION;
  }

  return ALLOWED_ORIGINS.has(origin);
}

function corsOriginDelegate(origin, callback) {
  if (isAllowedOrigin(origin)) {
    return callback(null, true);
  }

  return callback(new Error("Origin not allowed by CORS"));
}

function getClientKey(req) {
  const forwardedFor = req.headers["x-forwarded-for"];
  if (typeof forwardedFor === "string" && forwardedFor.trim()) {
    return forwardedFor.split(",")[0].trim();
  }

  return req.ip || "unknown";
}

function applyRateLimit({ windowMs, maxRequests, label }) {
  return (req, res, next) => {
    const key = `${label}:${getClientKey(req)}`;
    const now = Date.now();
    const bucket = rateLimitBuckets.get(key);

    if (!bucket || now - bucket.startedAt >= windowMs) {
      rateLimitBuckets.set(key, { startedAt: now, count: 1 });
      return next();
    }

    if (bucket.count >= maxRequests) {
      return res.status(429).json({ error: "Too many requests. Please wait a moment and try again." });
    }

    bucket.count += 1;
    rateLimitBuckets.set(key, bucket);
    next();
  };
}

function requireTrustedOrigin(req, res, next) {
  const origin = req.headers.origin;

  if (isAllowedOrigin(origin)) {
    return next();
  }

  return res.status(403).json({ error: "Request origin is not allowed." });
}

app.use(cors({ origin: corsOriginDelegate }));
app.use(express.json({ limit: "10mb" }));

// ── Notion MCP helper ─────────────────────────────────────────────────────
const NOTION_TOKEN = process.env.NOTION_TOKEN;
const NOTION_CONTEXTS_DB = process.env.NOTION_CONTEXTS_DB;
const NOTION_MESSAGES_DB = process.env.NOTION_MESSAGES_DB;
const NOTION_CLIENT_ID = process.env.NOTION_CLIENT_ID;
const NOTION_CLIENT_SECRET = process.env.NOTION_CLIENT_SECRET;
const NOTION_REDIRECT_URI = process.env.NOTION_REDIRECT_URI;
const NOTION_API = "https://api.notion.com/v1";
const CONTEXTS_NAME_PROPERTY = "Name";
const DAILY_RECAP_PREFIX = "daily-recap-";
const SUPPORTED_STATUS_NAMES = new Set(["Active", "Blocked", "Waiting", "Done"]);
const OWNER_SEPARATOR = "::";

const notionHeaders = {
  "Authorization": `Bearer ${NOTION_TOKEN}`,
  "Content-Type": "application/json",
  "Notion-Version": "2022-06-28",
};

async function readNotionSessions() {
  try {
    const raw = await readFile(SESSIONS_FILE, "utf8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }
    throw error;
  }
}

async function writeNotionSessions(sessions) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(SESSIONS_FILE, JSON.stringify(sessions, null, 2), "utf8");
}

async function createNotionSession(tokenData) {
  const sessions = await readNotionSessions();
  const sessionId = randomUUID();
  sessions[sessionId] = {
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token || null,
    workspaceId: tokenData.workspace_id || null,
    workspaceName: tokenData.workspace_name || null,
    workspaceIcon: tokenData.workspace_icon || null,
    botId: tokenData.bot_id || null,
    owner: tokenData.owner || null,
    duplicatedTemplateId: tokenData.duplicated_template_id || null,
    createdAt: new Date().toISOString(),
  };
  await writeNotionSessions(sessions);
  return { sessionId, session: sessions[sessionId] };
}

async function deleteNotionSession(sessionId) {
  const sessions = await readNotionSessions();
  if (!sessions[sessionId]) {
    return;
  }
  delete sessions[sessionId];
  await writeNotionSessions(sessions);
}

async function getNotionSession(sessionId) {
  if (!sessionId) {
    return null;
  }
  const sessions = await readNotionSessions();
  return sessions[sessionId] || null;
}

function buildNotionHeaders(accessToken = NOTION_TOKEN) {
  return {
    ...notionHeaders,
    Authorization: `Bearer ${accessToken}`,
  };
}

function notionOAuthConfigured() {
  return Boolean(NOTION_CLIENT_ID && NOTION_CLIENT_SECRET && NOTION_REDIRECT_URI);
}

function buildNotionOAuthUrl(state) {
  const params = new URLSearchParams({
    owner: "user",
    client_id: NOTION_CLIENT_ID,
    redirect_uri: NOTION_REDIRECT_URI,
    response_type: "code",
    state,
  });

  return `https://api.notion.com/v1/oauth/authorize?${params.toString()}`;
}

async function notionMCP(endpoint, method = "GET", body = null, accessToken = NOTION_TOKEN) {
  const res = await fetch(`${NOTION_API}${endpoint}`, {
    method,
    headers: buildNotionHeaders(accessToken),
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data?.message || "Notion request failed");
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

async function requireNotionSession(req) {
  const sessionId = req.headers["x-pickup-session"];
  const session = await getNotionSession(sessionId);

  if (!session?.accessToken) {
    const error = new Error("Notion login required");
    error.status = 401;
    throw error;
  }

  return { sessionId, session };
}

async function exchangeNotionOAuthCode(code) {
  const credentials = Buffer.from(`${NOTION_CLIENT_ID}:${NOTION_CLIENT_SECRET}`).toString("base64");

  const res = await fetch(`${NOTION_API}/oauth/token`, {
    method: "POST",
    headers: {
      "Authorization": `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      grant_type: "authorization_code",
      code,
      redirect_uri: NOTION_REDIRECT_URI,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data?.error_description || data?.error || "Notion OAuth failed");
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

async function replaceNotionPageChildren(pageId, children, accessToken = NOTION_TOKEN) {
  const existingChildren = await notionMCP(`/blocks/${pageId}/children?page_size=100`, "GET", null, accessToken);

  await Promise.all(
    (existingChildren.results || []).map((block) =>
      notionMCP(`/blocks/${block.id}`, "PATCH", { archived: true }, accessToken)
    )
  );

  if (children.length > 0) {
    await notionMCP(`/blocks/${pageId}/children`, "PATCH", { children }, accessToken);
  }
}

function normalizeStatusName(status) {
  const normalized = String(status || "").trim().toLowerCase();
  const mappedStatus =
    normalized === "blocked"
      ? "Blocked"
      : normalized === "waiting"
        ? "Waiting"
        : normalized === "done"
          ? "Done"
          : "Active";

  return SUPPORTED_STATUS_NAMES.has(mappedStatus) ? mappedStatus : "Active";
}

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function getOwnerKey(req) {
  return String(req.headers["x-pickup-owner"] || "guest").trim() || "guest";
}

function getOwnerName(req) {
  return String(req.headers["x-pickup-owner-name"] || "Guest").trim() || "Guest";
}

function buildScopedContextId(ownerKey, contextId) {
  return `${ownerKey}${OWNER_SEPARATOR}${String(contextId)}`;
}

function parseScopedContextId(scopedContextId) {
  const raw = String(scopedContextId || "");
  const separatorIndex = raw.indexOf(OWNER_SEPARATOR);

  if (separatorIndex === -1) {
    return { ownerKey: "guest", contextId: raw };
  }

  return {
    ownerKey: raw.slice(0, separatorIndex) || "guest",
    contextId: raw.slice(separatorIndex + OWNER_SEPARATOR.length),
  };
}

function buildDailyRecapContextId(ownerKey, dateKey) {
  return `${DAILY_RECAP_PREFIX}${ownerKey}${OWNER_SEPARATOR}${dateKey}`;
}

function isDailyRecapContextId(contextId) {
  return String(contextId || "").startsWith(DAILY_RECAP_PREFIX);
}

function richTextToPlainText(richText = []) {
  return (Array.isArray(richText) ? richText : []).map((item) => item?.plain_text || item?.text?.content || "").join("");
}

function extractParagraphText(block) {
  if (!block) return "";
  if (block.type === "paragraph") return richTextToPlainText(block.paragraph?.rich_text);
  if (block.type === "heading_2") return richTextToPlainText(block.heading_2?.rich_text);
  if (block.type === "bulleted_list_item") return richTextToPlainText(block.bulleted_list_item?.rich_text);
  if (block.type === "numbered_list_item") return richTextToPlainText(block.numbered_list_item?.rich_text);
  return "";
}

function buildContextChildren(context, notesText, milestoneText, aiSummary) {
  return [
    {
      object: "block",
      type: "heading_2",
      heading_2: { rich_text: [{ text: { content: "Notes" } }] },
    },
    {
      object: "block",
      type: "paragraph",
      paragraph: { rich_text: [{ text: { content: notesText } }] },
    },
    {
      object: "block",
      type: "heading_2",
      heading_2: { rich_text: [{ text: { content: "Milestones" } }] },
    },
    {
      object: "block",
      type: "paragraph",
      paragraph: { rich_text: [{ text: { content: milestoneText } }] },
    },
    {
      object: "block",
      type: "heading_2",
      heading_2: { rich_text: [{ text: { content: "Next Step" } }] },
    },
    {
      object: "block",
      type: "paragraph",
      paragraph: { rich_text: [{ text: { content: context.nextSteps?.[0] || "Not set" } }] },
    },
    {
      object: "block",
      type: "heading_2",
      heading_2: { rich_text: [{ text: { content: "AI Summary" } }] },
    },
    {
      object: "block",
      type: "paragraph",
      paragraph: { rich_text: [{ text: { content: aiSummary || "No AI summary yet" } }] },
    },
  ];
}

async function upsertDailyRecapPage(ownerKey, accessToken = NOTION_TOKEN) {
  const today = getTodayDateKey();
  const dailyContextId = buildDailyRecapContextId(ownerKey, today);

  const [search, allContextsData] = await Promise.all([
    notionMCP(`/databases/${NOTION_CONTEXTS_DB}/query`, "POST", {
      filter: {
        property: "Context ID",
        rich_text: { equals: dailyContextId },
      },
    }, accessToken),
    notionMCP(`/databases/${NOTION_CONTEXTS_DB}/query`, "POST", {
      sorts: [{ property: "Last Active", direction: "descending" }],
    }, accessToken),
  ]);

  const todayContexts = (allContextsData.results || [])
    .filter((page) => {
      const rawContextId = page.properties?.["Context ID"]?.rich_text?.[0]?.plain_text || "";
      const { ownerKey: pageOwnerKey } = parseScopedContextId(rawContextId);
      const lastActive = page.properties?.["Last Active"]?.date?.start || "";
      return pageOwnerKey === ownerKey && !isDailyRecapContextId(rawContextId) && lastActive.startsWith(today);
    })
    .slice(0, 12);

  const recapChildren =
    todayContexts.length > 0
      ? todayContexts.flatMap((page) => {
          const title = page.properties?.[CONTEXTS_NAME_PROPERTY]?.title?.[0]?.plain_text || "Untitled";
          const status = page.properties?.["Status"]?.select?.name || "Active";
          const nextStep = page.properties?.["Next Step"]?.rich_text?.[0]?.plain_text || "Not set";
          const lastActive = page.properties?.["Last Active"]?.date?.start || today;
          return [
            {
              object: "block",
              type: "heading_2",
              heading_2: { rich_text: [{ text: { content: title } }] },
            },
            {
              object: "block",
              type: "bulleted_list_item",
              bulleted_list_item: {
                rich_text: [{ text: { content: `Status: ${status}` } }],
              },
            },
            {
              object: "block",
              type: "bulleted_list_item",
              bulleted_list_item: {
                rich_text: [{ text: { content: `Last active: ${lastActive}` } }],
              },
            },
            {
              object: "block",
              type: "bulleted_list_item",
              bulleted_list_item: {
                rich_text: [{ text: { content: `Next step: ${nextStep}` } }],
              },
            },
          ];
        })
      : [
          {
            object: "block",
            type: "paragraph",
            paragraph: {
              rich_text: [{ text: { content: "No synced contexts yet for today." } }],
            },
          },
        ];

  const recapPayload = {
    properties: {
      [CONTEXTS_NAME_PROPERTY]: {
        title: [{ text: { content: `Daily recap - ${today}` } }],
      },
      "Context ID": {
        rich_text: [{ text: { content: dailyContextId } }],
      },
      "Last Active": {
        date: { start: new Date().toISOString() },
      },
      "Next Step": {
        rich_text: [{ text: { content: todayContexts[0]?.properties?.["Next Step"]?.rich_text?.[0]?.plain_text || "" } }],
      },
      "Status": {
        select: { name: "Done" },
      },
    },
    children: recapChildren,
  };

  if (search.results?.length > 0) {
    const pageId = search.results[0].id;
    await notionMCP(`/pages/${pageId}`, "PATCH", { properties: recapPayload.properties }, accessToken);
    await replaceNotionPageChildren(pageId, recapPayload.children, accessToken);
    return { pageId, created: false };
  }

  const createdPage = await notionMCP("/pages", "POST", {
    parent: { database_id: NOTION_CONTEXTS_DB },
    ...recapPayload,
  }, accessToken);

  return { pageId: createdPage.id, created: true };
}

async function parseContextPage(page, accessToken = NOTION_TOKEN) {
  const pageId = page.id;
  const title = page.properties?.[CONTEXTS_NAME_PROPERTY]?.title?.[0]?.plain_text || "Untitled";
  const scopedContextId = page.properties?.["Context ID"]?.rich_text?.[0]?.plain_text || pageId;
  const { ownerKey, contextId } = parseScopedContextId(scopedContextId);
  const lastActive = page.properties?.["Last Active"]?.date?.start || null;
  const nextStep = page.properties?.["Next Step"]?.rich_text?.[0]?.plain_text || "";
  const status = page.properties?.["Status"]?.select?.name || "Active";

  const children = await notionMCP(`/blocks/${pageId}/children?page_size=100`, "GET", null, accessToken);
  const notes = [];
  const milestones = [];
  let aiSummary = "";
  let currentSection = "";

  for (const block of children.results || []) {
    if (block.type === "heading_2") {
      currentSection = extractParagraphText(block).trim().toLowerCase();
      continue;
    }

    const text = extractParagraphText(block).trim();
    if (!text) continue;

    if (currentSection.includes("milestone")) {
      text.split("\n").map((line) => line.replace(/^\d+\.\s*/, "").trim()).filter(Boolean).forEach((line) => {
        milestones.push({ text: line, time: "" });
      });
    } else if (currentSection.includes("ai summary")) {
      aiSummary = text;
    } else if (currentSection.includes("note")) {
      text.split("\n").map((line) => line.trim()).filter(Boolean).forEach((line) => {
        notes.push({ text: line, time: "" });
      });
    }
  }

  return {
    notionPageId: pageId,
    id: /^\d+$/.test(String(contextId)) ? Number(contextId) : contextId,
    ownerKey,
    title,
    notes,
    milestones,
    nextSteps: nextStep ? [nextStep] : [],
    lastActive,
    status: status.toLowerCase(),
    summary: aiSummary,
    syncStatus: "synced",
  };
}

app.get("/api/auth/notion/url", (req, res) => {
  if (!notionOAuthConfigured()) {
    return res.status(503).json({ error: "Notion login is not configured yet." });
  }

  const state = String(req.query.state || "");
  if (!state) {
    return res.status(400).json({ error: "Missing login state." });
  }

  res.json({ url: buildNotionOAuthUrl(state) });
});

app.post("/api/auth/notion/callback", async (req, res) => {
  try {
    if (!notionOAuthConfigured()) {
      return res.status(503).json({ error: "Notion login is not configured yet." });
    }

    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ error: "Missing authorization code." });
    }

    const tokenData = await exchangeNotionOAuthCode(code);
    const { sessionId, session } = await createNotionSession(tokenData);

    res.json({
      sessionId,
      workspaceId: session.workspaceId,
      workspaceName: session.workspaceName || "Notion workspace",
      workspaceIcon: session.workspaceIcon,
      botId: session.botId,
      ownerName: session.owner?.user?.name || session.workspaceName || "Notion user",
      ownerAvatarUrl: session.owner?.user?.avatar_url || null,
    });
  } catch (error) {
    console.error("Notion auth error:", error);
    res.status(error?.status || 500).json({
      error: error?.data?.error_description || error?.data?.error || "Notion login failed",
    });
  }
});

app.post("/api/auth/notion/logout", async (req, res) => {
  try {
    const sessionId = req.headers["x-pickup-session"];
    if (sessionId) {
      await deleteNotionSession(sessionId);
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Notion logout error:", error);
    res.status(500).json({ error: "Notion logout failed" });
  }
});

// ── AI endpoint ───────────────────────────────────────────────────────────
// NOTE: Only ONE /api/ai handler. The duplicate at the bottom was the bug —
// Express uses the LAST matching route, which had no JSON prompt structure,
// so the model returned plain text and parsed.reply was always empty.

app.use("/api/ai", requireTrustedOrigin, applyRateLimit({ windowMs: 60_000, maxRequests: 20, label: "ai" }));
app.use("/api/notion/sync-context", requireTrustedOrigin, applyRateLimit({ windowMs: 60_000, maxRequests: 30, label: "sync-context" }));
app.use("/api/notion/contact", requireTrustedOrigin, applyRateLimit({ windowMs: 60_000, maxRequests: 10, label: "contact" }));
app.use("/api/notion/contexts", requireTrustedOrigin, applyRateLimit({ windowMs: 60_000, maxRequests: 20, label: "contexts" }));
app.use("/api/notion/today-recap", requireTrustedOrigin, applyRateLimit({ windowMs: 60_000, maxRequests: 20, label: "recap" }));
app.use("/api/notion/status", requireTrustedOrigin, applyRateLimit({ windowMs: 60_000, maxRequests: 20, label: "status" }));

const AVAILABLE_MODELS = [
  "openrouter/free",
  "nvidia/nemotron-nano-9b-v2:free",
  "stepfun/step-3.5-flash:free",
  "arcee-ai/trinity-mini:free",
  "openai/gpt-oss-20b:free",
];

function buildModelCandidates(requestedModel) {
  const candidates = [requestedModel, ...AVAILABLE_MODELS].filter(Boolean);
  return [...new Set(candidates)];
}

async function callOpenRouterWithFallback(modelCandidates, prompt) {
  let lastError = null;

  for (const candidateModel of modelCandidates) {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://pickup.app",
        "X-Title": "PickUp",
      },
      body: JSON.stringify({
        model: candidateModel,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });

    const data = await response.json();
    console.log("OpenRouter status:", response.status, "model:", candidateModel);

    if (response.ok) {
      return { data, model: candidateModel };
    }

    lastError = {
      status: response.status,
      model: candidateModel,
      data,
    };

    console.warn("OpenRouter model failed:", candidateModel, response.status, data);

    if (![404, 429, 500, 502, 503, 504].includes(response.status)) {
      break;
    }
  }

  throw lastError || new Error("OpenRouter request failed");
}

app.post("/api/ai", async (req, res) => {
  try {
    const { messages, title, model, contextSnapshot = {} } = req.body;

    const modelCandidates = buildModelCandidates(model);

    console.log("Requested model:", model);
    console.log("Title:", title);

    const priorMilestones = (contextSnapshot.milestones || [])
      .map((m, i) => `${i + 1}. ${m.text}`)
      .join("\n") || "No milestones yet";

    const currentNextStep = contextSnapshot.nextSteps?.[0] || "Not set";

    const recentNotes = (contextSnapshot.notes || [])
      .slice(-8)
      .map((note, i) => {
        const text = typeof note === "object" ? note.text : note;
        const role = note?.ai ? "AI" : note?.system ? "System" : "User";
        return `${i + 1}. [${role}] ${text}`;
      })
      .join("\n") || "No saved notes yet";

    let prompt = `
You are PickUp — a calm, focused AI that helps knowledge workers stay in their thinking.
You are NOT a chatbot. You speak briefly, clearly, and only when useful.

Context title: ${title}

Saved milestones:
${priorMilestones}

Saved next step:
${currentNextStep}

Recent saved notes:
${recentNotes}

User thoughts so far (in order):
${messages.map((m, i) => `${i + 1}. ${m}`).join("\n")}

Your job — respond in THREE parts:

1. "reply": A short, conversational 1-2 sentence response to the user's latest thought.
   - Acknowledge what they just said, use the saved context when it helps, and give actual help immediately.
   - If they seem to be returning after a gap, summarize where they left off before guiding them.
   - Prefer direct reminders, summaries, suggestions, or recommendations over asking a follow-up question.
   - Only ask a question if it is truly necessary to move forward and you cannot offer a useful next step without it.
   - Sound like a calm collaborator, not an assistant. No filler phrases.

2. "milestone": A single short bullet (under 10 words) capturing what was just accomplished or decided.
   - Only include it if something meaningful was done, decided, fixed, resolved, or clarified. Otherwise return null.
   - Make it something worth remembering tomorrow.
   - Examples: "Decided to fix login flow first", "Found Notion sync bug"

3. "next_step": One clear, actionable next step based on everything so far. 1 sentence max.
   - Prefer a concrete continuation of the current work, not generic advice.

Return ONLY this JSON. No markdown, no code fences, no explanation before or after:
{
  "reply": "...",
  "milestone": "..." or null,
  "next_step": "..."
}
`;

    prompt += `

Additional behavior rules:
- Be warm, engaging, and genuinely helpful.
- This app is multi-purpose. The user may be resuming coding, studying, cooking, planning, journaling, home tasks, creative work, or everyday life.
- Do not assume the topic is coding unless the saved notes clearly show that.
- If the user sounds lost, gently remind them where they left off in simple language.
- Make replies feel encouraging and easy to continue, not stiff or robotic.
- Help first. Do not bounce the user back with a question when you can already summarize or suggest something useful.
- When possible, the reply should be a statement or recommendation, not a question.
- Keep the next step specific to the user's actual context.
- Only create a milestone when there is real progress, a clear decision, or something worth remembering later.
`;

    console.log("Calling OpenRouter API with candidates:", modelCandidates);
    console.log("API Key present:", process.env.OPENROUTER_API_KEY ? "YES" : "NO");

    const { data, model: resolvedModel } = await callOpenRouterWithFallback(modelCandidates, prompt);
    console.log("OpenRouter resolved model:", resolvedModel);
    console.log("OpenRouter raw data:", JSON.stringify(data, null, 2));

    let text = data.choices?.[0]?.message?.content || "{}";
    console.log("Raw content from model:", text);

    // Strip markdown code fences if model ignores instructions
    text = text.replace(/```json|```/g, "").trim();

    // Extract just the JSON object in case model adds preamble text
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    text = jsonMatch ? jsonMatch[0] : "{}";

    console.log("Final JSON to return:", text);
    res.json({ result: text, model: resolvedModel });

  } catch (error) {
    console.error("AI ERROR:", error);
    res.status(error?.status || 500).json({
      error: error?.data?.error?.message || error?.data?.message || "AI failed",
      model: error?.model || null,
    });
  }
});

// ── Notion: sync context ──────────────────────────────────────────────────
app.post("/api/notion/sync-context", async (req, res) => {
  try {
    const { context } = req.body;
    if (!context) return res.status(400).json({ error: "No context provided" });
    const ownerKey = getOwnerKey(req);
    const scopedContextId = buildScopedContextId(ownerKey, context.id);

    const search = await notionMCP("/databases/" + NOTION_CONTEXTS_DB + "/query", "POST", {
      filter: {
        property: "Context ID",
        rich_text: { equals: scopedContextId },
      },
    });

    const milestoneText = (context.milestones || [])
      .map((m, i) => `${i + 1}. ${m.text}`)
      .join("\n") || "No milestones yet";

    const notesText = (context.notes || [])
      .filter(n => !n?.system)
      .map(n => typeof n === "object" ? n.text : n)
      .join("\n") || "No notes yet";

    const latestAiSummary = [...(context.notes || [])]
      .reverse()
      .find((note) => note?.ai)?.text || "";

    const pageBody = {
      properties: {
        [CONTEXTS_NAME_PROPERTY]: {
          title: [{ text: { content: context.title } }],
        },
        "Context ID": {
          rich_text: [{ text: { content: scopedContextId } }],
        },
        "Last Active": {
          date: { start: context.lastActive || new Date().toISOString() },
        },
        "Next Step": {
          rich_text: [{ text: { content: context.nextSteps?.[0] || "" } }],
        },
        "Status": {
          select: { name: normalizeStatusName(context.status) },
        },
      },
      children: [
        {
          object: "block",
          type: "heading_2",
          heading_2: { rich_text: [{ text: { content: "📝 Notes" } }] },
        },
        {
          object: "block",
          type: "paragraph",
          paragraph: { rich_text: [{ text: { content: notesText } }] },
        },
        {
          object: "block",
          type: "heading_2",
          heading_2: { rich_text: [{ text: { content: "🏆 Milestones" } }] },
        },
        {
          object: "block",
          type: "paragraph",
          paragraph: { rich_text: [{ text: { content: milestoneText } }] },
        },
        {
          object: "block",
          type: "heading_2",
          heading_2: { rich_text: [{ text: { content: "⚡ Next Step" } }] },
        },
        {
          object: "block",
          type: "paragraph",
          paragraph: { rich_text: [{ text: { content: context.nextSteps?.[0] || "Not set" } }] },
        },
      ],
    };

    let result;

    if (search.results?.length > 0) {
      const pageId = search.results[0].id;
      result = await notionMCP("/pages/" + pageId, "PATCH", {
        properties: pageBody.properties,
      });
      await replaceNotionPageChildren(pageId, pageBody.children);
      console.log("Notion: updated context", context.title);
    } else {
      result = await notionMCP("/pages", "POST", {
        parent: { database_id: NOTION_CONTEXTS_DB },
        ...pageBody,
      });
      console.log("Notion: created context", context.title);
    }

    const recap = await upsertDailyRecapPage(ownerKey);

    res.json({ success: true, notionPageId: result.id, recapPageId: recap.pageId });

  } catch (error) {
    console.error("Notion sync error:", error);
    res.status(error?.status || 500).json({ error: error?.data?.message || error?.message || "Notion sync failed" });
  }
});

// ── Notion: contact form ──────────────────────────────────────────────────
app.post("/api/notion/contact", async (req, res) => {
  try {
    const { name, email, message, reason } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const result = await notionMCP("/pages", "POST", {
      parent: { database_id: NOTION_MESSAGES_DB },
      properties: {
        "Name": {
          title: [{ text: { content: name } }],
        },
        "Email": {
          email: email,
        },
        "Reason": {
          select: { name: reason || "General" },
        },
        "Date": {
          date: { start: new Date().toISOString() },
        },
      },
      children: [
        {
          object: "block",
          type: "paragraph",
          paragraph: {
            rich_text: [{ text: { content: message } }],
          },
        },
      ],
    });

    console.log("Notion: contact saved from", name);
    res.json({ success: true });

  } catch (error) {
    console.error("Notion contact error:", error);
    res.status(500).json({ error: "Failed to save message" });
  }
});

// ── Notion: get all contexts ──────────────────────────────────────────────
app.get("/api/notion/contexts", async (req, res) => {
  try {
    const ownerKey = getOwnerKey(req);
    const data = await notionMCP("/databases/" + NOTION_CONTEXTS_DB + "/query", "POST", {
      filter: {
        property: "Context ID",
        rich_text: { starts_with: `${ownerKey}${OWNER_SEPARATOR}` },
      },
      sorts: [{ property: "Last Active", direction: "descending" }],
    });

    const contextPages = (data.results || []).filter((page) => {
      const contextId = page.properties?.["Context ID"]?.rich_text?.[0]?.plain_text || "";
      return !isDailyRecapContextId(contextId);
    });

    const contexts = await Promise.all(contextPages.map((page) => parseContextPage(page)));

    res.json({ contexts });

  } catch (error) {
    console.error("Notion fetch error:", error);
    res.status(error?.status || 500).json({ error: error?.data?.message || error?.message || "Failed to fetch from Notion" });
  }
});

// ── Notion: status check ──────────────────────────────────────────────────
app.get("/api/notion/today-recap", async (req, res) => {
  try {
    const ownerKey = getOwnerKey(req);
    const today = getTodayDateKey();
    const contextId = buildDailyRecapContextId(ownerKey, today);
    const data = await notionMCP(`/databases/${NOTION_CONTEXTS_DB}/query`, "POST", {
      filter: {
        property: "Context ID",
        rich_text: { equals: contextId },
      },
    });

    const page = data.results?.[0];
    if (!page) {
      return res.json({ pageId: null, title: `Daily recap - ${today}`, url: "" });
    }

    const pageId = page.id;
    res.json({
      pageId,
      title: page.properties?.[CONTEXTS_NAME_PROPERTY]?.title?.[0]?.plain_text || `Daily recap - ${today}`,
      url: `https://www.notion.so/${String(pageId).replace(/-/g, "")}`,
    });
  } catch (error) {
    console.error("Notion recap fetch error:", error);
    res.status(error?.status || 500).json({ error: error?.data?.message || error?.message || "Failed to fetch today's recap" });
  }
});

app.get("/api/notion/status", async (req, res) => {
  try {
    const data = await notionMCP("/users/me");
    res.json({ connected: true, user: data.name || "Connected" });
  } catch (error) {
    res.json({ connected: false });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

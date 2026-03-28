const KEY = "pickup_contexts";
const ONBOARDING_KEY = "pickup_onboarding_dismissed";
const RECAP_META_KEY = "pickup_recap_meta";
const AUTH_KEY = "pickup_local_session";
const GUEST_OWNER_KEY = "guest";

export const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "blocked", label: "Blocked" },
  { value: "waiting", label: "Waiting" },
  { value: "done", label: "Done" },
];

export const CONTEXT_TEMPLATES = [
  {
    id: "study",
    label: "Study",
    title: "Study session",
    notes: [
      { text: "Review chapter notes, key formulas, and the questions that still need practice.", time: "" },
    ],
    milestones: [{ text: "Set study goal", time: "", pinned: false }],
    nextSteps: ["Pick the hardest topic first and work through one question."],
  },
  {
    id: "writing",
    label: "Writing",
    title: "Writing draft",
    notes: [
      { text: "Capture the main idea, tone, and what still feels unclear in the draft.", time: "" },
    ],
    milestones: [{ text: "Defined first draft direction", time: "", pinned: false }],
    nextSteps: ["Write the rough opening paragraph without editing it yet."],
  },
  {
    id: "project",
    label: "Project",
    title: "Project context",
    notes: [
      { text: "Summarize the current task, what changed last, and the main blocker if there is one.", time: "" },
    ],
    milestones: [{ text: "Captured project state", time: "", pinned: false }],
    nextSteps: ["Take the smallest concrete next action that moves the project forward."],
  },
  {
    id: "cooking",
    label: "Cooking",
    title: "Cooking prep",
    notes: [
      { text: "Track what is already chopped, marinated, or cooking so it is easy to resume later.", time: "" },
    ],
    milestones: [{ text: "Prepared ingredients", time: "", pinned: false }],
    nextSteps: ["Start the next unfinished prep step before moving to the stove."],
  },
  {
    id: "personal",
    label: "Personal",
    title: "Personal plan",
    notes: [
      { text: "Note what matters today, what was already handled, and what you do not want to forget.", time: "" },
    ],
    milestones: [{ text: "Captured personal priorities", time: "", pinned: false }],
    nextSteps: ["Pick one thing to finish first so the day feels easier."],
  },
];

const DEMO_CONTEXTS = [
  {
    id: 910001,
    title: "Biology revision plan",
    notes: [
      { text: "Reviewed cell division and highlighted the parts that still feel confusing.", time: "09:20 AM" },
      { text: "You already finished the chapter summary. The main gap left is practicing diagram labeling.", time: "09:22 AM", system: true, ai: true },
    ],
    milestones: [
      { text: "Finished chapter summary", time: "09:18 AM", pinned: true },
      { text: "Found weak topic: diagrams", time: "09:21 AM", pinned: false },
    ],
    nextSteps: ["Practice two diagram questions before moving to genetics."],
    lastActive: new Date(Date.now() - 1000 * 60 * 70).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    status: "active",
    syncStatus: "synced",
    summary: "Chapter summary is done, and the next focus is diagram practice.",
  },
  {
    id: 910002,
    title: "Paneer dinner prep",
    notes: [
      { text: "Chopped onions, tomatoes, and peppers. Rice is still not started.", time: "07:05 PM" },
      { text: "Dinner prep is in a good place. Start the rice next, then marinate the paneer.", time: "07:06 PM", system: true, ai: true },
    ],
    milestones: [
      { text: "Finished vegetable prep", time: "07:03 PM", pinned: true },
      { text: "Planned cooking order", time: "07:06 PM", pinned: false },
    ],
    nextSteps: ["Wash the rice and get it cooking before starting the paneer."],
    lastActive: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 19).toISOString(),
    status: "waiting",
    syncStatus: "synced",
    summary: "Prep is done and the next move is to start the rice.",
  },
  {
    id: 910003,
    title: "Hackathon app polish",
    notes: [
      { text: "The main flow works, but the dashboard still needs a cleaner premium look for demo day.", time: "02:10 PM" },
      { text: "You finished the core fixes. The remaining work is polish, storytelling, and demo readiness.", time: "02:14 PM", system: true, ai: true },
    ],
    milestones: [
      { text: "Finished core app flow", time: "02:00 PM", pinned: true },
      { text: "Shifted focus to polish", time: "02:12 PM", pinned: false },
    ],
    nextSteps: ["Tighten the dashboard visuals and rehearse the judge demo flow."],
    lastActive: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    status: "blocked",
    syncStatus: "local",
    summary: "Core functionality is done and attention has moved to premium polish.",
  },
];

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeOwnerKey(value) {
  return slugify(value) || GUEST_OWNER_KEY;
}

export function buildOwnerKey({ email = "", displayName = "", name = "" } = {}) {
  return normalizeOwnerKey(email || displayName || name);
}

function readStoredSession() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY)) || null;
  } catch {
    return null;
  }
}

export function getCurrentOwnerKey() {
  const session = readStoredSession();
  if (!session) return GUEST_OWNER_KEY;
  return buildOwnerKey({
    email: session.email,
    displayName: session.displayName,
    name: session.name,
  });
}

function getOwnerName() {
  const session = readStoredSession();
  return session?.displayName || session?.name || "Guest";
}

function normalizeStatus(status, archived = false) {
  const nextStatus = String(status || "").trim().toLowerCase();
  if (STATUS_OPTIONS.some((option) => option.value === nextStatus)) {
    return nextStatus;
  }
  return archived ? "done" : "active";
}

function normalizeMilestones(milestones) {
  return (Array.isArray(milestones) ? milestones : []).map((milestone) =>
    typeof milestone === "string"
      ? {
          text: milestone,
          time: "",
          pinned: false,
        }
      : {
          text: milestone?.text || "",
          time: milestone?.time || "",
          pinned: Boolean(milestone?.pinned),
          noteIndex: milestone?.noteIndex,
        }
  );
}

function normalizeNotes(notes) {
  return (Array.isArray(notes) ? notes : []).map((note) =>
    typeof note === "string" ? { text: note, time: "" } : note
  );
}

function normalizeContexts(data) {
  return (Array.isArray(data) ? data : []).map((ctx) => ({
    archived: false,
    createdAt: ctx.createdAt || ctx.lastActive || new Date().toISOString(),
    milestones: normalizeMilestones(ctx.milestones),
    nextSteps: Array.isArray(ctx.nextSteps) ? ctx.nextSteps.filter(Boolean) : [],
    notes: normalizeNotes(ctx.notes),
    syncStatus: "local",
    status: normalizeStatus(ctx.status, ctx.archived),
    syncMessage: ctx.syncMessage || "",
    notionPageId: ctx.notionPageId || null,
    summary: ctx.summary || "",
    ownerKey: normalizeOwnerKey(ctx.ownerKey),
    ownerName: ctx.ownerName || "Guest",
    ...ctx,
  }));
}

function dedupeMilestonesByText(milestones) {
  const seen = new Set();
  return normalizeMilestones(milestones).filter((milestone) => {
    const key = milestone.text.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function normalizeImportedContext(context) {
  return {
    archived: false,
    createdAt: context.createdAt || context.lastActive || new Date().toISOString(),
    id: context.id ?? Date.now(),
    title: context.title || "Untitled",
    notes: normalizeNotes(context.notes),
    milestones: dedupeMilestonesByText(context.milestones || []),
    nextSteps: Array.isArray(context.nextSteps) ? context.nextSteps.filter(Boolean) : [],
    lastState: context.lastState || "",
    lastActive: context.lastActive || new Date().toISOString(),
    syncStatus: "synced",
    syncMessage: context.syncMessage || "",
    syncedAt: new Date().toISOString(),
    status: normalizeStatus(context.status, context.archived),
    notionPageId: context.notionPageId || null,
    summary: context.summary || "",
    ownerKey: normalizeOwnerKey(context.ownerKey || getCurrentOwnerKey()),
    ownerName: context.ownerName || getOwnerName(),
  };
}

function getAllContexts() {
  try {
    return normalizeContexts(JSON.parse(localStorage.getItem(KEY)) || []);
  } catch {
    return [];
  }
};

export const getContexts = (ownerKey = getCurrentOwnerKey()) =>
  getAllContexts().filter((ctx) => normalizeOwnerKey(ctx.ownerKey) === normalizeOwnerKey(ownerKey));

export const getActiveContexts = (ownerKey = getCurrentOwnerKey()) => getContexts(ownerKey).filter((ctx) => !ctx.archived);

export const getArchivedContexts = (ownerKey = getCurrentOwnerKey()) => getContexts(ownerKey).filter((ctx) => ctx.archived);

export const saveContexts = (data) => {
  const ownerKey = getCurrentOwnerKey();
  const otherContexts = getAllContexts().filter(
    (ctx) => normalizeOwnerKey(ctx.ownerKey) !== normalizeOwnerKey(ownerKey)
  );
  localStorage.setItem(KEY, JSON.stringify(normalizeContexts([...otherContexts, ...data])));
};

export const createNewContext = (title, templateId = null) => {
  const contexts = getContexts();
  const template = CONTEXT_TEMPLATES.find((item) => item.id === templateId);

  const newContext = {
    id: Date.now(),
    title: title || template?.title || "Untitled context",
    notes: normalizeNotes(template?.notes || []),
    milestones: normalizeMilestones(template?.milestones || []),
    lastState: "",
    nextSteps: template?.nextSteps || [],
    archived: false,
    syncStatus: "local",
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    status: "active",
    notionPageId: null,
    summary: template ? `Started with the ${template.label.toLowerCase()} template.` : "",
    ownerKey: getCurrentOwnerKey(),
    ownerName: getOwnerName(),
  };

  const updated = [newContext, ...contexts];
  saveContexts(updated);

  return newContext;
};

export const seedDemoContexts = () => {
  const existing = getContexts();
  const existingIds = new Set(existing.map((ctx) => String(ctx.id)));
  const merged = [
    ...normalizeContexts(
      DEMO_CONTEXTS.map((ctx) => ({
        ...ctx,
        ownerKey: getCurrentOwnerKey(),
        ownerName: getOwnerName(),
      }))
    ).filter((ctx) => !existingIds.has(String(ctx.id))),
    ...existing,
  ].sort((a, b) => new Date(b.lastActive || 0).getTime() - new Date(a.lastActive || 0).getTime());

  saveContexts(merged);
  return merged;
};

export const updateContext = (id, updates) => {
  const contexts = getContexts();
  const updated = contexts.map((ctx) =>
    ctx.id === id
      ? {
          ...ctx,
          ...updates,
          ownerKey: ctx.ownerKey || getCurrentOwnerKey(),
          ownerName: ctx.ownerName || getOwnerName(),
          status: normalizeStatus(updates?.status ?? ctx.status, updates?.archived ?? ctx.archived),
        }
      : ctx
  );
  saveContexts(updated);
  return updated.find((ctx) => ctx.id === id) || null;
};

export const archiveContext = (id) => updateContext(id, { archived: true });

export const restoreContext = (id) => updateContext(id, { archived: false, status: "active" });

export const deleteContext = (id) => {
  const updated = getContexts().filter((ctx) => ctx.id !== id);
  saveContexts(updated);
  return updated;
};

export const markContextSyncStatus = (id, syncStatus, syncMessage = "") =>
  updateContext(id, {
    syncStatus,
    syncMessage,
    syncedAt: syncStatus === "synced" ? new Date().toISOString() : undefined,
  });

export const mergeImportedContexts = (incomingContexts) => {
  const existing = getContexts();
  const merged = [...existing];

  normalizeContexts(incomingContexts).forEach((incomingRaw) => {
    const incoming = normalizeImportedContext(incomingRaw);
    const existingIndex = merged.findIndex((ctx) => String(ctx.id) === String(incoming.id));

    if (existingIndex === -1) {
      merged.unshift(incoming);
      return;
    }

    const current = merged[existingIndex];
    const incomingIsNewer =
      new Date(incoming.lastActive || 0).getTime() >= new Date(current.lastActive || 0).getTime();

    const mergedContext = incomingIsNewer
      ? {
          ...current,
          ...incoming,
          notes: incoming.notes?.length ? incoming.notes : current.notes,
          milestones: dedupeMilestonesByText([...(current.milestones || []), ...(incoming.milestones || [])]),
          nextSteps: incoming.nextSteps?.length ? incoming.nextSteps : current.nextSteps,
          summary: incoming.summary || current.summary || "",
          syncStatus: "synced",
        }
      : {
          ...current,
          notionPageId: incoming.notionPageId || current.notionPageId,
          status: normalizeStatus(incoming.status || current.status),
          summary: current.summary || incoming.summary || "",
          syncStatus: current.syncStatus === "error" ? current.syncStatus : "synced",
        };

    merged[existingIndex] = mergedContext;
  });

  merged.sort((a, b) => new Date(b.lastActive || 0).getTime() - new Date(a.lastActive || 0).getTime());
  saveContexts(merged);
  return merged;
};

export const saveRecapMeta = (meta) => {
  const recapMeta = getAllRecapMeta();
  recapMeta[getCurrentOwnerKey()] = meta || {};
  localStorage.setItem(RECAP_META_KEY, JSON.stringify(recapMeta));
};

function getAllRecapMeta() {
  try {
    return JSON.parse(localStorage.getItem(RECAP_META_KEY)) || {};
  } catch {
    return {};
  }
};

export const getRecapMeta = () => getAllRecapMeta()[getCurrentOwnerKey()] || {};

export const migrateGuestContextsToOwner = (ownerKey, ownerName) => {
  const nextContexts = getAllContexts().map((ctx) =>
    normalizeOwnerKey(ctx.ownerKey) === GUEST_OWNER_KEY
      ? {
          ...ctx,
          ownerKey: normalizeOwnerKey(ownerKey),
          ownerName: ownerName || "User",
        }
      : ctx
  );

  localStorage.setItem(KEY, JSON.stringify(normalizeContexts(nextContexts)));
  return getContexts(ownerKey);
};

export const exportContextToText = (context) => {
  const notes = (context.notes || [])
    .map((note) => {
      if (typeof note === "string") {
        return `- ${note}`;
      }

      const role = note?.ai ? "PickUp" : note?.system ? "System" : "You";
      return `- [${role}] ${note.text}`;
    })
    .join("\n");

  const milestones = (context.milestones || [])
    .map((milestone, index) => `${index + 1}. ${milestone.text}`)
    .join("\n");

  const nextStep = context.nextSteps?.[0] || "Not set";
  const statusLabel = STATUS_OPTIONS.find((option) => option.value === context.status)?.label || "Active";

  return [
    `# ${context.title}`,
    "",
    "## Summary",
    `Status: ${statusLabel}`,
    `Last active: ${context.lastActive || "Unknown"}`,
    `Next step: ${nextStep}`,
    context.summary ? `AI recap: ${context.summary}` : "",
    "",
    "## Milestones",
    milestones || "No milestones yet",
    "",
    "## Notes",
    notes || "No notes yet",
    "",
  ].filter(Boolean).join("\n");
};

export const isOnboardingDismissed = () => localStorage.getItem(ONBOARDING_KEY) === "true";

export const dismissOnboarding = () => localStorage.setItem(ONBOARDING_KEY, "true");

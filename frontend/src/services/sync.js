import { apiUrl } from "./api";
import { getRecapMeta, markContextSyncStatus, mergeImportedContexts, saveRecapMeta } from "./storage";

function notionPageUrl(pageId) {
  if (!pageId) return "";
  return `https://www.notion.so/${String(pageId).replace(/-/g, "")}`;
}

export async function syncContextToNotion(context) {
  markContextSyncStatus(context.id, "syncing");

  try {
    const res = await fetch(apiUrl("/api/notion/sync-context"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data?.error || "Sync failed");
    }

    if (data?.recapPageId) {
      saveRecapMeta({
        pageId: data.recapPageId,
        url: notionPageUrl(data.recapPageId),
        updatedAt: new Date().toISOString(),
      });
    }

    markContextSyncStatus(context.id, "synced");
    return data;
  } catch (error) {
    markContextSyncStatus(context.id, "error", error.message || "Sync failed");
    throw error;
  }
}

export async function syncManyContexts(contexts) {
  await Promise.all(contexts.map((context) => syncContextToNotion(context).catch(() => null)));
}

export async function fetchNotionContexts() {
  const res = await fetch(apiUrl("/api/notion/contexts"));
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.error || "Failed to fetch Notion contexts");
  }

  return Array.isArray(data.contexts) ? data.contexts : [];
}

export async function resumeContextsFromNotion() {
  const contexts = await fetchNotionContexts();
  const merged = mergeImportedContexts(contexts);
  return { contexts, merged };
}

export async function fetchTodayRecap() {
  const res = await fetch(apiUrl("/api/notion/today-recap"));
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.error || "Failed to load today's recap");
  }

  const recapMeta = data?.pageId
    ? {
        pageId: data.pageId,
        url: data.url || notionPageUrl(data.pageId),
        title: data.title || "Today's recap",
        updatedAt: new Date().toISOString(),
      }
    : {};

  if (recapMeta.pageId) {
    saveRecapMeta(recapMeta);
  }

  return recapMeta;
}

export function getStoredTodayRecap() {
  return getRecapMeta();
}

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../components/AuthContext";
import PremiumSelect from "../components/PremiumSelect";
import {
  archiveContext,
  CONTEXT_TEMPLATES,
  createNewContext,
  dismissOnboarding,
  getActiveContexts,
  getArchivedContexts,
  isOnboardingDismissed,
  restoreContext,
  seedDemoContexts,
  STATUS_OPTIONS,
  updateContext,
} from "../services/storage";
import { fetchTodayRecap, getStoredTodayRecap, resumeContextsFromNotion } from "../services/sync";
import { useNavigate } from "react-router-dom";
import {
  FiArchive,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiDownloadCloud,
  FiLayers,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiStar,
  FiZap,
} from "react-icons/fi";

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const cardItem = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};
const SORT_OPTIONS = [
  { value: "recent", label: "Most recent" },
  { value: "active", label: "Active first" },
  { value: "blocked", label: "Blocked first" },
  { value: "done", label: "Done first" },
];

function timeAgo(iso) {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function syncBadge(syncStatus) {
  switch (syncStatus) {
    case "syncing":
      return { label: "Syncing", className: "text-amber-300 border-amber-400/30 bg-amber-400/10" };
    case "synced":
      return { label: "Synced", className: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10" };
    case "error":
      return { label: "Sync failed", className: "text-red-300 border-red-400/30 bg-red-400/10" };
    default:
      return { label: "Local only", className: "text-(--text-ghost) border-(--border-default) bg-(--bg-surface)" };
  }
}

function statusBadge(status) {
  switch (status) {
    case "blocked":
      return { label: "Blocked", className: "text-red-300 border-red-400/30 bg-red-400/10" };
    case "waiting":
      return { label: "Waiting", className: "text-sky-300 border-sky-400/30 bg-sky-400/10" };
    case "done":
      return { label: "Done", className: "text-emerald-300 border-emerald-400/30 bg-emerald-400/10" };
    default:
      return { label: "Active", className: "text-(--text-secondary) border-(--border-default) bg-(--bg-surface)" };
  }
}

export default function AppPage() {
  const [isBooting, setIsBooting] = useState(true);
  const [contexts, setContexts] = useState([]);
  const [archivedContexts, setArchivedContexts] = useState([]);
  const [title, setTitle] = useState("");
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [resumeMessage, setResumeMessage] = useState("");
  const [resuming, setResuming] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [recapMeta, setRecapMeta] = useState(getStoredTodayRecap());
  const [appToast, setAppToast] = useState(null);
  const hasAutoResumed = useRef(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const refreshContexts = () => {
    setContexts(getActiveContexts());
    setArchivedContexts(getArchivedContexts());
  };

  useEffect(() => {
    refreshContexts();
    setShowOnboarding(!isOnboardingDismissed());
    const timer = window.setTimeout(() => setIsBooting(false), 320);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!appToast) return undefined;
    const timer = window.setTimeout(() => setAppToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [appToast]);

  useEffect(() => {
    if (!isAuthenticated || hasAutoResumed.current || getActiveContexts().length > 0) {
      return;
    }

    hasAutoResumed.current = true;
    handleResumeFromNotion(true);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchTodayRecap().then(setRecapMeta).catch(() => null);
  }, [isAuthenticated]);

  const filteredContexts = useMemo(() => {
    const loweredQuery = query.trim().toLowerCase();

    let nextContexts = !loweredQuery
      ? contexts
      : contexts.filter((ctx) => {
          const notesText = (ctx.notes || [])
            .map((note) => (typeof note === "object" ? note.text : note))
            .join(" ")
            .toLowerCase();
          const milestoneText = (ctx.milestones || [])
            .map((milestone) => milestone.text)
            .join(" ")
            .toLowerCase();
          const statusText = STATUS_OPTIONS.find((option) => option.value === ctx.status)?.label?.toLowerCase() || "";
          const summaryText = (ctx.summary || "").toLowerCase();

          return (
            ctx.title.toLowerCase().includes(loweredQuery) ||
            notesText.includes(loweredQuery) ||
            milestoneText.includes(loweredQuery) ||
            statusText.includes(loweredQuery) ||
            summaryText.includes(loweredQuery)
          );
        });

    const weight = (ctx) => {
      if (sortBy === "active") return ctx.status === "active" ? 0 : 1;
      if (sortBy === "blocked") return ctx.status === "blocked" ? 0 : 1;
      if (sortBy === "done") return ctx.status === "done" ? 0 : 1;
      return 0;
    };

    nextContexts = [...nextContexts].sort((a, b) => {
      const weightDiff = weight(a) - weight(b);
      if (weightDiff !== 0) return weightDiff;
      return new Date(b.lastActive || 0).getTime() - new Date(a.lastActive || 0).getTime();
    });

    return nextContexts;
  }, [contexts, query, sortBy]);

  const handleCreate = () => {
    if (!title.trim() && !selectedTemplate) return;
    const created = createNewContext(title.trim(), selectedTemplate || null);
    setTitle("");
    setSelectedTemplate("");
    refreshContexts();
    setAppToast({ kind: "success", message: `${created.title} is ready.` });
  };

  const handleArchive = (event, contextId) => {
    event.stopPropagation();
    archiveContext(contextId);
    refreshContexts();
  };

  const handleRestore = (contextId) => {
    restoreContext(contextId);
    refreshContexts();
  };

  const handleMarkDone = (event, contextId) => {
    event.stopPropagation();
    updateContext(contextId, { status: "done", lastActive: new Date().toISOString() });
    refreshContexts();
  };

  const handleResumeFromNotion = async (silent = false) => {
    if (!isAuthenticated) return;

    setResuming(true);
    if (!silent) setResumeMessage("");

    try {
      const { contexts: imported } = await resumeContextsFromNotion();
      refreshContexts();
      const recap = await fetchTodayRecap().catch(() => getStoredTodayRecap());
      setRecapMeta(recap);
      setResumeMessage(
        imported.length > 0
          ? `Pulled ${imported.length} synced context${imported.length === 1 ? "" : "s"} from Notion.`
          : "No synced contexts found in Notion yet."
      );
      setAppToast({
        kind: imported.length > 0 ? "success" : "info",
        message: imported.length > 0 ? "Resume complete." : "Nothing new to import yet.",
      });
    } catch (error) {
      const message = error.message || "Could not resume from Notion right now.";
      setResumeMessage(message);
      setAppToast({
        kind: "error",
        message: `${message} Free hosting can take a few seconds to wake up on the first request.`,
      });
    } finally {
      setResuming(false);
    }
  };

  const handleSeedDemo = () => {
    const demoContexts = seedDemoContexts();
    refreshContexts();
    setResumeMessage("Loaded sample contexts for demo mode.");
    setAppToast({ kind: "success", message: "Demo contexts loaded." });
    if (demoContexts[0]?.id) {
      navigate(`/context/${demoContexts[0].id}`);
    }
  };

  return (
    <div className="min-h-screen bg-(--bg-base) text-(--text-primary) flex flex-col pt-16">
      <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold mb-2">Your Contexts</h1>
          <p className="text-(--text-muted) text-sm">Continue where you left off.</p>
          <p className="text-(--text-ghost) text-xs mt-3">
            {isAuthenticated
              ? "Sync is on - statuses, context updates, and daily recap pages are saved to Notion."
              : "Local mode - your progress stays on this device until you enable sync."}
          </p>
        </motion.div>

        <AnimatePresence>
          {showOnboarding && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 rounded-[1.6rem] border border-(--border-default) bg-(--bg-surface)/70 p-5 shadow-[0_16px_38px_rgba(0,0,0,0.10)]"
            >
              <p className="text-sm font-medium text-(--text-primary) mb-2">How PickUp works</p>
              <p className="text-xs text-(--text-muted) leading-relaxed mb-4">
                Start with a context for anything you want to come back to later. When you enable sync, PickUp saves notes, milestones, statuses, and a daily recap back to Notion.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  onClick={() => {
                    dismissOnboarding();
                    setShowOnboarding(false);
                  }}
                  className="text-xs bg-(--text-primary) text-(--bg-base) px-3 py-2 rounded-xl font-medium"
                >
                  Got it
                </button>
                <button
                  onClick={() => navigate("/about")}
                  className="text-xs border border-(--border-default) text-(--text-secondary) px-3 py-2 rounded-xl"
                >
                  Learn more
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {isAuthenticated && (
          <div className="mb-5 rounded-[1.6rem] border border-(--border-default) bg-linear-to-r from-(--bg-surface)/80 via-(--bg-elevated)/75 to-(--bg-surface)/55 p-5 shadow-[0_16px_38px_rgba(0,0,0,0.10)] flex flex-col gap-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-medium text-(--text-primary)">Resume from Notion</p>
                <p className="text-xs text-(--text-muted)">
                  Pull your latest synced contexts back into the app and keep the challenge flow visible.
                </p>
                {resumeMessage && <p className="text-xs text-(--text-ghost) mt-2">{resumeMessage}</p>}
              </div>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                <button
                  onClick={() => handleResumeFromNotion(false)}
                  disabled={resuming}
                  className="text-xs rounded-xl border border-(--border-default) bg-(--bg-base)/55 px-4 py-2.5 text-(--text-secondary) flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) hover:text-(--text-primary) disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  <FiDownloadCloud size={13} />
                  {resuming ? "Pulling..." : "Resume from Notion"}
                </button>
                {recapMeta?.url && (
                  <a
                    href={recapMeta.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs rounded-xl border border-(--border-default) bg-(--bg-base)/55 px-4 py-2.5 text-(--text-secondary) flex items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) hover:text-(--text-primary)"
                  >
                    <FiLayers size={13} />
                    Open today's recap
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mb-4 rounded-[1.5rem] border border-(--border-default) bg-(--bg-surface)/58 p-4 sm:p-5 shadow-[0_12px_30px_rgba(0,0,0,0.08)]">
          <div className="flex flex-wrap gap-2.5 mb-4">
            {CONTEXT_TEMPLATES.map((template) => (
              <button
                key={template.id}
                onClick={() => setSelectedTemplate((value) => (value === template.id ? "" : template.id))}
                className={`text-xs px-4 py-2 rounded-full border transition-all duration-200 ${
                  selectedTemplate === template.id
                    ? "border-(--border-strong) bg-(--bg-elevated) text-(--text-primary)"
                    : "border-(--border-default) text-(--text-muted) hover:border-(--border-strong) hover:text-(--text-secondary)"
                }`}
              >
                {template.label}
              </button>
            ))}
          </div>

          <div
            className={`flex flex-col sm:flex-row sm:items-center gap-3 border rounded-[1.4rem] px-4 py-4 transition-all duration-200 shadow-[0_12px_30px_rgba(0,0,0,0.08)] ${
              focused ? "border-(--border-strong) bg-(--bg-elevated)/78 -translate-y-0.5" : "border-(--border-default) bg-(--bg-surface)/55"
            }`}
          >
            <input
              className="flex-1 w-full bg-transparent text-sm text-(--text-primary) placeholder-(--text-ghost) outline-none min-w-0"
              placeholder={selectedTemplate ? `Start with the ${CONTEXT_TEMPLATES.find((item) => item.id === selectedTemplate)?.label} template...` : "What do you want to come back to?"}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            />
            <div className="flex w-full sm:w-auto items-center gap-2 sm:gap-3">
              <button
                onClick={handleSeedDemo}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs border border-(--border-default) bg-(--bg-base)/45 px-3.5 py-2.5 rounded-xl text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong)"
              >
                <FiStar size={12} />
                Demo mode
              </button>
              <button
                onClick={handleCreate}
                disabled={!title.trim() && !selectedTemplate}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs font-medium bg-white text-black px-3.5 py-2.5 rounded-xl hover:bg-zinc-200 transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-30 disabled:hover:translate-y-0 shrink-0"
              >
                <FiPlus size={12} />
                <span>Create</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col xl:flex-row gap-3 mb-8">
          <div className="flex items-center gap-2 border border-(--border-default) bg-(--bg-surface)/50 rounded-[1.2rem] px-3.5 py-3 flex-1 shadow-[0_10px_24px_rgba(0,0,0,0.06)]">
            <FiSearch size={14} className="text-(--text-ghost)" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search contexts, notes, milestones, summaries, or status"
              className="flex-1 bg-transparent text-sm text-(--text-primary) placeholder-(--text-ghost) outline-none"
            />
          </div>
          <PremiumSelect value={sortBy} onChange={setSortBy} options={SORT_OPTIONS} label="Sort by" className="w-full sm:w-56 xl:w-48" />
          <button
            onClick={() => setShowArchived((value) => !value)}
            className="w-full sm:w-auto text-xs border border-(--border-default) bg-(--bg-surface)/50 rounded-[1.2rem] px-4 py-3 text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) hover:text-(--text-primary)"
          >
            {showArchived ? "Hide archived" : `Archived (${archivedContexts.length})`}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {isBooting ? (
            <motion.div
              key="booting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="rounded-[1.6rem] border border-(--border-default) bg-(--bg-surface)/58 px-5 py-8 text-center shadow-[0_14px_32px_rgba(0,0,0,0.08)]"
            >
              <div className="mx-auto mb-3 flex w-fit items-center gap-1.5 rounded-full border border-(--border-default) bg-(--bg-elevated)/70 px-3 py-1.5">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="h-1.5 w-1.5 rounded-full bg-(--text-muted)"
                    animate={{ opacity: [0.25, 1, 0.25] }}
                    transition={{ duration: 1, repeat: Infinity, delay: dot * 0.16 }}
                  />
                ))}
              </div>
              <p className="text-sm text-(--text-secondary)">Loading your contexts...</p>
            </motion.div>
          ) : filteredContexts.length === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center py-16 text-center">
              <p className="text-(--text-ghost) text-sm mb-1">{query ? "No matching contexts." : "No contexts yet."}</p>
              <p className="text-(--text-ghost) text-xs">
                {query ? "Try a different search." : isAuthenticated ? "Load demo mode, use a starter template, or pull your latest work from Notion." : "Start by naming something you want PickUp to remember."}
              </p>
              {!query && (
                <div className="mt-4 flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={handleSeedDemo}
                    className="text-xs rounded-xl border border-(--border-default) bg-(--bg-elevated)/70 px-4 py-2.5 text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong)"
                  >
                    Open demo context
                  </button>
                  {isAuthenticated && (
                    <button
                      onClick={() => handleResumeFromNotion(false)}
                      className="text-xs rounded-xl border border-(--border-default) bg-(--bg-elevated)/70 px-4 py-2.5 text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong)"
                    >
                      Check Notion again
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="list" variants={container} initial="hidden" animate="show" className="space-y-3">
              {filteredContexts.map((ctx) => {
                const latestMilestone = ctx.milestones?.length > 0 ? ctx.milestones[ctx.milestones.length - 1].text : null;
                const nextStep = ctx.nextSteps?.[0] || null;
                const milestoneCount = ctx.milestones?.length || 0;
                const noteCount = Array.isArray(ctx.notes) ? ctx.notes.filter((n) => !n?.system).length : 0;
                const sync = syncBadge(ctx.syncStatus);
                const status = statusBadge(ctx.status);
                const recapText = ctx.summary || latestMilestone || nextStep || "No progress captured yet";

                return (
                  <motion.div
                    key={ctx.id}
                    variants={cardItem}
                    onClick={() => navigate(`/context/${ctx.id}`)}
                    className="group flex flex-col gap-3 p-4 sm:p-5 bg-linear-to-br from-(--bg-surface)/70 to-(--bg-elevated)/55 border border-(--border-subtle)/80 rounded-[1.5rem] cursor-pointer hover:-translate-y-0.5 hover:border-(--border-strong) shadow-[0_14px_32px_rgba(0,0,0,0.08)] transition-all duration-200"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <h2 className="text-sm font-medium text-(--text-primary) truncate">{ctx.title}</h2>
                          <span className={`text-[10px] px-2 py-1 rounded-full border ${status.className}`}>{status.label}</span>
                          <span className={`text-[10px] px-2 py-1 rounded-full border ${sync.className}`}>{sync.label}</span>
                        </div>
                        <p className="text-xs text-(--text-secondary) leading-relaxed">{recapText}</p>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                        {ctx.lastActive && (
                          <span className="hidden sm:flex items-center gap-1 text-xs text-(--text-ghost)">
                            <FiClock size={10} />
                            {timeAgo(ctx.lastActive)}
                          </span>
                        )}
                        <button
                          onClick={(event) => handleMarkDone(event, ctx.id)}
                          className="opacity-0 group-hover:opacity-100 grid h-8 w-8 place-items-center rounded-full bg-emerald-400/10 text-emerald-300 transition-all"
                          title="Mark done"
                        >
                          <FiCheckCircle size={14} />
                        </button>
                        <button
                          onClick={(event) => handleArchive(event, ctx.id)}
                          className="opacity-0 group-hover:opacity-100 grid h-8 w-8 place-items-center rounded-full bg-(--bg-base)/60 text-(--text-ghost) hover:text-(--text-primary) transition-all"
                          title="Archive context"
                        >
                          <FiArchive size={13} />
                        </button>
                        <span className="text-(--text-ghost) group-hover:text-(--text-secondary) transition-colors">
                          <FiArrowRight size={13} />
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-(--border-subtle)/60">
                      <span className="text-xs text-(--text-ghost)">{noteCount} {noteCount === 1 ? "thought" : "thoughts"}</span>
                      <span className="flex items-center gap-1 text-xs text-(--text-ghost)">
                        <FiZap size={9} />
                        {milestoneCount} {milestoneCount === 1 ? "milestone" : "milestones"}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {showArchived && archivedContexts.length > 0 && (
          <div className="mt-10">
            <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-4">Archived</p>
            <div className="space-y-3">
              {archivedContexts.map((ctx) => (
                <div key={ctx.id} className="rounded-[1.4rem] border border-(--border-default) bg-(--bg-surface)/40 p-4 shadow-[0_12px_28px_rgba(0,0,0,0.06)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm text-(--text-primary) truncate">{ctx.title}</p>
                    <p className="text-xs text-(--text-ghost)">{ctx.nextSteps?.[0] || "No next step saved"}</p>
                  </div>
                  <button
                    onClick={() => handleRestore(ctx.id)}
                    className="text-xs border border-(--border-default) bg-(--bg-elevated)/80 px-3 py-2 rounded-xl text-(--text-secondary) flex items-center gap-1 transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong)"
                  >
                    <FiRefreshCw size={11} />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence>
          {appToast && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 18 }}
              className={`fixed bottom-6 right-6 z-50 rounded-2xl border px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.18)] backdrop-blur-sm ${
                appToast.kind === "error"
                  ? "border-red-400/30 bg-red-400/10"
                  : appToast.kind === "info"
                    ? "border-sky-400/30 bg-sky-400/10"
                    : "border-emerald-400/30 bg-emerald-400/10"
              }`}
            >
              <p className={`text-xs font-medium ${
                appToast.kind === "error"
                  ? "text-red-200"
                  : appToast.kind === "info"
                    ? "text-sky-200"
                    : "text-emerald-200"
              }`}>
                {appToast.message}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

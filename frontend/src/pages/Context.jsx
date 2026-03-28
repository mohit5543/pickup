import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import PremiumSelect from "../components/PremiumSelect";
import {
  FiArchive,
  FiArrowLeft,
  FiDownload,
  FiMenu,
  FiSend,
  FiStar,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../components/AuthContext";
import { generateAI, getSelectedModel, setSelectedModel } from "../services/ai";
import {
  archiveContext,
  deleteContext,
  exportContextToText,
  getActiveContexts,
  getContexts,
  STATUS_OPTIONS,
  updateContext,
} from "../services/storage";
import { syncContextToNotion } from "../services/sync";

const MODELS = [
  { id: "openrouter/free", name: "Auto Free" },
  { id: "nvidia/nemotron-nano-9b-v2:free", name: "Nemotron Nano" },
  { id: "stepfun/step-3.5-flash:free", name: "Step 3.5 Flash" },
  { id: "arcee-ai/trinity-mini:free", name: "Trinity Mini" },
  { id: "openai/gpt-oss-20b:free", name: "GPT OSS 20B" },
];

function timeAgo(iso) {
  if (!iso) return "Unknown";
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

function SurfaceButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-(--border-default) bg-(--bg-elevated)/85 px-3.5 py-2 text-xs font-medium text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) hover:text-(--text-primary) ${className}`}
    >
      {children}
    </button>
  );
}

function dedupeMilestones(existingMilestones, incomingMilestone, noteIndex) {
  if (!incomingMilestone) return existingMilestones;

  const normalized = incomingMilestone.trim().toLowerCase();
  const duplicate = existingMilestones.some((milestone) => milestone.text.trim().toLowerCase() === normalized);
  if (duplicate) return existingMilestones;

  return [
    ...existingMilestones,
    {
      text: incomingMilestone.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      noteIndex,
      pinned: false,
    },
  ];
}

export default function Context() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [context, setContext] = useState(null);
  const [allContexts, setAllContexts] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedModel, setSelectedModelState] = useState(getSelectedModel);
  const [syncMessage, setSyncMessage] = useState("");
  const [toast, setToast] = useState(null);
  const bottomRef = useRef(null);

  const refreshContext = () => {
    const contexts = getContexts();
    const current = contexts.find((item) => String(item.id) === String(id));
    setAllContexts(getActiveContexts());
    setContext(current || null);
  };

  useEffect(() => {
    refreshContext();
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [context?.notes?.length, loading]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const sync = syncBadge(context?.syncStatus);
  const status = statusBadge(context?.status);
  const sortedMilestones = useMemo(
    () => [...(context?.milestones || [])].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)),
    [context?.milestones]
  );
  const visibleNotes = context?.notes || [];
  const latestMilestone = context?.milestones?.[context.milestones.length - 1]?.text || "Nothing important captured yet";
  const nextStep = context?.nextSteps?.[0] || "No next step saved yet";
  const summaryText =
    context?.notes?.length > 0
      ? `You last worked on this ${timeAgo(context.lastActive)}. Latest milestone: ${latestMilestone}`
      : "No saved work in this context yet.";

  if (!context) {
    return (
      <div className="min-h-screen bg-(--bg-base) text-(--text-primary) flex items-center justify-center">
        <p className="text-sm text-(--text-muted)">Loading context...</p>
      </div>
    );
  }

  const persistContext = async (nextContext, shouldSync = isAuthenticated) => {
    updateContext(nextContext.id, nextContext);
    setContext(nextContext);
    setAllContexts(getActiveContexts());

    if (shouldSync) {
      try {
        await syncContextToNotion(nextContext);
        setSyncMessage("Synced to Notion");
        setToast({ kind: "success", message: "Changes synced." });
      } catch (error) {
        setSyncMessage(error.message || "Sync failed");
        setToast({ kind: "error", message: `${error.message || "Sync failed"}. If the backend is asleep, wait a few seconds and try again.` });
      }
      refreshContext();
    }
  };

  const handleAddNote = async (customPrompt = null) => {
    const rawInput = customPrompt || input;
    if (!rawInput.trim() || loading) return;

    const userNote = {
      text: rawInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updatedNotes = [...visibleNotes, userNote];
    const existingMilestones = context.milestones || [];

    const optimisticContext = {
      ...context,
      notes: updatedNotes,
      lastActive: new Date().toISOString(),
    };

    setContext(optimisticContext);
    setInput("");
    setLoading(true);
    setSyncMessage("");

    const ai = await generateAI(
      updatedNotes.map((note) => (typeof note === "object" ? note.text : note)),
      context.title,
      {
        notes: updatedNotes,
        milestones: existingMilestones,
        nextSteps: context.nextSteps || [],
        lastActive: context.lastActive || null,
        status: context.status || "active",
      }
    );

    const aiReply = {
      text: ai.reply,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      system: true,
      ai: true,
    };

    const notesWithReply = [...updatedNotes, aiReply];
    const milestones = dedupeMilestones(existingMilestones, ai.milestone, updatedNotes.length - 1);
    if (ai.milestone) {
      setToast({ kind: "success", message: `Milestone saved: ${ai.milestone}` });
    } else if (/unavailable|couldn't reach|no response/i.test(ai.reply || "")) {
      setToast({ kind: "error", message: "AI did not respond cleanly. If the server is waking up, try once more in a few seconds." });
    }

    const nextContext = {
      ...context,
      notes: notesWithReply,
      milestones,
      nextSteps: ai.steps?.length ? ai.steps : context.nextSteps || [],
      lastActive: new Date().toISOString(),
    };

    setLoading(false);
    persistContext(nextContext).catch((error) => {
      console.error("Background sync error:", error);
    });
  };

  const handleResume = async () => {
    await handleAddNote("Please remind me where I left off, summarize the important progress, and tell me the best next step.");
  };

  const handlePinMilestone = async (index) => {
    const originalMilestones = context.milestones || [];
    const nextMilestones = originalMilestones.map((milestone, milestoneIndex) =>
      milestoneIndex === index ? { ...milestone, pinned: !milestone.pinned } : milestone
    );
    await persistContext({ ...context, milestones: nextMilestones }, false);
  };

  const handlePinNextStep = async (step) => {
    await persistContext({ ...context, nextSteps: [step] }, false);
  };

  const handleStatusChange = async (nextStatus) => {
    await persistContext({
      ...context,
      status: nextStatus,
      lastActive: new Date().toISOString(),
    });
  };

  const handleExport = () => {
    const blob = new Blob([exportContextToText(context)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${context.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "context"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleArchive = () => {
    archiveContext(context.id);
    navigate("/app");
  };

  const handleDelete = () => {
    deleteContext(context.id);
    navigate("/app");
  };

  const handleModelChange = (model) => {
    setSelectedModel(model);
    setSelectedModelState(model);
  };

  return (
    <div className="min-h-screen bg-(--bg-base) text-(--text-primary) pt-16">
      <div className="max-w-7xl mx-auto h-[calc(100vh-64px)] flex">
        <aside className="hidden xl:flex slim-scroll w-64 border-r border-(--border-subtle) bg-linear-to-b from-(--bg-surface)/55 to-transparent flex-col overflow-y-auto px-4 py-5">
          <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-4">Contexts</p>
          <div className="space-y-2">
            {allContexts.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(`/context/${item.id}`)}
                className={`w-full text-left rounded-xl px-3 py-3 ${
                  String(item.id) === String(id)
                    ? "bg-(--bg-elevated) text-(--text-primary) border border-(--border-strong) shadow-[0_12px_40px_rgba(0,0,0,0.16)]"
                    : "text-(--text-muted) border border-transparent hover:bg-(--bg-surface) hover:border-(--border-default)"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm truncate">{item.title}</p>
                  <span className={`text-[10px] px-2 py-1 rounded-full border ${statusBadge(item.status).className}`}>
                    {statusBadge(item.status).label}
                  </span>
                </div>
                <p className="text-xs text-(--text-ghost) mt-1 truncate">{item.nextSteps?.[0] || "No next step yet"}</p>
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 min-w-0 flex flex-col">
          <div className="border-b border-(--border-subtle) bg-linear-to-r from-(--bg-surface)/75 via-(--bg-surface)/35 to-transparent px-3 sm:px-6 py-3 sm:py-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                <button onClick={() => navigate("/app")} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-(--border-default) bg-(--bg-elevated)/80 text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) hover:text-(--text-primary)">
                  <FiArrowLeft size={16} />
                </button>
                <button onClick={() => setShowSidebar(true)} className="xl:hidden grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-(--border-default) bg-(--bg-elevated)/80 text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) hover:text-(--text-primary)">
                  <FiMenu size={16} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-[15px] sm:text-lg font-semibold tracking-tight truncate">{context.title}</h1>
                    <span className={`text-[10px] px-2 py-1 rounded-full border ${status.className}`}>{status.label}</span>
                    <span className={`hidden sm:inline-flex text-[10px] px-2 py-1 rounded-full border ${sync.className}`}>{sync.label}</span>
                  </div>
                  <p className="hidden sm:block text-[11px] sm:text-xs text-(--text-ghost) mt-1 max-w-2xl line-clamp-2 sm:line-clamp-none">{syncMessage || summaryText}</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 lg:justify-end">
                <PremiumSelect
                  value={context.status || "active"}
                  onChange={handleStatusChange}
                  options={STATUS_OPTIONS}
                  compact
                  label="Status"
                  className="hidden sm:block w-full sm:w-40 lg:w-36"
                />
                <SurfaceButton onClick={handleResume} className="hidden sm:inline-flex w-full sm:w-auto">
                  Help me resume
                </SurfaceButton>
                <SurfaceButton onClick={() => setShowDetails(true)} className="hidden sm:inline-flex w-full sm:w-auto">
                  Details
                </SurfaceButton>
                <div className="sm:hidden grid grid-cols-2 gap-2">
                  <SurfaceButton onClick={handleResume} className="w-full">
                    Resume
                  </SurfaceButton>
                  <SurfaceButton onClick={() => setShowDetails(true)} className="w-full">
                    Options
                  </SurfaceButton>
                </div>
              </div>
            </div>
          </div>

          <div className="hidden sm:block px-4 sm:px-6 py-4 sm:py-5 border-b border-(--border-subtle) bg-linear-to-b from-(--bg-surface)/45 to-transparent">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/75 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
                <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Status</p>
                <p className="text-sm text-(--text-secondary)">{status.label}</p>
              </div>
              <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/75 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
                <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Pinned next step</p>
                <p className="text-sm text-(--text-secondary)">{nextStep}</p>
              </div>
              <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/75 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
                <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Latest milestone</p>
                <p className="text-sm text-(--text-secondary)">{latestMilestone}</p>
              </div>
              <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/75 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.08)]">
                <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Last active</p>
                <p className="text-sm text-(--text-secondary)">{timeAgo(context.lastActive)}</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto slim-scroll px-3 sm:px-6 py-4 sm:py-6 bg-radial-[at_top] from-(--bg-surface)/20 to-transparent">
            {visibleNotes.length === 0 ? (
              <div className="max-w-xl">
                <p className="text-sm text-(--text-ghost) mb-4">Start anywhere. Add a note, question, idea, or update, and PickUp will help you continue from there.</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "What was I doing last time?",
                    "Summarize my progress so far.",
                    "What should I do next?",
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleAddNote(prompt)}
                      className="text-xs px-3.5 py-2 rounded-full border border-(--border-default) bg-(--bg-elevated)/70 text-(--text-secondary) transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) hover:text-(--text-primary)"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              visibleNotes.map((note, index) => {
                const isObject = typeof note === "object";
                const isSystem = isObject && note.system;
                return (
                  <motion.div
                    key={`${index}-${isObject ? note.text : note}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex flex-col mb-3 ${isSystem ? "items-start" : "items-end"}`}
                  >
                    <div
                    className={`px-3.5 sm:px-4 py-3 rounded-[1.2rem] sm:rounded-[1.35rem] text-[13px] sm:text-sm max-w-[96%] sm:max-w-[78%] lg:max-w-[70%] leading-relaxed whitespace-pre-line shadow-[0_12px_30px_rgba(0,0,0,0.10)] ${
                        note.ai
                          ? "bg-linear-to-br from-(--bg-elevated) to-(--bg-surface) border border-(--border-strong) text-(--text-secondary)"
                          : isSystem
                            ? "bg-(--bg-elevated) border border-(--border-default) text-(--text-secondary)"
                            : "bg-linear-to-br from-(--text-primary) to-zinc-200 text-(--bg-base)"
                      }`}
                    >
                      {note.ai && <span className="block text-[10px] uppercase tracking-widest text-(--text-muted) mb-1">PickUp</span>}
                      {isObject ? note.text : note}
                    </div>
                    {isObject && <span className="text-xs text-(--text-ghost) mt-1 px-1">{note.time}</span>}
                  </motion.div>
                );
              })
            )}

            <AnimatePresence>
              {loading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-start mb-3">
                  <div className="bg-(--bg-elevated) border border-(--border-default) px-4 py-2.5 rounded-[1.35rem] shadow-[0_10px_24px_rgba(0,0,0,0.08)] flex gap-1.5 items-center">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="w-1.5 h-1.5 rounded-full bg-(--text-muted)"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1, repeat: Infinity, delay: dot * 0.2 }}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div ref={bottomRef} />
          </div>

          <div className="border-t border-(--border-subtle) px-3 sm:px-6 py-3 sm:py-4 bg-linear-to-t from-(--bg-surface)/55 to-transparent backdrop-blur-sm">
            <div className="hidden sm:flex sm:flex-row sm:items-center gap-3 mb-3">
              <div className="flex flex-wrap items-center gap-3">
                <SurfaceButton onClick={handleResume}>
                  What was I doing?
                </SurfaceButton>
                <SurfaceButton onClick={handleExport}>
                  <FiDownload size={12} />
                  Export
                </SurfaceButton>
              </div>
              <div className="sm:ml-auto">
                <PremiumSelect
                  value={selectedModel}
                  onChange={handleModelChange}
                  options={MODELS.map((model) => ({ value: model.id, label: model.name }))}
                  compact
                  label="Model"
                  className="w-full sm:min-w-44"
                />
              </div>
            </div>
            <div className="flex items-center gap-2.5 sm:gap-3 bg-linear-to-r from-(--bg-elevated) to-(--bg-surface) border border-(--border-default) rounded-[1.3rem] sm:rounded-[1.5rem] px-3.5 sm:px-4 py-3 shadow-[0_16px_34px_rgba(0,0,0,0.12)]">
              <input
                className="flex-1 min-w-0 bg-transparent text-[13px] sm:text-sm text-(--text-primary) placeholder-(--text-ghost) outline-none"
                placeholder={loading ? "PickUp is thinking..." : "Share what you're doing, what changed, or what you need help with..."}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && handleAddNote()}
                disabled={loading}
              />
              <button onClick={() => handleAddNote()} disabled={!input.trim() || loading} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--text-primary) text-(--bg-base) transition-all duration-200 hover:scale-105 disabled:opacity-30 disabled:hover:scale-100">
                <FiSend size={15} />
              </button>
            </div>
          </div>
        </main>

        <aside className="hidden 2xl:flex slim-scroll w-80 border-l border-(--border-subtle) bg-linear-to-b from-(--bg-surface)/50 to-transparent flex-col overflow-y-auto px-5 py-5">
          <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-4">Milestones</p>
          <div className="space-y-2">
            {sortedMilestones.length > 0 ? (
              sortedMilestones.map((milestone) => {
                const originalIndex = (context.milestones || []).findIndex((item) => item.time === milestone.time && item.text === milestone.text);
                return (
                  <div key={`${milestone.text}-${milestone.time}`} className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/78 px-4 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.08)]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm text-(--text-secondary)">{milestone.text}</p>
                        <p className="text-xs text-(--text-ghost) mt-1">{milestone.time}</p>
                      </div>
                      <button onClick={() => handlePinMilestone(originalIndex)} className={milestone.pinned ? "text-(--text-primary)" : "text-(--text-ghost)"}>
                        <FiStar size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-(--text-ghost)">Milestones will appear here when something meaningful is accomplished.</p>
            )}
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {showSidebar && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="xl:hidden fixed inset-0 bg-(--bg-base)/70 backdrop-blur-sm z-40" onClick={() => setShowSidebar(false)} />
            <motion.div initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} className="xl:hidden slim-scroll fixed left-0 top-0 bottom-0 w-[min(18rem,86vw)] bg-(--bg-surface) border-r border-(--border-default) z-50 px-4 py-5 overflow-y-auto shadow-[0_18px_40px_rgba(0,0,0,0.24)]">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs uppercase tracking-widest text-(--text-muted)">Contexts</p>
                <button onClick={() => setShowSidebar(false)} className="text-(--text-muted)"><FiX size={15} /></button>
              </div>
              <div className="space-y-2">
                {allContexts.map((item) => (
                  <button key={item.id} onClick={() => { navigate(`/context/${item.id}`); setShowSidebar(false); }} className="w-full text-left rounded-xl px-3 py-3 bg-(--bg-elevated)">
                    <p className="text-sm text-(--text-primary) truncate">{item.title}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDetails && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-(--bg-base)/70 backdrop-blur-sm z-40" onClick={() => setShowDetails(false)} />
            <motion.div initial={{ x: 320 }} animate={{ x: 0 }} exit={{ x: 320 }} className="fixed right-0 top-0 bottom-0 w-[min(22rem,92vw)] slim-scroll bg-(--bg-surface) border-l border-(--border-default) z-50 px-4 sm:px-5 py-5 overflow-y-auto shadow-[-18px_0_40px_rgba(0,0,0,0.24)]">
              <div className="flex items-center justify-between mb-5">
                <p className="text-xs uppercase tracking-widest text-(--text-muted)">Details</p>
                <button onClick={() => setShowDetails(false)} className="text-(--text-muted)"><FiX size={15} /></button>
              </div>
              <div className="space-y-4">
                <div className="sm:hidden rounded-2xl border border-(--border-default) bg-(--bg-elevated)/78 px-4 py-3">
                  <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Current context</p>
                  <p className="text-sm text-(--text-secondary) leading-relaxed">{syncMessage || summaryText}</p>
                  <span className={`mt-3 inline-flex text-[10px] px-2 py-1 rounded-full border ${sync.className}`}>{sync.label}</span>
                </div>
                <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/78 px-4 py-3">
                  <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Session summary</p>
                  <p className="text-sm text-(--text-secondary) leading-relaxed">{summaryText}</p>
                </div>
                <div className="sm:hidden rounded-2xl border border-(--border-default) bg-(--bg-elevated)/78 px-4 py-3">
                  <PremiumSelect
                    value={selectedModel}
                    onChange={handleModelChange}
                    options={MODELS.map((model) => ({ value: model.id, label: model.name }))}
                    compact
                    label="Model"
                    className="w-full max-w-[10.5rem]"
                  />
                </div>
                <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/78 px-4 py-3">
                  <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Status</p>
                  <PremiumSelect
                    value={context.status || "active"}
                    onChange={handleStatusChange}
                    options={STATUS_OPTIONS}
                    label="Status"
                  />
                  <p className="text-xs text-(--text-ghost) mt-2">This status also syncs to Notion and shows up in daily recap pages.</p>
                </div>
                <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/78 px-4 py-3">
                  <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Pinned next step</p>
                  <p className="text-sm text-(--text-secondary) mb-3">{nextStep}</p>
                  {context.nextSteps?.map((step) => (
                    <button key={step} onClick={() => handlePinNextStep(step)} className="text-xs border border-(--border-default) rounded-lg px-3 py-2 text-(--text-secondary) mb-2 block w-full text-left hover:border-(--border-strong) hover:text-(--text-primary)">
                      Make primary step
                    </button>
                  ))}
                </div>
                <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/78 px-4 py-3">
                  <p className="text-xs uppercase tracking-widest text-(--text-muted) mb-2">Quick actions</p>
                  <div className="flex flex-col gap-2">
                    <button onClick={handleExport} className="text-sm border border-(--border-default) rounded-lg px-3 py-2 text-(--text-secondary) flex items-center gap-2 hover:border-(--border-strong) hover:text-(--text-primary)">
                      <FiDownload size={13} />
                      Export context
                    </button>
                    <button onClick={handleArchive} className="text-sm border border-(--border-default) rounded-lg px-3 py-2 text-(--text-secondary) flex items-center gap-2 hover:border-(--border-strong) hover:text-(--text-primary)">
                      <FiArchive size={13} />
                      Archive context
                    </button>
                    <button onClick={handleDelete} className="text-sm border border-red-400/40 rounded-lg px-3 py-2 text-red-300 flex items-center gap-2">
                      <FiTrash2 size={13} />
                      Delete context
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            className={`fixed bottom-6 right-6 z-50 rounded-2xl border px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.18)] backdrop-blur-sm ${
              toast.kind === "error" ? "border-red-400/30 bg-red-400/10" : "border-emerald-400/30 bg-emerald-400/10"
            }`}
          >
            <p className={`text-xs font-medium ${toast.kind === "error" ? "text-red-200" : "text-emerald-200"}`}>{toast.message}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

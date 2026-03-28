import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaPlay } from "react-icons/fa";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const SECTIONS = ["intro", "story", "comparison", "why", "how", "solution", "usecases", "quote", "cta"];

const fadeVariants = {
  enter: { opacity: 0, y: 24 },
  center: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.4, 0, 0.2, 1] } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.35, ease: [0.4, 0, 1, 1] } },
};

function Intro({ navigate }) {
  return (
    <div className="flex flex-col items-center text-center max-w-2xl mx-auto px-5">
      <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-4xl sm:text-5xl font-bold mb-5">
        PickUp
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="text-lg sm:text-xl text-(--text-secondary) mb-3">
        Continue where you left off.
      </motion.p>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="text-(--text-muted) text-sm sm:text-base max-w-xl mb-4">
        Not just tasks. Not just reminders. A helper that remembers your context, so you can get back into anything without starting from scratch.
      </motion.p>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="text-(--text-muted) text-xs sm:text-sm max-w-lg mb-6">
        PickUp quietly keeps track of what you were doing, what mattered, and what to do next, whether that is studying, cooking, planning, writing, or project work.
      </motion.p>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }} className="text-(--text-muted) text-xs sm:text-sm space-y-2">
        <p>Most tools help you organize tasks. PickUp helps you recover momentum.</p>
        <p>Because the hardest part is often not the work itself. It is getting back into it.</p>
      </motion.div>
    </div>
  );
}

function Story() {
  return (
    <div className="max-w-xl space-y-5 text-center px-5">
      <p className="text-base sm:text-lg text-(--text-secondary)">You open your laptop...</p>
      <p className="text-(--text-muted) text-sm sm:text-base">You were in the middle of something important.</p>
      <div className="space-y-2 text-(--text-primary) text-lg sm:text-xl font-light">
        <p>What was I doing?</p>
        <p>Where did I stop?</p>
        <p>What should I do next?</p>
      </div>
      <p className="text-(--text-muted) text-sm sm:text-base">You did not forget the task. You lost the context.</p>
      <div className="text-(--text-muted) text-xs sm:text-sm space-y-1 pt-1">
        <p>This happens every day.</p>
        <p>And every time, you restart instead of continue.</p>
      </div>
    </div>
  );
}

const comparisons = [
  { before: "Stare at the screen trying to remember", after: "Instantly know where you stopped" },
  { before: "Re-read old notes to rebuild context", after: "Context is already waiting for you" },
  { before: "Lose 20 min every session restart", after: "Resume in under 60 seconds" },
  { before: "Feel like you're always starting over", after: "Feel like you never left" },
];

function Comparison() {
  return (
    <div className="w-full max-w-3xl px-5">
      <p className="text-xs text-(--text-muted) uppercase tracking-widest mb-6 text-center">The difference PickUp makes</p>
      <div className="space-y-2">
        {comparisons.map((c, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-2 bg-(--bg-elevated) border border-(--border-default) rounded-xl px-3 py-2.5">
              <span className="text-(--text-muted) text-xs shrink-0">x</span>
              <p className="text-(--text-muted) text-xs">{c.before}</p>
            </div>
            <div className="flex items-center gap-2 bg-(--bg-elevated) border border-(--border-strong) rounded-xl px-3 py-2.5">
              <span className="text-(--text-primary) text-xs shrink-0">+</span>
              <p className="text-(--text-secondary) text-xs">{c.after}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const stats = [
  { value: "23 min", label: "to refocus after an interruption" },
  { value: "40%", label: "productivity lost to context switching" },
  { value: "Every time", label: "you restart instead of continue" },
];

function Why() {
  return (
    <div className="max-w-3xl px-5 text-center">
      <p className="text-xs text-(--text-muted) uppercase tracking-widest mb-8">The hidden cost</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="bg-(--bg-elevated) border border-(--border-default) rounded-xl p-5">
            <p className="text-xl sm:text-2xl text-(--text-primary) mb-1">{s.value}</p>
            <p className="text-(--text-muted) text-xs">{s.label}</p>
          </motion.div>
        ))}
      </div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="text-(--text-muted) text-sm max-w-md mx-auto">
        The real problem is not the interruption. It is losing the mental state you were in.
      </motion.p>
    </div>
  );
}

const steps = [
  { num: "01", title: "Capture", desc: "As you work, PickUp quietly notes what you are focused on." },
  { num: "02", title: "Compress", desc: "It distills your session into a snapshot of what matters." },
  { num: "03", title: "Continue", desc: "Next time you come back, you are already in context." },
];

function How() {
  return (
    <div className="max-w-3xl px-5 text-center">
      <p className="text-xs text-(--text-muted) uppercase tracking-widest mb-10">How it works</p>
      <div className="flex flex-col sm:flex-row items-start justify-center gap-0">
        {steps.map((s, i) => (
          <div key={i} className="flex flex-col sm:flex-row items-center flex-1 w-full">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }} className="flex flex-col items-center text-center px-6 py-3 flex-1">
              <p className="text-xs text-(--text-ghost) tracking-widest mb-2">{s.num}</p>
              <p className="text-(--text-primary) font-medium mb-2 text-sm">{s.title}</p>
              <p className="text-(--text-muted) text-xs">{s.desc}</p>
            </motion.div>
            {i < steps.length - 1 && <p className="hidden sm:block text-(--text-ghost) text-lg pb-4">&gt;</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Solution() {
  return (
    <div className="max-w-2xl text-center px-5 space-y-5">
      <h2 className="text-2xl sm:text-3xl font-semibold">PickUp removes the restart time</h2>
      <p className="text-(--text-secondary) text-sm sm:text-base">Instead of rebuilding context, you continue.</p>
      <div className="text-(--text-muted) text-sm space-y-2">
        <p>PickUp stores your progress as it happens.</p>
        <p>So when you return, you do not guess. You immediately know where you were.</p>
      </div>
    </div>
  );
}

const useCases = [
  { icon: "📚", title: "Study sessions", desc: "Come back to homework, revision, or research without losing the thread." },
  { icon: "🍳", title: "Cooking & home tasks", desc: "Remember what is done, what is prepped, and what comes next." },
  { icon: "✍️", title: "Writing & planning", desc: "Return to your draft, outline, or personal plan with clarity." },
  { icon: "💡", title: "Projects of any kind", desc: "Keep momentum across side projects, work, or creative ideas." },
];

function UseCases() {
  return (
    <div className="max-w-3xl px-5 text-center">
      <p className="text-xs text-(--text-muted) uppercase tracking-widest mb-2">Works for more than one kind of life</p>
      <p className="text-(--text-muted) text-xs mb-8">Wherever you leave off, PickUp helps you find your place again.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {useCases.map((u, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="bg-(--bg-elevated) border border-(--border-default) rounded-xl p-4 flex flex-col items-center gap-2 hover:border-(--border-strong) transition-colors duration-300">
            <span className="text-xl">{u.icon}</span>
            <p className="text-(--text-primary) text-xs font-medium">{u.title}</p>
            <p className="text-(--text-muted) text-xs">{u.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function Quote() {
  return (
    <div className="max-w-xl px-5">
      <div className="border-l-2 border-(--border-strong) pl-6">
        <p className="text-base sm:text-xl text-(--text-secondary) leading-relaxed">
          "The bottleneck is not execution. It is orientation.
          <br />
          Knowing where you are before you can move forward."
        </p>
        <p className="text-(--text-muted) text-xs sm:text-sm mt-4">The invisible tax behind broken momentum</p>
      </div>
    </div>
  );
}

function CTA({ navigate }) {
  return (
    <div className="flex flex-col items-center text-center px-5 space-y-5">
      <h2 className="text-xl sm:text-2xl font-semibold">Start using PickUp</h2>
      <p className="text-(--text-muted) text-sm">Stop restarting. Start continuing.</p>
      <button onClick={() => navigate("/app")} className="flex items-center gap-2 bg-(--text-primary) text-(--bg-base) px-6 py-3 rounded-lg hover:bg-zinc-200 transition-colors text-sm font-medium">
        <FaPlay size={11} />
        Get Started
      </button>
    </div>
  );
}

const SECTION_COMPONENTS = { intro: Intro, story: Story, comparison: Comparison, why: Why, how: How, solution: Solution, usecases: UseCases, quote: Quote, cta: CTA };

export default function Home() {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);
  const isAnimating = useRef(false);
  const total = SECTIONS.length;

  const goTo = useCallback((index) => {
    if (isAnimating.current) return;
    if (index < 0 || index >= total) return;
    setCurrent(index);
    isAnimating.current = true;
    setTimeout(() => { isAnimating.current = false; }, 700);
  }, [total]);

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    let lastScroll = 0;
    const onWheel = (e) => {
      if (current === total - 1 && e.deltaY > 0) return;
      if (current === 0 && e.deltaY < 0) return;
      e.preventDefault();
      const now = Date.now();
      if (now - lastScroll < 800) return;
      lastScroll = now;
      if (e.deltaY > 0) next(); else prev();
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    return () => window.removeEventListener("wheel", onWheel);
  }, [next, prev, current, total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") next();
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  useEffect(() => {
    let startY = 0;
    const onTouchStart = (e) => { startY = e.touches[0].clientY; };
    const onTouchEnd = (e) => {
      const diff = startY - e.changedTouches[0].clientY;
      if (Math.abs(diff) < 40) return;
      if (diff > 0) next(); else prev();
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [next, prev]);

  const SectionComponent = SECTION_COMPONENTS[SECTIONS[current]];

  return (
    <div className="h-screen bg-(--bg-base) text-(--text-primary) overflow-hidden flex flex-col">
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            variants={fadeVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="absolute inset-0 flex items-center justify-center px-2"
          >
            <SectionComponent navigate={navigate} />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="shrink-0 flex items-center justify-between px-4 sm:px-10 py-4 sm:py-6 border-t border-(--border-subtle)">
        <div className="flex items-center gap-1.5">
          {SECTIONS.map((_, i) => (
            <button key={i} onClick={() => goTo(i)} className={`rounded-full transition-all duration-300 ${i === current ? "w-4 h-1.5 bg-white" : "w-1.5 h-1.5 bg-zinc-700 hover:bg-zinc-500"}`} />
          ))}
        </div>

        <p className="hidden sm:block text-xs text-(--text-ghost) uppercase tracking-widest">
          {String(current + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </p>

        <div className="flex items-center gap-2">
          <button onClick={prev} disabled={current === 0} className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg border border-(--border-default) text-(--text-muted) hover:text-(--text-primary) hover:border-(--border-strong) transition-all disabled:opacity-20 disabled:cursor-not-allowed text-xs">
            <FiChevronLeft size={13} />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button onClick={next} disabled={current === total - 1} className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg border border-(--border-default) text-(--text-muted) hover:text-(--text-primary) hover:border-(--border-strong) transition-all disabled:opacity-20 disabled:cursor-not-allowed text-xs">
            <span className="hidden sm:inline">Next</span>
            <FiChevronRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

import { motion } from "framer-motion";
import { FaRegEye, FaRegLightbulb, FaLayerGroup, FaBolt } from "react-icons/fa";

const container = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };
const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const principles = [
  {
    icon: <FaRegEye />,
    title: "Quiet by design",
    desc: "PickUp stays in the background. It does not ask you to maintain another system before you can get value from it.",
  },
  {
    icon: <FaRegLightbulb />,
    title: "Context over clutter",
    desc: "The problem is rarely remembering the task name. The real problem is recovering the mental state behind it.",
  },
  {
    icon: <FaLayerGroup />,
    title: "Continuity as a feature",
    desc: "Most tools help you start. PickUp helps you return, so each session feels connected to the last one.",
  },
  {
    icon: <FaBolt />,
    title: "Fast return to flow",
    desc: "The goal is simple: reduce the gap between opening the app and knowing exactly what to do next.",
  },
];

export default function About() {
  return (
    <div className="min-h-screen bg-(--bg-base) text-(--text-primary) pt-16">
      <motion.section variants={container} initial="hidden" animate="show" className="px-5 sm:px-6 pt-20 sm:pt-24 pb-14 sm:pb-16 max-w-3xl mx-auto">
        <motion.p variants={item} className="text-xs tracking-widest text-(--text-muted) uppercase mb-5">About PickUp</motion.p>
        <motion.h1 variants={item} className="text-3xl sm:text-4xl font-semibold leading-tight mb-7">
          Built for the moment <br /><span className="text-(--text-muted)">you come back.</span>
        </motion.h1>
        <motion.div variants={item} className="w-12 h-px bg-zinc-700 mb-8" />
        <motion.p variants={item} className="text-(--text-secondary) leading-relaxed mb-5 text-base sm:text-lg">
          PickUp is built to solve one everyday problem: remembering where you left off.
        </motion.p>
        <motion.p variants={item} className="text-(--text-muted) leading-relaxed mb-5 text-sm sm:text-base">
          Instead of acting like a to-do list or a chatbot-first tool, PickUp focuses on continuity. It keeps track of your notes, milestones, and next steps so you can resume faster.
        </motion.p>
        <motion.p variants={item} className="text-(--text-muted) leading-relaxed text-xs sm:text-sm">
          It is designed to work across study, home routines, writing, planning, side projects, and focused work sessions. The goal is simple: help people recover momentum without friction.
        </motion.p>
      </motion.section>

      <div className="max-w-3xl mx-auto px-5 sm:px-6"><div className="border-t border-(--border-default)" /></div>

      <motion.section variants={container} initial="hidden" whileInView="show" viewport={{ once: true }} className="px-5 sm:px-6 py-16 sm:py-20 max-w-3xl mx-auto">
        <motion.p variants={item} className="text-xs tracking-widest text-(--text-muted) uppercase mb-8 sm:mb-10">What guides it</motion.p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {principles.map((p, i) => (
            <motion.div key={i} variants={item} className="bg-(--bg-elevated) border border-(--border-default) rounded-xl p-5 sm:p-6 flex flex-col gap-3 hover:border-(--border-strong) transition-colors duration-300">
              <div className="text-(--text-secondary) text-lg">{p.icon}</div>
              <p className="text-(--text-primary) text-sm font-medium">{p.title}</p>
              <p className="text-(--text-muted) text-sm leading-relaxed">{p.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      <div className="max-w-3xl mx-auto px-5 sm:px-6"><div className="border-t border-(--border-default)" /></div>

      <motion.section variants={container} initial="hidden" whileInView="show" viewport={{ once: true }} className="px-5 sm:px-6 py-16 sm:py-20 max-w-3xl mx-auto">
        <motion.p variants={item} className="text-xs tracking-widest text-(--text-muted) uppercase mb-5">Why this matters</motion.p>
        <motion.p variants={item} className="text-(--text-secondary) leading-relaxed mb-4 text-sm sm:text-base">
          PickUp started from a simple observation: returning to something often feels harder than starting it.
        </motion.p>
        <motion.p variants={item} className="text-(--text-muted) text-sm leading-relaxed mb-4">
          Not because the task disappeared. Not because motivation vanished. Usually the missing piece is the thread of thought that made the work feel clear before the interruption.
        </motion.p>
        <motion.p variants={item} className="text-(--text-muted) text-sm leading-relaxed">
          This project explores a lighter use of AI: not as something that dominates the workflow, but as a supportive layer that helps people return with confidence.
        </motion.p>
      </motion.section>

      <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} viewport={{ once: true }} className="px-5 sm:px-6 pb-24 sm:pb-28 max-w-3xl mx-auto">
        <div className="border-l-2 border-(--border-strong) pl-6 sm:pl-8">
          <p className="text-lg sm:text-xl text-(--text-secondary) leading-relaxed">"Not another productivity tool. A memory layer for momentum."</p>
          <p className="text-(--text-muted) text-sm mt-4">PickUp, in one line</p>
        </div>
      </motion.section>
    </div>
  );
}

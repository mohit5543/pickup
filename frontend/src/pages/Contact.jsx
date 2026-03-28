import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiSend, FiCheck, FiAlertCircle } from "react-icons/fi";
import { apiUrl } from "../services/api";

const container = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } } };
const reasons = ["Feedback", "Bug report", "Suggestion", "Just saying hi"];

export default function Contact() {
  const [selected, setSelected] = useState(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [focused, setFocused] = useState(null);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;

    setSubmitting(true);
    setError(false);

    try {
      const res = await fetch(apiUrl("/api/notion/contact"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          message: form.message,
          reason: selected || "General",
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSent(true);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase = "w-full bg-transparent border rounded-xl px-4 py-3 text-sm text-(--text-primary) placeholder-(--text-ghost) outline-none transition-all duration-300";

  return (
    <div className="min-h-screen bg-(--bg-base) text-(--text-primary) pt-16">
      <motion.div variants={container} initial="hidden" animate="show" className="max-w-2xl mx-auto px-5 sm:px-6 pt-8 sm:pt-12 pb-24 sm:pb-28">
        <motion.p variants={item} className="text-xs tracking-widest text-(--text-muted) uppercase mb-5">Contact</motion.p>
        <motion.h1 variants={item} className="text-3xl sm:text-4xl font-semibold leading-tight mb-4">
          Share feedback <br /><span className="text-(--text-muted)">or tell us what to improve.</span>
        </motion.h1>
        <motion.div variants={item} className="w-12 h-px bg-(--border-default) mb-7" />
        <motion.p variants={item} className="text-(--text-muted) text-sm mb-8 leading-relaxed">
          Found a bug? Have an idea? Want to suggest something that would make PickUp more helpful? This form sends your message straight into the project Notion workspace.
        </motion.p>

        <motion.div variants={item} className="flex flex-wrap gap-2 mb-8">
          {reasons.map((r) => (
            <button
              key={r}
              onClick={() => setSelected(selected === r ? null : r)}
              className={`text-xs px-4 py-2 rounded-full border transition-all duration-200 ${
                selected === r
                  ? "border-(--text-primary) text-(--text-primary) bg-(--text-primary)/5"
                  : "border-(--border-default) text-(--text-muted) hover:border-(--border-strong) hover:text-(--text-secondary)"
              }`}
            >
              {r}
            </button>
          ))}
        </motion.div>

        <AnimatePresence mode="wait">
          {!sent ? (
            <motion.form key="form" variants={container} initial="hidden" animate="show" onSubmit={handleSubmit} className="space-y-4">
              <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  name="name"
                  placeholder="Your name"
                  value={form.name}
                  onChange={handleChange}
                  onFocus={() => setFocused("name")}
                  onBlur={() => setFocused(null)}
                  required
                  className={`${inputBase} ${focused === "name" ? "border-(--border-strong)" : "border-(--border-default)"}`}
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Your email"
                  value={form.email}
                  onChange={handleChange}
                  onFocus={() => setFocused("email")}
                  onBlur={() => setFocused(null)}
                  required
                  className={`${inputBase} ${focused === "email" ? "border-(--border-strong)" : "border-(--border-default)"}`}
                />
              </motion.div>
              <motion.div variants={item}>
                <textarea
                  name="message"
                  placeholder="Your message"
                  value={form.message}
                  onChange={handleChange}
                  onFocus={() => setFocused("message")}
                  onBlur={() => setFocused(null)}
                  required
                  className={`${inputBase} min-h-[140px] sm:min-h-[160px] resize-none ${focused === "message" ? "border-(--border-strong)" : "border-(--border-default)"}`}
                />
              </motion.div>

              {error && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-xs text-red-400">
                  <FiAlertCircle size={13} />
                  Something went wrong. Please try again.
                </motion.p>
              )}

              <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <p className="text-(--text-ghost) text-xs order-2 sm:order-1">
                  {selected ? `Sending as: ${selected}` : "Pick a reason above, or just write freely."}
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="order-1 sm:order-2 flex items-center justify-center gap-2 bg-(--text-primary) text-(--bg-base) text-sm px-5 py-2.5 rounded-xl hover:opacity-80 transition-opacity duration-200 font-medium w-full sm:w-auto disabled:opacity-50"
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <motion.span className="w-3 h-3 rounded-full border-2 border-(--bg-base)/30 border-t-(--bg-base)" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} />
                      Sending...
                    </span>
                  ) : (
                    <><FiSend size={13} />Send</>
                  )}
                </button>
              </motion.div>
            </motion.form>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="border border-(--border-default) rounded-2xl px-6 sm:px-8 py-10 sm:py-12 flex flex-col items-center text-center gap-4"
            >
              <div className="w-10 h-10 rounded-full border border-(--border-default) flex items-center justify-center text-(--text-primary) mb-2">
                <FiCheck size={18} />
              </div>
              <p className="text-(--text-primary) font-medium">Message sent.</p>
              <p className="text-(--text-muted) text-sm max-w-xs">
                Thanks for reaching out. Your message has been saved successfully.
              </p>
              <button
                onClick={() => {
                  setSent(false);
                  setForm({ name: "", email: "", message: "" });
                  setSelected(null);
                }}
                className="mt-3 text-xs text-(--text-muted) hover:text-(--text-secondary) transition-colors underline underline-offset-4"
              >
                Send another
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

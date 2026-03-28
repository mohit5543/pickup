import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiCheck, FiChevronDown } from "react-icons/fi";

export default function PremiumSelect({
  value,
  onChange,
  options,
  className = "",
  compact = false,
  label,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selected = useMemo(
    () => options.find((option) => option.value === value) || options[0] || null,
    [options, value]
  );

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`w-full rounded-[1.2rem] border border-(--border-default) bg-linear-to-br from-(--bg-surface)/92 to-(--bg-elevated)/80 text-left shadow-[0_14px_32px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:border-(--border-strong) ${compact ? "px-3 py-2" : "px-3.5 py-2.5"} ${open ? "border-(--border-strong) ring-2 ring-white/5" : ""}`}
      >
        {label && (
          <span className={`block font-medium uppercase tracking-[0.2em] text-(--text-muted) ${compact ? "mb-1 text-[9px]" : "mb-1.5 text-[10px]"}`}>
            {label}
          </span>
        )}
        <div className="flex items-center justify-between gap-3">
          <span className={`${compact ? "text-xs" : "text-sm"} font-medium text-(--text-primary) truncate`}>
            {selected?.label || ""}
          </span>
          <span className={`grid shrink-0 place-items-center rounded-full border border-(--border-subtle) bg-(--bg-base)/35 text-(--text-secondary) transition-transform duration-200 ${compact ? "h-7 w-7" : "h-8 w-8"} ${open ? "rotate-180" : ""}`}>
            <FiChevronDown size={13} />
          </span>
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute left-0 right-0 top-[calc(100%+0.6rem)] z-40 overflow-hidden rounded-[1.35rem] border border-(--border-strong) bg-linear-to-b from-(--bg-surface) to-(--bg-elevated) p-2 shadow-[0_24px_60px_rgba(0,0,0,0.24)] backdrop-blur-xl"
          >
            <div className="space-y-1">
              {options.map((option) => {
                const active = option.value === selected?.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => handleSelect(option.value)}
                    className={`flex w-full items-center justify-between gap-3 rounded-[1rem] px-3 py-2.5 text-left transition-all duration-150 ${active ? "bg-(--bg-base)/45 text-(--text-primary) border border-(--border-default)" : "border border-transparent text-(--text-secondary) hover:bg-(--bg-base)/28 hover:text-(--text-primary)"}`}
                  >
                    <span className={`${compact ? "text-xs" : "text-sm"} font-medium`}>
                      {option.label}
                    </span>
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${active ? "border-(--border-strong) bg-(--bg-elevated) text-(--text-primary)" : "border-transparent text-transparent"}`}>
                      <FiCheck size={12} />
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

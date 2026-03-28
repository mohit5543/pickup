import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiGithub, FiTwitter, FiMail } from "react-icons/fi";

const NAV = [
  { label: "Home", path: "/" }, { label: "App", path: "/app" },
  { label: "About", path: "/about" }, { label: "Contact", path: "/contact" },
];
const LEGAL = [{ label: "Privacy", path: "/privacy" }, { label: "Terms", path: "/terms" }];
const SOCIALS = [
  { icon: <FiGithub size={14} />, href: "#", label: "GitHub" },
  { icon: <FiTwitter size={14} />, href: "#", label: "Twitter" },
  { icon: <FiMail size={14} />, href: "#", label: "Email" },
];

export default function Footer() {
  return (
    <footer className="border-t border-(--border-subtle) bg-(--bg-base) text-(--text-primary)">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-12 sm:pt-14 pb-7 sm:pb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between gap-10 mb-10 sm:mb-12">
          <div className="max-w-xs">
            <p className="text-sm font-semibold text-(--text-primary) mb-3">PickUp</p>
            <p className="text-xs text-(--text-muted) leading-relaxed">A system that remembers your thinking — so you never restart your mind again.</p>
          </div>
          <div className="flex gap-12 sm:gap-16">
            <div>
              <p className="text-xs text-(--text-ghost) uppercase tracking-widest mb-4">Navigate</p>
              <ul className="space-y-2.5">
                {NAV.map(({ label, path }) => (
                  <li key={path}><Link to={path} className="text-xs text-(--text-muted) hover:text-(--text-primary) transition-colors duration-200">{label}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs text-(--text-ghost) uppercase tracking-widest mb-4">Legal</p>
              <ul className="space-y-2.5">
                {LEGAL.map(({ label, path }) => (
                  <li key={path}><Link to={path} className="text-xs text-(--text-muted) hover:text-(--text-primary) transition-colors duration-200">{label}</Link></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="border-t border-(--border-subtle) mb-5 sm:mb-6" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-(--text-ghost)">© {new Date().getFullYear()} PickUp. All rights reserved.</p>
          <a href="https://notion.so" target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-(--text-muted) hover:text-(--text-secondary) transition-colors">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.14c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z"/></svg>
            Powered by Notion
          </a>
          <div className="flex items-center gap-3">
            {SOCIALS.map(({ icon, href, label }) => (
              <motion.a key={label} href={href} aria-label={label} whileHover={{ y: -2 }} transition={{ duration: 0.15 }}
                className="w-7 h-7 flex items-center justify-center rounded-lg border border-(--border-default) text-(--text-muted) hover:text-(--text-primary) hover:border-(--border-strong) transition-colors duration-200">
                {icon}
              </motion.a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
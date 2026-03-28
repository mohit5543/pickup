import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiMenu, FiX, FiSun, FiMoon } from "react-icons/fi";
import { useAuth } from "./AuthContext";
import { useTheme } from "./ThemeContext";

const NAV_LINKS = [
  { label: "Home", path: "/" },
  { label: "App", path: "/app" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

export default function Navbar() {
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [authError, setAuthError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const { theme, toggle } = useTheme();
  const { isAuthenticated, session, login, logout } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setAuthError("");
    setLoginOpen(false);
  }, [location.pathname]);

  const handleLogin = async () => {
    try {
      if (!name.trim()) {
        setAuthError("Enter your name to continue.");
        return;
      }

      setAuthError("");
      await login({ name, email });
      setName("");
      setEmail("");
      setLoginOpen(false);
    } catch (error) {
      setAuthError(error.message || "Unable to sign in right now.");
    }
  };

  return (
    <>
      <div
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled || menuOpen || loginOpen
            ? "bg-(--bg-surface)/90 backdrop-blur-md border-b border-(--border-subtle)"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between relative gap-3">
          <button
            onClick={() => setMenuOpen((open) => !open)}
            className="md:hidden text-(--text-muted) hover:text-(--text-primary) transition-colors p-1 w-8"
          >
            {menuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>

          <Link
            to="/"
            className="absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0 text-sm sm:text-base font-semibold text-(--text-primary) tracking-wide hover:opacity-70 transition-opacity duration-200"
          >
            PickUp
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(({ label, path }) => {
              const isActive = location.pathname === path;
              return (
                <Link key={path} to={path} className="relative px-3 py-1.5 text-sm rounded-md transition-colors duration-200">
                  <span className={isActive ? "text-(--text-primary)" : "text-(--text-muted) hover:text-(--text-secondary)"}>
                    {label}
                  </span>
                  <AnimatePresence>
                    {isActive && (
                      <motion.span
                        layoutId="nav-pill"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 bg-(--bg-elevated) border border-(--border-default) rounded-md -z-10"
                      />
                    )}
                  </AnimatePresence>
                </Link>
              );
            })}

            <div className="w-px h-4 bg-(--border-subtle) mx-3" />

            <motion.button
              onClick={toggle}
              whileTap={{ scale: 0.9 }}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-(--border-default) text-(--text-muted) hover:text-(--text-primary) hover:border-(--border-strong) transition-all duration-200 mr-2"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              <AnimatePresence mode="wait">
                {theme === "dark" ? (
                  <motion.span key="sun" initial={{ opacity: 0, rotate: -30 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 30 }} transition={{ duration: 0.2 }}>
                    <FiSun size={13} />
                  </motion.span>
                ) : (
                  <motion.span key="moon" initial={{ opacity: 0, rotate: 30 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: -30 }} transition={{ duration: 0.2 }}>
                    <FiMoon size={13} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-(--text-muted) max-w-36 truncate">
                  {session?.displayName || session?.email || "Sync enabled"}
                </span>
                <button
                  onClick={() => logout()}
                  className="text-sm border border-(--border-default) text-(--text-secondary) px-3 py-1.5 rounded-lg hover:border-(--border-strong) hover:text-(--text-primary) transition-colors duration-200 font-medium"
                >
                  Turn off sync
                </button>
              </div>
            ) : (
              <button
                onClick={() => setLoginOpen(true)}
                className="text-sm bg-(--text-primary) text-(--bg-base) px-4 py-1.5 rounded-lg hover:opacity-80 transition-opacity duration-200 font-medium"
              >
                Enable Sync
              </button>
            )}
          </div>

          <div className="md:hidden flex items-center gap-2">
            <motion.button
              onClick={toggle}
              whileTap={{ scale: 0.9 }}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-(--border-default) text-(--text-muted) hover:text-(--text-primary) transition-all duration-200"
            >
              <AnimatePresence mode="wait">
                {theme === "dark" ? (
                  <motion.span key="sun" initial={{ opacity: 0, rotate: -30 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 30 }} transition={{ duration: 0.2 }}>
                    <FiSun size={13} />
                  </motion.span>
                ) : (
                  <motion.span key="moon" initial={{ opacity: 0, rotate: 30 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: -30 }} transition={{ duration: 0.2 }}>
                    <FiMoon size={13} />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="md:hidden overflow-hidden border-t border-(--border-subtle) bg-(--bg-surface)"
            >
              <div className="px-5 py-4 flex flex-col gap-1">
                {NAV_LINKS.map(({ label, path }) => {
                  const isActive = location.pathname === path;
                  return (
                    <Link
                      key={path}
                      to={path}
                      className={`px-3 py-3 rounded-lg text-sm transition-colors ${
                        isActive
                          ? "text-(--text-primary) bg-(--bg-elevated)"
                          : "text-(--text-muted) hover:text-(--text-primary) hover:bg-(--bg-elevated)"
                      }`}
                    >
                      {label}
                    </Link>
                  );
                })}
                <div className="border-t border-(--border-subtle) mt-2 pt-3">
                  {isAuthenticated ? (
                    <button
                      onClick={() => logout()}
                      className="w-full text-sm border border-(--border-default) text-(--text-secondary) px-4 py-2.5 rounded-lg font-medium hover:border-(--border-strong) hover:text-(--text-primary) transition-colors"
                    >
                      Turn off sync
                    </button>
                  ) : (
                    <button
                      onClick={() => setLoginOpen(true)}
                      className="w-full text-sm bg-(--text-primary) text-(--bg-base) px-4 py-2.5 rounded-lg font-medium hover:opacity-80 transition-opacity"
                    >
                      Enable Sync
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {loginOpen && !isAuthenticated && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden border-t border-(--border-subtle) bg-(--bg-surface)"
            >
              <div className="max-w-6xl mx-auto px-4 sm:px-5 py-4 flex flex-col gap-3">
                <p className="text-sm text-(--text-primary)">Turn on sync to save your contexts in Notion. If you stay signed out, everything remains local on this device.</p>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="bg-transparent border border-(--border-default) rounded-xl px-3 py-2.5 text-sm text-(--text-primary) outline-none focus:border-(--border-strong)"
                />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="bg-transparent border border-(--border-default) rounded-xl px-3 py-2.5 text-sm text-(--text-primary) outline-none focus:border-(--border-strong)"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={handleLogin}
                    className="text-sm bg-(--text-primary) text-(--bg-base) px-4 py-2.5 rounded-xl hover:opacity-80 transition-opacity font-medium"
                  >
                    Start syncing
                  </button>
                  <button
                    onClick={() => {
                      setLoginOpen(false);
                      setAuthError("");
                    }}
                    className="text-sm border border-(--border-default) text-(--text-secondary) px-4 py-2.5 rounded-xl hover:border-(--border-strong) hover:text-(--text-primary) transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {authError && (
          <div className="border-t border-(--border-subtle) bg-(--bg-surface)">
            <div className="max-w-6xl mx-auto px-5 py-3">
              <p className="text-xs text-amber-300">{authError}</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

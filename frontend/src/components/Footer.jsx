import { Link } from "react-router-dom";

const NAV = [
  { label: "Home", path: "/" },
  { label: "App", path: "/app" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

export default function Footer() {
  return (
    <footer className="border-t border-(--border-subtle) bg-linear-to-b from-(--bg-base) to-(--bg-surface)/28 text-(--text-primary)">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-md">
            <p className="text-base font-semibold tracking-tight text-(--text-primary)">PickUp</p>
            <p className="mt-3 text-sm leading-relaxed text-(--text-muted)">
              A local-first app that helps people continue where they left off with saved context,
              AI-assisted recall, and optional Notion sync.
            </p>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-(--text-ghost)">Navigate</p>
              <div className="mt-3 flex flex-wrap gap-3 sm:gap-4">
                {NAV.map(({ label, path }) => (
                  <Link
                    key={path}
                    to={path}
                    className="text-sm text-(--text-muted) transition-colors duration-200 hover:text-(--text-primary)"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-(--border-default) bg-(--bg-elevated)/65 px-4 py-3 shadow-[0_12px_28px_rgba(0,0,0,0.08)]">
              <p className="text-[11px] uppercase tracking-[0.22em] text-(--text-ghost)">Built with</p>
              <a
                href="https://www.notion.so"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 text-sm text-(--text-secondary) transition-colors duration-200 hover:text-(--text-primary)"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-(--border-default) bg-(--bg-base)/55">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M4.459 4.208c.746.606 1.026.56 2.428.466l13.215-.793c.28 0 .047-.28-.046-.326L17.86 1.968c-.42-.326-.981-.7-2.055-.607L3.01 2.295c-.466.046-.56.28-.374.466zm.793 3.08v13.904c0 .747.373 1.027 1.214.98l14.523-.84c.841-.046.935-.56.935-1.167V6.354c0-.606-.233-.933-.748-.887l-15.177.887c-.56.047-.747.327-.747.933zm14.337.745c.093.42 0 .84-.42.888l-.7.14v10.264c-.608.327-1.168.514-1.635.514-.748 0-.935-.234-1.495-.933l-4.577-7.186v6.952L12.21 19s0 .84-1.168.84l-3.222.186c-.093-.186 0-.653.327-.746l.84-.233V9.854L7.822 9.76c-.094-.42.14-1.026.793-1.073l3.456-.233 4.764 7.279v-6.44l-1.215-.14c-.093-.514.28-.887.747-.933zM1.936 1.035l13.31-.98c1.634-.14 2.055-.047 3.082.7l4.249 2.986c.7.513.934.653.934 1.213v16.378c0 1.026-.373 1.634-1.68 1.726l-15.458.934c-.98.047-1.448-.093-1.962-.747l-3.129-4.06c-.56-.747-.793-1.306-.793-1.96V2.667c0-.839.374-1.54 1.447-1.632z" />
                  </svg>
                </span>
                Notion-powered sync
              </a>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-(--border-subtle) pt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-(--text-ghost)">
            © {new Date().getFullYear()} PickUp. Designed to make resuming work feel easy.
          </p>
          <p className="text-xs text-(--text-muted)">
            Local-first by default. Sync when you want it.
          </p>
        </div>
      </div>
    </footer>
  );
}

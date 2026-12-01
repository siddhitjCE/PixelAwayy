import Link from "next/link";
import { ArrowLeft, Palette, Sparkles } from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

export default function CustomThemeComingSoonPage() {
  return (
    <main className="bg-calm-wash flex min-h-screen items-center justify-center px-6 py-12">
      <div className="paper-surface animate-gentle-in w-full max-w-lg rounded-3xl p-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            href="/arts"
            className="calm-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to canvases
          </Link>
          <ThemeSwitcher />
        </div>

        <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-[var(--badge-active-border)] bg-[var(--badge-active-bg)] px-3 py-1 text-xs font-medium text-[var(--badge-active-ink)]">
          <Sparkles className="h-3.5 w-3.5" />
          Coming soon
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-3 text-[var(--accent-warm)]">
              <Palette className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Custom Themes
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            Soon you&apos;ll be able to craft your own calm studio atmosphere—choosing
            sky gradients, paper textures, and ink colors—and save them right
            alongside the built-in collections.
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-input)] p-4">
          <p className="text-xs font-medium text-[var(--ink-primary)]">
            Planned options
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink-secondary)]">
            <li>• Custom sky wash, frosted paper tone, and accent colors</li>
            <li>• Live preview card before equipping in your studio</li>
            <li>• Shareable theme presets for your canvases</li>
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/arts"
            className="calm-transition inline-flex items-center justify-center rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2.5 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
          >
            Back to Canvases
          </Link>
          <Link
            href="/"
            className="calm-transition inline-flex items-center justify-center rounded-xl border border-[var(--border-soft)] px-4 py-2.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}

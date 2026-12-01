import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { AuthCard } from "@/components/auth/AuthCard";
import { LandingPreviewGrid } from "@/components/auth/LandingPreviewGrid";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

export const dynamic = "force-dynamic";

const WALKTHROUGH_STEPS = [
  {
    step: "01",
    title: "Shared sheet",
    detail: "Start a canvas and share the invite link with one partner.",
  },
  {
    step: "02",
    title: "Turn by turn",
    detail: "Place a pixel or small handful whenever you drop by.",
  },
  {
    step: "03",
    title: "Expandable sheet",
    detail: "Pan outward anytime as your drawing grows.",
  },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = next && next.startsWith("/") ? next : "/arts";
  const isConfigured = hasSupabaseEnv();

  if (isConfigured) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect(safeNext);
    }
  }

  return (
    <div className="bg-calm-wash min-h-screen">
      <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 py-10 sm:px-10">
        <header className="animate-gentle-in flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 grid-cols-2 gap-0.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-1.5 shadow-[var(--shadow-xs)]">
              <span className="rounded-[2px] bg-[#D97757]" />
              <span className="rounded-[2px] bg-[#E9C46A]" />
              <span className="rounded-[2px] bg-[#6B8F71]" />
              <span className="rounded-[2px] bg-[#5E81AC]" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
              Pixel Away
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            <span className="paper-surface inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-[var(--ink-secondary)]">
              <span className="animate-breathe h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
              Two-player pixel studio
            </span>
          </div>
        </header>

        <section className="animate-gentle-in my-10 space-y-10">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="space-y-7 lg:col-span-6">
              <div className="space-y-4">
                <h1 className="text-4xl font-semibold leading-[1.14] tracking-tight text-[var(--ink-primary)] sm:text-5xl">
                  Build something together, one pixel at a time.
                </h1>
                <p className="max-w-lg text-base leading-[1.7] text-[var(--ink-secondary)]">
                  A quiet, extendable pixel sheet shared between two people. Take
                  turns placing a pixel or a small handful—no clocks, no rush, just
                  an open canvas that grows whenever you drop by.
                </p>
              </div>

              <div className="max-w-sm">
                <LandingPreviewGrid />
              </div>
            </div>

            <div className="lg:col-span-6 lg:pl-6">
              <div className="mx-auto max-w-md">
                <AuthCard nextPath={safeNext} isConfigured={isConfigured} />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {WALKTHROUGH_STEPS.map((item) => (
              <div
                key={item.step}
                className="paper-surface rounded-2xl px-4 py-3.5"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-medium text-[var(--accent-warm)]">
                    {item.step}
                  </span>
                  <h2 className="text-xs font-semibold text-[var(--ink-primary)]">
                    {item.title}
                  </h2>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)]">
          <span>Pixel Away</span>
          <span>Shared canvases · Turn by turn · Expandable sheets</span>
        </footer>
      </main>
    </div>
  );
}

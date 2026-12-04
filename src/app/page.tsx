import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { AuthCard } from "@/components/auth/AuthCard";
import { LandingPreviewGrid } from "@/components/auth/LandingPreviewGrid";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

export const dynamic = "force-dynamic";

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
      <main className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 pb-6 pt-10 sm:px-10">
        <header className="animate-gentle-in flex items-center justify-between gap-3">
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

          <ThemeSwitcher />
        </header>

        <section className="animate-gentle-in my-6 grid items-center gap-8 lg:grid-cols-12 lg:gap-14">
          <div className="space-y-5 lg:col-span-6">
            <div className="space-y-3">
              <h1 className="text-3xl font-semibold leading-[1.13] tracking-tight text-[var(--ink-primary)] sm:text-4xl lg:text-[42px]">
                Build something together, one pixel at a time.
              </h1>
              <p className="max-w-lg text-sm leading-[1.65] text-[var(--ink-secondary)] sm:text-base">
                A quiet, extendable pixel sheet shared between two people. Take
                turns placing a pixel or a small handful—no clocks, no rush, just
                an open canvas that grows whenever you drop by.
              </p>
            </div>

            <div className="max-w-[344px]">
              <LandingPreviewGrid />
            </div>
          </div>

          <div className="lg:col-span-6 lg:pl-6">
            <div className="mx-auto max-w-md">
              <AuthCard nextPath={safeNext} isConfigured={isConfigured} />
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--ink-muted)]">
          <span>Pixel Away</span>
          <span>Shared canvases · Turn by turn · Expandable sheets</span>
        </footer>
      </main>
    </div>
  );
}

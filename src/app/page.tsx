import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { AuthCard } from "@/components/auth/AuthCard";
import { LandingPreviewGrid } from "@/components/auth/LandingPreviewGrid";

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
      <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 py-10 sm:px-10">
        <header className="animate-gentle-in flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 grid-cols-2 gap-0.5 rounded-xl border border-[#E6DFD5] bg-[#FFFDF9] p-1.5 shadow-xs">
              <span className="rounded-[2px] bg-[#D97757]" />
              <span className="rounded-[2px] bg-[#E9C46A]" />
              <span className="rounded-[2px] bg-[#6B8F71]" />
              <span className="rounded-[2px] bg-[#5E81AC]" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-[#2B2824]">
              Pixel Away
            </span>
          </div>
          <span className="paper-surface inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs text-[#6E675F]">
            <span className="animate-breathe h-1.5 w-1.5 rounded-full bg-[#6B8F71]" />
            Two-player pixel studio
          </span>
        </header>

        <section className="animate-gentle-in my-12 grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-7 lg:col-span-6">
            <div className="space-y-4">
              <h1 className="text-4xl font-semibold leading-[1.14] tracking-tight text-[#2B2824] sm:text-5xl">
                Build something together, one pixel at a time.
              </h1>
              <p className="max-w-lg text-base leading-[1.7] text-[#6E675F]">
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
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DFD5]/80 pt-6 text-xs text-[#8C847A]">
          <span>Pixel Away</span>
          <span>Shared canvases · Turn by turn · Expandable sheets</span>
        </footer>
      </main>
    </div>
  );
}

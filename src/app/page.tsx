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
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 py-10 sm:px-10">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 grid-cols-2 gap-0.5 rounded-lg bg-white p-1 shadow-xs ring-1 ring-[#E6DFD5]">
            <span className="rounded-[2px] bg-[#D97757]" />
            <span className="rounded-[2px] bg-[#E9C46A]" />
            <span className="rounded-[2px] bg-[#6B8F71]" />
            <span className="rounded-[2px] bg-[#5E81AC]" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-[#2B2824]">
            Pixel Away
          </span>
        </div>
        <span className="rounded-full border border-[#E6DFD5] bg-white px-3 py-1 text-xs text-[#6E675F]">
          Two-player pixel studio
        </span>
      </header>

      <section className="my-12 grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="space-y-6 lg:col-span-6">
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold tracking-tight text-[#2B2824] sm:text-5xl">
              Build something together, one pixel at a time.
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-[#6E675F]">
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

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6DFD5] pt-6 text-xs text-[#8C847A]">
        <span>Pixel Away</span>
        <span>Shared canvases · Turn by turn · Expandable sheets</span>
      </footer>
    </main>
  );
}

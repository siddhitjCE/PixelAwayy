"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Loader2 } from "lucide-react";

interface AuthCardProps {
  nextPath?: string;
  isConfigured: boolean;
}

export function AuthCard({ nextPath = "/arts", isConfigured }: AuthCardProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isConfigured) {
      setError(
        "Supabase environment variables are not set yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to get started."
      );
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }
        router.push(nextPath);
        router.refresh();
      } else {
        const trimmedName = displayName.trim();
        if (!trimmedName) {
          setError("Please enter a display name.");
          return;
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: trimmedName,
            },
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.push(nextPath);
          router.refresh();
        } else {
          setNotice(
            "Account created! Check your email inbox to confirm your address, then sign in."
          );
          setMode("signin");
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not complete authentication."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="paper-surface rounded-3xl p-7 sm:p-8">
      <div className="mb-6 flex rounded-2xl bg-[#F2ECE3]/90 p-1">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
            setNotice(null);
          }}
          className={`calm-transition flex-1 rounded-xl py-2 text-sm font-medium ${
            mode === "signin"
              ? "bg-[#FFFDF9] text-[#2B2824] shadow-xs"
              : "text-[#6E675F] hover:text-[#2B2824]"
          }`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
            setNotice(null);
          }}
          className={`calm-transition flex-1 rounded-xl py-2 text-sm font-medium ${
            mode === "signup"
              ? "bg-[#FFFDF9] text-[#2B2824] shadow-xs"
              : "text-[#6E675F] hover:text-[#2B2824]"
          }`}
        >
          Create account
        </button>
      </div>

      {!isConfigured && (
        <div className="mb-4 rounded-2xl border border-[#E9C46A]/60 bg-[#FBF6E8] px-4 py-3 text-xs leading-relaxed text-[#6B5420]">
          Supabase keys aren&apos;t connected yet. Once you add{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in
          Vercel (or <code className="font-mono">.env.local</code>), login will
          go live automatically.
        </div>
      )}

      {error && (
        <div className="animate-gentle-in mb-4 rounded-2xl border border-[#C95D63]/30 bg-[#FDF3F3] px-4 py-3 text-sm text-[#9E3A40]">
          {error}
        </div>
      )}

      {notice && (
        <div className="animate-gentle-in mb-4 rounded-2xl border border-[#6B8F71]/35 bg-[#F2F7F3] px-4 py-3 text-sm text-[#395940]">
          {notice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label
              htmlFor="display-name"
              className="mb-1.5 block text-xs font-medium text-[#6E675F]"
            >
              Your name
            </label>
            <input
              id="display-name"
              type="text"
              required
              maxLength={40}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Alex"
              className="calm-transition w-full rounded-xl border border-[#E6DFD5] bg-[#FAF7F2]/80 px-3.5 py-2.5 text-sm text-[#2B2824] placeholder:text-[#A49B90] focus:border-[#D97757] focus:bg-[#FFFDF9] focus:outline-none focus:ring-3 focus:ring-[#D97757]/10"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-xs font-medium text-[#6E675F]"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="calm-transition w-full rounded-xl border border-[#E6DFD5] bg-[#FAF7F2]/80 px-3.5 py-2.5 text-sm text-[#2B2824] placeholder:text-[#A49B90] focus:border-[#D97757] focus:bg-[#FFFDF9] focus:outline-none focus:ring-3 focus:ring-[#D97757]/10"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-xs font-medium text-[#6E675F]"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete={
              mode === "signin" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="calm-transition w-full rounded-xl border border-[#E6DFD5] bg-[#FAF7F2]/80 px-3.5 py-2.5 text-sm text-[#2B2824] placeholder:text-[#A49B90] focus:border-[#D97757] focus:bg-[#FFFDF9] focus:outline-none focus:ring-3 focus:ring-[#D97757]/10"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="calm-transition flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B2824] px-4 py-3 text-sm font-medium text-white hover:bg-[#3F3B36] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "signin" ? "Enter Studio" : "Create Account"}
        </button>
      </form>
    </div>
  );
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import { ModalShell } from "@/components/ui/ModalShell";
import { isDarkHex } from "@/components/canvas/studioUtils";
import type { ProfileDTO } from "@/types/pixelaway";

const AVATAR_COLOR_PRESETS = [
  "#D97757", // Terracotta
  "#6B8F71", // Sage Leaf
  "#5E81AC", // Calm Denim
  "#C08497", // Dusty Rose
  "#B5835A", // Amber Wood
  "#7A7D9B", // Twilight Slate
  "#E9C46A", // Sunlit Ochre
  "#38A3A5", // Sea Glass
];

interface ProfileSettingsModalProps {
  open: boolean;
  profile: ProfileDTO;
  onClose: () => void;
  onSaved: (updated: ProfileDTO) => void;
}

export function ProfileSettingsModal({
  open,
  profile,
  onClose,
  onSaved,
}: ProfileSettingsModalProps) {
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [avatarColor, setAvatarColor] = useState(profile.avatar_color);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDisplayName(profile.display_name);
      setAvatarColor(profile.avatar_color);
      setError(null);
    }
  }, [open, profile.display_name, profile.avatar_color]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      setError("Please enter a display name.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: trimmed,
          avatarColor,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update profile");
        return;
      }
      if (json.profile) {
        onSaved(json.profile as ProfileDTO);
      }
      onClose();
    } catch {
      setError("Network error while saving profile");
    } finally {
      setSaving(false);
    }
  }

  const initial = (displayName.trim()[0] ?? "A").toUpperCase();
  const darkAvatar = isDarkHex(avatarColor);

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      disableClose={saving}
      maxWidthClassName="max-w-sm"
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            Your Profile
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            How your partner sees you on shared sheets.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="calm-transition rounded-xl p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
          aria-label="Close profile settings"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-2.5 text-sm text-[var(--alert-error-ink)]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-input)] p-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold shadow-xs"
            style={{
              backgroundColor: avatarColor,
              color: darkAvatar ? "#FFFDF9" : "#2B2824",
            }}
          >
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[var(--ink-primary)]">
              {displayName.trim() || "Artist"}
            </p>
            <p className="font-mono text-[11px] text-[var(--ink-muted)]">
              {avatarColor.toUpperCase()}
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="profile-display-name"
            className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]"
          >
            Display name
          </label>
          <input
            id="profile-display-name"
            type="text"
            required
            maxLength={40}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Alex"
            className="calm-transition w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-placeholder)] focus:border-[var(--accent-warm)] focus:bg-[var(--bg-paper)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus-ring)]"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-[var(--ink-secondary)]">
            Avatar color
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {AVATAR_COLOR_PRESETS.map((color) => {
              const selected =
                avatarColor.toUpperCase() === color.toUpperCase();
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  aria-label={`Select avatar color ${color}`}
                  aria-pressed={selected}
                  className={`calm-transition h-7 w-7 rounded-full border ${
                    selected
                      ? "scale-110 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                      : "border-[var(--border-soft)] hover:scale-105"
                  }`}
                  style={{ backgroundColor: color }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="calm-transition rounded-xl px-4 py-2 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="calm-transition flex items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.99] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

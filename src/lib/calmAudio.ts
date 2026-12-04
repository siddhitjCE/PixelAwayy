const SOUND_PREF_KEY = "pixelaway:sound";

// Soft C-major pentatonic frequencies across two warm octaves
const PENTATONIC_HZ = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0, // G4
  440.0, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
];

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function getSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    return raw !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? "on" : "off");
  } catch {
    // Ignore storage quota or private mode failures
  }
}

function playTone(
  freq: number,
  durationSec: number,
  peakGain = 0.035,
  delaySec = 0,
  type: OscillatorType = "sine"
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

/** Play a soft pentatonic chime mapped gently to grid coordinates. */
export function playPixelChime(x: number, y: number, enabled = true): void {
  if (!enabled) return;
  const index = Math.abs(x * 3 + y * 5) % PENTATONIC_HZ.length;
  const isFestive =
    typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "yuletide";
  const freq = isFestive ? PENTATONIC_HZ[index] * 1.5 : PENTATONIC_HZ[index];
  playTone(freq, isFestive ? 0.34 : 0.24, isFestive ? 0.024 : 0.032, 0, "sine");
}

/** Play a softer descending tap when removing or undoing a staged pixel. */
export function playUndoChime(enabled = true): void {
  if (!enabled) return;
  playTone(293.66, 0.18, 0.022, 0, "triangle");
}

/** Play a delicate high tap when sampling a color. */
export function playPickChime(enabled = true): void {
  if (!enabled) return;
  playTone(587.33, 0.14, 0.02, 0, "sine");
}

/** Play a warm staggered fifth chord when finishing a turn. */
export function playCommitChord(enabled = true): void {
  if (!enabled) return;
  playTone(329.63, 0.45, 0.03, 0, "sine");
  playTone(493.88, 0.55, 0.026, 0.08, "sine");
}

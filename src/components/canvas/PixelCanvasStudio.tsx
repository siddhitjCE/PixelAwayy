"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STUDIO_PALETTE } from "@/lib/palette";
import {
  getSoundEnabled,
  playCommitChord,
  playPickChime,
  playPixelChime,
  playUndoChime,
  setSoundEnabled as persistSoundEnabled,
} from "@/lib/calmAudio";
import { copyToClipboard } from "@/lib/format";
import { pixelKey, useArtworkStudio } from "@/hooks/useArtworkStudio";
import { OverwriteConfirmModal } from "@/components/canvas/OverwriteConfirmModal";
import { StudioHeader } from "@/components/canvas/StudioHeader";
import { useCanvasTransition } from "@/components/ui/CanvasTransitionProvider";
import {
  CanvasViewport,
  type FocusRequest,
} from "@/components/canvas/CanvasViewport";
import { ToolButtons, ToolDock } from "@/components/canvas/ToolDock";
import { ColorPalette } from "@/components/canvas/ColorPalette";
import { REPLAY_SPEEDS, ReplayBar } from "@/components/canvas/ReplayBar";
import { TurnActivityPanel } from "@/components/canvas/TurnActivityPanel";
import {
  exportArtworkPng,
  getLatestPartnerTurn,
  getTurnAuthor,
  isDarkHex,
  type ToolMode,
} from "@/components/canvas/studioUtils";
import type {
  ArtworkDetailDTO,
  OverwriteConflict,
  ProfileDTO,
  StagedPixel,
} from "@/types/pixelaway";

interface PixelCanvasStudioProps {
  initialArtwork: ArtworkDetailDTO;
  currentUser: ProfileDTO;
}

export function PixelCanvasStudio({
  initialArtwork,
  currentUser,
}: PixelCanvasStudioProps) {
  const {
    artwork,
    pixels,
    pixelMap,
    partnerOnline,
    realtimeStatus,
    refreshArtwork,
    commitTurn,
    updatePixelsPerTurn,
  } = useArtworkStudio(initialArtwork, currentUser.id);

  const [tool, setTool] = useState<ToolMode>("draw");
  const [spacePressed, setSpacePressed] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [selectedColor, setSelectedColor] = useState<string>(STUDIO_PALETTE[5]);
  const [stagedPixels, setStagedPixels] = useState<StagedPixel[]>([]);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [highlightLastTurn, setHighlightLastTurn] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [partnerArrivalCount, setPartnerArrivalCount] = useState<number | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [conflicts, setConflicts] = useState<OverwriteConflict[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Unified Studio menu popover
  const [showStudioMenu, setShowStudioMenu] = useState(false);
  const [turnLimitDraft, setTurnLimitDraft] = useState(artwork.pixels_per_turn);
  const [savingTurnLimit, setSavingTurnLimit] = useState(false);

  // Replay mode
  const [replayOpen, setReplayOpen] = useState(false);
  const [replayTurn, setReplayTurn] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);
  const [replaySpeedMs, setReplaySpeedMs] = useState<number>(
    REPLAY_SPEEDS[0].ms
  );

  const isMyTurn = artwork.current_turn_user_id === currentUser.id;
  const partner =
    artwork.creator_id === currentUser.id ? artwork.partner : artwork.creator;
  const darkPaper = isDarkHex(artwork.bg_color);
  const { notifyCanvasReady } = useCanvasTransition();

  useEffect(() => {
    notifyCanvasReady(initialArtwork.id);
  }, [initialArtwork.id, notifyCanvasReady]);

  useEffect(() => {
    setSoundEnabled(getSoundEnabled());
  }, []);

  const stagedMap = useMemo(() => {
    const map = new Map<string, StagedPixel>();
    for (const sp of stagedPixels) {
      map.set(pixelKey(sp.x, sp.y), sp);
    }
    return map;
  }, [stagedPixels]);

  const latestPartnerTurn = useMemo(
    () => getLatestPartnerTurn(artwork.history, partner?.id ?? null),
    [artwork.history, partner?.id]
  );

  // Notify gently when partner finishes a new turn while studio is open
  const seenPartnerTurnRef = useRef<number>(latestPartnerTurn?.turnNumber ?? 0);
  useEffect(() => {
    const currentTurnNum = latestPartnerTurn?.turnNumber ?? 0;
    if (currentTurnNum > seenPartnerTurnRef.current) {
      seenPartnerTurnRef.current = currentTurnNum;
      setPartnerArrivalCount(latestPartnerTurn?.count ?? null);
      playPickChime(soundEnabled);
      const timer = window.setTimeout(() => {
        setPartnerArrivalCount(null);
      }, 7000);
      return () => window.clearTimeout(timer);
    }
    seenPartnerTurnRef.current = currentTurnNum;
  }, [latestPartnerTurn?.turnNumber, latestPartnerTurn?.count, soundEnabled]);

  // Keep draft synced when partner updates pixels_per_turn
  useEffect(() => {
    setTurnLimitDraft(artwork.pixels_per_turn);
    setStagedPixels((prev) => prev.slice(0, artwork.pixels_per_turn));
  }, [artwork.pixels_per_turn]);

  // Clear staged pixels if turn passes away (outside optimistic submit)
  useEffect(() => {
    if (!isMyTurn && !submitting) {
      setStagedPixels([]);
    }
  }, [isMyTurn, submitting]);

  const submitTurn = useCallback(
    async (confirmOverwrite: boolean) => {
      if (stagedPixels.length === 0 || submitting) return;
      const submittedSnapshot = [...stagedPixels];
      const hasLocalConflict = submittedSnapshot.some((sp) =>
        pixelMap.has(pixelKey(sp.x, sp.y))
      );

      setSubmitting(true);
      setErrorMsg(null);
      if (confirmOverwrite || !hasLocalConflict) {
        setStagedPixels([]);
      }

      try {
        const result = await commitTurn(submittedSnapshot, confirmOverwrite);
        if (result.status === "needs_confirmation") {
          setStagedPixels(submittedSnapshot);
          setConflicts(result.conflicts);
          return;
        }
        playCommitChord(soundEnabled);
        setConflicts([]);
        setStagedPixels([]);
      } catch (err) {
        setStagedPixels(submittedSnapshot);
        setErrorMsg(
          err instanceof Error ? err.message : "Could not place pixels"
        );
      } finally {
        setSubmitting(false);
      }
    },
    [stagedPixels, submitting, pixelMap, commitTurn, soundEnabled]
  );

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
      } else if (e.key === "g" || e.key === "G") {
        setShowGrid((g) => !g);
      } else if (e.key === "i" || e.key === "I") {
        setTool("eyedropper");
      } else if (e.key === "b" || e.key === "B") {
        setTool("draw");
      } else if (e.key === "h" || e.key === "H") {
        setTool("pan");
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        setStagedPixels((prev) => {
          if (prev.length > 0) playUndoChime(soundEnabled);
          return prev.slice(0, -1);
        });
      } else if (
        e.key === "Enter" &&
        !(e.target instanceof HTMLButtonElement) &&
        !(e.target instanceof HTMLAnchorElement) &&
        !replayOpen &&
        isMyTurn &&
        stagedPixels.length > 0 &&
        !submitting &&
        conflicts.length === 0 &&
        !showStudioMenu
      ) {
        e.preventDefault();
        void submitTurn(false);
      } else if (
        e.key === "Escape" &&
        conflicts.length === 0 &&
        !showStudioMenu &&
        !activityOpen
      ) {
        setStagedPixels((prev) => {
          if (prev.length > 0) playUndoChime(soundEnabled);
          return [];
        });
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") {
        setSpacePressed(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    soundEnabled,
    conflicts.length,
    showStudioMenu,
    activityOpen,
    replayOpen,
    isMyTurn,
    stagedPixels.length,
    submitting,
    submitTurn,
  ]);

  // Replay animation loop
  useEffect(() => {
    if (!replayOpen || !replayPlaying) return;
    const timer = window.setInterval(() => {
      setReplayTurn((prev) => {
        if (prev >= artwork.turn_number) {
          setReplayPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, replaySpeedMs);
    return () => window.clearInterval(timer);
  }, [replayOpen, replayPlaying, replaySpeedMs, artwork.turn_number]);

  // Replay pixel map up to replayTurn
  const replayPixelMap = useMemo(() => {
    if (!replayOpen) return null;
    const map = new Map<string, string>();
    for (const entry of artwork.history) {
      if (entry.turn_number <= replayTurn) {
        map.set(pixelKey(entry.x, entry.y), entry.color);
      }
    }
    return map;
  }, [replayOpen, replayTurn, artwork.history]);

  const replayAuthor = useMemo(
    () =>
      replayOpen
        ? getTurnAuthor(artwork.history, replayTurn, currentUser, partner)
        : null,
    [replayOpen, artwork.history, replayTurn, currentUser, partner]
  );

  const handleCellAction = useCallback(
    (x: number, y: number, addOnly = false) => {
      if (replayOpen) return;

      if (tool === "eyedropper") {
        const staged = stagedMap.get(pixelKey(x, y));
        const existing = pixelMap.get(pixelKey(x, y));
        const sampled = staged?.color ?? existing?.color ?? artwork.bg_color;
        setSelectedColor(sampled);
        setTool("draw");
        playPickChime(soundEnabled);
        return;
      }

      if (tool !== "draw" || !isMyTurn) return;

      setErrorMsg(null);
      const key = pixelKey(x, y);

      setStagedPixels((prev) => {
        const existingIdx = prev.findIndex((p) => pixelKey(p.x, p.y) === key);
        if (existingIdx !== -1) {
          if (prev[existingIdx].color === selectedColor) {
            if (addOnly) return prev;
            playUndoChime(soundEnabled);
            return prev.filter((_, idx) => idx !== existingIdx);
          }
          playPixelChime(x, y, soundEnabled);
          const copy = [...prev];
          copy[existingIdx] = { x, y, color: selectedColor };
          return copy;
        }

        if (artwork.pixels_per_turn === 1) {
          playPixelChime(x, y, soundEnabled);
          return [{ x, y, color: selectedColor }];
        }

        if (prev.length >= artwork.pixels_per_turn) {
          queueMicrotask(() => {
            setErrorMsg(
              `Up to ${artwork.pixels_per_turn} pixels allowed this turn. Submit or undo a pixel.`
            );
          });
          return prev;
        }

        playPixelChime(x, y, soundEnabled);
        return [...prev, { x, y, color: selectedColor }];
      });
    },
    [
      replayOpen,
      tool,
      stagedMap,
      pixelMap,
      artwork.bg_color,
      artwork.pixels_per_turn,
      isMyTurn,
      selectedColor,
      soundEnabled,
    ]
  );

  const handleFocusLastTurn = useCallback(() => {
    if (!latestPartnerTurn) return;
    setHighlightLastTurn(true);
    setFocusRequest({ points: latestPartnerTurn.points, id: Date.now() });
  }, [latestPartnerTurn]);

  const handleToggleHighlightLastTurn = useCallback(() => {
    setHighlightLastTurn((prev) => {
      const next = !prev;
      if (next && latestPartnerTurn) {
        setFocusRequest({
          points: latestPartnerTurn.points,
          id: Date.now(),
        });
      }
      return next;
    });
  }, [latestPartnerTurn]);

  async function handleSaveTurnLimit() {
    setSavingTurnLimit(true);
    setErrorMsg(null);
    try {
      await updatePixelsPerTurn(turnLimitDraft);
      setShowStudioMenu(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not update turn size"
      );
    } finally {
      setSavingTurnLimit(false);
    }
  }

  async function handleCopyInvite() {
    if (!artwork.invite_code) return;
    const url = `${window.location.origin}/invite/${artwork.invite_code}`;
    const ok = await copyToClipboard(url);
    if (!ok) {
      setErrorMsg("Could not copy invite link automatically.");
      return;
    }
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2000);
  }

  function handleToggleSound() {
    const next = !soundEnabled;
    setSoundEnabled(next);
    persistSoundEnabled(next);
    if (next) {
      playPickChime(true);
    }
  }

  return (
    <div className="relative z-10 flex h-screen flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <StudioHeader
        artwork={artwork}
        currentUser={currentUser}
        partner={partner}
        partnerOnline={partnerOnline}
        realtimeStatus={realtimeStatus}
        onRefreshArtwork={() => void refreshArtwork()}
        isMyTurn={isMyTurn}
        copiedInvite={copiedInvite}
        onCopyInvite={handleCopyInvite}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        activityOpen={activityOpen}
        onToggleActivity={() => setActivityOpen((v) => !v)}
        turnLimitDraft={turnLimitDraft}
        onChangeTurnLimitDraft={setTurnLimitDraft}
        showStudioMenu={showStudioMenu}
        onToggleStudioMenu={() => setShowStudioMenu((v) => !v)}
        onCloseStudioMenu={() => setShowStudioMenu(false)}
        savingTurnLimit={savingTurnLimit}
        onSaveTurnLimit={handleSaveTurnLimit}
        replayOpen={replayOpen}
        onToggleReplay={() => {
          if (replayOpen) {
            setReplayOpen(false);
            setReplayPlaying(false);
          } else {
            setReplayTurn(0);
            setReplayOpen(true);
            setActivityOpen(false);
            setReplayPlaying(artwork.turn_number > 0);
          }
        }}
        onExportPng={() =>
          exportArtworkPng(artwork.title, artwork.bg_color, pixels)
        }
      />

      <CanvasViewport
        bgColor={artwork.bg_color}
        darkPaper={darkPaper}
        pixels={pixels}
        pixelMap={pixelMap}
        stagedPixels={stagedPixels}
        stagedMap={stagedMap}
        replayOpen={replayOpen}
        replayPixelMap={replayPixelMap}
        selectedColor={selectedColor}
        tool={tool}
        spacePressed={spacePressed}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((g) => !g)}
        isMyTurn={isMyTurn}
        pixelsPerTurn={artwork.pixels_per_turn}
        currentUserId={currentUser.id}
        partner={partner}
        latestPartnerTurn={latestPartnerTurn}
        highlightLastTurn={highlightLastTurn}
        onHideLastTurn={() => setHighlightLastTurn(false)}
        onFocusLastTurn={handleFocusLastTurn}
        partnerArrivalCount={partnerArrivalCount}
        onDismissArrivalToast={() => setPartnerArrivalCount(null)}
        focusRequest={focusRequest}
        errorMsg={errorMsg}
        onCellAction={handleCellAction}
        overlay={
          <TurnActivityPanel
            open={activityOpen && !replayOpen}
            onClose={() => setActivityOpen(false)}
            history={artwork.history}
            currentUser={currentUser}
            partner={partner}
            latestPartnerTurnNumber={latestPartnerTurn?.turnNumber ?? null}
            highlightLastTurn={highlightLastTurn}
            onToggleHighlightLastTurn={handleToggleHighlightLastTurn}
            onFocusPoints={(points) =>
              setFocusRequest({ points, id: Date.now() })
            }
            onReplayFromTurn={(turnNum) => {
              setActivityOpen(false);
              setReplayTurn(turnNum);
              setReplayOpen(true);
              setReplayPlaying(false);
            }}
          />
        }
      />

      {replayOpen ? (
        <ReplayBar
          replayPlaying={replayPlaying}
          replayTurn={replayTurn}
          maxTurn={artwork.turn_number}
          replaySpeedMs={replaySpeedMs}
          replayAuthor={replayAuthor}
          onTogglePlay={() => {
            if (replayTurn >= artwork.turn_number) {
              setReplayTurn(0);
            }
            setReplayPlaying((p) => !p);
          }}
          onRestart={() => {
            setReplayPlaying(false);
            setReplayTurn(0);
          }}
          onScrub={(turn) => {
            setReplayPlaying(false);
            setReplayTurn(turn);
          }}
          onChangeSpeed={setReplaySpeedMs}
          onClose={() => {
            setReplayOpen(false);
            setReplayPlaying(false);
          }}
        />
      ) : (
        <footer
          data-snow-ledge
          className="calm-transition z-20 border-t border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-4 py-3 backdrop-blur-md sm:px-6"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            <ToolButtons tool={tool} onSelectTool={setTool} />

            <ColorPalette
              selectedColor={selectedColor}
              onSelectColor={(color) => {
                setSelectedColor(color);
                if (tool === "eyedropper") setTool("draw");
              }}
            />

            <ToolDock
              stagedCount={stagedPixels.length}
              pixelsPerTurn={artwork.pixels_per_turn}
              isMyTurn={isMyTurn}
              hasPartner={Boolean(artwork.partner_id)}
              submitting={submitting}
              onUndoStaged={() => {
                setStagedPixels((prev) => {
                  if (prev.length > 0) playUndoChime(soundEnabled);
                  return prev.slice(0, -1);
                });
              }}
              onClearStaged={() => {
                if (stagedPixels.length > 0) playUndoChime(soundEnabled);
                setStagedPixels([]);
              }}
              onSubmitTurn={() => void submitTurn(false)}
            />
          </div>
        </footer>
      )}

      <OverwriteConfirmModal
        conflicts={conflicts}
        loading={submitting}
        onCancel={() => setConflicts([])}
        onConfirm={() => void submitTurn(true)}
      />
    </div>
  );
}

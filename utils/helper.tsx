// tslint:disable
/* eslint-disable */
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from 'react';

/**  --- Overlay component ---
 * A full-screen UI overlay component used to display game states
 * such as Start Menus, Pause Screens, Game Over, and Victory screens.
 * It renders a semi-transparent background with a title, optional description,
 * and a primary action button.
 */

export type OverlayTone = 'neutral' | 'danger' | 'victory';

export interface OverlayProps {
  title: string;
  description?: string;
  actionLabel: string;
  onAction: () => void;
  icon?: React.ReactNode;
  tone?: OverlayTone;
  autoFocus?: boolean;
  children?: React.ReactNode;
}

const TONE_CLASS: Record<OverlayTone, string> = {
  neutral:
    'bg-[radial-gradient(ellipse_at_top,rgba(39,35,63,0.72),rgba(17,24,39,0.88))]',
  danger:
    'bg-[radial-gradient(ellipse_at_top,rgba(110,41,57,0.74),rgba(17,24,39,0.9))]',
  victory:
    'bg-[radial-gradient(ellipse_at_top,rgba(39,58,52,0.72),rgba(17,24,39,0.88))]',
};

const BUTTON_CLASS: Record<OverlayTone, string> = {
  neutral: 'hover:bg-yellow-400',
  danger: 'hover:bg-red-400',
  victory: 'hover:bg-emerald-400',
};

/**
 * @param title - The main, large heading text to display (e.g., "GAME OVER").
 * @param description - Optional subtitle text to display below the title (e.g., "Final Score: 42").
 * @param actionLabel - The text to display inside the primary action button (e.g., "PLAY AGAIN").
 * @param onAction - Callback function executed when the user clicks the primary action button.
 * @param icon - Optional React node (like a Lucide icon) rendered inside the action button next to the label.
 * @param tone - The visual theme of the overlay which dictates background and hover colors. Defaults to 'neutral'. ('neutral' | 'danger' | 'victory')
 */
/** Focuses the referenced element on mount to ensure Enter works. */
export function useAutoFocus<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    // Only focus if enabled is true
    if (enabled && ref.current) {
      ref.current.focus();
    }
  }, [enabled]);
  return ref;
}

function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return (
    style.visibility !== 'hidden' &&
    style.display !== 'none' &&
    !el.closest('[inert]')
  );
}

function getActiveTvScope(): HTMLElement | null {
  const scopes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-tv-scope]'),
  ).filter(isVisible);
  return scopes.length ? scopes[scopes.length - 1] : null;
}

/**
 * Auto-focuses the primary action button inside an overlay on mount and enables
 * D-pad arrow key focus navigation across focusable controls while cooperating
 * with `tv.tsx` (`useTvFocusRover`, `useTvModalStack`, and `TvScrollArea`).
 */
export function useOverlayFocusNavigation(
  containerRef: RefObject<HTMLElement>,
  autoFocus = true,
): void {
  useEffect(() => {
    const container = containerRef.current;
    if (autoFocus && container) {
      const activeScope = getActiveTvScope();
      const isBlockedByExternalScope =
        activeScope != null &&
        !container.contains(activeScope) &&
        !activeScope.contains(container);
      const active = document.activeElement;
      const alreadyFocusedInside =
        active instanceof HTMLElement &&
        active !== document.body &&
        container.contains(active);
      if (!isBlockedByExternalScope && !alreadyFocusedInside) {
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [data-tv-focusable]',
          ),
        );
        const target =
          container.querySelector<HTMLElement>(
            '[data-testid="start-button"]',
          ) ??
          focusables.find(isVisible) ??
          focusables[0];
        target?.focus();
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const currentContainer = containerRef.current;
      if (!currentContainer) return;
      const isDown = e.key === 'ArrowDown' || e.code === 'ArrowDown';
      const isUp = e.key === 'ArrowUp' || e.code === 'ArrowUp';
      const isRight = e.key === 'ArrowRight' || e.code === 'ArrowRight';
      const isLeft = e.key === 'ArrowLeft' || e.code === 'ArrowLeft';
      if (!isDown && !isUp && !isRight && !isLeft) return;

      const activeScope = getActiveTvScope();
      if (
        activeScope != null &&
        !currentContainer.contains(activeScope) &&
        !activeScope.contains(currentContainer)
      ) {
        return;
      }
      const active = document.activeElement;
      if (
        active &&
        active !== document.body &&
        !(active instanceof HTMLCanvasElement) &&
        !currentContainer.contains(active)
      ) {
        return;
      }

      const scopeRoot =
        activeScope != null && currentContainer.contains(activeScope)
          ? activeScope
          : currentContainer;
      const items = Array.from(
        scopeRoot.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [data-tv-focusable]',
        ),
      ).filter(isVisible);
      if (!items.length) return;

      const isRtl =
        typeof window.getComputedStyle === 'function'
          ? window.getComputedStyle(scopeRoot).direction === 'rtl'
          : (document.documentElement?.dir || '').toLowerCase() === 'rtl';
      const isNext = isDown || (isRtl ? isLeft : isRight);
      const index = active instanceof HTMLElement ? items.indexOf(active) : -1;
      const step = isNext ? 1 : -1;
      const next =
        index < 0
          ? items[0]
          : items[(index + step + items.length) % items.length];
      e.preventDefault();
      next.focus();
      next.scrollIntoView({block: 'nearest'});
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, autoFocus]);
}

/**
 * Opens the referenced `<dialog>` element as a top-layer modal (`showModal()`)
 * and keeps it open while mounted.
 *
 * Sets `closedby="none"` (Chrome 134+, including Android TV WebView) so the
 * browser's `CloseWatcher` does not consume `Escape` / Android TV Back keys or
 * close the dialog on `START` screens, while keeping `cancel` / `close`
 * fallback listeners for engines without `closedby`.
 */
export function useModalDialog(dialogRef: RefObject<HTMLDialogElement>): void {
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let mounted = true;
    dialog.setAttribute('closedby', 'none');
    const openModal = () => {
      if (!mounted || !dialog.isConnected) return;
      if (typeof dialog.showModal === 'function') {
        const isNativeModal =
          typeof dialog.matches === 'function' && dialog.matches(':modal');
        if (dialog.open && !isNativeModal) {
          dialog.removeAttribute('open');
        }
        if (!dialog.open) {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        }
      } else if (!dialog.open) {
        dialog.setAttribute('open', '');
      }
    };
    const handleCancel = (e: Event) => {
      e.preventDefault();
    };
    const handleClose = () => {
      if (mounted && dialog.isConnected && !dialog.open) {
        openModal();
      }
    };
    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    openModal();
    return () => {
      mounted = false;
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
    };
  }, [dialogRef]);
}

/**
 * Full-screen terminal state modal (Start Menu, Pause Screen, Game Over, Victory).
 *
 * Renders a native `<dialog>` opened via `showModal()` in the browser top layer
 * so background canvas and HUD elements are automatically marked `inert`.
 * Because `showModal()` places `<dialog>` in the top layer above all CSS
 * `z-index` stacking contexts, pass any secondary buttons or panels (such as a
 * "Quit to Menu" or "How to Play" button) as `children` inside `<Overlay>`—or
 * use `MenuOverlay`—rather than rendering sibling `z-index` elements outside it.
 */
export function Overlay({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  tone = 'neutral',
  autoFocus = true,
  children,
}: OverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useModalDialog(dialogRef);
  useOverlayFocusNavigation(dialogRef, autoFocus);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-overlay-container=""
      data-playground-modal="true"
      className={`fixed inset-0 z-50 m-0 p-0 max-w-none max-h-none w-full h-full border-0 text-inherit backdrop:bg-transparent ${TONE_CLASS[tone]} overflow-y-auto touch-auto`}>
      <div className="min-h-full flex flex-col items-center p-4">
        <div className="m-auto flex flex-col items-center w-full max-w-md">
          <h1
            id={titleId}
            className="text-3xl md:text-5xl font-black mb-4 text-yellow-400 text-center">
            {title}
          </h1>
          {description && (
            <p className="text-lg md:text-2xl mb-8 text-center">
              {description}
            </p>
          )}
          <button
            autoFocus={autoFocus}
            onClick={onAction}
            data-testid="start-button"
            className={`bg-white text-black px-6 md:px-8 py-2 md:py-3 rounded-full font-bold text-lg md:text-xl transition-colors flex items-center gap-2 ${BUTTON_CLASS[tone]}`}>
            {icon}
            {actionLabel}
          </button>
          {children}
        </div>
      </div>
    </dialog>
  );
}

export type OverlaySize = 'compact' | 'wide' | 'fullscreen';

const AuraExitContext = React.createContext(false);

export function AuraPresence({
  open,
  reducedMotion = false,
  durationMs = 165,
  children,
}: {
  open: boolean;
  reducedMotion?: boolean;
  durationMs?: number;
  children: React.ReactNode;
}) {
  const [rendered, setRendered] = useState(open);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setExiting(false);
      return;
    }
    if (!rendered) return;
    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (prefersReduced) {
      setExiting(false);
      setRendered(false);
      return;
    }
    setExiting(true);
    const tid = window.setTimeout(() => {
      setExiting(false);
      setRendered(false);
    }, durationMs);
    return () => window.clearTimeout(tid);
  }, [open, rendered, reducedMotion, durationMs]);

  if (!rendered) return null;
  return (
    <AuraExitContext.Provider value={exiting}>
      {children}
    </AuraExitContext.Provider>
  );
}

export interface MenuOverlayProps {
  children: React.ReactNode;
  tone?: OverlayTone;
  size?: OverlaySize;
  zIndex?: number;
  autoFocus?: boolean;
}

const SIZE_CLASS: Record<OverlaySize, string> = {
  compact: 'max-w-md',
  wide: 'max-w-4xl',
  fullscreen: 'max-w-6xl',
};

/**
 * A highly resilient menu wrapper that statically decouples scrolling from flexbox alignment.
 * It strictly avoids the clipping bug on mobile by preventing flex justify-center from being assigned
 * to the overflow-y-auto boundary. Plugs seamlessly into the AI's generation workflows.
 * The inner children should provide their own box styling (e.g., w-full max-w-md bg-slate-900 rounded).
 *
 * Kept as a `zIndex`-positioned `<div role="dialog" aria-modal="true" data-playground-modal="true">`
 * (backed by the host modal containment runtime) rather than a top-layer `showModal()` `<dialog>`,
 * so custom settings panels, confirmation `div`s, or toasts with a higher `zIndex` can still stack
 * above `MenuOverlay` without being trapped underneath the browser top layer.
 */
export function MenuOverlay({
  children,
  tone = 'neutral',
  size = 'compact',
  zIndex = 40,
  autoFocus = true,
}: MenuOverlayProps) {
  const exiting = React.useContext(AuraExitContext);
  const containerRef = useRef<HTMLDivElement>(null);
  const fallbackTitleId = useId();
  const [titleId, setTitleId] = useState<string | undefined>(undefined);
  useOverlayFocusNavigation(containerRef, autoFocus && !exiting);

  useLayoutEffect(() => {
    if (exiting) return;
    const container = containerRef.current;
    if (!container) return;
    const heading = container.querySelector<HTMLElement>(
      'h1, h2, h3, [role="heading"]',
    );
    if (heading && heading.textContent?.trim()) {
      if (!heading.id) {
        heading.id = fallbackTitleId;
      }
      const nextId = heading.id;
      setTitleId((prev) => (prev === nextId ? prev : nextId));
    } else {
      setTitleId((prev) => (prev === undefined ? prev : undefined));
    }
  }, [fallbackTitleId, exiting]);

  useLayoutEffect(() => {
    const previousActive =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null;
    return () => {
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role={exiting ? undefined : 'dialog'}
      aria-modal={exiting ? undefined : 'true'}
      aria-hidden={exiting ? 'true' : undefined}
      aria-labelledby={exiting ? undefined : titleId}
      aria-label={exiting ? undefined : titleId ? undefined : 'Game menu'}
      data-overlay-container={exiting ? undefined : ''}
      data-playground-modal={exiting ? undefined : 'true'}
      className={`${
        exiting ? 'aura-overlay-exit pointer-events-none' : 'aura-overlay-fade'
      } absolute inset-0 ${TONE_CLASS[tone]} overflow-y-auto touch-auto`}
      style={{zIndex}}>
      <div className="min-h-full flex flex-col items-center p-3 sm:p-5">
        <div
          className={`${
            exiting ? 'aura-modal-exit' : 'aura-modal-enter'
          } m-auto w-full ${SIZE_CLASS[size]} flex flex-col items-center`}>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Actions that can be triggered by the user. */
export type InputAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'confirm'
  | 'cancel'
  | 'tap';

/** Represents the state of the pointer (mouse or touch). */
export interface PointerState {
  /** The X coordinate of the pointer. */
  x: number;
  /** The Y coordinate of the pointer. */
  y: number;
  /** Whether the pointer is currently pressed down. */
  down: boolean;
}

/** A snapshot of the input state at a specific frame. */
export interface InputSnapshot {
  /** Map of actions to their active state. */
  actions: Record<InputAction, boolean>;
  /** The current state of the pointer. */
  pointer: PointerState;
}

interface LogicalSize {
  width: number;
  height: number;
}

interface AndroidTvWindow extends Window {
  /** Injected by Android TV WebView when the host handles the Back key. */
  canHandleBackKey?: boolean;
}

const ACTION_KEYS: Record<string, InputAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  A: 'left',
  KeyA: 'left',
  d: 'right',
  D: 'right',
  KeyD: 'right',
  w: 'up',
  W: 'up',
  KeyW: 'up',
  s: 'down',
  S: 'down',
  KeyS: 'down',
  Enter: 'confirm',
  ' ': 'confirm',
  Space: 'confirm',
  Escape: 'cancel',
};

/**
 * Initializes all input actions to a default 'false' state.
 */
const createEmptyActions = (): Record<InputAction, boolean> => ({
  left: false,
  right: false,
  up: false,
  down: false,
  confirm: false,
  cancel: false,
  tap: false,
});

/**
 * Calculates the pointer's logical X/Y coordinates on the canvas.
 */
const getPointerPosition = (
  event: PointerEvent,
  canvas: HTMLCanvasElement,
  logicalSize?: LogicalSize,
): {x: number; y: number} => {
  const rect = canvas.getBoundingClientRect();
  const width = logicalSize?.width ?? rect.width;
  const height = logicalSize?.height ?? rect.height;
  const x = (event.clientX - rect.left) * (width / rect.width);
  const y = (event.clientY - rect.top) * (height / rect.height);
  return {x, y};
};

/**
 * Hook to capture and manage user input (keyboard and pointer).
 * @param canvasRef Reference to the game canvas element.
 * @param enabled Whether input capture is enabled.
 * @param logicalSize Optional logical size of the canvas for coordinate scaling.
 * @returns A mutable ref containing the current input snapshot.
 */
export const useInput = (
  canvasRef: RefObject<HTMLCanvasElement>,
  enabled = true,
  logicalSize?: LogicalSize,
): MutableRefObject<InputSnapshot> => {
  const inputRef = useRef<InputSnapshot>({
    actions: createEmptyActions(),
    pointer: {x: 0, y: 0, down: false},
  });

  useEffect(() => {
    if (!enabled) {
      inputRef.current.actions = createEmptyActions();
      inputRef.current.pointer = {x: 0, y: 0, down: false};
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      const isArrowOrSpace =
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(
          event.key,
        ) ||
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
          event.code,
        );
      const isEscapeWithHandshake =
        (event.key === 'Escape' || event.code === 'Escape') &&
        Boolean((window as AndroidTvWindow).canHandleBackKey);
      if (isEscapeWithHandshake) {
        event.preventDefault();
      } else if (isArrowOrSpace) {
        const active = document.activeElement;
        const isUiControlFocused =
          active instanceof HTMLElement &&
          active.matches(
            'button:not([disabled]), [data-tv-focusable], input, select, textarea',
          );
        const hasVisibleOverlayOrModal = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-overlay-container], [data-tv-scope]',
          ),
        ).some(isVisible);
        if (!isUiControlFocused && !hasVisibleOverlayOrModal) {
          event.preventDefault();
        }
      }
      inputRef.current.actions[action] = true;
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      inputRef.current.actions[action] = false;
    };

    const canvas = canvasRef.current;
    const handlePointerDown = (event: PointerEvent) => {
      if (!canvas) return;
      try {
        if (
          canvas.isConnected &&
          typeof canvas.setPointerCapture === 'function'
        ) {
          canvas.setPointerCapture(event.pointerId);
        }
      } catch {
        // Ignore InvalidStateError from synthetic or stale pointerIds.
      }
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: true,
      };
      inputRef.current.actions.tap = true;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!canvas) return;
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: inputRef.current.pointer.down,
      };
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!canvas) return;
      try {
        if (
          typeof canvas.releasePointerCapture === 'function' &&
          canvas.hasPointerCapture(event.pointerId)
        ) {
          canvas.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore InvalidStateError when pointer capture was already lost.
      }
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: false,
      };
      inputRef.current.actions.tap = false;
    };

    const handleBlur = () => {
      inputRef.current.actions = createEmptyActions();
      if (inputRef.current.pointer) {
        inputRef.current.pointer.down = false;
      }
      inputRef.current.actions.tap = false;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleBlur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (canvas) {
      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('pointercancel', handlePointerUp);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      if (canvas) {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('pointercancel', handlePointerUp);
      }
    };
  }, [canvasRef, enabled]);

  return inputRef;
};

/**
 * audio.ts — procedural sound effects via the Web Audio API.
 *
 * No asset files, no network: every sound is synthesized on the fly. Import the
 * shared `gameAudio` singleton, insert required SFX methods, and call them:
 *
 *   import { gameAudio } from './utils/helper';
 *
 *   // After inserting playArcadeLaser:
 *   gameAudio.playArcadeLaser();         // on shoot
 *
 * Autoplay: browsers block audio until the first user gesture. This module
 * unlocks itself on the first pointer/key/touch event, and every play call also
 * resumes the context — so it is safe to call any method at any time; calls made
 * before the first interaction simply no-op instead of throwing.
 *
 * Volume & mute are global (master): gameAudio.setVolume(0.4),
 * gameAudio.toggleMute().
 */

interface Beat {
  ctx: AudioContext;
  out: GainNode;
  now: number;
}

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxMaster: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeVoices = 0;
  private muted = false; // SFX muted
  private volume = 0.6; // master volume, 0..1
  private ambienceScale = 0.55;
  private channelLastPlayed: Map<string, number> = new Map();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('playground-mute', (e: Event) => {
        const customEvent = e as CustomEvent<{muted?: boolean}>;
        if (typeof customEvent.detail?.muted === 'boolean') {
          this.setMuted(customEvent.detail.muted);
        }
      });
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (!this.ctx || this.ctx.state === 'closed') return;
          if (document.hidden) {
            if (this.ctx.state === 'running') {
              void this.ctx.suspend().catch(() => {});
            }
          } else if (this.ctx.state === 'suspended') {
            void this.ctx.resume().catch(() => {});
          }
        });
      }
    }
  }

  // --- Context lifecycle -----------------------------------------------------

  /**
   * Lazily create the AudioContext + master gain on first use. Returns null when
   * Web Audio is unavailable (e.g. during SSR), in which case all play calls
   * become no-ops.
   */
  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;

    const Ctor =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!Ctor) {
      console.warn('[audio] Web Audio API not supported');
      return null;
    }

    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.sfxMaster = this.ctx.createGain();
    this.master.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    this.sfxMaster.gain.setValueAtTime(
      this.muted ? 0 : 1,
      this.ctx.currentTime,
    );
    this.sfxMaster.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.buildSharedNoiseBuffer(this.ctx);
    this.attachUnlock();
    return this.ctx;
  }

  private buildSharedNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.max(1024, Math.floor(ctx.sampleRate * 1.5));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  /** Resume the context on the first user gesture (one-shot). */
  private attachUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      void this.ctx?.resume().catch(() => {});
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock);
  }

  /** Manually resume the context — call from a click handler if needed. */
  resume() {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {});
  }

  /** Prepare to play a one-shot. Returns null when muted or unavailable. */
  private begin(): Beat | null {
    if (typeof document !== 'undefined' && document.hidden) return null;
    if (this.activeVoices >= 18) return null;
    const ctx = this.ensure();
    const out = this.sfxMaster;
    if (!ctx || !out || this.muted) return null;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return {ctx, out, now: ctx.currentTime};
  }

  // --- Master controls -------------------------------------------------------

  /** Set master volume (0..1). Affects SFX. */
  setVolume(v: number) {
    if (!Number.isFinite(v)) return;
    this.volume = Math.max(0, Math.min(1, v));
    if (
      this.master &&
      this.ctx &&
      !this.muted &&
      Number.isFinite(this.ctx.currentTime)
    ) {
      this.master.gain.setValueAtTime(
        this.volume,
        Math.max(0, this.ctx.currentTime),
      );
    }
  }

  setAmbienceVolume(v: number) {
    if (!Number.isFinite(v)) return;
    this.ambienceScale = Math.max(0, Math.min(1, v));
  }

  /** Toggle global SFX mute. Returns the new muted state. */
  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.sfxMaster && this.ctx && Number.isFinite(this.ctx.currentTime)) {
      this.sfxMaster.gain.setValueAtTime(
        muted ? 0 : 1,
        Math.max(0, this.ctx.currentTime),
      );
    }
  }

  getMuteState(): boolean {
    return this.muted;
  }

  // --- Synthesis helpers -----------------------------------------------------

  /** Schedule one enveloped oscillator. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private blip(
    b: Beat,
    at: number,
    o: {
      freq: number;
      freqTo?: number;
      dur: number;
      type?: OscillatorType;
      gain?: number;
      glide?: 'exp' | 'lin';
    },
  ) {
    if (
      !Number.isFinite(at) ||
      !Number.isFinite(o.freq) ||
      !Number.isFinite(o.dur) ||
      o.dur <= 0
    ) {
      return;
    }
    const {ctx, out} = b;
    const startAt = Math.max(0, at);
    const dur = o.dur;
    const isLinear = (o.glide ?? 'exp') === 'lin';
    const startFreq = isLinear ? o.freq : Math.max(1, o.freq);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = o.type ?? 'square';
    osc.frequency.setValueAtTime(startFreq, startAt);
    if (o.freqTo !== undefined && Number.isFinite(o.freqTo)) {
      if (isLinear) {
        osc.frequency.linearRampToValueAtTime(o.freqTo, startAt + dur);
      } else {
        // Exponential ramps cannot target <= 0.
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(1, o.freqTo),
          startAt + dur,
        );
      }
    }

    const peak =
      o.gain !== undefined && Number.isFinite(o.gain)
        ? Math.max(0.0001, o.gain)
        : 0.15;
    g.gain.setValueAtTime(peak, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    this.activeVoices += 1;
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        osc.disconnect();
        g.disconnect();
      } catch {}
    };
    osc.connect(g);
    g.connect(out);
    osc.start(startAt);
    osc.stop(startAt + dur + 0.02);
  }

  /** Schedule a filtered white-noise burst reusing the shared prebuilt noise buffer (zero allocation!). */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private noiseBurst(
    b: Beat,
    at: number,
    o: {dur: number; gain?: number; from?: number; to?: number},
  ) {
    if (!Number.isFinite(at) || !Number.isFinite(o.dur) || o.dur <= 0) {
      return;
    }
    const {ctx, out} = b;
    const startAt = Math.max(0, at);
    const dur = Math.min(1.4, o.dur);
    const buffer = this.buildSharedNoiseBuffer(ctx);
    const maxOffset = Math.max(0, buffer.duration - dur - 0.02);
    const offset = Math.random() * maxOffset;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const fromFreq =
      o.from !== undefined && Number.isFinite(o.from)
        ? Math.max(1, o.from)
        : 1000;
    const toFreq =
      o.to !== undefined && Number.isFinite(o.to) ? Math.max(1, o.to) : 80;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(fromFreq, startAt);
    filter.frequency.exponentialRampToValueAtTime(toFreq, startAt + dur);

    const peak =
      o.gain !== undefined && Number.isFinite(o.gain)
        ? Math.max(0.0001, o.gain)
        : 0.18;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    this.activeVoices += 1;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        src.disconnect();
        filter.disconnect();
        g.disconnect();
      } catch {}
    };
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(startAt, offset, dur + 0.01);
  }

  /** Small random multiplier so rapid-fire sounds don't feel robotic. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private vary(amount = 0.05): number {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  /** Prevents multi-target hits from stacking identical sounds at full volume. */
  private canPlayChannel(channel: string, minGapMs: number): boolean {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const last = this.channelLastPlayed.get(channel) ?? -1e9;
    if (nowMs - last < minGapMs) return false;
    this.channelLastPlayed.set(channel, nowMs);
    return true;
  }

  // --- Sound effects ---------------------------------------------------------

  /** Generic one-shot tone — escape hatch for custom blips. */
  playTone(o: {
    type?: OscillatorType;
    freq: number;
    freqTo?: number;
    dur?: number;
    gain?: number;
  }) {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: o.type,
      freq: o.freq,
      freqTo: o.freqTo,
      dur: o.dur ?? 0.15,
      gain: o.gain,
    });
  }

  // INSERT_SFX_HERE
  playHoverMicroTone() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    this.blip(b, b.now, { type: 'sine', freq: 880 * v, dur: 0.03, gain: 0.05 });
  }

  playHeartbeatLubDub() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, { type: 'sine', freq: 62, freqTo: 30, dur: 0.14, gain: 0.28 });
    this.blip(b, b.now + 0.17, { type: 'sine', freq: 52, freqTo: 26, dur: 0.18, gain: 0.22 });
  }

  playSharpBreath(shaky = false) {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, { dur: shaky ? 0.42 : 0.24, gain: 0.09, from: 1400, to: 380 });
    if (shaky) {
      this.noiseBurst(b, b.now + 0.26, { dur: 0.28, gain: 0.065, from: 900, to: 280 });
    }
  }

  playRageVocalPulse(pitchMult = 1.0, dur = 0.16) {
    const b = this.begin();
    if (!b) return;
    const base = 138 * pitchMult * this.vary(0.03);
    const osc = b.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(base, b.now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.84, b.now + dur);

    const formant = b.ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(680, b.now);
    formant.Q.value = 3.2;

    const g = b.ctx.createGain();
    g.gain.setValueAtTime(0.075, b.now);
    g.gain.exponentialRampToValueAtTime(0.0001, b.now + dur);

    osc.connect(formant);
    formant.connect(g);
    g.connect(b.out);
    osc.start(b.now);
    osc.stop(b.now + dur + 0.01);
  }

  playSorrowVocalWhisper(pitchMult = 1.0, dur = 0.36) {
    const b = this.begin();
    if (!b) return;
    const base = 136 * pitchMult;
    const osc = b.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * 1.06, b.now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, b.now + dur);

    const filter = b.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, b.now);

    const g = b.ctx.createGain();
    g.gain.setValueAtTime(0.07, b.now);
    g.gain.exponentialRampToValueAtTime(0.0001, b.now + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(b.out);
    osc.start(b.now);
    osc.stop(b.now + dur + 0.02);
    this.noiseBurst(b, b.now, { dur: dur * 0.85, gain: 0.04, from: 900, to: 320 });
  }

  playAmbientWindChime() {
    const b = this.begin();
    if (!b || this.ambienceScale <= 0.01) return;
    const notes = [659.25, 783.99, 987.77, 1174.66];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    this.blip(b, b.now, {
      type: 'sine',
      freq,
      freqTo: freq * 0.99,
      dur: 0.45,
      gain: 0.032 * this.ambienceScale,
    });
  }

  playRealmShift(toMemory: boolean) {
    const b = this.begin();
    if (!b) return;
    if (toMemory) {
      this.blip(b, b.now, { type: 'sine', freq: 523.25, freqTo: 783.99, dur: 0.24, gain: 0.14 });
      this.blip(b, b.now + 0.06, { type: 'triangle', freq: 659.25, freqTo: 987.77, dur: 0.28, gain: 0.1 });
    } else {
      this.blip(b, b.now, { type: 'sawtooth', freq: 196, freqTo: 311.13, dur: 0.18, gain: 0.12 });
      this.noiseBurst(b, b.now, { dur: 0.16, gain: 0.08, from: 1800, to: 420 });
    }
  }

  playTearChime() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, { type: 'sine', freq: 1174.66, freqTo: 987.77, dur: 0.28, gain: 0.065 });
  }

  playHeavyChargeTick() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    this.blip(b, b.now, { type: 'triangle', freq: 190 * v, freqTo: 320 * v, dur: 0.16, gain: 0.07 });
  }

  playHeavyMaxReady() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    this.blip(b, b.now, { type: 'sine', freq: 880 * v, freqTo: 1318.5 * v, dur: 0.14, gain: 0.11 });
    this.blip(b, b.now + 0.04, { type: 'triangle', freq: 1760 * v, dur: 0.12, gain: 0.07 });
  }

  playRuptureCharge() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, { type: 'sawtooth', freq: 92, freqTo: 165, dur: 0.12, gain: 0.09 });
  }

  playRuptureImpact() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    this.blip(b, b.now, { type: 'triangle', freq: 145 * v, freqTo: 32 * v, dur: 0.34, gain: 0.26 });
    this.noiseBurst(b, b.now, { dur: 0.32, gain: 0.22, from: 1250, to: 90 });
    this.blip(b, b.now + 0.02, { type: 'sawtooth', freq: 220 * v, freqTo: 55 * v, dur: 0.18, gain: 0.12 });
  }

  playSanctuaryBloom() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    this.blip(b, b.now, { type: 'sine', freq: 440 * v, freqTo: 659.25 * v, dur: 0.26, gain: 0.1 });
    this.blip(b, b.now + 0.05, { type: 'triangle', freq: 587.33 * v, freqTo: 880 * v, dur: 0.3, gain: 0.08 });
    this.blip(b, b.now + 0.11, { type: 'sine', freq: 1174.66 * v, dur: 0.28, gain: 0.06 });
  }

  playFrenzyAwaken() {
    const b = this.begin();
    if (!b) return;
    this.playRageVocalPulse(1.06, 0.1);
    this.blip(b, b.now + 0.08, { type: 'sawtooth', freq: 165, freqTo: 330, dur: 0.22, gain: 0.14 });
    this.noiseBurst(b, b.now + 0.12, { dur: 0.26, gain: 0.16, from: 1800, to: 180 });
    this.blip(b, b.now + 0.14, { type: 'triangle', freq: 293.66, freqTo: 587.33, dur: 0.25, gain: 0.13 });
  }

  playLamentGather() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, { type: 'sine', freq: 392, freqTo: 523.25, dur: 0.18, gain: 0.07 });
  }

  playLamentRelease() {
    const b = this.begin();
    if (!b) return;
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.045, { type: 'sine', freq, dur: 0.34, gain: 0.075 });
    });
    this.noiseBurst(b, b.now, { dur: 0.35, gain: 0.08, from: 1200, to: 260 });
  }

  playConvergenceHarmony() {
    const b = this.begin();
    if (!b) return;
    // Contrasting Rage saw + Sorrow sine merging into a golden chord
    this.blip(b, b.now, { type: 'sawtooth', freq: 220, freqTo: 329.63, dur: 0.24, gain: 0.09 });
    this.blip(b, b.now + 0.04, { type: 'sine', freq: 659.25, freqTo: 493.88, dur: 0.24, gain: 0.09 });
    [261.63, 392.0, 523.25, 659.25, 783.99].forEach((freq, i) => {
      this.blip(b, b.now + 0.14 + i * 0.03, { type: 'triangle', freq, dur: 0.36, gain: 0.08 });
    });
  }

  playCoreDischarge() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, { type: 'triangle', freq: 523.25, freqTo: 1046.5, dur: 0.22, gain: 0.13 });
    this.noiseBurst(b, b.now + 0.03, { dur: 0.28, gain: 0.15, from: 2200, to: 180 });
  }

  playBowDraw() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    this.blip(b, b.now, { type: 'triangle', freq: 240 * v, freqTo: 520 * v, dur: 0.16, gain: 0.075 });
    this.noiseBurst(b, b.now, { dur: 0.12, gain: 0.04, from: 1600, to: 2600 });
  }

  /** Concise weapon movement / swing sound (never mimics successful-hit impact!) */
  playWeaponSwing(
    weapon: string,
    finisher = false,
    isSorrow = false,
    isDashStrike = false,
  ) {
    if (!this.canPlayChannel(`swing_${weapon}`, 70)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    if (weapon === 'GAUNTLETS') {
      this.noiseBurst(b, b.now, {
        dur: finisher || isDashStrike ? 0.09 : 0.055,
        gain: finisher ? 0.075 : 0.05,
        from: isSorrow ? 1800 : 1200,
        to: 260,
      });
      this.blip(b, b.now, {
        type: isSorrow ? 'sine' : 'triangle',
        freq: (isSorrow ? 420 : 280) * v,
        freqTo: (isSorrow ? 210 : 110) * v,
        dur: 0.07,
        gain: 0.05,
      });
    } else if (weapon === 'KATANA') {
      this.noiseBurst(b, b.now, {
        dur: finisher || isDashStrike ? 0.11 : 0.07,
        gain: finisher ? 0.085 : 0.06,
        from: isSorrow ? 4400 : 3400,
        to: 950,
      });
      this.blip(b, b.now, {
        type: 'sine',
        freq: (isSorrow ? 2400 : 1950) * v,
        freqTo: (isSorrow ? 1350 : 980) * v,
        dur: finisher ? 0.14 : 0.09,
        gain: 0.036,
      });
    } else if (weapon === 'TWIN_BLADES') {
      this.noiseBurst(b, b.now, { dur: 0.045, gain: 0.055, from: 4000, to: 1100 });
      this.noiseBurst(b, b.now + 0.042, { dur: 0.05, gain: 0.055, from: 4400, to: 1200 });
    } else if (weapon === 'SCYTHE') {
      this.noiseBurst(b, b.now, {
        dur: finisher ? 0.22 : 0.16,
        gain: finisher ? 0.11 : 0.085,
        from: 1450 * v,
        to: 210 * v,
      });
      this.blip(b, b.now, {
        type: 'sine',
        freq: (isSorrow ? 920 : 620) * v,
        freqTo: 320 * v,
        dur: 0.14,
        gain: 0.038,
      });
    } else if (weapon === 'GRAVITY_HAMMER') {
      this.noiseBurst(b, b.now, {
        dur: finisher ? 0.2 : 0.15,
        gain: 0.095,
        from: 680 * v,
        to: 120 * v,
      });
      this.blip(b, b.now, {
        type: 'triangle',
        freq: 175 * v,
        freqTo: 72 * v,
        dur: 0.14,
        gain: 0.06,
      });
    }
  }

  /** Authoritative contact-only weapon impact layer (rate-limited for multi-target hits). */
  playWeaponContact(
    weapon: string,
    opts: {
      finisher?: boolean;
      heavy?: boolean;
      crit?: boolean;
      counter?: boolean;
      isSorrow?: boolean;
      isConvergence?: boolean;
    } = {},
  ) {
    if (!this.canPlayChannel(`contact_${weapon}`, 58)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    const fin = Boolean(opts.finisher || opts.heavy || opts.counter);
    const gainBoost = opts.counter ? 1.2 : fin ? 1.12 : 0.92;

    if (weapon === 'SPIRIT_BOW') {
      this.blip(b, b.now, {
        type: 'sine',
        freq: (opts.crit || fin ? 1568 : 1175) * v,
        freqTo: (opts.isSorrow ? 2093 : 880) * v,
        dur: fin ? 0.15 : 0.09,
        gain: 0.075 * gainBoost,
      });
      this.noiseBurst(b, b.now, {
        dur: 0.05,
        gain: 0.065 * gainBoost,
        from: 3400,
        to: 800,
      });
    } else if (weapon === 'KATANA') {
      this.blip(b, b.now, {
        type: 'sine',
        freq: (opts.isSorrow ? 3100 : 2500) * v,
        freqTo: 1280 * v,
        dur: fin ? 0.19 : 0.11,
        gain: 0.055 * gainBoost,
      });
      this.noiseBurst(b, b.now, {
        dur: fin ? 0.1 : 0.06,
        gain: 0.08 * gainBoost,
        from: 3600,
        to: 750,
      });
    } else if (weapon === 'TWIN_BLADES') {
      this.blip(b, b.now, {
        type: 'triangle',
        freq: 2650 * v,
        freqTo: 1320 * v,
        dur: 0.08,
        gain: 0.052 * gainBoost,
      });
      this.noiseBurst(b, b.now, {
        dur: 0.055,
        gain: 0.075 * gainBoost,
        from: 4200,
        to: 1050,
      });
    } else if (weapon === 'SCYTHE') {
      this.blip(b, b.now, {
        type: 'sawtooth',
        freq: (fin ? 225 : 185) * v,
        freqTo: 68 * v,
        dur: fin ? 0.22 : 0.13,
        gain: 0.085 * gainBoost,
      });
      this.blip(b, b.now + 0.01, {
        type: 'sine',
        freq: 1480 * v,
        freqTo: 740 * v,
        dur: fin ? 0.18 : 0.11,
        gain: 0.045 * gainBoost,
      });
    } else if (weapon === 'GRAVITY_HAMMER') {
      this.blip(b, b.now, {
        type: 'triangle',
        freq: (fin ? 124 : 146) * v,
        freqTo: 28 * v,
        dur: fin ? 0.28 : 0.17,
        gain: 0.19 * gainBoost,
      });
      this.noiseBurst(b, b.now, {
        dur: fin ? 0.22 : 0.12,
        gain: 0.14 * gainBoost,
        from: 920,
        to: 70,
      });
    } else {
      // GAUNTLETS
      this.blip(b, b.now, {
        type: 'triangle',
        freq: (fin ? 172 : 140) * v,
        freqTo: 30 * v,
        dur: fin ? 0.18 : 0.11,
        gain: 0.15 * gainBoost,
      });
      this.noiseBurst(b, b.now, {
        dur: fin ? 0.11 : 0.06,
        gain: 0.1 * gainBoost,
        from: 780,
        to: 85,
      });
    }

    if (opts.crit || opts.counter || opts.isConvergence) {
      this.blip(b, b.now + 0.012, {
        type: 'sine',
        freq: (opts.counter ? 1760 : 1318.5) * v,
        freqTo: (opts.counter ? 2349.3 : 1760) * v,
        dur: 0.14,
        gain: 0.055,
      });
    }
  }

  playBowRelease(charged = false, isSorrow = false) {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.035);
    // Crisp bowstring snap + aerodynamic arrow whistle
    this.blip(b, b.now, {
      type: 'triangle',
      freq: (isSorrow ? 760 : 580) * v,
      freqTo: (isSorrow ? 340 : 210) * v,
      dur: charged ? 0.19 : 0.12,
      gain: charged ? 0.16 : 0.12,
    });
    this.noiseBurst(b, b.now, {
      dur: charged ? 0.16 : 0.1,
      gain: charged ? 0.13 : 0.09,
      from: isSorrow ? 4200 : 3200,
      to: 750,
    });
    if (charged || isSorrow) {
      this.blip(b, b.now + 0.015, {
        type: 'sine',
        freq: (charged ? 1567.98 : 1174.66) * v,
        freqTo: (charged ? 2093 : 1567.98) * v,
        dur: charged ? 0.22 : 0.14,
        gain: charged ? 0.09 : 0.06,
      });
    }
  }

  playGauntletImpact(finisher = false) {
    if (!this.canPlayChannel('gauntlet_impact', 65)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    this.blip(b, b.now, {
      type: 'triangle',
      freq: (finisher ? 175 : 138) * v,
      freqTo: (finisher ? 26 : 34) * v,
      dur: finisher ? 0.22 : 0.13,
      gain: finisher ? 0.22 : 0.14,
    });
    this.noiseBurst(b, b.now, {
      dur: finisher ? 0.14 : 0.07,
      gain: finisher ? 0.13 : 0.08,
      from: finisher ? 920 : 620,
      to: 75,
    });
    if (finisher) {
      this.blip(b, b.now + 0.02, {
        type: 'sawtooth',
        freq: 240 * v,
        freqTo: 72 * v,
        dur: 0.14,
        gain: 0.07,
      });
    }
  }

  playKatanaSlash(finisher = false, isSorrow = false) {
    if (!this.canPlayChannel('katana_slash', 65)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.035);
    this.noiseBurst(b, b.now, {
      dur: finisher ? 0.14 : 0.085,
      gain: finisher ? 0.1 : 0.07,
      from: isSorrow ? 4400 : 3400,
      to: 850,
    });
    this.blip(b, b.now, {
      type: 'sine',
      freq: (isSorrow ? 3100 : 2550) * v,
      freqTo: (isSorrow ? 1680 : 1220) * v,
      dur: finisher ? 0.22 : 0.13,
      gain: finisher ? 0.06 : 0.042,
    });
    if (finisher) {
      this.blip(b, b.now + 0.03, {
        type: 'triangle',
        freq: (isSorrow ? 1568 : 1174.66) * v,
        freqTo: (isSorrow ? 1046.5 : 587.33) * v,
        dur: 0.2,
        gain: 0.06,
      });
    }
  }

  playTwinSlash(finisher = false) {
    if (!this.canPlayChannel('twin_slash', 65)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    this.blip(b, b.now, { type: 'sine', freq: 2400 * v, freqTo: 1200 * v, dur: 0.08, gain: 0.055 });
    this.noiseBurst(b, b.now, { dur: 0.05, gain: 0.07, from: 3800, to: 900 });
    this.blip(b, b.now + 0.045, { type: 'sine', freq: 3100 * v, freqTo: 1450 * v, dur: 0.09, gain: 0.055 });
    this.noiseBurst(b, b.now + 0.045, { dur: 0.055, gain: 0.07, from: 4200, to: 1100 });
    if (finisher) {
      this.blip(b, b.now + 0.09, { type: 'triangle', freq: 3600 * v, freqTo: 1800 * v, dur: 0.14, gain: 0.07 });
      this.noiseBurst(b, b.now + 0.09, { dur: 0.1, gain: 0.1, from: 4600, to: 1000 });
    }
  }

  playScytheWhoosh(finisher = false) {
    if (!this.canPlayChannel('scythe_whoosh', 70)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    this.noiseBurst(b, b.now, {
      dur: finisher ? 0.28 : 0.2,
      gain: finisher ? 0.16 : 0.12,
      from: (finisher ? 1750 : 1450) * v,
      to: 200 * v,
    });
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: (finisher ? 235 : 200) * v,
      freqTo: (finisher ? 74 : 92) * v,
      dur: finisher ? 0.25 : 0.18,
      gain: finisher ? 0.095 : 0.07,
    });
    this.blip(b, b.now + 0.04, {
      type: 'sine',
      freq: (finisher ? 1680 : 1420) * v,
      freqTo: 820 * v,
      dur: finisher ? 0.22 : 0.15,
      gain: 0.045,
    });
  }

  playRareDiscoveryChime() {
    const b = this.begin();
    if (!b) return;
    // Shimmering mysterious celestial triad for Rare Echo appearances
    const notes = [587.33, 880.0, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.07, {
        type: i % 2 === 0 ? 'sine' : 'triangle',
        freq,
        freqTo: freq * 1.008,
        dur: 0.42,
        gain: 0.075,
      });
    });
  }

  playBossPhaseTransition(phase: number) {
    const b = this.begin();
    if (!b) return;
    // Cathedral bell + deep harmonic resonance swell distinct to Phase 2 vs Phase 3
    const base = phase >= 3 ? 110 : 130.81;
    this.blip(b, b.now, { type: 'triangle', freq: base, freqTo: base * 0.5, dur: 0.65, gain: 0.24 });
    this.noiseBurst(b, b.now, { dur: 0.45, gain: 0.16, from: phase >= 3 ? 2400 : 1500, to: 140 });
    const bell = phase >= 3 ? [523.25, 622.25, 783.99, 1046.5] : [392.0, 523.25, 659.25];
    bell.forEach((freq, idx) => {
      this.blip(b, b.now + 0.05 + idx * 0.06, {
        type: 'sine',
        freq,
        freqTo: freq * 0.992,
        dur: 0.55,
        gain: 0.08,
      });
    });
  }

  playHammerImpact(heavy = false) {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    // Deep celestial gravity thump + resonant metallic chime + seismic crunch
    this.blip(b, b.now, {
      type: 'triangle',
      freq: (heavy ? 128 : 148) * v,
      freqTo: (heavy ? 26 : 36) * v,
      dur: heavy ? 0.38 : 0.24,
      gain: heavy ? 0.28 : 0.21,
    });
    this.noiseBurst(b, b.now, {
      dur: heavy ? 0.3 : 0.18,
      gain: heavy ? 0.2 : 0.14,
      from: heavy ? 980 : 820,
      to: 70,
    });
    this.blip(b, b.now + 0.02, {
      type: 'sine',
      freq: (heavy ? 440 : 523.25) * v,
      freqTo: (heavy ? 220 : 329.63) * v,
      dur: heavy ? 0.32 : 0.18,
      gain: heavy ? 0.09 : 0.055,
    });
  }

  playPerfectDodge() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    // Distinct time-emphasis pulse + crystalline counter-ready harmonic
    this.blip(b, b.now, { type: 'sine', freq: 280 * v, freqTo: 95 * v, dur: 0.14, gain: 0.15 });
    this.blip(b, b.now + 0.02, { type: 'sine', freq: 1046.5 * v, freqTo: 1567.98 * v, dur: 0.24, gain: 0.11 });
    this.blip(b, b.now + 0.06, { type: 'triangle', freq: 2093 * v, dur: 0.22, gain: 0.075 });
  }

  playArmorBreak() {
    if (!this.canPlayChannel('armor_break', 120)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    // Crisp shattering stone/crystal crack + deep resonant drop + shard chime
    this.blip(b, b.now, { type: 'triangle', freq: 190 * v, freqTo: 36 * v, dur: 0.32, gain: 0.25 });
    this.noiseBurst(b, b.now, { dur: 0.26, gain: 0.2, from: 3200, to: 260 });
    this.blip(b, b.now + 0.02, { type: 'sine', freq: 2640 * v, freqTo: 1320 * v, dur: 0.18, gain: 0.08 });
    this.blip(b, b.now + 0.06, { type: 'sine', freq: 3520 * v, freqTo: 2200 * v, dur: 0.16, gain: 0.06 });
  }

  playEchoChain(isRage = true) {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.025);
    if (isRage) {
      this.blip(b, b.now, { type: 'sawtooth', freq: 293.66 * v, freqTo: 440 * v, dur: 0.18, gain: 0.095 });
      this.blip(b, b.now + 0.04, { type: 'triangle', freq: 587.33 * v, freqTo: 880 * v, dur: 0.22, gain: 0.08 });
    } else {
      this.blip(b, b.now, { type: 'sine', freq: 523.25 * v, freqTo: 783.99 * v, dur: 0.24, gain: 0.095 });
      this.blip(b, b.now + 0.05, { type: 'triangle', freq: 1046.5 * v, dur: 0.22, gain: 0.075 });
    }
  }

  playSwordClash() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'sine', freq: 2800 * v, dur: 0.25, gain: 0.05 });
    this.blip(b, b.now, { type: 'sine', freq: 3420 * v, dur: 0.2, gain: 0.04 });
    this.blip(b, b.now, { type: 'sine', freq: 4150 * v, dur: 0.15, gain: 0.03 });
    this.blip(b, b.now, { type: 'sine', freq: 4980 * v, dur: 0.1, gain: 0.02 });
    this.noiseBurst(b, b.now, { dur: 0.08, gain: 0.08, from: 3000, to: 800 });
  }

  playCrispClick() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'sine', freq: 1200 * v, dur: 0.015, gain: 0.1 });
  }

  playConfirmSelect() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'sine', freq: 523.25 * v, dur: 0.1, gain: 0.08 });
    this.blip(b, b.now + 0.08, { type: 'sine', freq: 783.99 * v, dur: 0.15, gain: 0.1 });
  }

  playErrorBuzz() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'sawtooth', freq: 150 * v, dur: 0.2, gain: 0.08 });
    this.blip(b, b.now, { type: 'sawtooth', freq: 159 * v, dur: 0.2, gain: 0.08 });
  }

  playMeleePunch() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'triangle', freq: 140 * v, freqTo: 30 * v, dur: 0.15, gain: 0.18 });
    this.noiseBurst(b, b.now, { dur: 0.08, gain: 0.1, from: 600, to: 80 });
  }

  playArcadeLaser() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const dur = 0.2;

    const osc = b.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1800 * v, b.now);
    osc.frequency.exponentialRampToValueAtTime(80 * v, b.now + dur);

    const filter = b.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 5;
    filter.frequency.setValueAtTime(2000 * v, b.now);
    filter.frequency.exponentialRampToValueAtTime(100 * v, b.now + dur);

    const gain = b.ctx.createGain();
    gain.gain.setValueAtTime(0.12, b.now);
    gain.gain.exponentialRampToValueAtTime(0.0001, b.now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(b.out);

    osc.start(b.now);
    osc.stop(b.now + dur);
  }

  playChiptuneExplosion() {
    if (!this.canPlayChannel('explosion', 85)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.noiseBurst(b, b.now, { dur: 0.4, gain: 0.2, from: 1000, to: 100 });
    this.blip(b, b.now, { type: 'triangle', freq: 160 * v, freqTo: 30 * v, dur: 0.35, gain: 0.25 });
  }

  playPowerupChime() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.06, { type: 'sine', freq: freq * v, dur: 0.15, gain: 0.06 });
    });
  }

  playPotionGulp() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'sine', freq: 320 * v, freqTo: 140 * v, dur: 0.15, gain: 0.1 });
    this.blip(b, b.now + 0.12, { type: 'sine', freq: 280 * v, freqTo: 120 * v, dur: 0.18, gain: 0.08 });
  }

  playShieldBlock() {
    if (!this.canPlayChannel('shield_block', 95)) return;
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'sine', freq: 100 * v, freqTo: 30 * v, dur: 0.2, gain: 0.2 });
    this.noiseBurst(b, b.now, { dur: 0.15, gain: 0.12, from: 500, to: 100 });
  }

  playRetroJump() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, { type: 'square', freq: 150 * v, freqTo: 600 * v, dur: 0.15, gain: 0.1 });
  }

  playFootstepStone() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.noiseBurst(b, b.now, { dur: 0.05, gain: 0.065, from: 1000 * v, to: 580 * v });
    this.blip(b, b.now, { type: 'triangle', freq: 290 * v, dur: 0.03, gain: 0.035 });
  }

  playFootstepWood() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.06);
    this.blip(b, b.now, { type: 'triangle', freq: 165 * v, freqTo: 95 * v, dur: 0.055, gain: 0.065 });
    this.noiseBurst(b, b.now, { dur: 0.04, gain: 0.035, from: 620 * v, to: 220 * v });
  }

  playVillageBirdChirp() {
    const b = this.begin();
    if (!b || this.ambienceScale <= 0.01) return;
    const v = this.vary(0.08);
    const g = 0.022 * this.ambienceScale;
    this.blip(b, b.now, { type: 'sine', freq: 2150 * v, freqTo: 2980 * v, dur: 0.07, gain: g });
    this.blip(b, b.now + 0.1, { type: 'sine', freq: 2450 * v, freqTo: 1920 * v, dur: 0.09, gain: g * 0.85 });
  }

  playGentleWaterLap() {
    const b = this.begin();
    if (!b || this.ambienceScale <= 0.01) return;
    this.noiseBurst(b, b.now, {
      dur: 0.42,
      gain: 0.024 * this.ambienceScale,
      from: 520,
      to: 240,
    });
  }

  playForgeCrackle() {
    const b = this.begin();
    if (!b || this.ambienceScale <= 0.01) return;
    const g = 0.028 * this.ambienceScale;
    this.noiseBurst(b, b.now, { dur: 0.06, gain: g, from: 2200, to: 700 });
    this.noiseBurst(b, b.now + 0.14, { dur: 0.05, gain: g * 0.8, from: 1800, to: 600 });
  }

  playPortalHum() {
    const b = this.begin();
    if (!b || this.ambienceScale <= 0.01) return;
    const g = 0.024 * this.ambienceScale;
    this.blip(b, b.now, { type: 'sine', freq: 196, freqTo: 220, dur: 0.65, gain: g });
    this.blip(b, b.now + 0.05, { type: 'triangle', freq: 293.66, freqTo: 329.63, dur: 0.6, gain: g * 0.7 });
  }

  playVictoryFanfare() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [261.63, 329.63, 392.00, 523.25];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.1, { type: 'sawtooth', freq: freq * v, dur: 0.4, gain: 0.06 });
      this.blip(b, b.now + i * 0.1, { type: 'sine', freq: freq * v, dur: 0.4, gain: 0.04 });
    });
    const chordTime = notes.length * 0.1;
    notes.forEach((freq) => {
      this.blip(b, b.now + chordTime, { type: 'triangle', freq: freq * v, dur: 0.8, gain: 0.06 });
    });
  }

  playDefeatMotif() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [311.13, 261.63, 246.94, 196.00];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.15, { type: 'sawtooth', freq: freq * v, dur: 0.3, gain: 0.08 });
      this.blip(b, b.now + i * 0.15, { type: 'sine', freq: freq * 0.5 * v, dur: 0.35, gain: 0.06 });
    });
  }

  playLevelUpStinger() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.07, { type: 'sine', freq: freq * v, dur: 0.25, gain: 0.06 });
    });
    const tailTime = notes.length * 0.07;
    this.noiseBurst(b, b.now + tailTime, { dur: 0.8, gain: 0.05, from: 3000, to: 6000 });
    for (let i = 0; i < 5; i++) {
      this.blip(b, b.now + tailTime + i * 0.1, {
        type: 'sine',
        freq: (2000 + i * 500) * this.vary(0.1),
        dur: 0.2,
        gain: 0.03
      });
    }
  }
}

/** Shared singleton — import and use anywhere. */
export const gameAudio = new GameAudio();

// ============================================================================
// GENERAL UTILITIES & MATH HELPERS
// ============================================================================

export const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};

export const shuffle = <T,>(items: T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const formatTime = (seconds: number): string => {
  const clamped = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(clamped / 60);
  const remaining = clamped % 60;
  return `${minutes}:${remaining.toString().padStart(2, '0')}`;
};

export const prepareCanvas = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void => {
  const scale = window.devicePixelRatio || 1;
  const displayWidth = Math.floor(width * scale);
  const displayHeight = Math.floor(height * scale);

  if (
    ctx.canvas.width !== displayWidth ||
    ctx.canvas.height !== displayHeight
  ) {
    ctx.canvas.width = displayWidth;
    ctx.canvas.height = displayHeight;
  }

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
};

export const createFixedStepper = (stepMs: number, maxSubSteps = 5) => {
  let lastTime = 0;
  let accumulator = 0;

  return (time: number, onStep: (deltaSeconds: number) => void): void => {
    if (lastTime === 0) {
      lastTime = time;
      return;
    }

    const frameMs = Math.min(time - lastTime, stepMs * maxSubSteps);
    lastTime = time;
    accumulator += frameMs;

    let steps = 0;
    while (accumulator >= stepMs && steps < maxSubSteps) {
      onStep(stepMs / 1000);
      accumulator -= stepMs;
      steps += 1;
    }
  };
};

/**
 * A 2D coordinate representing a position in the game world.
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * An entity within the game.
 */
export interface Entity extends Position {
  id: string;
  type: string;
  width: number;
  height: number;
  vx: number;
  vy: number;
  [key: string]: any; // Allow flexible properties
}

/**
 * The current phase of the game.
 */
export type GamePhase =
  | 'START'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'VICTORY'
  | 'LEVEL_COMPLETE';

/**
 * The overall state of the game.
 */
export interface GameState {
  status: GamePhase;
  score: number;
  level: number;
  timer?: number;
  moves?: number;
  lives?: number;
  [key: string]: any; // Allow flexible properties
}

/**
 * The music track to be used in the game.
 */
export interface MusicTrack {
  name: string;
  url: string;
  description: string;
}

declare global {
  interface Window {
    PlaygroundSDK: any;
  }
}

/**
 * Configuration for a sprite sheet.
 */
export interface SpriteConfig {
  url: string;
  frameWidth?: number;
  frameHeight?: number;
  frameCount?: number;
}

/**
 * Preloads all assets defined in the manifest.
 * Returns a dictionary of loaded images (keyed by manifest ID) and a loading state.
 *
 * WARNING: Generated sprites already have transparent backgrounds removed server-side.
 * Do not run client-side `ctx.getImageData()` loops to strip backgrounds. If you ever
 * call `ctx.getImageData()`, wrap it in `try / catch` and fall back to raw `ctx.drawImage()`
 * in case an external asset fell back to `no-cors` loading.
 */
export function useAssets(manifest: Record<string, string>) {
  const [assets, setAssets] = useState<Record<string, HTMLImageElement | null>>(
    {},
  );
  const [isReady, setIsReady] = useState(false);

  // Stringify the manifest to prevent infinite re-renders if an inline object is passed
  const manifestStr = JSON.stringify(manifest);

  useEffect(() => {
    const currentManifest = JSON.parse(manifestStr) as Record<string, string>;
    const urls = Object.entries(currentManifest);
    if (urls.length === 0) {
      setIsReady(true);
      return;
    }

    let loadedCount = 0;
    const loadedAssets: Record<string, HTMLImageElement | null> = {};

    urls.forEach(([id, url]) => {
      const img = new Image();
      let retriedWithoutCors = false;
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedAssets[id] = img; // Keyed by manifest ID for easy lookup
        loadedCount++;
        if (loadedCount === urls.length) {
          setAssets(loadedAssets);
          setIsReady(true);
        }
      };
      img.onerror = () => {
        if (!retriedWithoutCors) {
          retriedWithoutCors = true;
          img.removeAttribute('crossorigin');
          img.src = url;
          return;
        }
        console.warn(`[AssetPreloader] Failed to load asset: ${id} at ${url}`);
        loadedAssets[id] = null;
        loadedCount++;
        if (loadedCount === urls.length) {
          setAssets(loadedAssets);
          setIsReady(true);
        }
      };
      img.src = url;
    });
  }, [manifestStr]);

  return {assets, isReady};
}

/**
 * Safely draws an entire image asset on the canvas. If the asset failed to load,
 * falls back to rendering a primitive geometric shape to prevent crashing.
 *
 * Note: Draws from top-left (consistent with standard Canvas drawImage).
 *
 * WARNING: This draws the WHOLE source image (5-arg drawImage) and does not support
 * frame extraction. For animated spritesheets, use the `html-sprite-renderer` skill
 * (`SpriteRenderer` class) instead.
 */
export function drawAsset(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackDraw: (ctx: CanvasRenderingContext2D) => void,
) {
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    fallbackDraw(ctx);
  }
}

/**
 * Robust background drawing function.
 * If a background image is provided, it draws it covering the full canvas width and height.
 * If camera coordinates are provided, it can optionally do parallax scrolling.
 * If the image fails to load, it falls back to a solid color.
 */
export function drawBackground(
  ctx: CanvasRenderingContext2D,
  bgImg: HTMLImageElement | null | undefined,
  canvasWidth: number,
  canvasHeight: number,
  fallbackColor = '#222222',
  camX = 0,
  camY = 0,
) {
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    // Parallax logic: scroll the background slightly slower than the camera
    const parallaxFactor = 0.5;
    const bgX = (camX * parallaxFactor) % canvasWidth;
    const bgY = (camY * parallaxFactor) % canvasHeight;

    // Draw a 2x2 grid of the background image to ensure the whole screen is covered during scrolling
    ctx.drawImage(bgImg, -bgX, -bgY, canvasWidth, canvasHeight);
    ctx.drawImage(bgImg, -bgX + canvasWidth, -bgY, canvasWidth, canvasHeight);
    ctx.drawImage(bgImg, -bgX, -bgY + canvasHeight, canvasWidth, canvasHeight);
    ctx.drawImage(
      bgImg,
      -bgX + canvasWidth,
      -bgY + canvasHeight,
      canvasWidth,
      canvasHeight,
    );
  } else {
    // Fallback to solid color
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
}

const MOBILE_MAX_WIDTH_PX = 768;
const MOBILE_LANDSCAPE_MAX_WIDTH_PX = 960;
const MOBILE_LANDSCAPE_MAX_HEIGHT_PX = 540;

function computeIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const ua =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    );
  const isIpadOs =
    /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const hasTouch =
    (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  const touchPhoneLandscape =
    hasTouch &&
    window.innerWidth <= MOBILE_LANDSCAPE_MAX_WIDTH_PX &&
    window.innerHeight <= MOBILE_LANDSCAPE_MAX_HEIGHT_PX;
  const small = window.innerWidth < MOBILE_MAX_WIDTH_PX;
  return ua || isIpadOs || coarsePointer || touchPhoneLandscape || small;
}

/**
 * Detects mobile/touch devices, including landscape phone viewports in
 * Chrome DevTools touch emulation without activating on full-size touch
 * laptops. Reacts to viewport resize, orientation changes, and DevTools
 * touch-emulation media query changes.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(computeIsMobile);

  useEffect(() => {
    const update = () => {
      setIsMobile(computeIsMobile());
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    mql?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mql?.removeEventListener?.('change', update);
    };
  }, []);

  return isMobile;
}

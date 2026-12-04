import {useEffect, useRef, type MutableRefObject, type RefObject} from 'react';

/** Actions that can be triggered by the user. */
export type InputAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'confirm'
  | 'cancel'
  | 'tap'
  | 'heavy'
  | 'dash'
  | 'jump'
  | 'switchSoul'
  | 'special'
  | 'ultimate'
  | 'interact'
  | 'convergence'
  | 'upgrade1'
  | 'upgrade2'
  | 'upgrade3';

/** Represents the state of the pointer (mouse/touch). */
export interface PointerState {
  /** Pointer position in NDC (-1..1) for raycasting. */
  nx: number;
  ny: number;
  /** Pointer position in client pixels (relative to container). */
  clientX: number;
  clientY: number;
  down: boolean;
  rightDown: boolean;
}

/** Snapshot of the input state at a given frame. */
export interface InputSnapshot {
  actions: Record<InputAction, boolean>;
  /** Edge-triggered presses latched between render frames (prevents dropped fast taps at 15–30 FPS). */
  justPressed: Record<InputAction, boolean>;
  pointer: PointerState;
  /** Normalized analog movement vector (-1..1 on x and y; +y is down/backward). */
  analogMove?: {x: number; y: number};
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
  ' ': 'dash',
  Space: 'dash',
  c: 'jump',
  C: 'jump',
  KeyC: 'jump',
  Escape: 'cancel',
  q: 'switchSoul',
  Q: 'switchSoul',
  KeyQ: 'switchSoul',
  e: 'special',
  E: 'special',
  KeyE: 'special',
  r: 'ultimate',
  R: 'ultimate',
  KeyR: 'ultimate',
  f: 'interact',
  F: 'interact',
  KeyF: 'interact',
  t: 'convergence',
  T: 'convergence',
  KeyT: 'convergence',
  Shift: 'heavy',
  ShiftLeft: 'heavy',
  ShiftRight: 'heavy',
  '1': 'upgrade1',
  Digit1: 'upgrade1',
  '2': 'upgrade2',
  Digit2: 'upgrade2',
  '3': 'upgrade3',
  Digit3: 'upgrade3',
};

function createEmptyActions(): Record<InputAction, boolean> {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    confirm: false,
    cancel: false,
    tap: false,
    heavy: false,
    dash: false,
    jump: false,
    switchSoul: false,
    special: false,
    ultimate: false,
    interact: false,
    convergence: false,
    upgrade1: false,
    upgrade2: false,
    upgrade3: false,
  };
}

/** Creates a fresh, zeroed InputSnapshot for 3D games and mobile overlays. */
export function createInitialInputSnapshot(): InputSnapshot {
  return {
    actions: createEmptyActions(),
    justPressed: createEmptyActions(),
    pointer: {
      nx: 0,
      ny: 0,
      clientX: 0,
      clientY: 0,
      down: false,
      rightDown: false,
    },
    analogMove: {x: 0, y: 0},
  };
}

/** Clears latched inter-frame edge presses once the simulation frame has read them. */
export function clearInputJustPressed(snap: InputSnapshot): void {
  const jp = snap.justPressed;
  jp.left = false;
  jp.right = false;
  jp.up = false;
  jp.down = false;
  jp.confirm = false;
  jp.cancel = false;
  jp.tap = false;
  jp.heavy = false;
  jp.dash = false;
  jp.jump = false;
  jp.switchSoul = false;
  jp.special = false;
  jp.ultimate = false;
  jp.interact = false;
  jp.convergence = false;
  jp.upgrade1 = false;
  jp.upgrade2 = false;
  jp.upgrade3 = false;
}

function getPointerNDC(
  event: PointerEvent,
  container: HTMLElement,
): {nx: number; ny: number; clientX: number; clientY: number} {
  const rect = container.getBoundingClientRect();
  const width = rect.width || 1;
  const height = rect.height || 1;
  const clientX = event.clientX - rect.left;
  const clientY = event.clientY - rect.top;
  const nx = (clientX / width) * 2 - 1;
  const ny = -(clientY / height) * 2 + 1;
  return {nx, ny, clientX, clientY};
}

/**
 * Unified input hook for 3D games.
 * Supports Left-click basic attack, Right-click heavy/weapon skill, and full keyboard bindings.
 */
export function useInput(
  containerRef: RefObject<HTMLDivElement>,
  options: {
    enabled?: boolean;
    externalInputRef?: MutableRefObject<InputSnapshot>;
  } = {},
): MutableRefObject<InputSnapshot> {
  const {enabled = true, externalInputRef} = options;
  const internalInputRef = useRef<InputSnapshot>(createInitialInputSnapshot());
  const inputRef = externalInputRef ?? internalInputRef;

  useEffect(() => {
    if (!enabled) {
      Object.assign(inputRef.current, createInitialInputSnapshot());
      return;
    }

    const activePointers = new Map<
      number,
      {nx: number; ny: number; clientX: number; clientY: number; button: number}
    >();
    let shiftHeavyHeld = false;

    const isInteractiveUiTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'button, input, textarea, select, a, [role="dialog"], [data-overlay-container], [data-ui-interactive="true"]',
        ),
      );
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const targetEl = event.target as HTMLElement | null;
      if (
        targetEl?.isContentEditable ||
        targetEl?.closest?.('input, textarea, select')
      ) {
        return;
      }
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      if (action === 'heavy') shiftHeavyHeld = true;
      // Prevent Space/Enter from re-clicking a previously focused HUD button during gameplay
      if (
        (action === 'dash' || action === 'confirm') &&
        document.activeElement instanceof HTMLButtonElement &&
        !document.activeElement.closest('[role="dialog"], [data-overlay-container]')
      ) {
        document.activeElement.blur();
      }
      if (!event.repeat) {
        inputRef.current.justPressed[action] = true;
      }
      inputRef.current.actions[action] = true;
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      if (action === 'heavy') {
        shiftHeavyHeld = false;
        inputRef.current.actions.heavy = inputRef.current.pointer.rightDown;
        return;
      }
      inputRef.current.actions[action] = false;
    };

    const container = containerRef.current;
    const handlePointerDown = (event: PointerEvent) => {
      if (!container) return;
      if (event.pointerType === 'touch' || event.pointerType === 'pen') return;
      if (isInteractiveUiTarget(event.target)) return;
      if (event.pointerType === 'mouse' && event.button === 2) {
        const pos = getPointerNDC(event, container);
        activePointers.set(event.pointerId, {...pos, button: 2});
        inputRef.current.pointer = {
          ...pos,
          down: inputRef.current.pointer.down,
          rightDown: true,
        };
        inputRef.current.actions.heavy = true;
        inputRef.current.justPressed.heavy = true;
        return;
      }
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      const pos = getPointerNDC(event, container);
      activePointers.set(event.pointerId, {...pos, button: 0});
      inputRef.current.pointer = {
        ...pos,
        down: true,
        rightDown: inputRef.current.pointer.rightDown,
      };
      inputRef.current.actions.tap = true;
      inputRef.current.justPressed.tap = true;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!container) return;
      if (event.pointerType === 'touch' || event.pointerType === 'pen') return;
      const pos = getPointerNDC(event, container);
      const existing = activePointers.get(event.pointerId);
      if (existing) {
        activePointers.set(event.pointerId, {...pos, button: existing.button});
      }
      inputRef.current.pointer = {
        ...pos,
        down: inputRef.current.pointer.down,
        rightDown: inputRef.current.pointer.rightDown,
      };
    };

    // Bound on window so dragging off-canvas before releasing NEVER leaves LMB/RMB or Heavy stuck!
    const handlePointerUp = (event: PointerEvent) => {
      if (!container) return;
      if (event.pointerType === 'touch' || event.pointerType === 'pen') return;
      const existing = activePointers.get(event.pointerId);
      if (!existing && event.button !== 0 && event.button !== 2) return;
      activePointers.delete(event.pointerId);
      const anyLeft = Array.from(activePointers.values()).some(
        (p) => p.button === 0,
      );
      const anyRight = Array.from(activePointers.values()).some(
        (p) => p.button === 2,
      );
      inputRef.current.actions.tap = anyLeft;
      inputRef.current.actions.heavy = shiftHeavyHeld || anyRight;
      const pos = getPointerNDC(event, container);
      inputRef.current.pointer = {
        ...pos,
        down: anyLeft,
        rightDown: anyRight,
      };
    };

    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };

    const handleBlur = () => {
      shiftHeavyHeld = false;
      activePointers.clear();
      Object.assign(inputRef.current, createInitialInputSnapshot());
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleBlur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (container) {
      container.addEventListener('pointerdown', handlePointerDown);
      container.addEventListener('pointermove', handlePointerMove);
      container.addEventListener('contextmenu', handleContextMenu);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      if (container) {
        container.removeEventListener('pointerdown', handlePointerDown);
        container.removeEventListener('pointermove', handlePointerMove);
        container.removeEventListener('contextmenu', handleContextMenu);
      }
    };
  }, [containerRef, enabled, inputRef]);

  return inputRef;
}

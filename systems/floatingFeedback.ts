import type * as THREE from 'three';

export const MAX_FLOATING_POOL = 8;

export type FloatingNumKind =
  | 'NORMAL'
  | 'CRIT'
  | 'BLOCKED'
  | 'COUNTER'
  | 'ARMOR'
  | 'HEAL'
  | 'INFO';

export interface FloatingNumPushOpts {
  kind?: FloatingNumKind;
  targetKey?: string;
  numericValue?: number;
}

export interface PooledFloatSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  kind: FloatingNumKind;
  priority: number;
  targetKey: string;
  totalValue: number;
  hits: number;
  updatedAt: number;
  expiresAt: number;
}

function getKindPriority(kind: FloatingNumKind): number {
  switch (kind) {
    case 'COUNTER':
      return 5;
    case 'ARMOR':
      return 4;
    case 'CRIT':
      return 3;
    case 'HEAL':
      return 3;
    case 'BLOCKED':
      return 2;
    case 'INFO':
      return 1;
    case 'NORMAL':
    default:
      return 1;
  }
}

export function floatingKindClass(kind: FloatingNumKind): string {
  const base =
    'fixed top-0 left-0 will-change-transform drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] whitespace-nowrap pointer-events-none select-none';
  if (kind === 'ARMOR' || kind === 'COUNTER') {
    return `${base} px-2 py-0.5 bg-[#101624]/92 border border-[#DDBB79] text-xs sm:text-sm font-black tracking-wide`;
  }
  if (kind === 'BLOCKED') {
    return `${base} px-1.5 py-0.5 bg-[#101624]/88 border border-[#45546C] text-[10px] sm:text-xs font-bold tracking-tight`;
  }
  if (kind === 'CRIT') {
    return `${base} text-sm sm:text-base font-black tracking-tight`;
  }
  if (kind === 'HEAL') {
    return `${base} text-xs sm:text-sm font-black`;
  }
  return `${base} text-xs font-extrabold`;
}

const _ndcScratch = {x: 0, y: 0, z: 0};

export class FloatingFeedbackStore {
  public slots: PooledFloatSlot[] = Array.from(
    {length: MAX_FLOATING_POOL},
    (): PooledFloatSlot => ({
      active: false,
      x: 0,
      y: -50,
      z: 0,
      text: '',
      color: '#FFFFFF',
      kind: 'NORMAL',
      priority: 1,
      targetKey: '',
      totalValue: 0,
      hits: 0,
      updatedAt: 0,
      expiresAt: 0,
    }),
  );
  private divRefs: Array<HTMLDivElement | null> = Array.from(
    {length: MAX_FLOATING_POOL},
    () => null,
  );
  private visibleFlags = new Uint8Array(MAX_FLOATING_POOL);

  bindDiv(idx: number, el: HTMLDivElement | null): void {
    this.divRefs[idx] = el;
    if (el) {
      el.style.display = 'none';
      this.visibleFlags[idx] = 0;
    }
  }

  clearAll(): void {
    for (let i = 0; i < MAX_FLOATING_POOL; i++) {
      this.slots[i].active = false;
      const div = this.divRefs[i];
      if (div && this.visibleFlags[i]) {
        div.style.display = 'none';
        this.visibleFlags[i] = 0;
      }
    }
  }

  push(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    opts?: FloatingNumPushOpts,
  ): void {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const kind: FloatingNumKind =
      opts?.kind ??
      (text.includes('ARMOR')
        ? 'ARMOR'
        : text.includes('COUNTER') || text.includes('PERFECT')
          ? 'COUNTER'
          : text.includes('BLOCK') || text.includes('SHIELD')
            ? 'BLOCKED'
            : text.includes('+HP') || text.includes(' HP')
              ? 'HEAL'
              : text.includes('!') ||
                  text.includes('WEAK') ||
                  text.includes('EXPOSED')
                ? 'CRIT'
                : 'INFO');
    const priority = getKindPriority(kind);
    const ttl =
      kind === 'ARMOR' || kind === 'COUNTER' || kind === 'CRIT' ? 780 : 620;

    if (
      opts?.targetKey &&
      typeof opts.numericValue === 'number' &&
      (kind === 'NORMAL' || kind === 'CRIT')
    ) {
      for (let i = 0; i < MAX_FLOATING_POOL; i++) {
        const cur = this.slots[i];
        if (
          cur.active &&
          cur.targetKey === opts.targetKey &&
          cur.kind === kind &&
          cur.hits > 0 &&
          now - cur.updatedAt < 380
        ) {
          cur.totalValue += opts.numericValue;
          cur.hits += 1;
          cur.x = x;
          cur.y = Math.min(cur.y + 0.14, y + 0.42);
          cur.z = z;
          cur.updatedAt = now;
          cur.expiresAt = now + ttl;
          cur.text =
            kind === 'CRIT'
              ? `${cur.totalValue}! ×${cur.hits}`
              : `${cur.totalValue} ×${cur.hits}`;
          cur.color = color;
          const div = this.divRefs[i];
          if (div) {
            div.textContent = cur.text;
            div.style.color = color;
          }
          return;
        }
      }
    }

    // Slot selection: free slot first, else evict lowest-priority (tie-break earliest expiry)
    let pickIdx = -1;
    let lowestPrio = Infinity;
    let earliestExp = Infinity;
    for (let i = 0; i < MAX_FLOATING_POOL; i++) {
      const s = this.slots[i];
      if (!s.active) {
        pickIdx = i;
        break;
      }
      if (
        s.priority < lowestPrio ||
        (s.priority === lowestPrio && s.expiresAt < earliestExp)
      ) {
        lowestPrio = s.priority;
        earliestExp = s.expiresAt;
        pickIdx = i;
      }
    }
    if (pickIdx < 0) pickIdx = 0;

    // Never let a low-priority NORMAL/INFO hit evict an active COUNTER/ARMOR/CRIT/HEAL indicator!
    if (this.slots[pickIdx].active && priority < this.slots[pickIdx].priority) {
      return;
    }

    const s = this.slots[pickIdx];
    s.active = true;
    s.x = x + (Math.random() - 0.5) * 0.28;
    s.y = y;
    s.z = z;
    s.text = text;
    s.color = color;
    s.kind = kind;
    s.priority = priority;
    s.targetKey = opts?.targetKey ?? '';
    s.totalValue = opts?.numericValue ?? 0;
    s.hits = typeof opts?.numericValue === 'number' ? 1 : 0;
    s.updatedAt = now;
    s.expiresAt = now + ttl;

    const div = this.divRefs[pickIdx];
    if (div) {
      div.textContent = text;
      div.style.color = color;
      div.className = floatingKindClass(kind);
    }
  }

  /**
   * Centralized single-pass 3D->2D projection directly updating pre-mounted DOM transforms
   * without @react-three/drei `<Html>` portals or React re-renders.
   */
  projectAndSync(
    camera: THREE.Camera,
    viewportW: number,
    viewportH: number,
    showWorldHtml: boolean,
    dt: number,
    projVec: THREE.Vector3,
  ): void {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const halfW = viewportW * 0.5;
    const halfH = viewportH * 0.5;

    for (let i = 0; i < MAX_FLOATING_POOL; i++) {
      const s = this.slots[i];
      const div = this.divRefs[i];
      if (!s.active) {
        if (div && this.visibleFlags[i]) {
          div.style.display = 'none';
          this.visibleFlags[i] = 0;
        }
        continue;
      }
      if (!showWorldHtml || s.expiresAt <= now) {
        if (s.expiresAt <= now) s.active = false;
        if (div && this.visibleFlags[i]) {
          div.style.display = 'none';
          this.visibleFlags[i] = 0;
        }
        continue;
      }

      s.y += dt * 0.48;
      projVec.set(s.x, s.y, s.z).project(camera);
      _ndcScratch.x = projVec.x;
      _ndcScratch.y = projVec.y;
      _ndcScratch.z = projVec.z;

      const onscreen =
        Math.abs(_ndcScratch.x) <= 1.06 &&
        Math.abs(_ndcScratch.y) <= 1.06 &&
        _ndcScratch.z <= 1.0;

      if (!div) continue;
      if (!onscreen) {
        if (this.visibleFlags[i]) {
          div.style.display = 'none';
          this.visibleFlags[i] = 0;
        }
        continue;
      }

      const px = (_ndcScratch.x * halfW + halfW).toFixed(1);
      const py = (-_ndcScratch.y * halfH + halfH).toFixed(1);
      if (!this.visibleFlags[i]) {
        div.style.display = 'block';
        this.visibleFlags[i] = 1;
      }
      div.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -50%)`;
    }
  }
}

export const floatingFeedbackStore = new FloatingFeedbackStore();

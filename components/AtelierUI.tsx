import React, {useId, useState} from 'react';
import {THEME} from '../constants';
import {ArcadeIcon, type ArcadeIconName} from './ArcadeIcons';

export const BRAND_COLORS = {
  rageCrimson: '#ED535F',
  rageHighlight: '#FF8186',
  sorrowCyan: '#62CADF',
  sorrowHighlight: '#A2E4EC',
  convergenceGold: '#F0C574',
  goldHighlight: '#FFE7B0',
  wordmarkIvory: '#F7F0E4',
} as const;

export const MAIN_MENU_TAGLINES = [
  'Two souls speak within him—one burns, one mourns.',
  'He carries two hearts in one silence: one of fury, one of grief.',
  'He stands between the hand that strikes and the heart that forgives.',
  'Rage guards his wounds. Sorrow remembers them.',
  'He was not broken into pieces—he was divided into truths.',
] as const;

export const FRACTURED_EMBLEM_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="12" fill="#111827"/><polygon points="29.4,5.4 6.5,32 29.4,58.6 29.4,43.8 21.4,32 29.4,20.2" fill="#ED535F"/><polygon points="29.4,5.4 6.5,32 14.4,32 29.4,14.6" fill="#FF8186" opacity="0.85"/><polygon points="34.6,5.4 57.5,32 34.6,58.6 34.6,43.8 42.6,32 34.6,20.2" fill="#62CADF"/><polygon points="34.6,5.4 57.5,32 49.6,32 34.6,14.6" fill="#A2E4EC" opacity="0.88"/><polygon points="32,21.2 39.6,32 32,42.8 24.4,32" fill="#F0C574"/><polygon points="32,21.2 36.4,27.5 32,31.2 27.6,27.5" fill="#FFE7B0" opacity="0.9"/><polygon points="32,27.8 34.8,32 32,36.2 29.2,32" fill="#FFE7B0"/></svg>`,
)}`;

/**
 * Fractured Soul Emblem:
 * Symmetrical fractured diamond silhouette uniting three visibly separated elements:
 * - Left angular crimson shard (Rage)
 * - Right mirrored cyan shard (Sorrow)
 * - Central antique-gold diamond core (Convergence)
 */
export function FracturedEmblem({
  size = 28,
  variant = 'color',
  animateIntro = false,
  reducedMotion = false,
  className = '',
}: {
  size?: number;
  variant?: 'color' | 'light' | 'dark' | 'mono';
  animateIntro?: boolean;
  reducedMotion?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const glowId = `fracCoreGlow_${uid}`;

  const leftBase =
    variant === 'light'
      ? BRAND_COLORS.wordmarkIvory
      : variant === 'dark'
        ? THEME.obsidian
        : variant === 'mono'
          ? 'currentColor'
          : BRAND_COLORS.rageCrimson;
  const leftHi =
    variant === 'light'
      ? '#FFFFFF'
      : variant === 'dark'
        ? THEME.darkSlate
        : variant === 'mono'
          ? 'currentColor'
          : BRAND_COLORS.rageHighlight;

  const rightBase =
    variant === 'light'
      ? THEME.parchment
      : variant === 'dark'
        ? THEME.darkSlate
        : variant === 'mono'
          ? 'currentColor'
          : BRAND_COLORS.sorrowCyan;
  const rightHi =
    variant === 'light'
      ? '#FFF7E0'
      : variant === 'dark'
        ? THEME.raisedSurface
        : variant === 'mono'
          ? 'currentColor'
          : BRAND_COLORS.sorrowHighlight;

  const coreBase =
    variant === 'light'
      ? BRAND_COLORS.convergenceGold
      : variant === 'dark'
        ? THEME.obsidian
        : variant === 'mono'
          ? 'currentColor'
          : BRAND_COLORS.convergenceGold;
  const coreHi =
    variant === 'light'
      ? BRAND_COLORS.goldHighlight
      : variant === 'dark'
        ? THEME.raisedSurface
        : variant === 'mono'
          ? 'currentColor'
          : BRAND_COLORS.goldHighlight;

  const useAnim = animateIntro && !reducedMotion;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}>
      {variant === 'color' && (
        <defs>
          <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="1.8"
              floodColor="#F0C574"
              floodOpacity="0.48"
            />
          </filter>
        </defs>
      )}

      {/* LEFT — RAGE (Crimson Angular Fragment) */}
      <g className={useAnim ? 'frac-emblem-left' : undefined}>
        <polygon
          points="29.4,5.4 6.5,32 29.4,58.6 29.4,43.8 21.4,32 29.4,20.2"
          fill={leftBase}
        />
        <polygon
          points="29.4,5.4 6.5,32 14.4,32 29.4,14.6"
          fill={leftHi}
          opacity={variant === 'mono' ? 0.35 : 0.85}
        />
        <polygon
          points="29.4,20.2 21.4,32 24.1,32 29.4,24.2"
          fill={leftHi}
          opacity={variant === 'mono' ? 0.2 : 0.45}
        />
      </g>

      {/* RIGHT — SORROW (Mirrored Cyan Angular Fragment) */}
      <g className={useAnim ? 'frac-emblem-right' : undefined}>
        <polygon
          points="34.6,5.4 57.5,32 34.6,58.6 34.6,43.8 42.6,32 34.6,20.2"
          fill={rightBase}
        />
        <polygon
          points="34.6,5.4 57.5,32 49.6,32 34.6,14.6"
          fill={rightHi}
          opacity={variant === 'mono' ? 0.35 : 0.88}
        />
        <polygon
          points="34.6,20.2 42.6,32 39.9,32 34.6,24.2"
          fill={rightHi}
          opacity={variant === 'mono' ? 0.2 : 0.5}
        />
      </g>

      {/* CENTRE — CONVERGENCE (Antique-Gold Diamond Core) */}
      <g
        filter={variant === 'color' ? `url(#${glowId})` : undefined}
        className={useAnim ? 'frac-emblem-core' : undefined}>
        <polygon points="32,21.2 39.6,32 32,42.8 24.4,32" fill={coreBase} />
        <polygon
          points="32,21.2 36.4,27.5 32,31.2 27.6,27.5"
          fill={coreHi}
          opacity={variant === 'mono' ? 0.4 : 0.9}
        />
        <polygon
          points="32,27.8 34.8,32 32,36.2 29.2,32"
          fill={coreHi}
          opacity={variant === 'mono' ? 0.55 : 0.95}
        />
      </g>
    </svg>
  );
}

/**
 * FRACTURED Brand Identity & Wordmark.
 * Supports stacked hero composition (Emblem -> Wordmark -> Split Diamond Divider -> Tagline)
 * as well as a compact horizontal variant for secondary headers.
 */
export function FracturedBrandLogo({
  size = 'lg',
  layout = 'stacked',
  variant = 'color',
  animateIntro = false,
  reducedMotion = false,
  tagline,
  taglineVisible = true,
}: {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  layout?: 'stacked' | 'horizontal';
  variant?: 'color' | 'light' | 'mono';
  animateIntro?: boolean;
  reducedMotion?: boolean;
  tagline?: string;
  taglineVisible?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const leftGradId = `fracDivL_${uid}`;
  const rightGradId = `fracDivR_${uid}`;
  const shadowId = `fracWordShadow_${uid}`;
  const maskId = `fracWordMask_${uid}`;
  const textCol =
    variant === 'mono' ? 'currentColor' : BRAND_COLORS.wordmarkIvory;
  const useAnim = animateIntro && !reducedMotion;

  if (layout === 'horizontal') {
    const h = size === 'xl' ? 50 : size === 'lg' ? 44 : size === 'md' ? 34 : 24;
    const emblemSz =
      size === 'xl' ? 42 : size === 'lg' ? 36 : size === 'md' ? 28 : 20;
    return (
      <div className="inline-flex items-center gap-3 select-none max-w-full">
        <FracturedEmblem
          size={emblemSz}
          variant={variant}
          animateIntro={animateIntro}
          reducedMotion={reducedMotion}
        />
        <div className="flex flex-col items-start min-w-0">
          <svg
            height={h}
            viewBox="0 0 436 52"
            className="w-auto max-w-full overflow-visible">
            <defs>
              <mask id={maskId}>
                <rect width="436" height="52" fill="white" />
                <path
                  d="M214 12 L222 40"
                  stroke="black"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
                <path
                  d="M129 20 L135 31"
                  stroke="black"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
                <path
                  d="M303 27 L310 40"
                  stroke="black"
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
              </mask>
              <filter id={shadowId} x="-10%" y="-20%" width="120%" height="150%">
                <feDropShadow
                  dx="0"
                  dy="2.5"
                  stdDeviation="2.5"
                  floodColor="#090D18"
                  floodOpacity="0.9"
                />
              </filter>
            </defs>
            <text
              x="218"
              y="39"
              textAnchor="middle"
              textLength="380"
              lengthAdjust="spacing"
              fill={textCol}
              mask={`url(#${maskId})`}
              filter={variant === 'mono' ? undefined : `url(#${shadowId})`}
              style={{
                fontFamily: THEME.displayFont,
                fontWeight: 700,
                fontSize: '38px',
              }}>
              FRACTURED
            </text>
          </svg>
        </div>
      </div>
    );
  }

  const emblemSize =
    size === 'xl' ? 76 : size === 'lg' ? 62 : size === 'md' ? 48 : 34;
  const wordmarkMaxW =
    size === 'xl'
      ? 'max-w-[392px]'
      : size === 'lg'
        ? 'max-w-[340px]'
        : 'max-w-[260px]';

  return (
    <div className="flex flex-col items-center text-center select-none w-full max-w-full">
      {/* 1. Symmetrical Fractured Soul Emblem */}
      <div className="mb-2.5 [@media(max-height:450px)]:mb-1 [@media(max-height:450px)]:scale-90">
        <FracturedEmblem
          size={emblemSize}
          variant={variant}
          animateIntro={animateIntro}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* 2. Serif FRACTURED Wordmark with Subtle Hairline Fractures */}
      <div
        className={`w-full ${wordmarkMaxW} px-1 ${
          useAnim ? 'frac-wordmark-enter' : ''
        }`}>
        <svg
          viewBox="0 0 436 54"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="FRACTURED">
          <defs>
            <mask id={maskId}>
              <rect width="436" height="54" fill="white" />
              <path
                d="M129 20 L135 31"
                stroke="black"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
              <path
                d="M214 12 L222 41"
                stroke="black"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              <path
                d="M303 27 L310 41"
                stroke="black"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </mask>
            <filter id={shadowId} x="-10%" y="-20%" width="120%" height="150%">
              <feDropShadow
                dx="0"
                dy="3"
                stdDeviation="3.2"
                floodColor="#090D18"
                floodOpacity="0.92"
              />
            </filter>
          </defs>
          <text
            x="218"
            y="40"
            textAnchor="middle"
            textLength="380"
            lengthAdjust="spacing"
            fill={textCol}
            mask={`url(#${maskId})`}
            filter={variant === 'mono' ? undefined : `url(#${shadowId})`}
            style={{
              fontFamily: THEME.displayFont,
              fontWeight: 700,
              fontSize: '39px',
            }}>
            FRACTURED
          </text>
          {variant !== 'mono' && (
            <path
              d="M214.5 13 L221.5 40"
              stroke={BRAND_COLORS.convergenceGold}
              strokeWidth="0.65"
              strokeLinecap="round"
              opacity="0.52"
            />
          )}
        </svg>
      </div>

      {/* 3. Thin Crimson / Golden-Diamond / Cyan Divided Accent Line */}
      <div className="w-full max-w-[300px] mt-1.5 mb-2 [@media(max-height:450px)]:my-1">
        <svg
          viewBox="0 0 320 12"
          className="w-full h-3 overflow-visible"
          aria-hidden="true">
          <defs>
            <linearGradient id={leftGradId} x1="0" y1="0" x2="1" y2="0">
              <stop
                offset="0%"
                stopColor={BRAND_COLORS.rageCrimson}
                stopOpacity="0"
              />
              <stop
                offset="38%"
                stopColor={BRAND_COLORS.rageCrimson}
                stopOpacity="0.88"
              />
              <stop
                offset="100%"
                stopColor={BRAND_COLORS.rageHighlight}
                stopOpacity="0.98"
              />
            </linearGradient>
            <linearGradient id={rightGradId} x1="0" y1="0" x2="1" y2="0">
              <stop
                offset="0%"
                stopColor={BRAND_COLORS.sorrowHighlight}
                stopOpacity="0.98"
              />
              <stop
                offset="62%"
                stopColor={BRAND_COLORS.sorrowCyan}
                stopOpacity="0.88"
              />
              <stop
                offset="100%"
                stopColor={BRAND_COLORS.sorrowCyan}
                stopOpacity="0"
              />
            </linearGradient>
          </defs>
          <line
            x1="8"
            y1="6"
            x2="151"
            y2="6"
            stroke={variant === 'mono' ? 'currentColor' : `url(#${leftGradId})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            className={useAnim ? 'frac-line-left' : undefined}
          />
          <line
            x1="169"
            y1="6"
            x2="312"
            y2="6"
            stroke={variant === 'mono' ? 'currentColor' : `url(#${rightGradId})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            className={useAnim ? 'frac-line-right' : undefined}
          />
          <g className={useAnim ? 'frac-line-diamond' : undefined}>
            <polygon
              points="160,1.4 165.4,6 160,10.6 154.6,6"
              fill={
                variant === 'mono'
                  ? 'currentColor'
                  : BRAND_COLORS.convergenceGold
              }
            />
            <polygon
              points="160,3.2 162.8,6 160,8.8 157.2,6"
              fill={
                variant === 'mono' ? 'currentColor' : BRAND_COLORS.goldHighlight
              }
              opacity="0.9"
            />
          </g>
        </svg>
      </div>

      {/* 4. Rotating Philosophical Tagline (Fixed 2-line reserved height prevents layout shift!) */}
      {tagline !== undefined && (
        <div
          className={`w-full max-w-[390px] min-h-[3.25rem] sm:min-h-[3.5rem] flex items-center justify-center px-2 [@media(max-height:450px)]:hidden ${
            useAnim ? 'frac-tagline-enter' : ''
          }`}>
          <p
            style={{
              fontFamily:
                "'Cormorant Garamond', 'Cinzel', Georgia, serif",
              color: BRAND_COLORS.wordmarkIvory,
              textShadow:
                '0 2px 14px rgba(9, 13, 24, 0.96), 0 1px 4px rgba(9, 13, 24, 0.92)',
              transition: reducedMotion ? 'none' : 'opacity 400ms ease-in-out',
            }}
            className={`text-[17px] sm:text-[19px] font-semibold italic leading-snug tracking-[0.02em] ${
              taglineVisible ? 'opacity-100' : 'opacity-0'
            }`}>
            {tagline}
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * Illustrated miniature Sanctuary backdrop banner for featured mission previews.
 */
export function MiniDioramaArtBanner({
  accentColor = THEME.convergenceGold,
  skyTop = '#27233F',
  skyBottom = '#C77A79',
  title,
  subtitle,
}: {
  accentColor?: string;
  skyTop?: string;
  skyBottom?: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div
      style={{
        background: `linear-gradient(180deg, ${skyTop} 0%, ${skyBottom} 68%, #E7B38C 100%)`,
        borderColor: 'rgba(180, 192, 210, 0.22)',
      }}
      className="relative w-full h-24 border overflow-hidden flex items-end p-2.5 rounded-sm">
      <svg
        viewBox="0 0 240 96"
        className="absolute inset-0 w-full h-full pointer-events-none"
        preserveAspectRatio="none"
        shapeRendering="crispEdges">
        <rect x="24" y="12" width="44" height="5" fill="#E8B7BF" opacity="0.35" />
        <rect x="150" y="16" width="52" height="5" fill="#F5D99B" opacity="0.3" />
        <polygon points="0,78 28,44 62,56 96,34 134,54 176,38 214,52 240,42 240,78" fill="#332B46" opacity="0.72" />
        <polygon points="0,82 42,54 88,64 138,46 188,60 240,50 240,82" fill="#272138" opacity="0.88" />
        <polygon points="184,8 190,20 184,32 178,20" fill={accentColor} opacity="0.82" />
        <rect x="14" y="54" width="38" height="22" fill="#89674E" />
        <polygon points="10,56 33,42 56,56" fill="#3D4E63" />
        <rect x="20" y="60" width="12" height="10" fill="#F5D99B" opacity="0.85" />
        <rect x="38" y="62" width="8" height="14" fill="#49382F" />
        <rect x="154" y="38" width="48" height="5" fill="#8F4340" />
        <rect x="158" y="45" width="40" height="3" fill="#6D3432" />
        <rect x="162" y="42" width="5" height="34" fill="#5A2A2A" />
        <rect x="190" y="42" width="5" height="34" fill="#5A2A2A" />
        <circle cx="62" cy="52" r="11" fill="#E8B7BF" opacity="0.85" />
        <circle cx="72" cy="56" r="8" fill="#C77A79" opacity="0.78" />
        <circle cx="218" cy="54" r="12" fill="#E8B7BF" opacity="0.8" />
        <rect x="0" y="76" width="240" height="20" fill="#527F91" />
        <rect x="18" y="82" width="28" height="2" fill="#F5D99B" opacity="0.45" />
        <rect x="164" y="84" width="34" height="2" fill="#E8B7BF" opacity="0.4" />
        <path d="M84 78 Q116 64 148 78 L148 84 L84 84 Z" fill="#89674E" />
        <path d="M86 73 Q116 60 146 73" stroke="#9C4946" strokeWidth="2.5" fill="none" />
        <rect x="52" y="57" width="4" height="7" fill="#F5D99B" />
        <rect x="148" y="55" width="4" height="7" fill="#F5D99B" />
      </svg>
      <div className="relative z-10 w-full flex items-center justify-between gap-2 bg-[#111827]/90 px-2.5 py-1.5 border border-[#4A5772]/60 rounded-sm">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#F7F0E4] truncate">
            {title}
          </div>
          <div className="text-[11px] font-semibold text-[#F0C574] truncate">
            {subtitle}
          </div>
        </div>
        <span
          className="w-2.5 h-2.5 rounded-sm shrink-0"
          style={{backgroundColor: accentColor}}
        />
      </div>
    </div>
  );
}

export function PixelPanel({
  children,
  className = '',
  borderColor = 'rgba(180, 192, 210, 0.2)',
  bg = 'linear-gradient(160deg, rgba(39, 35, 63, 0.9) 0%, rgba(17, 24, 39, 0.94) 100%)',
}: {
  children: React.ReactNode;
  className?: string;
  borderColor?: string;
  bg?: string;
}) {
  const styleBg = bg.includes('gradient')
    ? {background: bg}
    : {backgroundColor: bg};
  return (
    <div
      style={{
        ...styleBg,
        borderColor,
        boxShadow: THEME.shadowElevated,
      }}
      className={`aura-surface border rounded-md ${className}`}>
      {children}
    </div>
  );
}

export function GameButton({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  disabled,
  selected,
  onClick,
  className = '',
  autoFocus,
  testId,
  title,
}: {
  children: React.ReactNode;
  variant?:
    | 'primary'
    | 'secondary'
    | 'rage'
    | 'sorrow'
    | 'convergence'
    | 'danger'
    | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: ArcadeIconName;
  disabled?: boolean;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
  autoFocus?: boolean;
  testId?: string;
  title?: string;
}) {
  const palette: Record<
    NonNullable<typeof variant>,
    {bg: string; text: string; border: string; glow: string}
  > = {
    primary: {
      bg: `linear-gradient(180deg, #FBF4E7 0%, ${THEME.ivory} 60%, #EAD9B8 100%)`,
      text: THEME.obsidian,
      border: THEME.convergenceGold,
      glow: '0 8px 22px rgba(240, 197, 116, 0.25)',
    },
    secondary: {
      bg: `linear-gradient(180deg, ${THEME.raisedSurface} 0%, ${THEME.darkSlate} 100%)`,
      text: THEME.ivory,
      border: 'rgba(180, 192, 210, 0.28)',
      glow: '0 6px 16px rgba(9, 13, 24, 0.45)',
    },
    rage: {
      bg: `linear-gradient(180deg, ${THEME.rageMid} 0%, ${THEME.rageDark} 100%)`,
      text: THEME.ivory,
      border: 'rgba(237, 83, 95, 0.65)',
      glow: '0 8px 18px rgba(237, 83, 95, 0.22)',
    },
    sorrow: {
      bg: `linear-gradient(180deg, ${THEME.sorrowDeep} 0%, ${THEME.sorrowDark} 100%)`,
      text: THEME.sorrowMist,
      border: 'rgba(98, 202, 223, 0.65)',
      glow: '0 8px 18px rgba(98, 202, 223, 0.2)',
    },
    convergence: {
      bg: `linear-gradient(180deg, #423768 0%, ${THEME.deepViolet} 100%)`,
      text: THEME.ivory,
      border: 'rgba(181, 160, 240, 0.72)',
      glow: '0 8px 18px rgba(181, 160, 240, 0.22)',
    },
    danger: {
      bg: `linear-gradient(180deg, #D2434F 0%, ${THEME.rageDeep} 100%)`,
      text: THEME.ivory,
      border: THEME.rageGlow,
      glow: '0 8px 18px rgba(237, 83, 95, 0.28)',
    },
    ghost: {
      bg: 'rgba(17, 24, 39, 0.72)',
      text: THEME.ivory,
      border: 'rgba(180, 192, 210, 0.2)',
      glow: 'none',
    },
  };
  const st = palette[variant];
  const sizeCls =
    size === 'lg'
      ? 'min-h-[52px] px-5 py-3 text-base'
      : size === 'sm'
        ? 'min-h-[40px] px-3 py-1.5 text-xs'
        : 'min-h-[44px] px-4 py-2 text-sm';

  return (
    <button
      type="button"
      autoFocus={autoFocus}
      data-testid={testId}
      data-ui-interactive="true"
      aria-pressed={selected}
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        background: disabled ? THEME.darkSlate : st.bg,
        color: disabled ? THEME.muted : st.text,
        borderColor: disabled
          ? 'rgba(180, 192, 210, 0.16)'
          : selected
            ? THEME.convergenceGold
            : st.border,
        boxShadow: disabled
          ? 'none'
          : selected
            ? `inset 0 1px 0 rgba(247, 240, 228, 0.25), 0 0 0 1px ${THEME.convergenceGold}, ${st.glow}`
            : `inset 0 1px 0 rgba(247, 240, 228, 0.14), ${st.glow}`,
      }}
      className={`aura-btn rounded-md border font-bold tracking-wide inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] ${sizeCls} ${
        disabled
          ? 'opacity-50 cursor-not-allowed pointer-events-none'
          : 'cursor-pointer'
      } ${className}`}>
      {icon && <ArcadeIcon name={icon} size={size === 'lg' ? 19 : 16} />}
      {children}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  onClick,
  selected,
  showLabel = false,
  accentColor = THEME.ivory,
  className = '',
}: {
  icon: ArcadeIconName;
  label: string;
  onClick: () => void;
  selected?: boolean;
  showLabel?: boolean;
  accentColor?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      data-ui-interactive="true"
      aria-label={label}
      aria-pressed={selected}
      title={label}
      onClick={onClick}
      style={{
        color: accentColor,
        borderColor: selected
          ? THEME.convergenceGold
          : 'rgba(180, 192, 210, 0.28)',
      }}
      className={`aura-btn min-w-[44px] min-h-[44px] px-3 py-2 rounded-md bg-[#232D42]/92 border inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574] ${className}`}>
      <ArcadeIcon name={icon} size={18} />
      {showLabel && (
        <span className="hidden sm:inline text-xs font-bold tracking-wide text-[#F7F0E4]">
          {label}
        </span>
      )}
    </button>
  );
}

export function SectionHeader({
  title,
  subtitle,
  icon,
  accentColor = THEME.convergenceGold,
}: {
  title: string;
  subtitle?: string;
  icon?: ArcadeIconName;
  accentColor?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      {icon && (
        <span style={{color: accentColor}}>
          <ArcadeIcon name={icon} size={22} />
        </span>
      )}
      <div>
        <h2
          style={{fontFamily: THEME.displayFont, color: THEME.ivory}}
          className="text-xl sm:text-2xl font-black leading-none tracking-wide">
          {title}
        </h2>
        {subtitle && (
          <p className="text-xs text-[#B4C0D2] mt-1">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Single Universal Currency Balance Indicator — ECHO SHARDS.
 * Supports desktop hover/click and mobile tap to reveal a concise currency explanation.
 */
export function CurrencyDisplay({
  shards,
  align = 'right',
}: {
  shards: number;
  align?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      data-ui-interactive="true"
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        data-ui-interactive="true"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`${shards.toLocaleString()} Echo Shards`}
        style={{
          background:
            'linear-gradient(180deg, rgba(39, 35, 63, 0.92) 0%, rgba(17, 24, 39, 0.96) 100%)',
          borderColor: open
            ? THEME.convergenceGold
            : 'rgba(240, 197, 116, 0.36)',
        }}
        className="aura-btn rounded-md flex items-center gap-2 px-3 py-1.5 min-h-[40px] border text-xs sm:text-sm font-bold pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
        <ArcadeIcon name="shards" size={16} />
        <span
          style={{fontFamily: THEME.monoFont, color: THEME.convergenceGold}}
          className="font-bold">
          {shards.toLocaleString()}
        </span>
        <span className="text-[#F7F0E4] font-semibold whitespace-nowrap">
          Echo Shards
        </span>
      </button>

      {open && (
        <div
          role="tooltip"
          style={{
            backgroundColor: '#111827',
            borderColor: THEME.convergenceGold,
            boxShadow: THEME.shadowElevated,
          }}
          className={`aura-panel-reveal absolute top-full mt-2 z-50 w-64 p-3.5 rounded-md border text-left pointer-events-none ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}>
          <div className="flex items-center gap-1.5 mb-1.5">
            <ArcadeIcon name="shards" size={15} />
            <span
              style={{fontFamily: THEME.displayFont, color: THEME.convergenceGold}}
              className="text-xs font-black tracking-wider">
              ECHO SHARDS
            </span>
          </div>
          <p className="text-xs text-[#F7F0E4] leading-relaxed">
            Earned by exploring regions and completing missions.
          </p>
          <p className="text-xs text-[#B4C0D2] leading-relaxed mt-1">
            Used to unlock weapons, upgrade equipment, and restore Warden Haven.
          </p>
        </div>
      )}
    </div>
  );
}

export function SegmentedMeter({
  value,
  max,
  segments = 8,
  fillColor,
  icon,
  label,
  showNumeric = true,
  widthClass = 'w-24 sm:w-28',
}: {
  value: number;
  max: number;
  segments?: number;
  fillColor: string;
  icon?: ArcadeIconName;
  label?: string;
  showNumeric?: boolean;
  widthClass?: string;
}) {
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, max)));
  return (
    <div className="flex items-center gap-1.5">
      {icon && (
        <span style={{color: fillColor}}>
          <ArcadeIcon name={icon} size={13} />
        </span>
      )}
      {label && (
        <span className="text-[11px] font-bold text-[#B4C0D2] uppercase">
          {label}
        </span>
      )}
      <div
        className={`relative ${widthClass} h-2.5 bg-[#111827] border border-[#4A5772] overflow-hidden rounded-[2px]`}>
        <div
          className="h-full transition-[width] duration-150"
          style={{
            backgroundColor: fillColor,
            width: `${ratio * 100}%`,
          }}
        />
        <div
          className="absolute inset-0 grid pointer-events-none"
          style={{gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))`}}>
          {Array.from({length: segments}, (_, i) => (
            <div
              key={i}
              className="border-r border-[#111827]/75 last:border-r-0"
            />
          ))}
        </div>
      </div>
      {showNumeric && (
        <span
          style={{fontFamily: THEME.monoFont}}
          className="text-[11px] font-bold text-[#F7F0E4] max-[420px]:hidden">
          {value}/{max}
        </span>
      )}
    </div>
  );
}

export function DialoguePanel({
  speakerLabel,
  roleTag,
  text,
  accentColor,
  portrait,
  onAdvance,
}: {
  speakerLabel: string;
  roleTag?: string;
  text: string;
  accentColor: string;
  portrait: React.ReactNode;
  onAdvance?: () => void;
}) {
  return (
    <div
      data-ui-interactive={onAdvance ? 'true' : undefined}
      style={{borderColor: accentColor}}
      className="rpg-panel px-4 py-3 border-l-4 panel-reveal rounded-md">
      <div className="flex items-center gap-3">
        {portrait}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                style={{color: accentColor}}
                className="text-xs font-black tracking-widest uppercase truncate">
                {speakerLabel}
              </span>
              {roleTag && (
                <span className="text-[11px] font-bold px-1.5 py-0.5 bg-[#111827] border border-[#4A5772] text-[#B4C0D2] rounded-sm shrink-0">
                  {roleTag}
                </span>
              )}
            </div>
            {onAdvance && (
              <button
                type="button"
                data-ui-interactive="true"
                onMouseDown={(e) => e.preventDefault()}
                onClick={onAdvance}
                className="aura-btn pointer-events-auto px-2.5 py-0.5 bg-[#354159] border border-[#4A5772] rounded-sm text-xs font-bold text-[#F0C574] shrink-0">
                Next ▸
              </button>
            )}
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#F7F0E4] leading-relaxed">
            {text}
          </p>
        </div>
      </div>
    </div>
  );
}

export function NotificationBanner({
  text,
  accentColor = THEME.convergenceGold,
}: {
  text: string;
  accentColor?: string;
}) {
  return (
    <div
      style={{
        backgroundColor: THEME.obsidian,
        borderColor: accentColor,
        color: THEME.ivory,
        boxShadow: THEME.shadowElevated,
      }}
      className="aura-panel-reveal rounded-md px-3.5 py-1.5 border text-xs font-bold flex items-center gap-2">
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{backgroundColor: accentColor}}
      />
      <span>{text}</span>
    </div>
  );
}

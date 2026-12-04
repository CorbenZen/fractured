import React, {useId} from 'react';
import type {Personality} from '../types';

export type KaelPortraitMood =
  | 'RAGE_NEUTRAL'
  | 'RAGE_SINISTER'
  | 'RAGE_LAUGHING'
  | 'RAGE_ANGRY'
  | 'RAGE_MOCKING'
  | 'RAGE_SURPRISED'
  | 'RAGE_PROTECTIVE'
  | 'RAGE_REFLECTIVE'
  | 'SORROW_NEUTRAL'
  | 'SORROW_CRYING'
  | 'SORROW_PRAYERFUL'
  | 'SORROW_COMPASSIONATE'
  | 'SORROW_GRATEFUL'
  | 'SORROW_HEARTBROKEN'
  | 'SORROW_SHOCKED'
  | 'SORROW_DETERMINED'
  | 'SORROW_EXHAUSTED'
  | 'CONVERGENCE_FOCUSED'
  | 'CONVERGENCE_CALM';

/**
 * Maps live manifestation + narrative/gameplay mood to the exact redesigned portrait expression.
 * Ensures Kael never displays an incongruous smile during grief or anger.
 */
export function resolvePortraitMood(
  personality: Personality,
  moodText?: string,
  lowHp?: boolean,
): KaelPortraitMood {
  const m = (moodText || '').toLowerCase();
  if (personality === 'CONVERGENCE') {
    if (
      m.includes('focus') ||
      m.includes('determin') ||
      m.includes('intense') ||
      m.includes('protect') ||
      m.includes('combat')
    ) {
      return 'CONVERGENCE_FOCUSED';
    }
    return 'CONVERGENCE_CALM';
  }
  if (personality === 'RAGE') {
    if (m.includes('maniacal') || m.includes('laugh')) return 'RAGE_LAUGHING';
    if (m.includes('reflect') || m.includes('guarded') || m.includes('quiet'))
      return 'RAGE_REFLECTIVE';
    if (
      m.includes('protect') ||
      m.includes('determin') ||
      m.includes('tsundere')
    )
      return 'RAGE_PROTECTIVE';
    if (
      m.includes('sinister') ||
      m.includes('amused') ||
      m.includes('smug') ||
      m.includes('triumph')
    )
      return 'RAGE_SINISTER';
    if (m.includes('shock') || m.includes('surpris') || m.includes('silent'))
      return 'RAGE_SURPRISED';
    if (
      m.includes('mock') ||
      m.includes('arrogant') ||
      m.includes('challeng') ||
      m.includes('defian')
    )
      return 'RAGE_MOCKING';
    if (m.includes('angry') || m.includes('furious') || m.includes('intense'))
      return 'RAGE_ANGRY';
    if (lowHp) return 'RAGE_ANGRY';
    return 'RAGE_NEUTRAL';
  }
  // SORROW
  if (m.includes('pray') || m.includes('serene') || m.includes('meditat'))
    return 'SORROW_PRAYERFUL';
  if (m.includes('compassion') || m.includes('reassur'))
    return 'SORROW_COMPASSIONATE';
  if (
    m.includes('grate') ||
    m.includes('gentle') ||
    m.includes('warm') ||
    m.includes('relieved')
  )
    return 'SORROW_GRATEFUL';
  if (m.includes('shock') || m.includes('breathless') || m.includes('shaken'))
    return 'SORROW_SHOCKED';
  if (
    m.includes('griev') ||
    m.includes('broken') ||
    m.includes('sad') ||
    m.includes('tear') ||
    m.includes('cry')
  )
    return 'SORROW_CRYING';
  if (m.includes('heart')) return 'SORROW_HEARTBROKEN';
  if (m.includes('exhaust') || lowHp) return 'SORROW_EXHAUSTED';
  if (m.includes('determin') || m.includes('focus') || m.includes('resolve'))
    return 'SORROW_DETERMINED';
  return 'SORROW_NEUTRAL';
}

/**
 * PROJECT PERSONA PHASES 1–3 — Redesigned Kael Expression Portraits ("Fractured Vanguard")
 * Supports all 11+ flagship expression variants across Rage, Sorrow, and Convergence,
 * matching Kael's sculpted mature anime jawline, layered black hair, high collar,
 * curved left shoulder armor, and divided-soul chest emblem.
 */
export const KaelAnimePortrait = React.memo(function KaelAnimePortrait({
  personality,
  mood,
  lowHp,
  size = 40,
}: {
  personality: Personality;
  mood?: string;
  lowHp?: boolean;
  size?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const resolved = resolvePortraitMood(personality, mood, lowHp);
  const isSorrow = resolved.startsWith('SORROW');
  const isConv = resolved.startsWith('CONVERGENCE');
  const leftEye = isSorrow ? '#5BAFD0' : '#D63A49';
  const leftEyeBright = isSorrow ? '#9CE4FA' : '#FF8F7A';
  const rightEye = isConv ? '#5BAFD0' : leftEye;
  const rightEyeBright = isConv ? '#9CE4FA' : leftEyeBright;
  const rim = isConv ? '#D4AF6A' : isSorrow ? '#72C6DE' : '#D63A49';

  const closedEyes = resolved === 'SORROW_PRAYERFUL';
  const wideEyes =
    resolved === 'RAGE_SURPRISED' || resolved === 'SORROW_SHOCKED';
  const narrowEyes =
    resolved === 'RAGE_NEUTRAL' ||
    resolved === 'RAGE_SINISTER' ||
    resolved === 'RAGE_REFLECTIVE' ||
    resolved === 'SORROW_EXHAUSTED' ||
    resolved === 'RAGE_MOCKING' ||
    resolved === 'RAGE_ANGRY' ||
    resolved === 'RAGE_PROTECTIVE' ||
    resolved === 'CONVERGENCE_FOCUSED';
  const showTears =
    resolved === 'SORROW_CRYING' ||
    resolved === 'SORROW_HEARTBROKEN' ||
    resolved === 'SORROW_COMPASSIONATE' ||
    resolved === 'SORROW_SHOCKED';
  const showPrayerGlow = resolved === 'SORROW_PRAYERFUL';

  const isFierceRage =
    resolved === 'RAGE_NEUTRAL' ||
    resolved === 'RAGE_ANGRY' ||
    resolved === 'RAGE_LAUGHING' ||
    resolved === 'RAGE_PROTECTIVE' ||
    resolved === 'RAGE_SINISTER' ||
    resolved === 'RAGE_MOCKING';

  // Verified SVG coordinates (+Y goes DOWN):
  //  - Rage fierce/angry: outer brow HIGH (y~22.5), inner brow LOW toward nose (y~27.4)
  //  - Sorrow sad/grieving/compassionate: outer brow LOW (y~27.0), inner brow HIGH (y~22.4)
  const browPathL =
    resolved === 'SORROW_CRYING' ||
    resolved === 'SORROW_HEARTBROKEN' ||
    resolved === 'SORROW_EXHAUSTED'
      ? 'M19.8 27.2 Q24.5 24.4 29.2 22.2'
      : resolved === 'SORROW_COMPASSIONATE' || resolved === 'SORROW_PRAYERFUL'
        ? 'M20 26.2 Q24.5 23.9 29.2 23.2'
        : resolved === 'SORROW_NEUTRAL'
          ? 'M20 25.8 Q24.5 24.5 29.2 24.1'
          : resolved === 'RAGE_REFLECTIVE'
            ? 'M20 24.8 L29 25.6'
            : resolved === 'CONVERGENCE_CALM'
              ? 'M20 24.8 Q24.5 24.2 29 25.0'
              : resolved === 'CONVERGENCE_FOCUSED'
                ? 'M19.8 23.8 L29.4 26.4'
                : resolved === 'SORROW_DETERMINED'
                  ? 'M20 24.6 L29 25.8'
                  : resolved === 'SORROW_GRATEFUL'
                    ? 'M20 25.4 Q24.5 23.6 29 24.2'
                    : wideEyes
                      ? 'M20 22.4 Q24.5 20.6 29 23.2'
                      : resolved === 'RAGE_ANGRY' || resolved === 'RAGE_LAUGHING'
                        ? 'M19.4 22.4 L29.8 27.6'
                        : 'M19.6 23.0 L29.6 27.0';

  const browPathR =
    resolved === 'SORROW_CRYING' ||
    resolved === 'SORROW_HEARTBROKEN' ||
    resolved === 'SORROW_EXHAUSTED'
      ? 'M44.2 27.2 Q39.5 24.4 34.8 22.2'
      : resolved === 'SORROW_COMPASSIONATE' || resolved === 'SORROW_PRAYERFUL'
        ? 'M44 26.2 Q39.5 23.9 34.8 23.2'
        : resolved === 'SORROW_NEUTRAL'
          ? 'M44 25.8 Q39.5 24.5 34.8 24.1'
          : resolved === 'RAGE_REFLECTIVE'
            ? 'M44 24.8 L35 25.6'
            : resolved === 'CONVERGENCE_CALM'
              ? 'M44 24.8 Q39.5 24.2 35 25.0'
              : resolved === 'CONVERGENCE_FOCUSED'
                ? 'M44.2 23.8 L34.6 26.4'
                : resolved === 'SORROW_DETERMINED'
                  ? 'M44 24.6 L35 25.8'
                  : resolved === 'SORROW_GRATEFUL'
                    ? 'M44 25.4 Q39.5 23.6 35 24.2'
                    : wideEyes
                      ? 'M44 22.4 Q39.5 20.6 35 23.2'
                      : resolved === 'RAGE_SINISTER' || resolved === 'RAGE_MOCKING'
                        ? 'M44.2 21.8 L34.6 25.4'
                        : resolved === 'RAGE_ANGRY' || resolved === 'RAGE_LAUGHING'
                          ? 'M44.6 22.4 L34.2 27.6'
                          : 'M44.4 23.0 L34.4 27.0';

  const irisR = wideEyes ? 1.65 : 2.15;
  const scleraRy = wideEyes ? 2.85 : narrowEyes ? 1.65 : 2.15;
  const bgId = `kaelBg_${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 border-2 bg-[#101624] shadow-md overflow-hidden"
      style={{
        borderColor: rim,
        clipPath:
          'polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px))',
      }}>
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop
            offset="0%"
            stopColor={isSorrow ? '#14243B' : isConv ? '#242138' : '#291721'}
          />
          <stop offset="100%" stopColor="#101624" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${bgId})`} />

      {/* Subtle contemplative prayer halo behind Sorrow */}
      {showPrayerGlow && (
        <circle
          cx="32"
          cy="34"
          r="21"
          fill="#72C6DE"
          opacity="0.16"
        />
      )}

      <g className="kael-portrait-breath">
        {/* Back layered wolf-cut hair framing collar */}
        <path
          d="M15 26 L13 44 L22 46 L42 46 L51 44 L49 26 Z"
          fill="#0C0E18"
        />

        {/* FRACTURED VANGUARD Combat Coat, Asymmetric Left Pauldron, High Collar & Scarf */}
        <path
          d="M9 64 L16 46 L48 46 L55 64 Z"
          fill={isSorrow ? '#16243B' : isConv ? '#202234' : '#171620'}
        />
        {/* Sleek sculpted left shoulder armor plate */}
        <path
          d="M11 51 Q16 45 23 47 L21 53 Q15 52 10 55 Z"
          fill={isSorrow ? '#7B8FA8' : isConv ? '#645B54' : '#3C404E'}
          stroke={isConv ? '#D4AF6A' : isSorrow ? '#C8D6E5' : '#9F6A56'}
          strokeWidth="0.9"
        />
        {/* High tailored standing collar & contrasting lapels */}
        <path
          d="M19 44 L24 54 L40 54 L45 44 L41 42 L23 42 Z"
          fill={isConv ? '#DCD4C6' : isSorrow ? '#264066' : '#421622'}
        />
        {/* Draped Scarf */}
        <path
          d="M22 47 Q32 50 42 47 L39 56 Q32 58 25 56 Z"
          fill={isSorrow ? '#2A5D87' : isConv ? '#4B3F72' : '#A62336'}
        />
        {/* Divided-Soul Chest Emblem */}
        <polygon
          points="32,54 35,58 32,62 29,58"
          fill="#101624"
          stroke={isConv ? '#D4AF6A' : isSorrow ? '#C8D6E5' : '#9F6A56'}
          strokeWidth="0.8"
        />
        <polygon points="32,55 29.8,58 32,61" fill={leftEye} />
        <polygon points="32,55 34.2,58 32,61" fill={rightEye} />

        {/* Slender Neck & Natural Jaw Shadow */}
        <path d="M27.5 42 L27.5 49 L36.5 49 L36.5 42 Z" fill="#D5A388" />

        {/* Mature Sculpted Anime Face Contour (Refined Jawline & Soft Rounded Chin) */}
        <path
          d="M22 20.5 L21.8 33.5 Q22.8 41.2 28.2 44.8 Q32 46.8 35.8 44.8 Q41.2 41.2 42.2 33.5 L42 20.5 Z"
          fill="#ECC3A8"
        />
        {/* Subtle under-brow intensity shadow for Rage */}
        {isFierceRage && (
          <g opacity="0.28">
            <polygon points="21,25 30,27.6 29,29.4 21,27.5" fill="#2A121C" />
            <polygon points="43,25 34,27.6 35,29.4 43,27.5" fill="#2A121C" />
          </g>
        )}
        {/* Subtle anime nose shadow */}
        <path
          d="M32 32.5 L31.4 35.5 L32.6 35.8"
          stroke="#C49178"
          strokeWidth="0.9"
          strokeLinecap="round"
          fill="none"
        />

        {/* Expressive Mature Almond Eyes with Upper Lash Wings & Luminous Lower Crescent */}
        {closedEyes ? (
          <g>
            <path
              d="M22.4 30.2 Q26.2 32.1 29.8 30.2"
              stroke="#090B13"
              strokeWidth="1.45"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M34.2 30.2 Q37.8 32.1 41.6 30.2"
              stroke="#090B13"
              strokeWidth="1.45"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        ) : (
          <g className="kael-portrait-eyes">
            <ellipse cx="26.2" cy="30.2" rx="3.4" ry={scleraRy} fill="#F5F7FB" />
            <circle cx="26.5" cy="30.2" r={irisR} fill={leftEye} />
            <path
              d={`M${26.5 - irisR * 0.65} ${30.2 + irisR * 0.35} Q26.5 ${30.2 + irisR * 0.9} ${26.5 + irisR * 0.65} ${30.2 + irisR * 0.35}`}
              stroke={leftEyeBright}
              strokeWidth="0.9"
              fill="none"
            />
            <circle cx="26.5" cy="30.2" r={irisR * 0.42} fill="#090A12" />
            <circle cx="27.3" cy="29.4" r="0.65" fill="#FFFFFF" />
            <path
              d="M22.2 28.6 Q26 27.1 30 29"
              stroke="#090B13"
              strokeWidth="1.45"
              strokeLinecap="round"
              fill="none"
            />

            <ellipse cx="37.8" cy="30.2" rx="3.4" ry={scleraRy} fill="#F5F7FB" />
            <circle cx="37.5" cy="30.2" r={irisR} fill={rightEye} />
            <path
              d={`M${37.5 - irisR * 0.65} ${30.2 + irisR * 0.35} Q37.5 ${30.2 + irisR * 0.9} ${37.5 + irisR * 0.65} ${30.2 + irisR * 0.35}`}
              stroke={rightEyeBright}
              strokeWidth="0.9"
              fill="none"
            />
            <circle cx="37.5" cy="30.2" r={irisR * 0.42} fill="#090A12" />
            <circle cx="38.3" cy="29.4" r="0.65" fill="#FFFFFF" />
            <path
              d="M34 29 Q38 27.1 41.8 28.6"
              stroke="#090B13"
              strokeWidth="1.45"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )}

        {/* Refined Eyebrows */}
        <path
          d={browPathL}
          stroke="#0E121E"
          strokeWidth="1.55"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={browPathR}
          stroke="#0E121E"
          strokeWidth="1.55"
          strokeLinecap="round"
          fill="none"
        />

        {/* Redesigned Layered Swept Black Anime Hair (Off-center part, clean eye visibility, swept crown!) */}
        <path
          d="M15.5 34 Q15 16 23 10 Q32 6.5 41.5 10 Q49 16 48.5 34 L45 26 L42.5 35 L41 24 L37.5 20.5 L34.5 25 L31.5 19.5 L28 24.5 L24.5 20.5 L21.5 32.5 L19.5 24.5 L17.5 36 Z"
          fill="#10131F"
        />
        {/* Subtle silky crown sheen highlight */}
        <path
          d="M21 17 Q27 14 33 15.5 Q39 14 43 18"
          stroke="#303A5C"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
          opacity="0.72"
        />

        {/* Subtle Curved Tears */}
        {showTears && (
          <g className="kael-portrait-tears">
            <path
              d="M24.2 32.5 Q26.2 33.8 28.2 32.5"
              stroke="#E0F2FE"
              strokeWidth="1"
              fill="none"
            />
            <ellipse
              cx="24.4"
              cy="35.2"
              rx="0.85"
              ry="1.35"
              fill="#BAE6FD"
              opacity="0.85"
            />
            <ellipse
              cx="39.6"
              cy="35.6"
              rx="0.85"
              ry="1.35"
              fill="#BAE6FD"
              opacity="0.85"
            />
          </g>
        )}

        {/* Mouth Variations — Strict Emotional Alignment */}
        {resolved === 'RAGE_LAUGHING' ? (
          <g>
            <path
              d="M27.2 38.4 Q32 39.4 36.8 38.0 Q35.2 43.2 32 43.6 Q28.8 43.2 27.2 38.4 Z"
              fill="#2A0C16"
            />
            <path
              d="M28.0 38.6 Q32 39.4 36.0 38.4 L35.2 40.0 Q32 40.4 28.8 40.0 Z"
              fill="#F8FAFC"
            />
          </g>
        ) : resolved === 'RAGE_MOCKING' ? (
          <path
            d="M28.2 39.6 Q32.4 39.2 36.4 37.6 Q34.4 41.2 30.8 41.0 Z"
            fill="#F8FAFC"
            stroke="#2E0E17"
            strokeWidth="0.9"
          />
        ) : resolved === 'RAGE_SINISTER' ? (
          <path
            d="M28.2 39.8 Q32.8 41.2 36.4 37.6"
            stroke="#4D2423"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
        ) : resolved === 'RAGE_ANGRY' ||
          resolved === 'RAGE_PROTECTIVE' ||
          resolved === 'RAGE_NEUTRAL' ? (
          <path
            d="M28.4 40.2 Q32 38.8 35.6 40.2"
            stroke="#4D2423"
            strokeWidth="1.55"
            strokeLinecap="round"
            fill="none"
          />
        ) : resolved === 'SORROW_GRATEFUL' ||
          resolved === 'CONVERGENCE_CALM' ? (
          <path
            d="M29.0 39.2 Q32 40.8 35.0 39.2"
            stroke="#592E2B"
            strokeWidth="1.35"
            strokeLinecap="round"
            fill="none"
          />
        ) : resolved === 'SORROW_COMPASSIONATE' ||
          resolved === 'SORROW_PRAYERFUL' ? (
          <path
            d="M29.4 39.6 Q32 40.2 34.6 39.6"
            stroke="#592E2B"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
          />
        ) : wideEyes ? (
          <ellipse cx="32" cy="39.6" rx="1.65" ry="2.0" fill="#2E0E17" />
        ) : resolved === 'RAGE_REFLECTIVE' ||
          resolved === 'SORROW_DETERMINED' ||
          resolved === 'SORROW_NEUTRAL' ||
          resolved === 'CONVERGENCE_FOCUSED' ? (
          <path
            d="M28.8 39.6 L35.2 39.4"
            stroke="#592E2B"
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M29.0 40.3 Q32 38.7 35.0 40.3"
            stroke="#592E2B"
            strokeWidth="1.45"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </g>
    </svg>
  );
});

/**
 * Original Celestial Arcade Anime Portraits for Supporting Warden Haven Allies
 * (REI, NOVA, MIRA, ASH) — matching KaelAnimePortrait framing & typography unity.
 */
export const WardenAllyPortrait = React.memo(function WardenAllyPortrait({
  id,
  size = 44,
}: {
  id: 'REI' | 'NOVA' | 'MIRA' | 'ASH';
  size?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const bgId = `allyBg_${id}_${uid}`;

  const style =
    id === 'REI'
      ? {
          bgTop: '#1E2142',
          rim: '#72C6DE',
          coat: '#2F2758',
          scarf: '#72C6DE',
          hair: '#DCE4F0',
          hairShade: '#9AA8BF',
          eye: '#72C6DE',
          skin: '#EED0BE',
          brow: 'M20 24.5 L29 26.5',
          browR: 'M44 24.5 L35 26.5',
          mouth: 'M28 39.5 Q32 41 36 38.5',
        }
      : id === 'NOVA'
        ? {
            bgTop: '#153238',
            rim: '#6E9B7D',
            coat: '#1E4C52',
            scarf: '#DDBB79',
            hair: '#E5BE5E',
            hairShade: '#B68E35',
            eye: '#6E9B7D',
            skin: '#EAC3A8',
            brow: 'M20 25 Q24.5 23 29 24.5',
            browR: 'M44 25 Q39.5 23 35 24.5',
            mouth: 'M27.5 39 Q32 42.2 36.5 39',
          }
        : id === 'MIRA'
          ? {
              bgTop: '#1A2B48',
              rim: '#DDBB79',
              coat: '#253D69',
              scarf: '#DDBB79',
              hair: '#6B3424',
              hairShade: '#451F14',
              eye: '#DDBB79',
              skin: '#EBC6B0',
              brow: 'M20 25.5 Q24.5 23.8 29 25',
              browR: 'M44 25.5 Q39.5 23.8 35 25',
              mouth: 'M28.5 39.5 Q32 41.2 35.5 39.5',
            }
          : {
              bgTop: '#331B20',
              rim: '#E06464',
              coat: '#562229',
              scarf: '#45546C',
              hair: '#8D98A8',
              hairShade: '#5C6675',
              eye: '#E06464',
              skin: '#D9AE93',
              brow: 'M19 24 L29 26.8',
              browR: 'M45 24 L35 26.8',
              mouth: 'M28.5 40 L35.5 39.6',
            };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 border-2 bg-[#101624] shadow-md overflow-hidden"
      style={{
        borderColor: style.rim,
        clipPath:
          'polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 7px 100%, 0 calc(100% - 7px))',
      }}>
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={style.bgTop} />
          <stop offset="100%" stopColor="#101624" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${bgId})`} />

      <g className="kael-portrait-breath">
        <path d="M10 64 L18 45 L46 45 L54 64 Z" fill={style.coat} />
        <path d="M22 45 L42 45 L38 58 L26 58 Z" fill={style.scarf} />
        {(id === 'MIRA' || id === 'REI') && (
          <path
            d="M15 26 L13 54 L23 50 L41 50 L51 54 L49 26 Z"
            fill={style.hairShade}
          />
        )}
        <path
          d="M21.5 22 L21.5 34 Q22.5 43.5 32 46.8 Q41.5 43.5 42.5 34 L42.5 22 Z"
          fill={style.skin}
        />
        {id === 'ASH' && (
          <line
            x1="36"
            y1="32"
            x2="40.5"
            y2="37.5"
            stroke="#9B4A4A"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        )}
        <g className="kael-portrait-eyes">
          <ellipse cx="26" cy="30.5" rx="3.4" ry="2.4" fill="#F4EEE3" />
          <circle cx="26.3" cy="30.5" r="2.0" fill={style.eye} />
          <circle cx="27" cy="29.7" r="0.7" fill="#ffffff" />
          <ellipse cx="38" cy="30.5" rx="3.4" ry="2.4" fill="#F4EEE3" />
          <circle cx="37.7" cy="30.5" r="2.0" fill={style.eye} />
          <circle cx="38.4" cy="29.7" r="0.7" fill="#ffffff" />
        </g>
        <path
          d={style.brow}
          stroke="#101624"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={style.browR}
          stroke="#101624"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={
            id === 'NOVA'
              ? 'M16 32 L18 14 L26 9 L35 7 L44 12 L48 31 L43 22 L38 25 L33 17 L28 24 L21 21 Z'
              : id === 'ASH'
                ? 'M17 29 L18 13 L25 8 L34 6 L43 9 L47 16 L47 29 L42 20 L35 21 L29 19 L22 21 Z'
                : 'M15 34 L17 13 L25 7 L34 6 L43 9 L49 16 L49 34 L43 24 L37 28 L32 18 L27 27 L21 23 Z'
          }
          fill={style.hair}
        />
        {id === 'NOVA' && (
          <g>
            <rect
              x="20"
              y="16"
              width="24"
              height="5"
              rx="2"
              fill="#273449"
              stroke="#DDBB79"
              strokeWidth="1"
            />
            <circle
              cx="26"
              cy="18.5"
              r="2.6"
              fill="#72C6DE"
              stroke="#DDBB79"
              strokeWidth="1"
            />
            <circle
              cx="38"
              cy="18.5"
              r="2.6"
              fill="#72C6DE"
              stroke="#DDBB79"
              strokeWidth="1"
            />
          </g>
        )}
        <path
          d={style.mouth}
          stroke="#4A2521"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
});

import React from 'react';
import type {WeaponId} from '../types';

export type ArcadeIconName =
  | 'health'
  | 'resonance'
  | 'rage'
  | 'sorrow'
  | 'convergence'
  | 'attack'
  | 'heavy'
  | 'dodge'
  | 'rupture'
  | 'sanctuary'
  | 'frenzy'
  | 'lament'
  | 'corePulse'
  | 'soulEcho'
  | 'soulBreak'
  | 'map'
  | 'guide'
  | 'shards'
  | 'cores'
  | 'essence'
  | 'weapons'
  | 'equipment'
  | 'mission'
  | 'boss'
  | 'inventory'
  | 'archives'
  | 'settings'
  | 'fragment'
  | 'imprint'
  | 'technique'
  | 'hq'
  | 'weapon_gauntlets'
  | 'weapon_katana'
  | 'weapon_twin_blades'
  | 'weapon_scythe'
  | 'weapon_bow'
  | 'weapon_hammer'
  | 'rank_S'
  | 'rank_A'
  | 'rank_B'
  | 'rank_C'
  | 'journal'
  | 'flower'
  | 'lantern'
  | 'rain'
  | 'meal'
  | 'peace'
  | 'kindness'
  | 'lock'
  | 'warning'
  | 'play'
  | 'monitor'
  | 'trail';

export function getWeaponIconName(weapon: WeaponId): ArcadeIconName {
  switch (weapon) {
    case 'KATANA':
      return 'weapon_katana';
    case 'TWIN_BLADES':
      return 'weapon_twin_blades';
    case 'SCYTHE':
      return 'weapon_scythe';
    case 'SPIRIT_BOW':
      return 'weapon_bow';
    case 'GRAVITY_HAMMER':
      return 'weapon_hammer';
    default:
      return 'weapon_gauntlets';
  }
}

/**
 * Cohesive Pixel-Inspired SVG Icon & Equipment Illustration Library for FRACTURED.
 * Uses a crisp 16x16 stepped pixel grid (shapeRendering="crispEdges") for retro-arcade clarity
 * while keeping descriptions and dialogue in clean modern typography.
 */
export function ArcadeIcon({
  name,
  size = 20,
  className = '',
}: {
  name: ArcadeIconName;
  size?: number;
  className?: string;
}) {
  const px = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    shapeRendering: 'crispEdges' as const,
    className: `shrink-0 ${className}`,
  };

  switch (name) {
    case 'health':
      return (
        <svg {...px}>
          <path
            d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-2v2H9v2H7v-2H5v-2H3V8H2V4h1V3z"
            fill="currentColor"
          />
          <rect x="4" y="5" width="2" height="2" fill="#F5EAD8" opacity="0.7" />
        </svg>
      );

    case 'resonance':
      return (
        <svg {...px}>
          <polygon points="8,1 14,8 8,15 2,8" fill="currentColor" />
          <rect x="6" y="6" width="4" height="4" fill="#10131C" />
          <rect x="7" y="7" width="2" height="2" fill="#F5EAD8" />
        </svg>
      );

    case 'rage':
      return (
        <svg {...px}>
          <path
            d="M7 1h2v3h2l2-2v4l2 2-3 3v3H9v-2H7v2H4v-3L1 8l2-2V2l2 2h2V1z"
            fill="currentColor"
          />
          <rect x="6" y="7" width="4" height="3" fill="#F5EAD8" opacity="0.85" />
        </svg>
      );

    case 'sorrow':
      return (
        <svg {...px}>
          <path
            d="M7 1h2v2h1v2h2v3h1v3h-1v2h-2v1H6v-1H4v-2H3V8h1V5h2V3h1V1z"
            fill="currentColor"
          />
          <rect x="5" y="8" width="2" height="3" fill="#F5EAD8" opacity="0.75" />
        </svg>
      );

    case 'convergence':
      return (
        <svg {...px}>
          <polygon points="8,1 15,8 8,15 1,8" fill="#DDBB79" />
          <polygon points="8,2 8,14 2,8" fill="#E06464" />
          <polygon points="8,2 14,8 8,14" fill="#72C6DE" />
          <rect x="7" y="5" width="2" height="6" fill="#F4EEE3" />
          <rect x="5" y="7" width="6" height="2" fill="#F4EEE3" />
        </svg>
      );

    case 'attack':
      return (
        <svg {...px}>
          <rect x="12" y="1" width="3" height="3" fill="currentColor" />
          <rect x="10" y="3" width="3" height="3" fill="currentColor" />
          <rect x="8" y="5" width="3" height="3" fill="currentColor" />
          <rect x="6" y="7" width="3" height="3" fill="currentColor" />
          <rect x="3" y="8" width="5" height="2" fill="#F5EAD8" />
          <rect x="6" y="10" width="2" height="3" fill="#F5EAD8" />
          <rect x="2" y="12" width="3" height="3" fill="#F2BC60" />
        </svg>
      );

    case 'heavy':
      return (
        <svg {...px}>
          <rect x="7" y="1" width="2" height="8" fill="currentColor" />
          <rect x="4" y="6" width="8" height="2" fill="currentColor" />
          <rect x="5" y="8" width="6" height="2" fill="#F5EAD8" />
          <rect x="2" y="12" width="12" height="2" fill="currentColor" />
          <rect x="4" y="14" width="8" height="1" fill="#F2BC60" />
        </svg>
      );

    case 'dodge':
      return (
        <svg {...px}>
          <rect x="2" y="7" width="8" height="2" fill="currentColor" />
          <rect x="7" y="4" width="2" height="2" fill="currentColor" />
          <rect x="9" y="6" width="2" height="4" fill="currentColor" />
          <rect x="7" y="10" width="2" height="2" fill="currentColor" />
          <rect x="13" y="3" width="2" height="10" fill="#F5EAD8" />
          <rect x="1" y="5" width="4" height="1" fill="currentColor" opacity="0.6" />
          <rect x="1" y="10" width="4" height="1" fill="currentColor" opacity="0.6" />
        </svg>
      );

    case 'rupture':
      return (
        <svg {...px}>
          <rect x="7" y="1" width="2" height="6" fill="currentColor" />
          <rect x="5" y="5" width="6" height="3" fill="#F5EAD8" />
          <rect x="1" y="10" width="4" height="2" fill="currentColor" />
          <rect x="11" y="10" width="4" height="2" fill="currentColor" />
          <rect x="5" y="11" width="6" height="2" fill="#F2BC60" />
          <rect x="3" y="13" width="10" height="2" fill="currentColor" />
        </svg>
      );

    case 'sanctuary':
      return (
        <svg {...px}>
          <path
            d="M8 1L14 3v5c0 4-2.5 6.5-6 7.5C4.5 14.5 2 12 2 8V3l6-2z"
            fill="currentColor"
          />
          <rect x="5" y="5" width="6" height="6" fill="#10131C" />
          <rect x="7" y="6" width="2" height="4" fill="#F5EAD8" />
          <rect x="6" y="7" width="4" height="2" fill="#F5EAD8" />
        </svg>
      );

    case 'frenzy':
      return (
        <svg {...px}>
          <path
            d="M9 1h3L8 7h5l-7 8 2-6H3l6-8z"
            fill="currentColor"
          />
          <rect x="7" y="6" width="3" height="2" fill="#F5EAD8" />
        </svg>
      );

    case 'lament':
      return (
        <svg {...px}>
          <rect x="6" y="6" width="4" height="4" fill="#F4EEE3" />
          <rect x="7" y="1" width="2" height="3" fill="currentColor" />
          <rect x="7" y="12" width="2" height="3" fill="currentColor" />
          <rect x="1" y="7" width="3" height="2" fill="currentColor" />
          <rect x="12" y="7" width="3" height="2" fill="currentColor" />
          <rect x="3" y="3" width="2" height="2" fill="currentColor" />
          <rect x="11" y="3" width="2" height="2" fill="currentColor" />
          <rect x="3" y="11" width="2" height="2" fill="currentColor" />
          <rect x="11" y="11" width="2" height="2" fill="currentColor" />
        </svg>
      );

    case 'corePulse':
      return (
        <svg {...px}>
          <polygon points="8,1 14,4 14,12 8,15 2,12 2,4" fill="currentColor" opacity="0.35" />
          <polygon points="8,3 12,8 8,13 4,8" fill="currentColor" />
          <rect x="7" y="7" width="2" height="2" fill="#F4EEE3" />
        </svg>
      );

    case 'soulEcho':
      return (
        <svg {...px}>
          <rect x="2" y="5" width="5" height="9" fill="#E06464" />
          <rect x="3" y="3" width="3" height="2" fill="#F4EEE3" />
          <rect x="9" y="3" width="5" height="9" fill="#72C6DE" opacity="0.9" />
          <rect x="10" y="1" width="3" height="2" fill="#F4EEE3" opacity="0.9" />
          <rect x="6" y="7" width="4" height="2" fill="#DDBB79" />
        </svg>
      );

    case 'map':
      return (
        <svg {...px}>
          <rect x="2" y="2" width="12" height="12" fill="#1A2435" />
          <rect x="2" y="2" width="12" height="1" fill="currentColor" />
          <rect x="2" y="13" width="12" height="1" fill="currentColor" />
          <rect x="2" y="2" width="1" height="12" fill="currentColor" />
          <rect x="13" y="2" width="1" height="12" fill="currentColor" />
          <rect x="3" y="8" width="10" height="2" fill="#72C6DE" opacity="0.7" />
          <rect x="7" y="3" width="2" height="10" fill="#A7B2C4" opacity="0.65" />
          <rect x="7" y="5" width="2" height="2" fill="#DDBB79" />
        </svg>
      );

    case 'guide':
      return (
        <svg {...px}>
          <rect x="3" y="2" width="10" height="12" fill="#1A2435" />
          <rect x="3" y="2" width="10" height="1" fill="currentColor" />
          <rect x="3" y="13" width="10" height="1" fill="currentColor" />
          <rect x="3" y="2" width="1" height="12" fill="currentColor" />
          <rect x="12" y="2" width="1" height="12" fill="currentColor" />
          <rect x="6" y="4" width="4" height="2" fill="#DDBB79" />
          <rect x="8" y="6" width="2" height="2" fill="#DDBB79" />
          <rect x="7" y="8" width="2" height="1" fill="#DDBB79" />
          <rect x="7" y="10" width="2" height="2" fill="#F4EEE3" />
        </svg>
      );

    case 'soulBreak':
      return (
        <svg {...px}>
          <rect x="2" y="2" width="3" height="3" fill="#F04455" />
          <rect x="11" y="2" width="3" height="3" fill="#48C9E8" />
          <rect x="5" y="5" width="6" height="6" fill="#F2BC60" />
          <rect x="7" y="7" width="2" height="2" fill="#10131C" />
          <rect x="2" y="11" width="3" height="3" fill="#48C9E8" />
          <rect x="11" y="11" width="3" height="3" fill="#F04455" />
        </svg>
      );

    case 'shards':
      return (
        <svg {...px}>
          <polygon points="8,1 13,6 8,15 3,6" fill="#DDBB79" />
          <polygon points="8,2 11,6 8,13 5,6" fill="#F4EEE3" />
          <polygon points="8,1 13,6 8,7" fill="#F4EEE3" opacity="0.65" />
          <polygon points="8,7 13,6 8,15" fill="#B68B46" opacity="0.7" />
        </svg>
      );

    case 'cores':
      return (
        <svg {...px}>
          <polygon points="8,1 14,4 14,12 8,15 2,12 2,4" fill="#397D8B" />
          <rect x="5" y="5" width="6" height="6" fill="#67C8D5" />
          <rect x="7" y="7" width="2" height="2" fill="#F6F1E8" />
        </svg>
      );

    case 'essence':
      return (
        <svg {...px}>
          <path d="M8 1l3 4v4l-1 4H6L5 9V5l3-4z" fill="#C74C4C" />
          <rect x="7" y="6" width="2" height="5" fill="#FFE0A8" />
          <rect x="6" y="8" width="4" height="1" fill="#FFE0A8" />
        </svg>
      );

    case 'weapon_gauntlets':
      return (
        <svg {...px}>
          <rect x="3" y="4" width="10" height="7" fill="#323B52" />
          <rect x="4" y="2" width="8" height="3" fill="#64748b" />
          <rect x="5" y="6" width="6" height="4" fill="#F04455" />
          <rect x="6" y="7" width="4" height="2" fill="#F5EAD8" />
          <rect x="4" y="11" width="8" height="3" fill="#1e293b" />
          <rect x="5" y="12" width="6" height="1" fill="#F2BC60" />
        </svg>
      );

    case 'weapon_katana':
      return (
        <svg {...px}>
          <rect x="12" y="1" width="2" height="2" fill="#F5EAD8" />
          <rect x="10" y="3" width="2" height="2" fill="#48C9E8" />
          <rect x="8" y="5" width="2" height="2" fill="#48C9E8" />
          <rect x="6" y="7" width="2" height="2" fill="#48C9E8" />
          <rect x="4" y="9" width="3" height="2" fill="#F2BC60" />
          <rect x="2" y="11" width="3" height="3" fill="#1e293b" />
          <rect x="1" y="13" width="2" height="2" fill="#F04455" />
        </svg>
      );

    case 'weapon_twin_blades':
      return (
        <svg {...px}>
          <rect x="2" y="2" width="2" height="7" fill="#F04455" />
          <rect x="1" y="9" width="4" height="2" fill="#F2BC60" />
          <rect x="2" y="11" width="2" height="3" fill="#323B52" />
          <rect x="12" y="2" width="2" height="7" fill="#48C9E8" />
          <rect x="11" y="9" width="4" height="2" fill="#F2BC60" />
          <rect x="12" y="11" width="2" height="3" fill="#323B52" />
          <rect x="6" y="5" width="4" height="2" fill="#F5EAD8" />
        </svg>
      );

    case 'weapon_scythe':
      return (
        <svg {...px}>
          <rect x="3" y="2" width="10" height="2" fill="#c084fc" />
          <rect x="2" y="4" width="4" height="2" fill="#F5EAD8" />
          <rect x="1" y="6" width="3" height="2" fill="#c084fc" />
          <rect x="9" y="4" width="2" height="11" fill="#475569" />
          <rect x="8" y="4" width="4" height="2" fill="#F2BC60" />
        </svg>
      );

    case 'weapon_bow':
      return (
        <svg {...px}>
          <rect x="5" y="1" width="3" height="2" fill="#F2BC60" />
          <rect x="3" y="3" width="2" height="3" fill="#48C9E8" />
          <rect x="2" y="6" width="2" height="4" fill="#F2BC60" />
          <rect x="3" y="10" width="2" height="3" fill="#48C9E8" />
          <rect x="5" y="13" width="3" height="2" fill="#F2BC60" />
          <rect x="7" y="2" width="1" height="12" fill="#E3EFE9" opacity="0.85" />
          <rect x="4" y="7" width="9" height="2" fill="#9BD8DD" />
          <rect x="12" y="6" width="2" height="4" fill="#F5EAD8" />
          <rect x="14" y="7" width="1" height="2" fill="#F2BC60" />
        </svg>
      );

    case 'weapon_hammer':
      return (
        <svg {...px}>
          <rect x="2" y="2" width="12" height="6" fill="#323B52" />
          <rect x="2" y="2" width="2" height="6" fill="#F2BC60" />
          <rect x="12" y="2" width="2" height="6" fill="#F2BC60" />
          <rect x="6" y="3" width="4" height="4" fill="#c084fc" />
          <rect x="7" y="4" width="2" height="2" fill="#FFF0D5" />
          <rect x="7" y="8" width="2" height="7" fill="#64748b" />
          <rect x="6" y="13" width="4" height="2" fill="#F2BC60" />
        </svg>
      );

    case 'fragment':
      return (
        <svg {...px}>
          <polygon points="8,1 14,6 11,14 5,14 2,6" fill="#F2BC60" />
          <polygon points="8,3 11,6 9,12 7,12 5,6" fill="#F5EAD8" />
        </svg>
      );

    case 'imprint':
      return (
        <svg {...px}>
          <rect x="2" y="2" width="12" height="12" fill="#3b1d59" />
          <rect x="4" y="4" width="8" height="8" fill="#c084fc" />
          <rect x="6" y="6" width="4" height="4" fill="#F5EAD8" />
        </svg>
      );

    case 'technique':
      return (
        <svg {...px}>
          <rect x="3" y="2" width="10" height="12" fill="#202636" />
          <rect x="5" y="4" width="6" height="2" fill="#48C9E8" />
          <rect x="5" y="7" width="6" height="2" fill="#F2BC60" />
          <rect x="5" y="10" width="4" height="2" fill="#69C99A" />
        </svg>
      );

    case 'hq':
      return (
        <svg {...px}>
          <polygon points="8,1 15,6 1,6" fill="#E06464" />
          <rect x="3" y="6" width="10" height="8" fill="#273449" />
          <rect x="6" y="9" width="4" height="5" fill="#DDBB79" />
        </svg>
      );

    case 'rank_S':
      return (
        <svg {...px}>
          <polygon points="8,1 15,8 8,15 1,8" fill="#F2BC60" />
          <path d="M6 4h5v2H7v1h3v2h1v3H5v-2h4V9H6V7H5V4h1z" fill="#10131C" />
        </svg>
      );

    case 'rank_A':
      return (
        <svg {...px}>
          <polygon points="8,1 15,8 8,15 1,8" fill="#F04455" />
          <path d="M6 4h4v1h1v7H9V9H7v3H5V5h1V4zm1 2v2h2V6H7z" fill="#F5EAD8" />
        </svg>
      );

    case 'rank_B':
      return (
        <svg {...px}>
          <polygon points="8,1 15,8 8,15 1,8" fill="#48C9E8" />
          <path d="M5 4h5v3H9v1h1v4H5V4zm2 2v1h2V6H7zm0 3v1h2V9H7z" fill="#10131C" />
        </svg>
      );

    case 'rank_C':
      return (
        <svg {...px}>
          <polygon points="8,1 15,8 8,15 1,8" fill="#64748b" />
          <path d="M6 4h5v2H7v4h4v2H6v-1H5V5h1V4z" fill="#F5EAD8" />
        </svg>
      );

    case 'weapons':
      return (
        <svg {...px}>
          <rect x="11" y="2" width="3" height="3" fill="currentColor" />
          <rect x="9" y="4" width="3" height="3" fill="currentColor" />
          <rect x="7" y="6" width="3" height="3" fill="currentColor" />
          <rect x="4" y="8" width="4" height="2" fill="#F2BC60" />
          <rect x="2" y="11" width="3" height="3" fill="currentColor" />
        </svg>
      );

    case 'equipment':
    case 'inventory':
      return (
        <svg {...px}>
          <rect x="2" y="2" width="5" height="5" fill="currentColor" />
          <rect x="9" y="2" width="5" height="5" fill="currentColor" opacity="0.8" />
          <rect x="2" y="9" width="5" height="5" fill="currentColor" opacity="0.8" />
          <rect x="9" y="9" width="5" height="5" fill="#F2BC60" />
        </svg>
      );

    case 'mission':
      return (
        <svg {...px}>
          <rect x="7" y="1" width="2" height="14" fill="currentColor" />
          <rect x="1" y="7" width="14" height="2" fill="currentColor" />
          <rect x="4" y="4" width="8" height="8" fill="#10131C" />
          <rect x="6" y="6" width="4" height="4" fill="#F2BC60" />
        </svg>
      );

    case 'boss':
      return (
        <svg {...px}>
          <path d="M2 5l3 3 3-5 3 5 3-3v8H2V5z" fill="currentColor" />
          <rect x="5" y="9" width="2" height="2" fill="#F5EAD8" />
          <rect x="9" y="9" width="2" height="2" fill="#F5EAD8" />
        </svg>
      );

    case 'archives':
      return (
        <svg {...px}>
          <rect x="3" y="2" width="10" height="12" fill="currentColor" />
          <rect x="5" y="4" width="6" height="2" fill="#10131C" />
          <rect x="5" y="7" width="6" height="1" fill="#10131C" />
          <rect x="5" y="9" width="4" height="1" fill="#10131C" />
        </svg>
      );

    case 'settings':
      return (
        <svg {...px}>
          <rect x="6" y="1" width="4" height="2" fill="currentColor" />
          <rect x="6" y="13" width="4" height="2" fill="currentColor" />
          <rect x="1" y="6" width="2" height="4" fill="currentColor" />
          <rect x="13" y="6" width="2" height="4" fill="currentColor" />
          <rect x="3" y="3" width="10" height="10" fill="currentColor" />
          <rect x="6" y="6" width="4" height="4" fill="#10131C" />
        </svg>
      );

    case 'journal':
      return (
        <svg {...px}>
          <rect x="2" y="2" width="11" height="12" fill="#E6C98F" />
          <rect x="4" y="3" width="8" height="10" fill="#FFF0D5" />
          <rect x="5" y="5" width="6" height="1" fill="#35483D" />
          <rect x="5" y="7" width="6" height="1" fill="#35483D" />
          <rect x="5" y="9" width="4" height="1" fill="#718B65" />
          <rect x="12" y="1" width="2" height="6" fill="#EB6755" />
        </svg>
      );

    case 'flower':
      return (
        <svg {...px}>
          <rect x="7" y="7" width="2" height="6" fill="#718B65" />
          <rect x="5" y="10" width="2" height="2" fill="#B6B98A" />
          <rect x="9" y="9" width="2" height="2" fill="#B6B98A" />
          <rect x="6" y="2" width="4" height="2" fill="#FFF0D5" />
          <rect x="4" y="4" width="2" height="3" fill="#E6C98F" />
          <rect x="10" y="4" width="2" height="3" fill="#E6C98F" />
          <rect x="6" y="6" width="4" height="2" fill="#FFF0D5" />
          <rect x="7" y="4" width="2" height="2" fill="#EB6755" />
          <rect x="3" y="13" width="10" height="2" fill="#63506C" />
        </svg>
      );

    case 'lantern':
      return (
        <svg {...px}>
          <rect x="7" y="1" width="2" height="2" fill="#A0A7B7" />
          <rect x="5" y="3" width="6" height="2" fill="#201B26" />
          <rect x="4" y="5" width="8" height="6" fill="#EB6755" />
          <rect x="6" y="6" width="4" height="4" fill="#F5C18B" />
          <rect x="5" y="11" width="6" height="2" fill="#201B26" />
          <rect x="7" y="13" width="2" height="2" fill="#F4D490" />
        </svg>
      );

    case 'rain':
      return (
        <svg {...px}>
          <rect x="4" y="3" width="8" height="3" fill="#A9CAD0" />
          <rect x="3" y="4" width="10" height="2" fill="#E1E9DB" />
          <rect x="4" y="8" width="1" height="3" fill="#6795A9" />
          <rect x="7" y="9" width="1" height="3" fill="#A9CAD0" />
          <rect x="10" y="8" width="1" height="3" fill="#6795A9" />
          <rect x="5" y="12" width="1" height="2" fill="#A9CAD0" />
          <rect x="9" y="12" width="1" height="2" fill="#6795A9" />
        </svg>
      );

    case 'meal':
      return (
        <svg {...px}>
          <rect x="4" y="7" width="7" height="6" fill="#F5EAD8" />
          <rect x="11" y="8" width="2" height="3" fill="#D5B6A6" />
          <rect x="5" y="8" width="5" height="2" fill="#47252D" />
          <rect x="5" y="3" width="1" height="3" fill="#A9CAD0" />
          <rect x="8" y="2" width="1" height="3" fill="#A9CAD0" />
          <rect x="3" y="13" width="9" height="1" fill="#A48A9B" />
        </svg>
      );

    case 'peace':
      return (
        <svg {...px}>
          <rect x="2" y="10" width="12" height="4" fill="#315264" />
          <rect x="5" y="4" width="6" height="6" fill="#F4D490" />
          <rect x="7" y="2" width="2" height="2" fill="#FFF0D5" />
          <rect x="3" y="11" width="10" height="1" fill="#8DC7CD" />
        </svg>
      );

    case 'kindness':
      return (
        <svg {...px}>
          <polygon points="8,2 12,6 8,10 4,6" fill="#F1C66D" />
          <rect x="7" y="5" width="2" height="2" fill="#FFF0CE" />
          <rect x="3" y="11" width="10" height="3" fill="#D5B89B" />
          <rect x="5" y="12" width="6" height="1" fill="#C74C4C" />
        </svg>
      );

    case 'lock':
      return (
        <svg {...px}>
          <rect x="5" y="2" width="6" height="2" fill="currentColor" />
          <rect x="4" y="4" width="2" height="3" fill="currentColor" />
          <rect x="10" y="4" width="2" height="3" fill="currentColor" />
          <rect x="3" y="7" width="10" height="7" fill="currentColor" />
          <rect x="7" y="9" width="2" height="3" fill="#141B2D" />
        </svg>
      );

    case 'warning':
      return (
        <svg {...px}>
          <polygon points="8,1 15,14 1,14" fill="#F07859" />
          <rect x="7" y="5" width="2" height="5" fill="#141B2D" />
          <rect x="7" y="11" width="2" height="2" fill="#141B2D" />
        </svg>
      );

    case 'play':
      return (
        <svg {...px}>
          <polygon points="4,2 14,8 4,14" fill="currentColor" />
        </svg>
      );

    case 'monitor':
      return (
        <svg {...px}>
          <rect x="1" y="2" width="14" height="10" fill="currentColor" />
          <rect x="2.5" y="3.5" width="11" height="7" fill="#10131C" />
          <rect x="4" y="5" width="4" height="2" fill="#62CADF" />
          <rect x="9" y="5" width="3" height="4" fill="#F0C574" opacity="0.85" />
          <rect x="6" y="12" width="4" height="2" fill="currentColor" />
          <rect x="4" y="14" width="8" height="1" fill="currentColor" />
        </svg>
      );

    case 'trail':
      return (
        <svg {...px}>
          <polygon points="8,1 13,6 8,11 3,6" fill="#F0C574" />
          <polygon points="8,3 10.5,6 8,8.5 5.5,6" fill="#FFE7B0" />
          <polygon points="8,10 11,13 8,15 5,13" fill="#F0C574" opacity="0.72" />
        </svg>
      );
  }
}

/**
 * Bespoke Celestial Modern Weapon Showcase Artwork (48x48 vector art)
 * for Equipment Workshop & Loadout inspection panels, with optional locked silhouette rendering.
 */
export function WeaponShowcaseArt({
  weapon,
  size = 56,
  locked = false,
  form = 'RAGE',
  masteryRank = 1,
}: {
  weapon: WeaponId;
  size?: number;
  locked?: boolean;
  form?: 'RAGE' | 'SORROW' | 'CONVERGENCE';
  masteryRank?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    className: 'shrink-0',
    style: locked
      ? {
          filter: 'grayscale(0.85) brightness(0.45) contrast(1.15)',
          opacity: 0.72,
        }
      : undefined,
  };

  switch (weapon) {
    case 'GAUNTLETS':
      return (
        <svg {...common}>
          <defs>
            <linearGradient id="gGlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F27B52" />
              <stop offset="100%" stopColor="#C64C45" />
            </linearGradient>
          </defs>
          <rect x="9" y="12" width="30" height="20" rx="3" fill="#253248" stroke="#64748b" strokeWidth="1.5" />
          <path d="M12 12 L16 6 L22 6 L24 12 M24 12 L26 6 L32 6 L36 12" fill="#475569" stroke="#cbd5e1" strokeWidth="1.2" />
          <polygon points="24,15 32,22 24,29 16,22" fill="url(#gGlow)" />
          <polygon points="24,18 28,22 24,26 20,22" fill="#FFD29D" />
          <rect x="12" y="32" width="24" height="9" rx="2" fill="#171E2E" stroke="#F3CE80" strokeWidth="1.5" />
          <line x1="15" y1="36.5" x2="33" y2="36.5" stroke="#F3CE80" strokeWidth="1.5" />
        </svg>
      );

    case 'KATANA':
      if (form === 'SORROW') {
        return (
          <svg {...common}>
            {/* Subtle Midnight-Blue Matching Sheath Behind Blade */}
            <path
              d="M36 15 C30 22, 24 28, 17 35 L19 37 C26 30, 32 24, 38 17 Z"
              fill="#1B2F4A"
              stroke="#62CADF"
              strokeWidth="0.7"
              opacity="0.85"
            />
            {/* Silent Mercy Curved Silver & Midnight-Blue Katana */}
            <path
              d="M41 5 C33 11, 25 19, 17 29 L20 31.5 C28 22, 36 14, 43 6 Z"
              fill="#DCE7F5"
              stroke="#1B2F4A"
              strokeWidth="0.9"
            />
            {/* Flowing Cyan Engraving */}
            <path
              d="M39 7.5 C32 13.5, 25.5 20.5, 19 28.5"
              fill="none"
              stroke={masteryRank >= 2 ? '#A2E4EC' : '#62CADF'}
              strokeWidth={masteryRank >= 2 ? '1.8' : '1.2'}
              strokeLinecap="round"
            />
            {/* Celestial Circular Tsuba */}
            <circle cx="17.5" cy="31" r="4.3" fill="#1B2F4A" stroke="#F0C574" strokeWidth="1.2" />
            <circle cx="17.5" cy="31" r="2.2" fill="#62CADF" />
            {/* Ivory & Midnight-Blue Wrapped Hilt */}
            <line x1="15" y1="33.5" x2="7.5" y2="41" stroke="#1B2F4A" strokeWidth="4.2" strokeLinecap="round" />
            <line x1="14.5" y1="34" x2="8.5" y2="40" stroke="#F7F0E4" strokeWidth="2.1" strokeDasharray="1.8 1.8" />
            <polygon points="7,41.5 9,39.5 10,41.5 8,43.5" fill="#A2E4EC" />
            {masteryRank >= 3 && (
              <circle cx="33" cy="11" r="1.4" fill="#A2E4EC" />
            )}
            {masteryRank >= 5 && (
              <circle cx="17.5" cy="31" r="6.2" fill="none" stroke="#A2E4EC" strokeWidth="0.9" strokeDasharray="2 2" />
            )}
          </svg>
        );
      }
      if (form === 'CONVERGENCE') {
        return (
          <svg {...common}>
            {/* Harmony — The Unbroken Soul */}
            <polygon
              points="43,4 33,10 17,27 21,31 38,15"
              fill="#1F2433"
              stroke="#F0C574"
              strokeWidth="0.9"
            />
            <polygon
              points="41,6 34,11 19,27 21,29 36,14"
              fill="#DCE7F5"
              opacity="0.92"
            />
            {/* Twin Crimson & Cyan Veins */}
            <line x1="38" y1="7.5" x2="20" y2="25.5" stroke="#ED535F" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="40.5" y1="10" x2="22.5" y2="28" stroke="#62CADF" strokeWidth="1.4" strokeLinecap="round" />
            {/* Antique-Gold Crossguard & Core */}
            <path d="M12 27 L18 30 L21 36 L17 31.5 Z" fill="#F0C574" />
            <polygon points="18,26 22,30 18,34 14,30" fill="#FFE7B0" stroke="#F0C574" strokeWidth="0.9" />
            <line x1="15.5" y1="32.5" x2="7.5" y2="40.5" stroke="#27233F" strokeWidth="4.4" strokeLinecap="round" />
            <polygon points="6.5,41.5 8.5,39.5 10.5,41.5 8.5,43.5" fill="#F0C574" />
          </svg>
        );
      }
      // CRIMSON WRATH (Rage Form — Broad Obsidian Supernatural Greatsword)
      return (
        <svg {...common}>
          {/* Broad Angular Obsidian Blade */}
          <polygon
            points="43,4 31,10 28,15 24,18 16,27 21,32 30,24 33,20 38,17"
            fill="#1A1D29"
            stroke="#4A5772"
            strokeWidth="0.9"
          />
          {/* Glowing Crimson Fracture Veins */}
          <path
            d="M39.5 7.5 L32 14.5 L30 18 L24 23 L20.5 27.5"
            fill="none"
            stroke={masteryRank >= 2 ? '#FF8186' : '#ED535F'}
            strokeWidth={masteryRank >= 2 ? '2.1' : '1.5'}
            strokeLinecap="round"
          />
          {/* Antique-Gold Winged Crossguard */}
          <polygon
            points="11,26 17,29 22,37 19,32 15,28"
            fill="#F0C574"
            stroke="#FFE7B0"
            strokeWidth="0.7"
          />
          {/* Crimson Supernatural Core */}
          <polygon points="18.5,26.5 22,30 18.5,33.5 15,30" fill="#ED535F" stroke="#FFE7B0" strokeWidth="0.8" />
          {/* Dark Wrapped Grip & Gold Pommel Spike */}
          <line x1="15.5" y1="32.5" x2="7" y2="41" stroke="#111827" strokeWidth="4.6" strokeLinecap="round" />
          <line x1="14" y1="34" x2="9" y2="39" stroke="#F0C574" strokeWidth="1.4" strokeDasharray="2 2" />
          <polygon points="5,43 8.5,41.5 6.5,39.5" fill="#F0C574" />
          {masteryRank >= 3 && (
            <polygon points="28,11 30,9 32,11 30,13" fill="#FF8186" />
          )}
          {masteryRank >= 5 && (
            <circle cx="18.5" cy="30" r="6.5" fill="none" stroke="#FFE7B0" strokeWidth="0.9" strokeDasharray="2 2" />
          )}
        </svg>
      );

    case 'TWIN_BLADES':
      return (
        <svg {...common}>
          {/* Crimson Left Dagger */}
          <path d="M10 8 L17 11 L23 30 L18 32 Z" fill="#F27B52" stroke="#FFD29D" strokeWidth="1" />
          <rect x="15" y="29" width="10" height="3" rx="1" transform="rotate(-20 20 30)" fill="#F3CE80" />
          <line x1="21" y1="32" x2="24" y2="40" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
          {/* Azure Right Dagger */}
          <path d="M38 8 L31 11 L25 30 L30 32 Z" fill="#6599B1" stroke="#E3EFE9" strokeWidth="1" />
          <rect x="23" y="29" width="10" height="3" rx="1" transform="rotate(20 28 30)" fill="#F3CE80" />
          <line x1="27" y1="32" x2="24" y2="40" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="24,16 28,22 24,26 20,22" fill="#F3CE80" opacity="0.9" />
        </svg>
      );

    case 'SCYTHE':
      return (
        <svg {...common}>
          <line x1="30" y1="10" x2="21" y2="43" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 10 C20 6, 9 11, 6 24 C12 18, 19 16, 29 17 Z" fill="#9333ea" stroke="#e9d5ff" strokeWidth="1.2" />
          <path d="M31 12 C21 9, 12 13, 8 22 C13 16, 20 14, 28 15 Z" fill="#F5EDE0" opacity="0.7" />
          <circle cx="29.5" cy="12.5" r="3.4" fill="#F3CE80" stroke="#1e293b" strokeWidth="1" />
          <polygon points="21,41 18,45 24,44" fill="#F3CE80" />
        </svg>
      );

    case 'SPIRIT_BOW':
      return (
        <svg {...common}>
          {/* Bowstring */}
          <polyline points="19,7 13,24 19,41" fill="none" stroke="#E3EFE9" strokeWidth="1.4" opacity="0.9" />
          {/* Sculpted Recurve Limbs */}
          <path
            d="M20 6 C11 10, 9 18, 10 24 C9 30, 11 38, 20 42"
            fill="none"
            stroke="#F3CE80"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <path
            d="M19 8 C12.5 12, 11 18, 12 24 C11 30, 12.5 36, 19 40"
            fill="none"
            stroke="#6599B1"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Riser Gem */}
          <polygon points="10,20 13.5,24 10,28 6.5,24" fill="#F27B52" stroke="#F3CE80" strokeWidth="1" />
          {/* Luminous Nocked Spirit Arrow */}
          <line x1="13" y1="24" x2="39" y2="24" stroke="#9BD8DD" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="43,24 35,19.5 37,24 35,28.5" fill="#F5EDE0" stroke="#F3CE80" strokeWidth="0.8" />
          <polyline points="16,21 12,24 16,27" fill="none" stroke="#F27B52" strokeWidth="1.6" />
        </svg>
      );

    case 'GRAVITY_HAMMER':
      return (
        <svg {...common}>
          {/* Haft & Pommel */}
          <line x1="24" y1="18" x2="24" y2="43" stroke="#475569" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="24" cy="43" r="3" fill="#F3CE80" />
          {/* Sculpted Celestial Hammer Head */}
          <polygon
            points="7,10 13,7 35,7 41,10 41,21 35,24 13,24 7,21"
            fill="#253248"
            stroke="#F3CE80"
            strokeWidth="1.6"
          />
          {/* Strike Face Caps */}
          <rect x="6" y="10" width="4" height="11" rx="1" fill="#F3CE80" />
          <rect x="38" y="10" width="4" height="11" rx="1" fill="#F3CE80" />
          {/* Gravity Core Ring & Crystal */}
          <circle cx="24" cy="15.5" r="5.5" fill="none" stroke="#9BD8DD" strokeWidth="1.3" />
          <polygon points="24,11 28,15.5 24,20 20,15.5" fill="#c084fc" stroke="#FFF0D5" strokeWidth="0.9" />
        </svg>
      );
  }
}

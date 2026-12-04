import React from 'react';
import type {EnemyKind} from '../types';

/**
 * Original stylized SVG portraits accurately matching all 9 sculpted 3D Echoes & The Shattered Seraph.
 * Used across Expedition regional previews, Titan Raid dossiers, and Mission Results cards.
 */
export function CreaturePortrait({
  kind,
  size = 44,
}: {
  kind: EnemyKind;
  size?: number;
}) {
  if (kind === 'MOURNING_KING') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        shapeRendering="crispEdges"
        className="shrink-0">
        <rect width="48" height="48" fill="#1D1B32" />
        <circle cx="24" cy="22" r="17" fill="none" stroke="#E6C98B" strokeWidth="1.8" opacity="0.7" />
        <polygon points="24,24 3,12 10,24" fill="#E6C98B" opacity="0.82" />
        <polygon points="24,24 45,12 38,24" fill="#E6C98B" opacity="0.82" />
        <polygon points="24,28 4,30 12,36" fill="#8274A7" />
        <polygon points="24,28 44,30 36,36" fill="#8274A7" />
        <polygon points="15,15 13,6 20,12 24,4 28,12 35,6 33,15" fill="#E6C98B" />
        <polygon points="16,15 32,15 30,33 24,38 18,33" fill="#EFECE6" />
        <line x1="24" y1="15" x2="24" y2="38" stroke="#E6C98B" strokeWidth="1.6" />
        <rect x="18" y="22" width="4" height="3" fill="#83CBD3" />
        <rect x="26" y="22" width="4" height="3" fill="#F27B52" />
        <rect x="19" y="27" width="2" height="6" fill="#83CBD3" opacity="0.75" />
        <rect x="27" y="27" width="2" height="6" fill="#C64C45" opacity="0.75" />
      </svg>
    );
  }

  if (kind === 'HOLLOW') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#1F1A33" />
        <polygon points="8,48 14,32 34,32 40,48" fill="#2E234A" />
        <rect x="14" y="34" width="20" height="4" fill="#B97078" />
        <polygon points="16,14 13,5 20,12" fill="#EFECE6" />
        <polygon points="32,14 35,5 28,12" fill="#EFECE6" />
        <polygon points="15,12 33,12 31,30 24,35 17,30" fill="#F2EFEA" />
        <line x1="27" y1="13" x2="25" y2="28" stroke="#C64C45" strokeWidth="1.5" />
        <rect x="17" y="20" width="5" height="2.5" fill="#F27B52" />
        <rect x="26" y="20" width="5" height="2.5" fill="#F27B52" />
      </svg>
    );
  }

  if (kind === 'SHARDHOUND') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#2A141E" />
        <polygon points="12,18 9,5 19,14" fill="#D95B6E" />
        <polygon points="36,18 39,5 29,14" fill="#D95B6E" />
        <polygon points="12,16 36,16 33,31 24,39 15,31" fill="#5D2430" />
        <polygon points="18,26 30,26 24,38" fill="#2C131A" />
        <rect x="16" y="21" width="5" height="3" fill="#F1C57D" />
        <rect x="27" y="21" width="5" height="3" fill="#F1C57D" />
      </svg>
    );
  }

  if (kind === 'SENTINEL') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#1E2736" />
        <rect x="5" y="26" width="12" height="16" fill="#526074" />
        <rect x="31" y="26" width="12" height="16" fill="#526074" />
        <rect x="5" y="25" width="12" height="3" fill="#E6C98B" />
        <rect x="31" y="25" width="12" height="3" fill="#E6C98B" />
        <rect x="15" y="10" width="18" height="22" fill="#3E495C" />
        <polygon points="15,10 24,4 33,10" fill="#E6C98B" />
        <rect x="17" y="18" width="14" height="3.5" fill="#F27B52" />
        <rect x="14" y="32" width="20" height="16" fill="#526074" />
        <polygon points="24,34 28,39 24,44 20,39" fill="#83CBD3" />
      </svg>
    );
  }

  if (kind === 'WRAITH') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#1D1D3B" />
        <circle cx="24" cy="22" r="16" fill="none" stroke="#A996D6" strokeWidth="2" />
        <polygon points="10,48 16,28 32,28 38,48" fill="#31325C" />
        <polygon points="16,12 32,12 30,28 24,33 18,28" fill="#D8DBE8" />
        <rect x="18" y="20" width="3.5" height="3.5" fill="#83CBD3" />
        <rect x="26.5" y="20" width="3.5" height="3.5" fill="#83CBD3" />
        <rect x="20" y="14" width="8" height="2" fill="#6D5EA8" />
      </svg>
    );
  }

  if (kind === 'BLOOM') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#1E312B" />
        <polygon points="24,4 30,18 18,18" fill="#EAB0C5" />
        <polygon points="24,44 30,30 18,30" fill="#C9547D" />
        <polygon points="4,24 18,18 18,30" fill="#C9547D" />
        <polygon points="44,24 30,18 30,30" fill="#EAB0C5" />
        <circle cx="24" cy="24" r="9" fill="#F7EBD7" />
        <rect x="19" y="22" width="3" height="3" fill="#C64C45" />
        <rect x="26" y="22" width="3" height="3" fill="#C64C45" />
      </svg>
    );
  }

  if (kind === 'LAMENT') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#172A3C" />
        {/* Cantor Chime Arch */}
        <path d="M10 38 A14 14 0 0 1 38 38" fill="none" stroke="#E6C98B" strokeWidth="2.2" />
        <polygon points="11,48 16,28 32,28 37,48" fill="#264463" />
        <rect x="16" y="27" width="16" height="4" fill="#83BCCB" />
        <polygon points="17,12 31,12 29,27 24,31 19,27" fill="#E6ECEF" />
        <circle cx="24" cy="20" r="3.5" fill="#83CBD3" />
        <circle cx="9" cy="24" r="2.5" fill="#9BD8DD" />
        <circle cx="39" cy="24" r="2.5" fill="#9BD8DD" />
      </svg>
    );
  }

  if (kind === 'MIMIC') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#211834" />
        {/* Hinged Reliquary Chest Lid & Brass Straps */}
        <polygon points="8,20 14,10 34,10 40,20" fill="#9B7EC4" />
        <rect x="8" y="18" width="32" height="3" fill="#E6C98B" />
        {/* Jagged Crystal Teeth & Glowing Ambush Eyes */}
        <rect x="10" y="21" width="28" height="10" fill="#140D22" />
        <polygon points="13,21 16,26 19,21 24,26 29,21 32,26 35,21" fill="#83CBD3" />
        <rect x="15" y="24" width="4" height="3" fill="#F1C57D" />
        <rect x="29" y="24" width="4" height="3" fill="#F1C57D" />
        <rect x="8" y="31" width="32" height="11" fill="#4A3163" />
        <rect x="8" y="37" width="32" height="3" fill="#E6C98B" />
      </svg>
    );
  }

  if (kind === 'EMBER_FOX') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#2A181B" />
        {/* Warm flame aura & flowing tail crest */}
        <polygon points="32,38 44,18 40,34 45,42 30,44" fill="#F27B52" opacity="0.88" />
        <polygon points="35,36 42,24 41,38" fill="#FFD37A" />
        {/* Tall pointed fox ears */}
        <polygon points="11,18 7,4 19,12" fill="#C8472F" />
        <polygon points="12,16 10,8 17,13" fill="#FFD37A" />
        <polygon points="33,18 37,4 25,12" fill="#C8472F" />
        <polygon points="32,16 34,8 27,13" fill="#FFD37A" />
        {/* Sleek vulpine head & cream cheek ruffs */}
        <polygon points="10,16 34,16 36,28 22,38 8,28" fill="#E47B3D" />
        <polygon points="10,25 18,28 22,38 12,31" fill="#F7E7C8" />
        <polygon points="34,25 26,28 22,38 32,31" fill="#F7E7C8" />
        <polygon points="20,34 24,34 22,38" fill="#231418" />
        {/* Glowing amber eyes & ember brow diamond */}
        <polygon points="22,17 24,20 22,23 20,20" fill="#FFD37A" />
        <rect x="14" y="22" width="5" height="2.5" fill="#FFD37A" />
        <rect x="25" y="22" width="5" height="2.5" fill="#FFD37A" />
      </svg>
    );
  }

  if (kind === 'CRYSTAL_SCARAB') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#131E30" />
        {/* Chitinous side legs */}
        <polyline points="10,22 4,18 6,28" fill="none" stroke="#72C6DE" strokeWidth="2.4" />
        <polyline points="38,22 44,18 42,28" fill="none" stroke="#72C6DE" strokeWidth="2.4" />
        {/* Curved mandible horns */}
        <polygon points="15,15 11,6 19,12" fill="#DDBB79" />
        <polygon points="33,15 37,6 29,12" fill="#DDBB79" />
        {/* Faceted crystalline armored carapace */}
        <polygon points="24,10 38,18 36,36 24,42 12,36 10,18" fill="#2B527A" />
        <polygon points="24,12 34,19 32,33 24,38" fill="#467FA6" />
        <line x1="24" y1="12" x2="24" y2="40" stroke="#DDBB79" strokeWidth="2" />
        <polygon points="24,21 28,27 24,33 20,27" fill="#72C6DE" />
        <rect x="17" y="15" width="3.5" height="2.5" fill="#F4EEE3" />
        <rect x="27.5" y="15" width="3.5" height="2.5" fill="#F4EEE3" />
      </svg>
    );
  }

  if (kind === 'DREAM_WEAVER') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#1A1734" />
        {/* Dream-catcher halo & flowing tentacles */}
        <circle cx="24" cy="22" r="17" fill="none" stroke="#B69BE8" strokeWidth="1.6" opacity="0.72" />
        <path d="M14 28 Q10 38 15 46" fill="none" stroke="#72C6DE" strokeWidth="2.6" />
        <path d="M24 30 Q22 39 26 46" fill="none" stroke="#B69BE8" strokeWidth="2.8" />
        <path d="M34 28 Q38 38 33 46" fill="none" stroke="#72C6DE" strokeWidth="2.6" />
        {/* Fluted twilight bell canopy */}
        <path d="M8 26 Q12 8 24 8 Q36 8 40 26 L34 29 L24 26 L14 29 Z" fill="#6C59A8" />
        <path d="M12 24 Q16 12 24 12 Q32 12 36 24" fill="none" stroke="#DDBB79" strokeWidth="1.6" />
        {/* Serene luminous spirit core */}
        <polygon points="18,22 30,22 28,33 24,36 20,33" fill="#EFECE6" />
        <rect x="20" y="26" width="3" height="3" fill="#72C6DE" />
        <rect x="25" y="26" width="3" height="3" fill="#72C6DE" />
      </svg>
    );
  }

  if (kind === 'THORN_GUARDIAN') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#17241E" />
        {/* Layered botanical foliage crown & antlers */}
        <polygon points="14,16 8,4 19,12" fill="#4E3D2E" />
        <polygon points="34,16 40,4 29,12" fill="#4E3D2E" />
        <circle cx="13" cy="18" r="8" fill="#4B7B54" />
        <circle cx="35" cy="18" r="8" fill="#4B7B54" />
        <circle cx="24" cy="13" r="8" fill="#6E9B7D" />
        {/* Armored heartwood shoulders & mask */}
        <rect x="6" y="26" width="36" height="22" fill="#3F3126" />
        <rect x="8" y="26" width="32" height="3" fill="#DDBB79" />
        <polygon points="16,14 32,14 30,30 24,34 18,30" fill="#5A4534" />
        <rect x="18" y="20" width="4" height="3" fill="#B8CBA8" />
        <rect x="26" y="20" width="4" height="3" fill="#B8CBA8" />
        <polygon points="24,34 28,39 24,44 20,39" fill="#6E9B7D" />
      </svg>
    );
  }

  if (kind === 'ASTRAL_SERPENT') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
        <rect width="48" height="48" fill="#121830" />
        {/* Celestial halo & fluid coiled segments */}
        <circle cx="24" cy="24" r="18" fill="none" stroke="#DDBB79" strokeWidth="1.4" opacity="0.65" />
        <path d="M8 38 Q16 26 24 34 Q34 42 40 28" fill="none" stroke="#2E437A" strokeWidth="7" strokeLinecap="round" />
        <path d="M8 38 Q16 26 24 34 Q34 42 40 28" fill="none" stroke="#72C6DE" strokeWidth="2.5" strokeLinecap="round" />
        {/* Swept celestial crest fins */}
        <polygon points="15,16 4,8 14,22" fill="#DDBB79" />
        <polygon points="33,16 44,8 34,22" fill="#DDBB79" />
        {/* Dragon-serpent sculpted head */}
        <polygon points="16,12 32,12 34,24 24,32 14,24" fill="#2E437A" />
        <polygon points="24,13 28,19 24,25 20,19" fill="#DDBB79" opacity="0.85" />
        <rect x="17" y="19" width="4.5" height="2.8" fill="#72C6DE" />
        <rect x="26.5" y="19" width="4.5" height="2.8" fill="#72C6DE" />
      </svg>
    );
  }

  // RAVAGER — Horned Armored Predator
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" shapeRendering="crispEdges" className="shrink-0">
      <rect width="48" height="48" fill="#2A1520" />
      <polygon points="14,16 7,4 20,12" fill="#EAB0C5" />
      <polygon points="34,16 41,4 28,12" fill="#EAB0C5" />
      <polygon points="8,48 13,30 35,30 40,48" fill="#6E2235" />
      <polygon points="14,14 34,14 32,33 24,39 16,33" fill="#2B1822" />
      <rect x="17" y="21" width="4.5" height="3" fill="#F1C57D" />
      <rect x="26.5" y="21" width="4.5" height="3" fill="#F1C57D" />
      <polygon points="4,32 10,24 12,42" fill="#E65A6E" />
      <polygon points="44,32 38,24 36,42" fill="#E65A6E" />
    </svg>
  );
}

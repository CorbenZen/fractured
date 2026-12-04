import type {
  ArenaThemeId,
  DifficultyTier,
  EnemyKind,
  MissionStage,
  QualityTier,
  StoryChapterId,
} from '../types';
import type {CreatureRole, EnemyLogic} from './combatSystem';

export type HabitatId =
  | 'BLOSSOM_GROVE'
  | 'ANCIENT_COURTYARD'
  | 'SPIRIT_GARDEN'
  | 'CRYSTAL_CLEARING'
  | 'SANCTUARY_APPROACH';

export interface HabitatZone {
  id: HabitatId;
  name: string;
  centerX: number;
  centerZ: number;
  roamRadius: number;
  spawnPoints: ReadonlyArray<readonly [number, number]>;
  speciesPool: readonly EnemyKind[];
  elitePool: readonly EnemyKind[];
  rarePool: readonly EnemyKind[];
  allowAmbientReplenish: boolean;
}

export interface ObstacleRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface AdventureLandmarkDef {
  id: string;
  name: string;
  x: number;
  z: number;
  discoverRadius: number;
  kind: 'LANDMARK' | 'SHRINE' | 'GUARDIAN' | 'EXTRACTION';
}

export interface ExpeditionActivityBalance {
  initialCount: number;
  regionalCap: number;
  nearbyBudget: number;
  huntTarget: number;
  packMin: number;
  packMax: number;
  replenishMinSec: number;
  replenishMaxSec: number;
  elitePackChance: number;
  maxRareSpawns: number;
  maxSimultaneousAttackers: number;
}

/**
 * Computes difficulty- and progression-aware activity budgets.
 * Consistent across ALL graphics presets (LOW/MEDIUM/HIGH never alter gameplay rules).
 * Gently eases targets for brand-new beginners on Normal while delivering lively 16-18 initial /
 * 10-12 nearby / 24-28 regional activity for standard and advanced play.
 */
export function computeExpeditionBalance(
  difficulty: DifficultyTier = 'NORMAL',
  accountLevel = 1,
  missionsCompleted = 0,
): ExpeditionActivityBalance {
  const isBeginner =
    difficulty === 'NORMAL' && accountLevel <= 1 && missionsCompleted === 0;
  if (isBeginner) {
    return {
      initialCount: 16,
      regionalCap: 24,
      nearbyBudget: 10,
      huntTarget: 16,
      packMin: 3,
      packMax: 4,
      replenishMinSec: 5.0,
      replenishMaxSec: 7.0,
      elitePackChance: 0.14,
      maxRareSpawns: 2,
      maxSimultaneousAttackers: 2,
    };
  }
  if (difficulty === 'NIGHTMARE') {
    return {
      initialCount: 18,
      regionalCap: 28,
      nearbyBudget: 12,
      huntTarget: 18,
      packMin: 4,
      packMax: 5,
      replenishMinSec: 4.0,
      replenishMaxSec: 6.0,
      elitePackChance: 0.3,
      maxRareSpawns: 3,
      maxSimultaneousAttackers: 4,
    };
  }
  if (difficulty === 'HARD') {
    return {
      initialCount: 17,
      regionalCap: 26,
      nearbyBudget: 11,
      huntTarget: 18,
      packMin: 3,
      packMax: 5,
      replenishMinSec: 4.2,
      replenishMaxSec: 6.5,
      elitePackChance: 0.24,
      maxRareSpawns: 3,
      maxSimultaneousAttackers: 3,
    };
  }
  return {
    initialCount: 16,
    regionalCap: 24,
    nearbyBudget: 10,
    huntTarget: 18,
    packMin: 3,
    packMax: 4,
    replenishMinSec: 4.5,
    replenishMaxSec: 7.0,
    elitePackChance: 0.18,
    maxRareSpawns: 3,
    maxSimultaneousAttackers: 3,
  };
}

/**
 * Shared obstacles present across all five regional layouts
 * (Sanctuary gateway pillars, four corner lantern pillars, espresso refreshment stall).
 */
const SHARED_SANCTUARY_OBSTACLES: readonly ObstacleRect[] = [
  {minX: -3.9, maxX: -2.5, minZ: -13.9, maxZ: -12.5},
  {minX: 2.5, maxX: 3.9, minZ: -13.9, maxZ: -12.5},
  {minX: -8.9, maxX: -7.5, minZ: -11.9, maxZ: -10.5},
  {minX: 7.5, maxX: 8.9, minZ: -11.9, maxZ: -10.5},
  {minX: -9.2, maxX: -7.8, minZ: -1.9, maxZ: -0.5},
  {minX: 7.8, maxX: 9.2, minZ: -1.9, maxZ: -0.5},
  {minX: -8.9, maxX: -7.5, minZ: 12.8, maxZ: 14.8},
];

const REGION_OBSTACLES: Record<ArenaThemeId, readonly ObstacleRect[]> = {
  LANTERN_CROSSING: [
    ...SHARED_SANCTUARY_OBSTACLES,
    {minX: -24.6, maxX: -15.3, minZ: -21.2, maxZ: -12.8},
    {minX: 15.3, maxX: 24.6, minZ: -21.2, maxZ: -12.8},
    {minX: -25.8, maxX: -18.0, minZ: -4.6, maxZ: 4.6},
    {minX: 18.0, maxX: 25.8, minZ: -4.6, maxZ: 4.6},
    {minX: -13.6, maxX: -8.3, minZ: 10.1, maxZ: 15.0},
    {minX: 8.8, maxX: 14.2, minZ: 10.1, maxZ: 15.0},
    {minX: 7.7, maxX: 9.1, minZ: 12.8, maxZ: 14.8},
    {minX: -18.4, maxX: -14.0, minZ: -8.6, maxZ: -4.2},
    {minX: 12.8, maxX: 18.8, minZ: -8.8, maxZ: -3.7},
    {minX: -16.2, maxX: -14.8, minZ: 16.1, maxZ: 17.5},
    {minX: 14.8, maxX: 16.2, minZ: 16.1, maxZ: 17.5},
    {minX: -17.5, maxX: -16.1, minZ: -10.9, maxZ: -9.5},
    {minX: 14.5, maxX: 15.9, minZ: -12.2, maxZ: -10.8},
  ],
  MOON_GARDEN: [
    ...SHARED_SANCTUARY_OBSTACLES,
    {minX: -21.5, maxX: -19.8, minZ: -15.5, maxZ: -13.6},
    {minX: -17.2, maxX: -15.4, minZ: -17.5, maxZ: -15.6},
    {minX: 15.4, maxX: 17.2, minZ: -17.5, maxZ: -15.6},
    {minX: 19.8, maxX: 21.5, minZ: -15.5, maxZ: -13.6},
    {minX: -22.0, maxX: -19.0, minZ: -1.5, maxZ: 1.5},
    {minX: 19.0, maxX: 22.0, minZ: -1.5, maxZ: 1.5},
    {minX: -13.5, maxX: -12.3, minZ: 12.3, maxZ: 13.5},
    {minX: -10.1, maxX: -8.9, minZ: 11.7, maxZ: 12.9},
    {minX: 8.9, maxX: 10.1, minZ: 11.7, maxZ: 12.9},
    {minX: 12.3, maxX: 13.5, minZ: 12.3, maxZ: 13.5},
    {minX: -17.2, maxX: -15.8, minZ: 16.3, maxZ: 17.7},
    {minX: 15.8, maxX: 17.2, minZ: 16.3, maxZ: 17.7},
    {minX: -17.5, maxX: -16.1, minZ: -10.5, maxZ: -9.1},
    {minX: 15.5, maxX: 16.9, minZ: -11.2, maxZ: -9.8},
  ],
  CRIMSON_SHRINE: [
    ...SHARED_SANCTUARY_OBSTACLES,
    {minX: -23.6, maxX: -15.4, minZ: -20.1, maxZ: -12.9},
    {minX: 15.4, maxX: 23.6, minZ: -20.1, maxZ: -12.9},
    {minX: -23.9, maxX: -18.5, minZ: -3.2, maxZ: 3.6},
    {minX: 18.5, maxX: 23.9, minZ: -3.2, maxZ: 3.6},
    {minX: -5.3, maxX: -3.9, minZ: 9.5, maxZ: 10.9},
    {minX: 3.9, maxX: 5.3, minZ: 9.5, maxZ: 10.9},
    {minX: -5.3, maxX: -3.9, minZ: 3.1, maxZ: 4.5},
    {minX: 3.9, maxX: 5.3, minZ: 3.1, maxZ: 4.5},
    {minX: -11.7, maxX: -10.3, minZ: 11.9, maxZ: 13.3},
    {minX: 10.3, maxX: 11.7, minZ: 11.9, maxZ: 13.3},
    {minX: -16.9, maxX: -15.5, minZ: 16.1, maxZ: 17.5},
    {minX: 15.5, maxX: 16.9, minZ: 16.1, maxZ: 17.5},
    {minX: -17.5, maxX: -16.1, minZ: -10.7, maxZ: -9.3},
    {minX: 15.1, maxX: 16.5, minZ: -11.5, maxZ: -10.1},
  ],
  FORGOTTEN_STATION: [
    ...SHARED_SANCTUARY_OBSTACLES,
    {minX: -23.3, maxX: -19.5, minZ: -4.5, maxZ: 4.9},
    {minX: 19.5, maxX: 23.3, minZ: -4.5, maxZ: 4.9},
    {minX: -22.6, maxX: -15.0, minZ: -19.5, maxZ: -14.1},
    {minX: 15.0, maxX: 22.6, minZ: -19.5, maxZ: -14.1},
    {minX: -14.8, maxX: -7.6, minZ: 10.8, maxZ: 14.8},
    {minX: 7.6, maxX: 14.8, minZ: 10.8, maxZ: 14.8},
    {minX: -17.1, maxX: -15.7, minZ: 16.5, maxZ: 17.9},
    {minX: 15.7, maxX: 17.1, minZ: 16.5, maxZ: 17.9},
  ],
  GLASS_SANCTUARY: [
    ...SHARED_SANCTUARY_OBSTACLES,
    {minX: -23.1, maxX: -15.3, minZ: -19.2, maxZ: -13.8},
    {minX: 15.3, maxX: 23.1, minZ: -19.2, maxZ: -13.8},
    {minX: -22.9, maxX: -19.5, minZ: -3.8, maxZ: 3.8},
    {minX: 19.5, maxX: 22.9, minZ: -3.8, maxZ: 3.8},
    {minX: -12.4, maxX: -10.0, minZ: 11.4, maxZ: 13.8},
    {minX: 10.0, maxX: 12.4, minZ: 11.4, maxZ: 13.8},
    {minX: -16.6, maxX: -14.4, minZ: 15.5, maxZ: 17.7},
    {minX: 14.4, maxX: 16.6, minZ: 15.5, maxZ: 17.7},
    {minX: -17.5, maxX: -16.1, minZ: -10.7, maxZ: -9.3},
    {minX: 15.5, maxX: 16.9, minZ: -11.5, maxZ: -10.1},
  ],
};

export const EXPEDITION_OBSTACLES: readonly ObstacleRect[] =
  REGION_OBSTACLES.LANTERN_CROSSING;

export function getRegionObstacles(
  region: ArenaThemeId = 'LANTERN_CROSSING',
): readonly ObstacleRect[] {
  return REGION_OBSTACLES[region] ?? REGION_OBSTACLES.LANTERN_CROSSING;
}

/**
 * Region-specific habitat definitions with 5-6 validated pack slots each,
 * distinct regional ecologies, elite pack leaders, and rare supernatural creatures.
 */
const REGION_HABITATS: Record<ArenaThemeId, readonly HabitatZone[]> = {
  LANTERN_CROSSING: [
    {
      id: 'BLOSSOM_GROVE',
      name: 'Blossom Grove',
      centerX: -13.8,
      centerZ: 17.8,
      roamRadius: 4.6,
      spawnPoints: [
        [-18.2, 18.6],
        [-11.8, 18.8],
        [-18.0, 12.2],
        [-5.6, 17.4],
        [-16.4, 20.2],
        [-7.6, 19.4],
      ],
      speciesPool: ['EMBER_FOX', 'BLOOM', 'HOLLOW', 'SHARDHOUND'],
      elitePool: ['THORN_GUARDIAN', 'SENTINEL'],
      rarePool: ['EMBER_FOX', 'THORN_GUARDIAN', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
    {
      id: 'ANCIENT_COURTYARD',
      name: 'Ancient Courtyard',
      centerX: -6.4,
      centerZ: 1.4,
      roamRadius: 5.0,
      spawnPoints: [
        [-12.6, 2.2],
        [-5.4, 2.4],
        [-12.2, -2.6],
        [-1.8, 1.6],
        [-15.2, 0.2],
        [-6.0, -3.2],
      ],
      speciesPool: ['HOLLOW', 'CRYSTAL_SCARAB', 'SHARDHOUND', 'EMBER_FOX'],
      elitePool: ['SENTINEL', 'THORN_GUARDIAN'],
      rarePool: ['THORN_GUARDIAN', 'SENTINEL', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SPIRIT_GARDEN',
      name: 'Spirit Garden',
      centerX: 11.4,
      centerZ: 1.4,
      roamRadius: 5.0,
      spawnPoints: [
        [12.6, 2.0],
        [7.2, 2.4],
        [11.4, -2.4],
        [11.8, 18.4],
        [16.2, 11.2],
        [6.4, 17.6],
      ],
      speciesPool: ['DREAM_WEAVER', 'WRAITH', 'BLOOM', 'LAMENT'],
      elitePool: ['THORN_GUARDIAN', 'CRYSTAL_SCARAB'],
      rarePool: ['ASTRAL_SERPENT', 'DREAM_WEAVER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'CRYSTAL_CLEARING',
      name: 'Crystal Clearing',
      centerX: -10.8,
      centerZ: -10.2,
      roamRadius: 4.8,
      spawnPoints: [
        [-12.6, -9.2],
        [-10.4, -14.6],
        [-5.8, -9.4],
        [10.8, -10.6],
        [11.4, -15.4],
        [-10.2, -18.2],
      ],
      speciesPool: ['CRYSTAL_SCARAB', 'MIMIC', 'SHARDHOUND', 'EMBER_FOX'],
      elitePool: ['RAVAGER', 'THORN_GUARDIAN', 'CRYSTAL_SCARAB'],
      rarePool: ['ASTRAL_SERPENT', 'THORN_GUARDIAN', 'RAVAGER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SANCTUARY_APPROACH',
      name: 'Sanctuary Approach',
      centerX: 0.0,
      centerZ: -10.4,
      roamRadius: 4.8,
      spawnPoints: [
        [0.0, -10.8],
        [-5.2, -8.8],
        [5.2, -8.8],
        [0.0, -16.2],
        [-5.4, -15.6],
        [5.4, -15.6],
      ],
      speciesPool: ['SENTINEL', 'WRAITH', 'CRYSTAL_SCARAB', 'DREAM_WEAVER'],
      elitePool: ['RAVAGER', 'THORN_GUARDIAN'],
      rarePool: ['ASTRAL_SERPENT', 'RAVAGER'],
      allowAmbientReplenish: true,
    },
  ],
  MOON_GARDEN: [
    {
      id: 'BLOSSOM_GROVE',
      name: 'Silver Fern Glade',
      centerX: -12.6,
      centerZ: 17.6,
      roamRadius: 4.6,
      spawnPoints: [
        [-13.4, 18.4],
        [-7.2, 18.0],
        [-17.4, 12.2],
        [-4.8, 15.0],
        [-18.6, 18.6],
        [-10.4, 20.2],
      ],
      speciesPool: ['BLOOM', 'DREAM_WEAVER', 'LAMENT', 'WRAITH'],
      elitePool: ['THORN_GUARDIAN', 'SENTINEL'],
      rarePool: ['THORN_GUARDIAN', 'ASTRAL_SERPENT', 'DREAM_WEAVER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'ANCIENT_COURTYARD',
      name: 'Moonlit Statue Walk',
      centerX: -10.4,
      centerZ: 0.6,
      roamRadius: 5.0,
      spawnPoints: [
        [-14.2, 1.4],
        [-5.4, 2.0],
        [-13.8, -3.2],
        [-2.2, 1.2],
        [-14.6, -6.2],
        [-6.2, -3.6],
      ],
      speciesPool: ['DREAM_WEAVER', 'BLOOM', 'WRAITH', 'HOLLOW'],
      elitePool: ['THORN_GUARDIAN', 'SENTINEL'],
      rarePool: ['ASTRAL_SERPENT', 'THORN_GUARDIAN'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SPIRIT_GARDEN',
      name: 'Luminous Lotus Walk',
      centerX: 11.4,
      centerZ: 0.8,
      roamRadius: 5.0,
      spawnPoints: [
        [13.4, 1.4],
        [6.4, 2.2],
        [14.2, -4.4],
        [12.4, 18.0],
        [16.8, 12.0],
        [6.8, 17.4],
      ],
      speciesPool: ['DREAM_WEAVER', 'BLOOM', 'LAMENT', 'WRAITH'],
      elitePool: ['THORN_GUARDIAN', 'CRYSTAL_SCARAB'],
      rarePool: ['ASTRAL_SERPENT', 'DREAM_WEAVER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'CRYSTAL_CLEARING',
      name: 'Crescent Arch Clearing',
      centerX: -11.4,
      centerZ: -9.8,
      roamRadius: 4.8,
      spawnPoints: [
        [-12.4, -9.2],
        [-10.6, -15.2],
        [11.4, -9.8],
        [11.2, -15.2],
        [-10.2, -19.0],
        [10.4, -19.0],
      ],
      speciesPool: ['BLOOM', 'DREAM_WEAVER', 'WRAITH', 'MIMIC'],
      elitePool: ['THORN_GUARDIAN', 'RAVAGER'],
      rarePool: ['ASTRAL_SERPENT', 'THORN_GUARDIAN'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SANCTUARY_APPROACH',
      name: 'Moon Sanctuary Dais',
      centerX: 0.0,
      centerZ: -10.4,
      roamRadius: 4.8,
      spawnPoints: [
        [0.0, -10.8],
        [-5.2, -8.8],
        [5.2, -8.8],
        [0.0, -16.0],
        [-5.4, -15.6],
        [5.4, -15.6],
      ],
      speciesPool: ['DREAM_WEAVER', 'SENTINEL', 'LAMENT', 'BLOOM'],
      elitePool: ['THORN_GUARDIAN', 'RAVAGER'],
      rarePool: ['ASTRAL_SERPENT', 'THORN_GUARDIAN'],
      allowAmbientReplenish: true,
    },
  ],
  CRIMSON_SHRINE: [
    {
      id: 'BLOSSOM_GROVE',
      name: 'Autumn Maple Grove',
      centerX: -13.2,
      centerZ: 17.8,
      roamRadius: 4.6,
      spawnPoints: [
        [-13.4, 18.6],
        [-7.8, 17.6],
        [-17.4, 12.2],
        [-5.2, 15.2],
        [-18.4, 18.8],
        [-9.8, 20.4],
      ],
      speciesPool: ['EMBER_FOX', 'SHARDHOUND', 'HOLLOW', 'EMBER_FOX'],
      elitePool: ['RAVAGER', 'THORN_GUARDIAN'],
      rarePool: ['EMBER_FOX', 'RAVAGER', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
    {
      id: 'ANCIENT_COURTYARD',
      name: 'Brazier Promenade',
      centerX: -10.8,
      centerZ: 0.4,
      roamRadius: 4.8,
      spawnPoints: [
        [-13.8, 1.4],
        [-6.6, 1.4],
        [-13.4, -3.8],
        [-2.0, 0.8],
        [-14.8, -6.2],
        [-6.0, -3.6],
      ],
      speciesPool: ['EMBER_FOX', 'SENTINEL', 'SHARDHOUND', 'HOLLOW'],
      elitePool: ['THORN_GUARDIAN', 'RAVAGER'],
      rarePool: ['THORN_GUARDIAN', 'RAVAGER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SPIRIT_GARDEN',
      name: 'Ember Torii Terrace',
      centerX: 11.8,
      centerZ: 0.4,
      roamRadius: 4.8,
      spawnPoints: [
        [13.6, 1.4],
        [6.8, 1.4],
        [13.8, -4.8],
        [12.4, 18.2],
        [16.8, 11.8],
        [6.4, 17.8],
      ],
      speciesPool: ['EMBER_FOX', 'SHARDHOUND', 'WRAITH', 'BLOOM'],
      elitePool: ['RAVAGER', 'SENTINEL'],
      rarePool: ['EMBER_FOX', 'RAVAGER', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
    {
      id: 'CRYSTAL_CLEARING',
      name: 'Crimson Pavilion Yard',
      centerX: -11.4,
      centerZ: -9.8,
      roamRadius: 4.8,
      spawnPoints: [
        [-12.4, -9.2],
        [-10.8, -14.8],
        [11.4, -9.4],
        [10.8, -14.8],
        [-10.6, -18.8],
        [10.6, -18.8],
      ],
      speciesPool: ['EMBER_FOX', 'SHARDHOUND', 'SENTINEL', 'CRYSTAL_SCARAB'],
      elitePool: ['RAVAGER', 'THORN_GUARDIAN'],
      rarePool: ['ASTRAL_SERPENT', 'RAVAGER', 'THORN_GUARDIAN'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SANCTUARY_APPROACH',
      name: 'High Shrine Sanctuary',
      centerX: 0.0,
      centerZ: -10.4,
      roamRadius: 4.8,
      spawnPoints: [
        [0.0, -10.8],
        [-5.2, -8.8],
        [5.2, -8.8],
        [0.0, -16.0],
        [-5.4, -15.6],
        [5.4, -15.6],
      ],
      speciesPool: ['EMBER_FOX', 'SENTINEL', 'SHARDHOUND', 'WRAITH'],
      elitePool: ['RAVAGER', 'THORN_GUARDIAN'],
      rarePool: ['RAVAGER', 'THORN_GUARDIAN', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
  ],
  FORGOTTEN_STATION: [
    {
      id: 'BLOSSOM_GROVE',
      name: 'South Arrival Yard',
      centerX: -12.6,
      centerZ: 18.2,
      roamRadius: 4.6,
      spawnPoints: [
        [-12.6, 18.8],
        [-6.6, 18.2],
        [-18.2, 12.6],
        [-4.2, 16.4],
        [-18.6, 18.4],
        [-9.2, 20.4],
      ],
      speciesPool: ['HOLLOW', 'CRYSTAL_SCARAB', 'MIMIC', 'SHARDHOUND'],
      elitePool: ['CRYSTAL_SCARAB', 'SENTINEL'],
      rarePool: ['CRYSTAL_SCARAB', 'MIMIC', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
    {
      id: 'ANCIENT_COURTYARD',
      name: 'West Carriage Track',
      centerX: -11.6,
      centerZ: 0.4,
      roamRadius: 5.0,
      spawnPoints: [
        [-14.6, 1.4],
        [-5.4, 2.0],
        [-14.2, -4.2],
        [-2.0, 1.2],
        [-14.8, -6.6],
        [-6.0, -3.4],
      ],
      speciesPool: ['CRYSTAL_SCARAB', 'HOLLOW', 'WRAITH', 'MIMIC'],
      elitePool: ['SENTINEL', 'RAVAGER'],
      rarePool: ['CRYSTAL_SCARAB', 'SENTINEL'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SPIRIT_GARDEN',
      name: 'East Signal Siding',
      centerX: 11.6,
      centerZ: 0.4,
      roamRadius: 5.0,
      spawnPoints: [
        [14.4, 1.4],
        [6.4, 2.0],
        [14.2, -4.6],
        [12.4, 18.4],
        [17.6, 12.4],
        [6.8, 17.6],
      ],
      speciesPool: ['MIMIC', 'CRYSTAL_SCARAB', 'WRAITH', 'HOLLOW'],
      elitePool: ['CRYSTAL_SCARAB', 'THORN_GUARDIAN'],
      rarePool: ['CRYSTAL_SCARAB', 'DREAM_WEAVER', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
    {
      id: 'CRYSTAL_CLEARING',
      name: 'Overgrown Concourse',
      centerX: -11.2,
      centerZ: -9.8,
      roamRadius: 4.8,
      spawnPoints: [
        [-12.6, -9.2],
        [-10.4, -14.6],
        [11.4, -9.6],
        [10.8, -14.6],
        [-10.6, -19.2],
        [10.6, -19.2],
      ],
      speciesPool: ['CRYSTAL_SCARAB', 'MIMIC', 'HOLLOW', 'DREAM_WEAVER'],
      elitePool: ['THORN_GUARDIAN', 'RAVAGER'],
      rarePool: ['ASTRAL_SERPENT', 'CRYSTAL_SCARAB', 'RAVAGER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SANCTUARY_APPROACH',
      name: 'Terminus Courtyard',
      centerX: 0.0,
      centerZ: -10.4,
      roamRadius: 4.8,
      spawnPoints: [
        [0.0, -10.8],
        [-5.2, -8.8],
        [5.2, -8.8],
        [0.0, -16.0],
        [-5.4, -15.6],
        [5.4, -15.6],
      ],
      speciesPool: ['CRYSTAL_SCARAB', 'SENTINEL', 'HOLLOW', 'WRAITH'],
      elitePool: ['RAVAGER', 'SENTINEL'],
      rarePool: ['RAVAGER', 'ASTRAL_SERPENT'],
      allowAmbientReplenish: true,
    },
  ],
  GLASS_SANCTUARY: [
    {
      id: 'BLOSSOM_GROVE',
      name: 'Prismatic Spire Forecourt',
      centerX: -12.6,
      centerZ: 18.2,
      roamRadius: 4.6,
      spawnPoints: [
        [-11.8, 18.6],
        [-6.6, 17.6],
        [-17.8, 12.2],
        [-4.6, 14.8],
        [-18.4, 18.6],
        [-9.2, 20.2],
      ],
      speciesPool: ['DREAM_WEAVER', 'CRYSTAL_SCARAB', 'WRAITH', 'LAMENT'],
      elitePool: ['SENTINEL', 'CRYSTAL_SCARAB'],
      rarePool: ['ASTRAL_SERPENT', 'DREAM_WEAVER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'ANCIENT_COURTYARD',
      name: 'West Marble Colonnade',
      centerX: -11.4,
      centerZ: 0.4,
      roamRadius: 5.0,
      spawnPoints: [
        [-14.6, 1.4],
        [-5.4, 2.0],
        [-14.2, -3.8],
        [-2.0, 1.2],
        [-15.2, -6.4],
        [-6.0, -3.4],
      ],
      speciesPool: ['CRYSTAL_SCARAB', 'SENTINEL', 'DREAM_WEAVER', 'WRAITH'],
      elitePool: ['THORN_GUARDIAN', 'RAVAGER'],
      rarePool: ['ASTRAL_SERPENT', 'CRYSTAL_SCARAB'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SPIRIT_GARDEN',
      name: 'East Crystal Gallery',
      centerX: 11.4,
      centerZ: 0.4,
      roamRadius: 5.0,
      spawnPoints: [
        [14.4, 1.4],
        [6.4, 2.0],
        [14.2, -4.6],
        [11.8, 18.4],
        [17.4, 12.2],
        [6.8, 17.6],
      ],
      speciesPool: ['DREAM_WEAVER', 'LAMENT', 'WRAITH', 'CRYSTAL_SCARAB'],
      elitePool: ['SENTINEL', 'CRYSTAL_SCARAB'],
      rarePool: ['ASTRAL_SERPENT', 'DREAM_WEAVER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'CRYSTAL_CLEARING',
      name: 'Starlight Nave',
      centerX: -11.2,
      centerZ: -9.8,
      roamRadius: 4.8,
      spawnPoints: [
        [-12.4, -9.2],
        [-10.4, -14.8],
        [11.4, -9.6],
        [10.8, -14.8],
        [-10.4, -19.0],
        [10.4, -19.0],
      ],
      speciesPool: ['DREAM_WEAVER', 'CRYSTAL_SCARAB', 'WRAITH', 'SENTINEL'],
      elitePool: ['RAVAGER', 'THORN_GUARDIAN'],
      rarePool: ['ASTRAL_SERPENT', 'ASTRAL_SERPENT', 'RAVAGER'],
      allowAmbientReplenish: true,
    },
    {
      id: 'SANCTUARY_APPROACH',
      name: 'Celestial Sanctuary',
      centerX: 0.0,
      centerZ: -10.4,
      roamRadius: 4.8,
      spawnPoints: [
        [0.0, -10.8],
        [-5.2, -8.8],
        [5.2, -8.8],
        [0.0, -16.0],
        [-5.4, -15.6],
        [5.4, -15.6],
      ],
      speciesPool: ['DREAM_WEAVER', 'CRYSTAL_SCARAB', 'SENTINEL', 'WRAITH'],
      elitePool: ['ASTRAL_SERPENT', 'RAVAGER'],
      rarePool: ['ASTRAL_SERPENT', 'RAVAGER'],
      allowAmbientReplenish: true,
    },
  ],
};

export const EXPEDITION_HABITATS: readonly HabitatZone[] =
  REGION_HABITATS.LANTERN_CROSSING;

export function getRegionHabitats(
  region: ArenaThemeId = 'LANTERN_CROSSING',
): readonly HabitatZone[] {
  return REGION_HABITATS[region] ?? REGION_HABITATS.LANTERN_CROSSING;
}

const REGION_LANDMARKS: Record<ArenaThemeId, readonly AdventureLandmarkDef[]> = {
  LANTERN_CROSSING: [
    {id: 'ARRIVAL_GATE', name: 'Arrival Gate', x: 0, z: 18.5, discoverRadius: 8.5, kind: 'EXTRACTION'},
    {id: 'BLOSSOM_ARCH', name: 'Blossom Grove', x: -14.2, z: 17.4, discoverRadius: 8.0, kind: 'LANDMARK'},
    {id: 'CANAL_BRIDGE', name: 'Celestial Bridge', x: 0, z: 7.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'FORGOTTEN_BELL', name: 'Forgotten Bell', x: -13.0, z: -6.4, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'SPIRIT_POND', name: 'Spirit Pond', x: 11.8, z: -6.2, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'MEMORY_SHRINE', name: 'Memory Shrine', x: -14.5, z: -11.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'HIDDEN_RELIC', name: 'East Shrine', x: 16.5, z: -2.0, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'WRATH_SEAL', name: 'Wrath Seal', x: -14.5, z: 1.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'SERAPH_SANCTUARY', name: 'Sanctuary Courtyard', x: 0, z: -11.2, discoverRadius: 8.5, kind: 'GUARDIAN'},
  ],
  MOON_GARDEN: [
    {id: 'ARRIVAL_GATE', name: 'Moonlit Gate', x: 0, z: 18.5, discoverRadius: 8.5, kind: 'EXTRACTION'},
    {id: 'BLOSSOM_ARCH', name: 'Silver Fern Glade', x: -12.6, z: 17.6, discoverRadius: 8.0, kind: 'LANDMARK'},
    {id: 'CANAL_BRIDGE', name: 'Moonbeam Bridge', x: 0, z: 7.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'FORGOTTEN_BELL', name: 'West Guardian', x: -16.5, z: 0.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'SPIRIT_POND', name: 'East Guardian', x: 16.5, z: 0.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'MEMORY_SHRINE', name: 'Memory Shrine', x: -14.5, z: -11.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'HIDDEN_RELIC', name: 'Moon Relic', x: 16.5, z: -2.0, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'WRATH_SEAL', name: 'Wrath Seal', x: -14.5, z: 1.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'SERAPH_SANCTUARY', name: 'Moon Sanctuary', x: 0, z: -11.2, discoverRadius: 8.5, kind: 'GUARDIAN'},
  ],
  CRIMSON_SHRINE: [
    {id: 'ARRIVAL_GATE', name: 'Autumn Gate', x: 0, z: 18.5, discoverRadius: 8.5, kind: 'EXTRACTION'},
    {id: 'BLOSSOM_ARCH', name: 'Maple Grove', x: -13.2, z: 17.8, discoverRadius: 8.0, kind: 'LANDMARK'},
    {id: 'CANAL_BRIDGE', name: 'Ember Bridge', x: 0, z: 7.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'FORGOTTEN_BELL', name: 'West Pavilion', x: -16.2, z: 0.2, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'SPIRIT_POND', name: 'East Pavilion', x: 16.2, z: 0.2, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'MEMORY_SHRINE', name: 'Memory Shrine', x: -14.5, z: -11.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'HIDDEN_RELIC', name: 'Shrine Relic', x: 16.5, z: -2.0, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'WRATH_SEAL', name: 'Wrath Seal', x: -14.5, z: 1.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'SERAPH_SANCTUARY', name: 'High Sanctuary', x: 0, z: -11.2, discoverRadius: 8.5, kind: 'GUARDIAN'},
  ],
  FORGOTTEN_STATION: [
    {id: 'ARRIVAL_GATE', name: 'Station Entry', x: 0, z: 18.5, discoverRadius: 8.5, kind: 'EXTRACTION'},
    {id: 'BLOSSOM_ARCH', name: 'South Platform', x: -12.6, z: 18.2, discoverRadius: 8.0, kind: 'LANDMARK'},
    {id: 'CANAL_BRIDGE', name: 'Overpass Bridge', x: 0, z: 7.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'FORGOTTEN_BELL', name: 'West Carriage', x: -16.5, z: 0.2, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'SPIRIT_POND', name: 'East Carriage', x: 16.5, z: 0.2, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'MEMORY_SHRINE', name: 'Memory Shrine', x: -14.5, z: -11.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'HIDDEN_RELIC', name: 'Lost Luggage Relic', x: 16.5, z: -2.0, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'WRATH_SEAL', name: 'Wrath Seal', x: -14.5, z: 1.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'SERAPH_SANCTUARY', name: 'Terminus Dais', x: 0, z: -11.2, discoverRadius: 8.5, kind: 'GUARDIAN'},
  ],
  GLASS_SANCTUARY: [
    {id: 'ARRIVAL_GATE', name: 'Prism Gate', x: 0, z: 18.5, discoverRadius: 8.5, kind: 'EXTRACTION'},
    {id: 'BLOSSOM_ARCH', name: 'Spire Forecourt', x: -12.6, z: 18.2, discoverRadius: 8.0, kind: 'LANDMARK'},
    {id: 'CANAL_BRIDGE', name: 'Crystal Bridge', x: 0, z: 7.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'FORGOTTEN_BELL', name: 'West Colonnade', x: -16.5, z: 0.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'SPIRIT_POND', name: 'East Colonnade', x: 16.5, z: 0.0, discoverRadius: 7.5, kind: 'LANDMARK'},
    {id: 'MEMORY_SHRINE', name: 'Memory Shrine', x: -14.5, z: -11.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'HIDDEN_RELIC', name: 'Crystal Relic', x: 16.5, z: -2.0, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'WRATH_SEAL', name: 'Wrath Seal', x: -14.5, z: 1.5, discoverRadius: 7.0, kind: 'SHRINE'},
    {id: 'SERAPH_SANCTUARY', name: 'Celestial Sanctuary', x: 0, z: -11.2, discoverRadius: 8.5, kind: 'GUARDIAN'},
  ],
};

export const ADVENTURE_LANDMARKS: readonly AdventureLandmarkDef[] =
  REGION_LANDMARKS.LANTERN_CROSSING;

export function getRegionLandmarks(
  region: ArenaThemeId = 'LANTERN_CROSSING',
): readonly AdventureLandmarkDef[] {
  return REGION_LANDMARKS[region] ?? REGION_LANDMARKS.LANTERN_CROSSING;
}

export interface ExpeditionSpawnSpec {
  kind: EnemyKind;
  x: number;
  z: number;
  role: CreatureRole;
  encounterId?: string;
  habitatId?: HabitatId;
  isRare?: boolean;
  homeX?: number;
  homeZ?: number;
  roamRadius?: number;
}

export type BossLifecycleStatus =
  | 'NONE'
  | 'PENDING_SPAWN'
  | 'SPAWNED'
  | 'ACTIVE'
  | 'DEFEATED'
  | 'FAILED_RECOVERABLE';

export interface EncounterRecord {
  encounterId: string;
  stageTag: string;
  expectedCount: number;
  spawnedCount: number;
  pendingCount: number;
  defeatedCount: number;
  resolvedCount: number;
  spawnedEnemyIds: Set<string>;
  resolvedEnemyIds: Set<string>;
  hasBoss: boolean;
  bossStatus: BossLifecycleStatus;
  bossEnemyId: string | null;
  failedRecoverable: boolean;
  sealed: boolean;
}

export interface ExpeditionDirectorState {
  huntKills: number;
  huntTarget: number;
  activeEncounterId: string | null;
  activeEncounterExpectedCount: number;
  activeEncounterSpawnedCount: number;
  activeEncounterPendingCount: number;
  activeEncounterDefeatedCount: number;
  activeEncounterResolvedCount: number;
  activeEncounterHasBoss: boolean;
  bossLifecycleStatus: BossLifecycleStatus;
  encounterLedger: Map<string, EncounterRecord>;
  anomalyLabel: string;
  replenishTimer: number;
  rareTimer: number;
  rareSpawnCount: number;
  activeRareHabitat: string | null;
  lastHabitatId: HabitatId | null;
  encounterSeq: number;
}

/**
 * Consistent gameplay encounter budgets across ALL graphics presets
 * (graphics settings scale rendering/shadows/VFX only, never gameplay rules).
 */
export function getExpeditionRegionalCap(
  _quality?: QualityTier,
  balance?: ExpeditionActivityBalance,
): number {
  return balance?.regionalCap ?? 24;
}

export function getExpeditionNearbyBudget(
  _quality?: QualityTier,
  balance?: ExpeditionActivityBalance,
): number {
  return balance?.nearbyBudget ?? 10;
}

export function createExpeditionDirectorState(
  balance?: ExpeditionActivityBalance,
): ExpeditionDirectorState {
  const b = balance ?? computeExpeditionBalance();
  return {
    huntKills: 0,
    huntTarget: b.huntTarget,
    activeEncounterId: null,
    activeEncounterExpectedCount: 0,
    activeEncounterSpawnedCount: 0,
    activeEncounterPendingCount: 0,
    activeEncounterDefeatedCount: 0,
    activeEncounterResolvedCount: 0,
    activeEncounterHasBoss: false,
    bossLifecycleStatus: 'NONE',
    encounterLedger: new Map(),
    anomalyLabel: '',
    replenishTimer: b.replenishMinSec + 1.0,
    rareTimer: 32.0,
    rareSpawnCount: 0,
    activeRareHabitat: null,
    lastHabitatId: null,
    encounterSeq: 1,
  };
}

export function resetExpeditionDirector(
  state: ExpeditionDirectorState,
  balance?: ExpeditionActivityBalance,
) {
  const b = balance ?? computeExpeditionBalance();
  state.huntKills = 0;
  state.huntTarget = b.huntTarget;
  state.activeEncounterId = null;
  state.activeEncounterExpectedCount = 0;
  state.activeEncounterSpawnedCount = 0;
  state.activeEncounterPendingCount = 0;
  state.activeEncounterDefeatedCount = 0;
  state.activeEncounterResolvedCount = 0;
  state.activeEncounterHasBoss = false;
  state.bossLifecycleStatus = 'NONE';
  state.encounterLedger.clear();
  state.anomalyLabel = '';
  state.replenishTimer = b.replenishMinSec + 1.0;
  state.rareTimer = 32.0;
  state.rareSpawnCount = 0;
  state.activeRareHabitat = null;
  state.lastHabitatId = null;
  state.encounterSeq = 1;
}

function syncActiveEncounterFields(
  director: ExpeditionDirectorState,
  rec: EncounterRecord,
): void {
  if (director.activeEncounterId !== rec.encounterId) return;
  director.activeEncounterExpectedCount = rec.expectedCount;
  director.activeEncounterSpawnedCount = rec.spawnedCount;
  director.activeEncounterPendingCount = rec.pendingCount;
  director.activeEncounterDefeatedCount = rec.defeatedCount;
  director.activeEncounterResolvedCount = rec.resolvedCount;
  director.activeEncounterHasBoss = rec.hasBoss;
  director.bossLifecycleStatus = rec.bossStatus;
}

/**
 * Registers or starts an authoritative required encounter in the ledger.
 * Ensures expected, pending, spawned, and resolved counts remain exact.
 */
export function beginTrackedEncounter(
  director: ExpeditionDirectorState,
  encounterId: string,
  stageTag: string,
  expectedCount: number,
  hasBoss = false,
): EncounterRecord {
  // Seal any prior active encounter so stale pending enemies cannot resolve or complete new stages
  if (director.activeEncounterId && director.activeEncounterId !== encounterId) {
    const prev = director.encounterLedger.get(director.activeEncounterId);
    if (prev) prev.sealed = true;
  }
  const safeExpected = Math.max(0, expectedCount);
  const rec: EncounterRecord = {
    encounterId,
    stageTag,
    expectedCount: safeExpected,
    spawnedCount: 0,
    pendingCount: safeExpected,
    defeatedCount: 0,
    resolvedCount: 0,
    spawnedEnemyIds: new Set<string>(),
    resolvedEnemyIds: new Set<string>(),
    hasBoss,
    bossStatus: hasBoss ? 'PENDING_SPAWN' : 'NONE',
    bossEnemyId: null,
    failedRecoverable: false,
    sealed: false,
  };
  director.encounterLedger.set(encounterId, rec);
  director.activeEncounterId = encounterId;
  syncActiveEncounterFields(director, rec);
  return rec;
}

/** Adds additional expected mandatory enemies (e.g. beacon/shrine guard waves) to an open encounter. */
export function addExpectedEncounterSpawns(
  director: ExpeditionDirectorState,
  encounterId: string | undefined,
  additionalCount: number,
  hasBoss = false,
): void {
  if (!encounterId || additionalCount <= 0) return;
  const rec = director.encounterLedger.get(encounterId);
  if (!rec || rec.sealed) return;
  rec.expectedCount += additionalCount;
  rec.pendingCount = Math.max(0, rec.expectedCount - rec.spawnedCount);
  if (hasBoss) {
    rec.hasBoss = true;
    if (rec.bossStatus === 'NONE') rec.bossStatus = 'PENDING_SPAWN';
  }
  syncActiveEncounterFields(director, rec);
}

/** Marks an encounter obsolete/sealed when its stage ends or restarts. */
export function sealEncounter(
  director: ExpeditionDirectorState,
  encounterId: string | null | undefined,
): void {
  if (!encounterId) return;
  const rec = director.encounterLedger.get(encounterId);
  if (rec) rec.sealed = true;
  if (director.activeEncounterId === encounterId) {
    director.activeEncounterId = null;
    director.activeEncounterExpectedCount = 0;
    director.activeEncounterSpawnedCount = 0;
    director.activeEncounterPendingCount = 0;
    director.activeEncounterDefeatedCount = 0;
    director.activeEncounterResolvedCount = 0;
    director.activeEncounterHasBoss = false;
    director.bossLifecycleStatus = 'NONE';
  }
}

/** Records the authoritative number (and optional IDs/boss status) of spawned creatures for an encounter. */
export function registerEncounterSpawn(
  director: ExpeditionDirectorState,
  encounterId: string | undefined,
  count: number,
  spawnedIds?: readonly string[],
  bossEnemyId?: string | null,
) {
  if (!encounterId || count <= 0) return;
  let rec = director.encounterLedger.get(encounterId);
  if (!rec) {
    rec = beginTrackedEncounter(
      director,
      encounterId,
      'DYNAMIC',
      count,
      Boolean(bossEnemyId),
    );
  }
  if (rec.sealed) return;

  if (spawnedIds && spawnedIds.length > 0) {
    for (let i = 0; i < spawnedIds.length; i++) {
      const id = spawnedIds[i];
      if (!rec.spawnedEnemyIds.has(id)) {
        rec.spawnedEnemyIds.add(id);
        rec.spawnedCount += 1;
      }
    }
  } else {
    rec.spawnedCount += count;
  }
  if (rec.expectedCount < rec.spawnedCount) {
    rec.expectedCount = rec.spawnedCount;
  }
  rec.pendingCount = Math.max(0, rec.expectedCount - rec.spawnedCount);
  if (bossEnemyId) {
    rec.hasBoss = true;
    rec.bossEnemyId = bossEnemyId;
    rec.bossStatus = 'SPAWNED';
    rec.failedRecoverable = false;
  }
  syncActiveEncounterFields(director, rec);
}

/** Transitions a spawned encounter boss into ACTIVE once combat/frame begins. */
export function activateEncounterBoss(
  director: ExpeditionDirectorState,
  encounterId: string | undefined,
  bossEnemyId: string,
): void {
  if (!encounterId) return;
  const rec = director.encounterLedger.get(encounterId);
  if (!rec || rec.sealed) return;
  if (
    rec.bossEnemyId === bossEnemyId &&
    (rec.bossStatus === 'SPAWNED' || rec.bossStatus === 'PENDING_SPAWN')
  ) {
    rec.bossStatus = 'ACTIVE';
    syncActiveEncounterFields(director, rec);
  }
}

/** Records a legitimate defeat of an encounter creature (idempotent per enemyId). */
export function registerEncounterEnemyDefeat(
  director: ExpeditionDirectorState,
  encounterId: string | undefined,
  enemyId: string,
  isBoss: boolean,
): void {
  if (!encounterId) return;
  const rec = director.encounterLedger.get(encounterId);
  if (!rec || rec.sealed) return;
  if (!rec.resolvedEnemyIds.has(enemyId)) {
    rec.resolvedEnemyIds.add(enemyId);
    rec.defeatedCount += 1;
    rec.resolvedCount += 1;
  }
  if (isBoss && (!rec.bossEnemyId || rec.bossEnemyId === enemyId)) {
    rec.bossStatus = 'DEFEATED';
    rec.failedRecoverable = false;
  }
  syncActiveEncounterFields(director, rec);
}

/** Marks an encounter/boss spawn as FAILED_RECOVERABLE so it never triggers premature victory. */
export function markEncounterFailedRecoverable(
  director: ExpeditionDirectorState,
  encounterId: string | undefined,
  isBoss = false,
): void {
  if (!encounterId) return;
  const rec = director.encounterLedger.get(encounterId);
  if (!rec || rec.sealed) return;
  rec.failedRecoverable = true;
  if (isBoss || rec.hasBoss) {
    rec.bossStatus = 'FAILED_RECOVERABLE';
  }
  syncActiveEncounterFields(director, rec);
}

/** True if point (x, z) is inside canal water (Z ~ 7) away from bridges */
export function isInCanalWater(x: number, z: number): boolean {
  if (z < 5.05 || z > 8.95) return false;
  if (Math.abs(x) < 2.25) return false;
  if (Math.abs(x + 10.5) < 1.15) return false;
  if (Math.abs(x - 10.5) < 1.35) return false;
  return true;
}

/** Checks if (x, z) sits inside a region's physical obstacle footprint with optional safety padding */
export function isInsideObstacle(
  x: number,
  z: number,
  pad = 0.65,
  region: ArenaThemeId = 'LANTERN_CROSSING',
): boolean {
  const obstacles = getRegionObstacles(region);
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (
      x > o.minX - pad &&
      x < o.maxX + pad &&
      z > o.minZ - pad &&
      z < o.maxZ + pad
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a candidate spawn point against walkable bounds, regional obstacles,
 * canal water, player proximity, existing alive creatures, AND already-accepted
 * pending spawns in the same batch.
 */
export function isValidExpeditionSpawn(
  x: number,
  z: number,
  playerX: number,
  playerZ: number,
  existingEnemies: readonly EnemyLogic[],
  minPlayerDist = 7.2,
  region: ArenaThemeId = 'LANTERN_CROSSING',
  pendingPositions?: ReadonlyArray<readonly [number, number]>,
  minCreatureDist = 1.9,
): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.abs(x) > 21.8 || Math.abs(z) > 21.8) return false;
  if (isInsideObstacle(x, z, 0.9, region)) return false;
  if (isInCanalWater(x, z)) return false;
  if (Math.hypot(x - playerX, z - playerZ) < minPlayerDist) return false;
  for (let i = 0; i < existingEnemies.length; i++) {
    const e = existingEnemies[i];
    if (!e.alive) continue;
    if (Math.hypot(e.x - x, e.z - z) < minCreatureDist) return false;
  }
  if (pendingPositions) {
    for (let i = 0; i < pendingPositions.length; i++) {
      const p = pendingPositions[i];
      if (Math.hypot(p[0] - x, p[1] - z) < minCreatureDist) return false;
    }
  }
  return true;
}

const FALLBACK_SAFE_ANCHORS: ReadonlyArray<readonly [number, number]> = [
  [0, -10.8],
  [0, -5.8],
  [0, -14.2],
  [-5.2, -8.8],
  [5.2, -8.8],
  [0, 1.4],
  [-5.5, 1.8],
  [5.5, 1.8],
  [0, 14.5],
  [-4.4, 15.2],
  [4.4, 15.2],
  [-5.5, 16.5],
  [5.5, 16.5],
  [0, -16.0],
  [-12.2, -9.2],
  [11.4, -9.6],
  [-14.5, 1.5],
  [14.0, 1.5],
  [-11.5, 16.5],
  [11.5, 16.5],
];

/**
 * Checks structural walkable safety only (in-bounds, outside region walls/obstacles, outside canal water).
 */
export function isWalkableArenaPoint(
  x: number,
  z: number,
  region: ArenaThemeId = 'LANTERN_CROSSING',
  obstaclePad = 0.9,
): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (Math.abs(x) > 21.6 || Math.abs(z) > 21.6) return false;
  if (isInsideObstacle(x, z, obstaclePad, region)) return false;
  if (isInCanalWater(x, z)) return false;
  return true;
}

/**
 * Finds and strictly validates a final spawn coordinate near (desiredX, desiredZ).
 * Guarantees the returned coordinate is inside arena bounds, outside every regional building/pillar,
 * out of canal water, away from Kael (>= minPlayerDist), and separated from other creatures.
 * When `isMandatory = true`, performs a Tier-3 full walkable-arena grid scan so mandatory encounter
 * enemies and bosses NEVER fall back to an unvalidated coordinate inside walls or water.
 */
export function findValidSpawnPoint(
  desiredX: number,
  desiredZ: number,
  region: ArenaThemeId,
  playerX: number,
  playerZ: number,
  existingEnemies: readonly EnemyLogic[],
  pendingPositions?: ReadonlyArray<readonly [number, number]>,
  minPlayerDist = 5.4,
  minCreatureDist = 1.8,
  isMandatory = false,
): [number, number] | null {
  const clampedX = Math.max(-21.6, Math.min(21.6, desiredX));
  const clampedZ = Math.max(-21.6, Math.min(21.6, desiredZ));

  if (
    isValidExpeditionSpawn(
      clampedX,
      clampedZ,
      playerX,
      playerZ,
      existingEnemies,
      minPlayerDist,
      region,
      pendingPositions,
      minCreatureDist,
    )
  ) {
    return [clampedX, clampedZ];
  }

  let baseX = clampedX;
  let baseZ = clampedZ;
  const distToPlayer = Math.hypot(baseX - playerX, baseZ - playerZ);
  if (distToPlayer < minPlayerDist) {
    const awayAng =
      distToPlayer > 0.05
        ? Math.atan2(baseZ - playerZ, baseX - playerX)
        : -Math.PI / 2;
    baseX = Math.max(
      -21.6,
      Math.min(21.6, playerX + Math.cos(awayAng) * (minPlayerDist + 0.8)),
    );
    baseZ = Math.max(
      -21.6,
      Math.min(21.6, playerZ + Math.sin(awayAng) * (minPlayerDist + 0.8)),
    );
  }

  const radii = [0, 1.4, 2.6, 4.0, 5.6, 7.4, 9.6];
  const dirs = 12;
  for (let rIdx = 0; rIdx < radii.length; rIdx++) {
    const rad = radii[rIdx];
    const stepCount = rad === 0 ? 1 : dirs;
    for (let d = 0; d < stepCount; d++) {
      const ang = (d / dirs) * Math.PI * 2;
      const cx = baseX + Math.cos(ang) * rad;
      const cz = baseZ + Math.sin(ang) * rad;
      if (
        isValidExpeditionSpawn(
          cx,
          cz,
          playerX,
          playerZ,
          existingEnemies,
          minPlayerDist,
          region,
          pendingPositions,
          minCreatureDist,
        )
      ) {
        return [cx, cz];
      }
    }
  }

  for (let i = 0; i < FALLBACK_SAFE_ANCHORS.length; i++) {
    const [ax, az] = FALLBACK_SAFE_ANCHORS[i];
    if (
      isValidExpeditionSpawn(
        ax,
        az,
        playerX,
        playerZ,
        existingEnemies,
        Math.min(minPlayerDist, 3.6),
        region,
        pendingPositions,
        minCreatureDist * 0.72,
      )
    ) {
      return [ax, az];
    }
  }

  if (!isMandatory) {
    return null;
  }

  // Tier-3 Mandatory Fallback: deterministic walkable arena grid search maximizing clearance
  // while strictly forbidding walls, obstacles, canal water, and out-of-bounds locations.
  let bestPt: [number, number] | null = null;
  let bestScore = -Infinity;
  for (let gx = -20.0; gx <= 20.0; gx += 2.5) {
    for (let gz = -20.0; gz <= 20.0; gz += 2.5) {
      if (!isWalkableArenaPoint(gx, gz, region, 0.9)) continue;
      const pDist = Math.hypot(gx - playerX, gz - playerZ);
      if (pDist < 2.2) continue;

      let minOtherDist = 20.0;
      for (let i = 0; i < existingEnemies.length; i++) {
        const e = existingEnemies[i];
        if (!e.alive) continue;
        const ed = Math.hypot(e.x - gx, e.z - gz);
        if (ed < minOtherDist) minOtherDist = ed;
      }
      if (pendingPositions) {
        for (let i = 0; i < pendingPositions.length; i++) {
          const p = pendingPositions[i];
          const pd = Math.hypot(p[0] - gx, p[1] - gz);
          if (pd < minOtherDist) minOtherDist = pd;
        }
      }
      if (minOtherDist < 0.85) continue;

      const distDesired = Math.hypot(gx - clampedX, gz - clampedZ);
      const score =
        Math.min(minOtherDist, 4.5) * 4.0 +
        Math.min(pDist, 7.0) * 1.5 -
        distDesired * 0.25;
      if (score > bestScore) {
        bestScore = score;
        bestPt = [gx, gz];
      }
    }
  }
  return bestPt;
}

/**
 * Resolves soft obstacle push-out for moving creatures so they never clip into or stall behind buildings.
 * Also keeps non-bridge creatures out of open canal water.
 */
export function resolveCreatureObstaclePush(
  enemy: {
    x: number;
    z: number;
    radius: number;
  },
  region: ArenaThemeId = 'LANTERN_CROSSING',
) {
  const obstacles = getRegionObstacles(region);
  const pad = Math.max(0.55, enemy.radius * 0.72);
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const minX = o.minX - pad;
    const maxX = o.maxX + pad;
    const minZ = o.minZ - pad;
    const maxZ = o.maxZ + pad;
    if (
      enemy.x > minX &&
      enemy.x < maxX &&
      enemy.z > minZ &&
      enemy.z < maxZ
    ) {
      const dLeft = enemy.x - minX;
      const dRight = maxX - enemy.x;
      const dTop = enemy.z - minZ;
      const dBottom = maxZ - enemy.z;
      const minD = Math.min(dLeft, dRight, dTop, dBottom);
      if (minD === dLeft) enemy.x = minX;
      else if (minD === dRight) enemy.x = maxX;
      else if (minD === dTop) enemy.z = minZ;
      else enemy.z = maxZ;
    }
  }

  if (isInCanalWater(enemy.x, enemy.z)) {
    enemy.z = enemy.z < 7.0 ? 5.0 : 9.0;
  }

  enemy.x = Math.max(-22.8, Math.min(22.8, enemy.x));
  enemy.z = Math.max(-22.8, Math.min(22.8, enemy.z));
}

/**
 * Prevents cinematic cameras from clipping through terrain, arena bounds, or regional buildings/pillars.
 */
export function clampCinematicCameraPosition(
  cam: {x: number; y: number; z: number},
  region: ArenaThemeId = 'LANTERN_CROSSING',
) {
  cam.y = Math.max(0.68, cam.y);
  cam.x = Math.max(-22.8, Math.min(22.8, cam.x));
  cam.z = Math.max(-22.8, Math.min(23.5, cam.z));
  const obstacles = getRegionObstacles(region);
  const pad = 0.72;
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const minX = o.minX - pad;
    const maxX = o.maxX + pad;
    const minZ = o.minZ - pad;
    const maxZ = o.maxZ + pad;
    if (
      cam.y < 3.6 &&
      cam.x > minX &&
      cam.x < maxX &&
      cam.z > minZ &&
      cam.z < maxZ
    ) {
      const dLeft = cam.x - minX;
      const dRight = maxX - cam.x;
      const dTop = cam.z - minZ;
      const dBottom = maxZ - cam.z;
      const minD = Math.min(dLeft, dRight, dTop, dBottom);
      if (minD === dLeft) cam.x = minX;
      else if (minD === dRight) cam.x = maxX;
      else if (minD === dTop) cam.z = minZ;
      else cam.z = maxZ;
    }
  }
}

/**
 * Initial living Expedition population: 16–18 creatures distributed in natural packs of 3–4
 * across all five regional habitats, strictly validated against region obstacles, water & stacking.
 */
export function buildInitialExpeditionPopulation(
  playerX: number,
  playerZ: number,
  rng: () => number = Math.random,
  region: ArenaThemeId = 'LANTERN_CROSSING',
  balance?: ExpeditionActivityBalance,
): ExpeditionSpawnSpec[] {
  const b = balance ?? computeExpeditionBalance();
  const specs: ExpeditionSpawnSpec[] = [];
  const accepted: Array<readonly [number, number]> = [];
  const habitats = getRegionHabitats(region);

  // Distribute 16–18 creatures across all 5 regional habitats (groups of 3–4 per habitat)
  const extraCount = Math.max(0, b.initialCount - 16);
  const plan: Array<{habId: HabitatId; count: number; hasEliteLeader?: boolean}> = [
    {habId: 'BLOSSOM_GROVE', count: 3},
    {habId: 'ANCIENT_COURTYARD', count: 4},
    {habId: 'SPIRIT_GARDEN', count: 3 + (extraCount >= 1 ? 1 : 0)},
    {habId: 'CRYSTAL_CLEARING', count: 3 + (extraCount >= 2 ? 1 : 0), hasEliteLeader: true},
    {habId: 'SANCTUARY_APPROACH', count: 3, hasEliteLeader: b.elitePackChance >= 0.22},
  ];
  const speciesOffset = Math.floor(rng() * 4);

  for (const item of plan) {
    const hab = habitats.find((h) => h.id === item.habId);
    if (!hab) continue;
    for (let j = 0; j < item.count; j++) {
      const pt = hab.spawnPoints[j % hab.spawnPoints.length];
      const valid = findValidSpawnPoint(
        pt[0],
        pt[1],
        region,
        playerX,
        playerZ,
        [],
        accepted,
        6.2,
        1.75,
      );
      if (!valid) continue;
      accepted.push(valid);
      const isLeader = Boolean(item.hasEliteLeader && j === 0 && rng() < b.elitePackChance + 0.35);
      const kind = isLeader
        ? hab.elitePool[Math.floor(rng() * hab.elitePool.length)]
        : hab.speciesPool[(j + speciesOffset) % hab.speciesPool.length];
      specs.push({
        kind,
        x: valid[0],
        z: valid[1],
        role: isLeader ? 'ELITE' : 'ROAMING',
        habitatId: hab.id,
        homeX: hab.centerX,
        homeZ: hab.centerZ,
        roamRadius: hab.roamRadius,
      });
    }
  }

  return specs;
}

/**
 * Builds tasteful ambient roaming habitat groups for Story chapters (3–6 creatures in side habitats)
 * so Story regions feel alive while never blocking objectives or disrupting quiet narrative moments.
 */
export function buildStoryAmbientPopulation(
  chapterId: StoryChapterId,
  region: ArenaThemeId,
  playerX: number,
  playerZ: number,
  existingEnemies: readonly EnemyLogic[],
  difficulty: DifficultyTier = 'NORMAL',
  rng: () => number = Math.random,
): ExpeditionSpawnSpec[] {
  const habitats = getRegionHabitats(region);
  const chosenIds: HabitatId[] =
    chapterId === 'CH1_WORLD_BROKE'
      ? ['BLOSSOM_GROVE', 'SPIRIT_GARDEN']
      : chapterId === 'CH4_MONSTER_MY_FACE'
        ? ['CRYSTAL_CLEARING']
        : ['BLOSSOM_GROVE', 'SPIRIT_GARDEN', 'CRYSTAL_CLEARING'];

  const perHab =
    chapterId === 'CH1_WORLD_BROKE'
      ? 2
      : difficulty === 'NIGHTMARE'
        ? 3
        : 2;

  const specs: ExpeditionSpawnSpec[] = [];
  const accepted: Array<readonly [number, number]> = [];
  for (const hId of chosenIds) {
    const hab = habitats.find((h) => h.id === hId);
    if (!hab) continue;
    for (let j = 0; j < perHab; j++) {
      const pt = hab.spawnPoints[(j + 1) % hab.spawnPoints.length];
      const valid = findValidSpawnPoint(
        pt[0],
        pt[1],
        region,
        playerX,
        playerZ,
        existingEnemies,
        accepted,
        8.2,
        1.9,
      );
      if (!valid) continue;
      accepted.push(valid);
      specs.push({
        kind: hab.speciesPool[j % hab.speciesPool.length],
        x: valid[0],
        z: valid[1],
        role: 'ROAMING',
        habitatId: hab.id,
        homeX: hab.centerX,
        homeZ: hab.centerZ,
        roamRadius: hab.roamRadius,
      });
    }
  }
  return specs;
}

const NEARBY_RADIUS = 16.0;

/**
 * Centralized Expedition replenishment & Rare/Elite Echo discovery tick.
 * Phase 4 balancing: packs of 3–5 creatures every 4–7 seconds, 10–12 nearby active budget,
 * 24–28 regional population cap, strictly obstacle/water/separation validated per spawn,
 * and consistent across all graphics presets.
 */
export function stepExpeditionDirector(
  director: ExpeditionDirectorState,
  enemies: readonly EnemyLogic[],
  stage: MissionStage,
  playerX: number,
  playerZ: number,
  quality: QualityTier,
  dt: number,
  rng: () => number = Math.random,
  region: ArenaThemeId = 'LANTERN_CROSSING',
  balance?: ExpeditionActivityBalance,
): {
  specs: ExpeditionSpawnSpec[];
  rareAnnouncement?: string;
} | null {
  if (stage !== 'EXPEDITION_HUNT' && stage !== 'EXPEDITION_ANOMALY') {
    return null;
  }

  const b = balance ?? computeExpeditionBalance();

  let totalAlive = 0;
  let nearbyActive = 0;
  let rareAlive = false;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive) continue;
    totalAlive += 1;
    if (e.role === 'RARE' || e.isRare) rareAlive = true;
    if (Math.hypot(e.x - playerX, e.z - playerZ) < NEARBY_RADIUS) {
      nearbyActive += 1;
    }
  }

  if (!rareAlive) {
    director.activeRareHabitat = null;
  }

  const regionalCap = getExpeditionRegionalCap(quality, b);
  const nearbyCap = getExpeditionNearbyBudget(quality, b);

  director.replenishTimer -= dt;
  if (!rareAlive) {
    director.rareTimer -= dt;
  }

  const canSpawnMore =
    totalAlive < regionalCap && nearbyActive < nearbyCap;
  if (!canSpawnMore) return null;

  const wantRare =
    !rareAlive &&
    director.rareSpawnCount < b.maxRareSpawns &&
    director.rareTimer <= 0;

  const lowPopulationRefill = totalAlive <= 8 && director.replenishTimer <= 1.8;
  const scheduledRefill = director.replenishTimer <= 0;

  if (!wantRare && !lowPopulationRefill && !scheduledRefill) {
    return null;
  }

  const habitats = getRegionHabitats(region);
  const ambientHabitats = habitats.filter((h) => h.allowAmbientReplenish);

  let targetHab: HabitatZone;
  if (wantRare) {
    const rareCandidateHabs = ambientHabitats.filter(
      (h) => h.id === 'CRYSTAL_CLEARING' || h.id === 'SPIRIT_GARDEN',
    );
    targetHab =
      rareCandidateHabs[Math.floor(rng() * rareCandidateHabs.length)] ??
      ambientHabitats[0];
  } else {
    const eligible = ambientHabitats.filter((h) => {
      if (h.id === director.lastHabitatId) return false;
      const d = Math.hypot(h.centerX - playerX, h.centerZ - playerZ);
      return d >= 8.0 && d <= 28.0;
    });
    const pool = eligible.length > 0 ? eligible : ambientHabitats;
    targetHab = pool[Math.floor(rng() * pool.length)];
  }

  const remainingRegional = Math.max(0, regionalCap - totalAlive);
  const packSpan = Math.max(0, b.packMax - b.packMin);
  const rolledPack =
    wantRare
      ? 3
      : b.packMin + Math.floor(rng() * (packSpan + 1));
  const desiredPack = Math.max(1, Math.min(remainingRegional, rolledPack));
  const includeEliteLeader = !wantRare && rng() < b.elitePackChance;

  const specs: ExpeditionSpawnSpec[] = [];
  const acceptedPositions: Array<readonly [number, number]> = [];
  let runningTotal = totalAlive;
  let runningNearby = nearbyActive;

  for (let i = 0; i < desiredPack; i++) {
    if (runningTotal >= regionalCap) break;

    const basePt = targetHab.spawnPoints[i % targetHab.spawnPoints.length];
    const jitterX = (rng() - 0.5) * 1.6;
    const jitterZ = (rng() - 0.5) * 1.6;

    const candidate = findValidSpawnPoint(
      basePt[0] + jitterX,
      basePt[1] + jitterZ,
      region,
      playerX,
      playerZ,
      enemies,
      acceptedPositions,
      6.8,
      1.75,
    );
    if (!candidate) continue;

    const isNearby =
      Math.hypot(candidate[0] - playerX, candidate[1] - playerZ) < NEARBY_RADIUS;
    if (isNearby && runningNearby >= nearbyCap) {
      continue;
    }

    const isRareUnit = wantRare && i === 0;
    const isEliteUnit = !isRareUnit && includeEliteLeader && i === 0;
    const kind = isRareUnit
      ? targetHab.rarePool[Math.floor(rng() * targetHab.rarePool.length)]
      : isEliteUnit
        ? targetHab.elitePool[Math.floor(rng() * targetHab.elitePool.length)]
        : targetHab.speciesPool[
            Math.floor(rng() * targetHab.speciesPool.length)
          ];

    acceptedPositions.push(candidate);
    runningTotal += 1;
    if (isNearby) runningNearby += 1;

    specs.push({
      kind,
      x: candidate[0],
      z: candidate[1],
      role: isRareUnit ? 'RARE' : isEliteUnit ? 'ELITE' : 'ROAMING',
      habitatId: targetHab.id,
      isRare: isRareUnit,
      homeX: targetHab.centerX,
      homeZ: targetHab.centerZ,
      roamRadius: targetHab.roamRadius,
    });
  }

  if (specs.length === 0) {
    director.replenishTimer = 2.5;
    return null;
  }

  director.lastHabitatId = targetHab.id;
  director.replenishTimer =
    b.replenishMinSec + rng() * (b.replenishMaxSec - b.replenishMinSec);

  if (wantRare && specs.some((s) => s.isRare)) {
    const rareUnit = specs.find((s) => s.isRare)!;
    const rareLabel = rareUnit.kind
      .split('_')
      .map((w) => w[0] + w.slice(1).toLowerCase())
      .join(' ');
    director.rareSpawnCount += 1;
    director.rareTimer = 38.0 + rng() * 18.0;
    director.activeRareHabitat = targetHab.name;
    return {
      specs,
      rareAnnouncement: `A Rare ${rareLabel} has appeared in ${targetHab.name}!`,
    };
  }

  return {specs};
}

/** Builds a tagged Objective Anomaly Encounter owned by a dedicated encounterId (roamers never block it!) */
export function buildAnomalyEncounter(
  director: ExpeditionDirectorState,
  rng: () => number = Math.random,
): {
  encounterId: string;
  label: string;
  specs: ExpeditionSpawnSpec[];
} {
  const encounterId = `exp-anomaly-${director.encounterSeq++}`;
  director.activeEncounterId = encounterId;
  director.activeEncounterSpawnedCount = 0;
  const anomalyIdx = Math.floor(rng() * 5);

  let specs: ExpeditionSpawnSpec[];
  if (anomalyIdx === 0) {
    director.anomalyLabel = 'Ember Pack & Ravager Alpha';
    specs = [
      {kind: 'RAVAGER', x: 0, z: -12.5, role: 'ELITE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'EMBER_FOX', x: -4.8, z: -9.5, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'EMBER_FOX', x: 4.8, z: -9.5, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'SHARDHOUND', x: 0, z: -8.2, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
    ];
  } else if (anomalyIdx === 1) {
    director.anomalyLabel = 'Thorn Guardian Grove Surge';
    specs = [
      {kind: 'THORN_GUARDIAN', x: 0, z: -11.5, role: 'ELITE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'DREAM_WEAVER', x: -5.2, z: -8.6, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'BLOOM', x: 5.2, z: -8.6, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'LAMENT', x: 0, z: -15.4, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
    ];
  } else if (anomalyIdx === 2) {
    director.anomalyLabel = 'Crystal Scarab Phalanx';
    specs = [
      {kind: 'CRYSTAL_SCARAB', x: -4.2, z: -9.8, role: 'ELITE', encounterId, habitatId: 'CRYSTAL_CLEARING'},
      {kind: 'CRYSTAL_SCARAB', x: 4.2, z: -9.8, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'MIMIC', x: 0, z: -12.4, role: 'RARE', isRare: true, encounterId, habitatId: 'CRYSTAL_CLEARING'},
      {kind: 'HOLLOW', x: 0, z: -8.0, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
    ];
  } else if (anomalyIdx === 3) {
    director.anomalyLabel = 'Rare Astral Serpent Convergence';
    specs = [
      {kind: 'ASTRAL_SERPENT', x: 0, z: -11.8, role: 'RARE', isRare: true, encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'DREAM_WEAVER', x: -4.8, z: -8.8, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'DREAM_WEAVER', x: 4.8, z: -8.8, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
    ];
  } else {
    director.anomalyLabel = 'Sanctuary Sentinel Guard';
    specs = [
      {kind: 'SENTINEL', x: 0, z: -10.5, role: 'ELITE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'WRAITH', x: -5.2, z: -8.2, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'EMBER_FOX', x: 5.2, z: -8.2, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
      {kind: 'HOLLOW', x: -1.6, z: -13.4, role: 'OBJECTIVE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
    ];
  }

  beginTrackedEncounter(
    director,
    encounterId,
    'EXPEDITION_ANOMALY',
    specs.length,
    false,
  );
  return {
    encounterId,
    label: director.anomalyLabel,
    specs,
  };
}

export function buildGuardianEncounter(director: ExpeditionDirectorState): {
  encounterId: string;
  specs: ExpeditionSpawnSpec[];
} {
  const encounterId = `exp-guardian-${director.encounterSeq++}`;
  const specs: ExpeditionSpawnSpec[] = [
    {
      kind: 'MOURNING_KING',
      x: 0,
      z: -11.8,
      role: 'GUARDIAN',
      encounterId,
      habitatId: 'SANCTUARY_APPROACH',
    },
  ];
  beginTrackedEncounter(director, encounterId, 'EXPEDITION_BOSS', specs.length, true);
  return {encounterId, specs};
}

export function buildBonusRiskEncounter(director: ExpeditionDirectorState): {
  encounterId: string;
  specs: ExpeditionSpawnSpec[];
} {
  const encounterId = `exp-risk-${director.encounterSeq++}`;
  const specs: ExpeditionSpawnSpec[] = [
    {kind: 'RAVAGER', x: -4.8, z: -11.8, role: 'ELITE', isRare: true, encounterId, habitatId: 'SANCTUARY_APPROACH'},
    {kind: 'THORN_GUARDIAN', x: 4.8, z: -11.8, role: 'ELITE', encounterId, habitatId: 'SANCTUARY_APPROACH'},
    {kind: 'ASTRAL_SERPENT', x: 0, z: -15.4, role: 'RARE', isRare: true, encounterId, habitatId: 'SANCTUARY_APPROACH'},
  ];
  beginTrackedEncounter(director, encounterId, 'EXPEDITION_BONUS_RISK', specs.length, false);
  return {encounterId, specs};
}

/** Counts remaining alive creatures belonging specifically to a required encounterId (for HUD display). */
export function countAliveForEncounter(
  enemies: readonly EnemyLogic[],
  encounterId: string | null,
): number {
  if (!encounterId) return 0;
  let count = 0;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.alive && e.encounterId === encounterId) count += 1;
  }
  return count;
}

/**
 * Strictly determines whether the specified (or active) required encounter has been legitimately cleared.
 * Checks expected, pending, spawned, resolved, boss lifecycle, and live enemy counts so partially
 * initialized encounters with pending mandatory spawns NEVER clear prematurely.
 */
export function isRequiredEncounterCleared(
  enemies: readonly EnemyLogic[],
  director: ExpeditionDirectorState,
  encounterIdOverride?: string | null,
  pendingMandatoryForEncounter = 0,
): boolean {
  const encId = encounterIdOverride ?? director.activeEncounterId;
  if (!encId) return false;

  const rec = director.encounterLedger.get(encId);
  if (!rec || rec.sealed || rec.failedRecoverable) {
    return false;
  }
  if (
    rec.expectedCount <= 0 ||
    pendingMandatoryForEncounter > 0 ||
    rec.pendingCount > 0 ||
    rec.spawnedCount < rec.expectedCount ||
    rec.resolvedCount < rec.expectedCount
  ) {
    return false;
  }
  if (rec.hasBoss && rec.bossStatus !== 'DEFEATED') {
    return false;
  }
  return countAliveForEncounter(enemies, encId) === 0;
}

/**
 * Computes a valid navigable waypoint for the Warden Compass so players are guided
 * across valid bridges rather than straight into impassable canal water.
 */
export function computeValidRouteWaypoint(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  memoryRealmActive: boolean,
  region: ArenaThemeId = 'LANTERN_CROSSING',
): {
  x: number;
  z: number;
  routeHint: string;
} {
  const crossesSouthToNorth = fromZ > 8.6 && toZ < 5.4;
  const crossesNorthToSouth = fromZ < 5.4 && toZ > 8.6;
  const mainBridgeName =
    region === 'MOON_GARDEN'
      ? 'Moonbeam Bridge'
      : region === 'CRIMSON_SHRINE'
        ? 'Ember Bridge'
        : region === 'FORGOTTEN_STATION'
          ? 'Overpass Bridge'
          : region === 'GLASS_SANCTUARY'
            ? 'Crystal Bridge'
            : 'Celestial Bridge';

  if (crossesSouthToNorth || crossesNorthToSouth) {
    const crossings: Array<{x: number; z: number; name: string}> = [
      {x: 0, z: 7.0, name: mainBridgeName},
      {x: -10.5, z: 7.0, name: 'West Stones'},
    ];
    if (memoryRealmActive) {
      crossings.push({x: 10.5, z: 7.0, name: 'Spectral Bridge'});
    }
    let best = crossings[0];
    let bestCost = Infinity;
    for (const c of crossings) {
      const cost =
        Math.hypot(c.x - fromX, c.z - fromZ) +
        Math.hypot(toX - c.x, toZ - c.z);
      if (cost < bestCost) {
        bestCost = cost;
        best = c;
      }
    }
    return {
      x: best.x,
      z: best.z,
      routeHint: `Cross ${best.name} ${crossesSouthToNorth ? 'north' : 'south'}`,
    };
  }

  return {x: toX, z: toZ, routeHint: ''};
}

/** Returns at most ONE concise optional discovery with distance & icon so HUD stays uncluttered */
export function getExpeditionOptionalDiscovery(opts: {
  playerX: number;
  playerZ: number;
  activeRareHabitat: string | null;
  rarePos?: [number, number] | null;
  wrathBarrierBroken: boolean;
  hiddenArtifactAvailable: boolean;
  memoryNoteCollected: boolean;
  memoryShrineReady: boolean;
  lastFlowerViewed: boolean;
}): {
  text: string;
  distM: number;
  icon: 'fragment' | 'boss' | 'flower' | 'lantern' | 'shards';
} {
  if (opts.activeRareHabitat) {
    const dist = opts.rarePos
      ? Math.round(
          Math.hypot(
            opts.rarePos[0] - opts.playerX,
            opts.rarePos[1] - opts.playerZ,
          ),
        )
      : 0;
    return {
      text: `Rare Echo · ${opts.activeRareHabitat}`,
      distM: dist,
      icon: 'boss',
    };
  }
  const candidates: Array<{
    text: string;
    x: number;
    z: number;
    icon: 'fragment' | 'boss' | 'flower' | 'lantern' | 'shards';
  }> = [];
  if (opts.hiddenArtifactAvailable) {
    candidates.push({
      text: 'Hidden Shrine Relic · East',
      x: 16.5,
      z: -2.0,
      icon: 'fragment',
    });
  }
  if (!opts.wrathBarrierBroken) {
    candidates.push({
      text: 'Wrath Seal · West [Rage]',
      x: -14.5,
      z: 1.5,
      icon: 'shards',
    });
  }
  if (!opts.memoryNoteCollected) {
    candidates.push({
      text: 'Festival Memory · SE Canal [Sorrow]',
      x: 14.5,
      z: 10.5,
      icon: 'lantern',
    });
  }
  if (opts.memoryShrineReady) {
    candidates.push({
      text: 'Memory Shrine · NW [Sorrow]',
      x: -14.5,
      z: -11.5,
      icon: 'fragment',
    });
  }
  if (!opts.lastFlowerViewed) {
    candidates.push({
      text: 'Quiet Blossom · South Steps',
      x: -5.6,
      z: 11.4,
      icon: 'flower',
    });
  }
  if (candidates.length === 0) {
    return {text: '', distM: 0, icon: 'fragment'};
  }
  let nearest = candidates[0];
  let bestD = Math.hypot(nearest.x - opts.playerX, nearest.z - opts.playerZ);
  for (let i = 1; i < candidates.length; i++) {
    const d = Math.hypot(
      candidates[i].x - opts.playerX,
      candidates[i].z - opts.playerZ,
    );
    if (d < bestD) {
      bestD = d;
      nearest = candidates[i];
    }
  }
  return {
    text: nearest.text,
    distM: Math.round(bestD),
    icon: nearest.icon,
  };
}

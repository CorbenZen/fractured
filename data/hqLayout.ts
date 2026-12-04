export type HqStationId =
  | 'PORTAL'
  | 'WORKSHOP'
  | 'MISSIONS'
  | 'ARCHIVE'
  | 'TRAINING'
  | 'RESTORE';

export type HqNpcId = 'REI' | 'NOVA' | 'MIRA' | 'ASH';

export type HqPeacefulSpotId =
  | 'TREE_OF_TOMORROW'
  | 'LOTUS_POND'
  | 'OBSERVATION_TERRACE';

export interface HqColliderBox {
  /** Center position in world space [x, y, z] */
  pos: [number, number, number];
  /** Half-extents [hx, hy, hz] for Rapier CuboidCollider */
  halfExtents: [number, number, number];
}

export interface HqStationConfig {
  id: HqStationId;
  displayName: string;
  subtitle: string;
  actionLabel: string;
  icon: 'portal' | 'forge' | 'guild' | 'archive' | 'dojo' | 'garden';
  buildingPos: [number, number, number];
  buildingRotY: number;
  entrancePos: [number, number, number];
  interactRadius: number;
  promptHeight: number;
  colliders: HqColliderBox[];
}

export interface HqNpcConfig {
  id: HqNpcId;
  name: string;
  role: string;
  actionLabel: string;
  position: [number, number, number];
  rotationY: number;
  interactRadius: number;
  coatColor: string;
  hairColor: string;
  eyeColor: string;
  accentColor: string;
  pose: 'WARDEN_BLADE' | 'WARDEN_ORB' | 'ARCHIVIST';
  characterId: 'REI' | 'NOVA' | 'MIRA' | 'ASH';
}

export interface PeacefulDialogueBeat {
  speaker: 'RAGE' | 'SORROW' | 'CONVERGENCE';
  mood: string;
  line: string;
  duration: number;
}

export interface HqPeacefulSpotConfig {
  id: HqPeacefulSpotId;
  displayName: string;
  actionLabel: string;
  position: [number, number, number];
  interactRadius: number;
  /** Each entry is a sequence of individual speaker beats so Rage and Sorrow never merge into one wrong box */
  conversations: PeacefulDialogueBeat[][];
}

/** Shared Training Dummy position so WardenHQ visuals & Game.tsx hit detection never diverge */
export const HQ_DUMMY_POS: readonly [number, number, number] = [8.6, 0, 5.8];

/** Spawn position in Warden Haven (south edge of Central Plaza facing north toward The Tree of Tomorrow & Fracture Gate) */
export const HQ_SPAWN_POS: readonly [number, number, number] = [0, 0, 3.1];

/** Central Plaza landmark center & compact solid collider */
export const HQ_PLAZA_CENTER: readonly [number, number, number] = [0, 0, -0.5];
export const HQ_PLAZA_COLLIDER: HqColliderBox = {
  pos: [0, 1.2, -0.5],
  halfExtents: [1.38, 1.2, 1.38],
};

/** Decorative Village Perimeter Colliders (Cottages & Lotus Pond keep roads & bridge wide open) */
export const HQ_DECOR_COLLIDERS: readonly HqColliderBox[] = [
  // NW Residential Cottage
  {pos: [-11.6, 2.0, -10.8], halfExtents: [2.1, 2.0, 1.8]},
  // NE Residential Cottage
  {pos: [11.6, 2.0, -10.8], halfExtents: [2.1, 2.0, 1.8]},
  // Lotus Pond side barriers (leaving the arched wooden bridge wide open in center [-1.2..1.2])
  {pos: [-2.45, 0.5, 9.15], halfExtents: [1.15, 0.5, 0.65]},
  {pos: [2.45, 0.5, 9.15], halfExtents: [1.15, 0.5, 0.65]},
];

/**
 * Authoritative shared layout for Warden Haven — The Village of Tomorrow.
 * Both WardenHQ.tsx (3D structures & Rapier colliders) and Game.tsx (proximity interaction)
 * consume these exact positions so entrances, walls, and prompts stay 100% synchronized.
 */
export const HQ_STATIONS: readonly HqStationConfig[] = [
  {
    id: 'PORTAL',
    displayName: 'Celestial Passage',
    subtitle: 'Fracture Gate',
    actionLabel: 'Enter Fracture Gate',
    icon: 'portal',
    buildingPos: [0, 0, -10.8],
    buildingRotY: 0,
    entrancePos: [0, 0, -8.4],
    interactRadius: 2.9,
    promptHeight: 4.9,
    colliders: [
      {pos: [-2.75, 2.4, -10.8], halfExtents: [0.68, 2.4, 0.72]},
      {pos: [2.75, 2.4, -10.8], halfExtents: [0.68, 2.4, 0.72]},
      {pos: [0, 2.4, -11.9], halfExtents: [2.8, 2.4, 0.45]},
    ],
  },
  {
    id: 'WORKSHOP',
    displayName: 'Ember Workshop',
    subtitle: 'Weapon Forge',
    actionLabel: 'Open Ember Workshop',
    icon: 'forge',
    buildingPos: [-10.8, 0, -2.2],
    buildingRotY: Math.PI / 2,
    entrancePos: [-8.0, 0, -2.0],
    interactRadius: 2.85,
    promptHeight: 3.1,
    colliders: [{pos: [-11.3, 2.0, -2.2], halfExtents: [1.65, 2.0, 2.5]}],
  },
  {
    id: 'MISSIONS',
    displayName: 'Warden Hall',
    subtitle: 'Mission Guild',
    actionLabel: 'Open Mission Board',
    icon: 'guild',
    buildingPos: [10.8, 0, -2.2],
    buildingRotY: -Math.PI / 2,
    entrancePos: [8.0, 0, -2.0],
    interactRadius: 2.85,
    promptHeight: 3.1,
    colliders: [{pos: [11.3, 2.2, -2.2], halfExtents: [1.65, 2.2, 2.5]}],
  },
  {
    id: 'ARCHIVE',
    displayName: 'House of Memories',
    subtitle: 'Archive Library',
    actionLabel: 'Open House of Memories',
    icon: 'archive',
    buildingPos: [-10.4, 0, 6.8],
    buildingRotY: Math.PI / 2,
    entrancePos: [-7.6, 0, 6.6],
    interactRadius: 2.85,
    promptHeight: 3.1,
    colliders: [{pos: [-11.0, 2.1, 6.8], halfExtents: [1.65, 2.1, 2.4]}],
  },
  {
    id: 'TRAINING',
    displayName: 'Unbroken Courtyard',
    subtitle: 'Training Dojo',
    actionLabel: 'Enter Training Arena',
    icon: 'dojo',
    buildingPos: [9.8, 0, 6.4],
    buildingRotY: -Math.PI / 2,
    entrancePos: [8.4, 0, 5.8],
    interactRadius: 3.0,
    promptHeight: 2.8,
    colliders: [{pos: [12.3, 1.8, 6.4], halfExtents: [0.6, 1.8, 2.9]}],
  },
  {
    id: 'RESTORE',
    displayName: 'Garden of Tomorrow',
    subtitle: 'Healing Garden',
    actionLabel: 'Open Memory Restoration',
    icon: 'garden',
    buildingPos: [0, 0, 10.2],
    buildingRotY: Math.PI,
    entrancePos: [0, 0, 8.0],
    interactRadius: 2.9,
    promptHeight: 3.0,
    colliders: [{pos: [0, 1.6, 11.4], halfExtents: [1.45, 1.6, 1.0]}],
  },
];

export const HQ_NPCS: readonly HqNpcConfig[] = [
  {
    id: 'NOVA',
    name: 'Warden Nova',
    role: 'Master Smith',
    actionLabel: 'Talk to Warden Nova',
    position: [-6.7, 0, -4.1],
    rotationY: 0.72,
    interactRadius: 2.35,
    coatColor: '#304D3D',
    hairColor: '#E8C58E',
    eyeColor: '#8AC9CE',
    accentColor: '#A47C5D',
    pose: 'WARDEN_ORB',
    characterId: 'NOVA',
  },
  {
    id: 'REI',
    name: 'Warden Rei',
    role: 'Vanguard Rival',
    actionLabel: 'Talk to Warden Rei',
    position: [6.7, 0, -4.1],
    rotationY: -0.72,
    interactRadius: 2.35,
    coatColor: '#3D2E5C',
    hairColor: '#E2E8F0',
    eyeColor: '#8AC9CE',
    accentColor: '#E8C58E',
    pose: 'WARDEN_BLADE',
    characterId: 'REI',
  },
  {
    id: 'MIRA',
    name: 'Warden Mira',
    role: 'Chief Archivist',
    actionLabel: 'Talk to Warden Mira',
    position: [-6.6, 0, 4.4],
    rotationY: 2.25,
    interactRadius: 2.35,
    coatColor: '#365874',
    hairColor: '#7A4232',
    eyeColor: '#F3CE80',
    accentColor: '#D88DA4',
    pose: 'ARCHIVIST',
    characterId: 'MIRA',
  },
  {
    id: 'ASH',
    name: 'Veteran Ash',
    role: 'Dojo Mentor',
    actionLabel: 'Talk to Veteran Ash',
    position: [5.9, 0, 4.4],
    rotationY: -2.25,
    interactRadius: 2.35,
    coatColor: '#692C33',
    hairColor: '#A4B0BE',
    eyeColor: '#F27B52',
    accentColor: '#E8C58E',
    pose: 'WARDEN_BLADE',
    characterId: 'ASH',
  },
];

/** Optional Peaceful Moments in Warden Haven (properly separated per-speaker dialogue beats) */
export const HQ_PEACEFUL_SPOTS: readonly HqPeacefulSpotConfig[] = [
  {
    id: 'TREE_OF_TOMORROW',
    displayName: 'The Tree of Tomorrow',
    actionLabel: 'Rest Beneath The Tree of Tomorrow',
    position: [0, 0, 1.35],
    interactRadius: 2.15,
    conversations: [
      [
        {
          speaker: 'RAGE',
          mood: 'Reflective',
          line: 'We spent all that time fighting, and this is what we built?',
          duration: 3.1,
        },
        {
          speaker: 'SORROW',
          mood: 'Warm',
          line: 'A place where nobody has to fight for a moment.',
          duration: 3.0,
        },
        {
          speaker: 'RAGE',
          mood: 'Quiet',
          line: '...Not bad.',
          duration: 2.2,
        },
      ],
      [
        {
          speaker: 'SORROW',
          mood: 'Warm',
          line: 'Listen to the blossoms in the evening wind. Even broken roots learn to bloom again.',
          duration: 3.6,
        },
        {
          speaker: 'RAGE',
          mood: 'Determined',
          line: 'Then we make sure nothing ever tears these roots up again.',
          duration: 3.0,
        },
      ],
    ],
  },
  {
    id: 'LOTUS_POND',
    displayName: 'Lotus Pond',
    actionLabel: 'Sit Beside the Lotus Pond',
    position: [-2.8, 0, 7.6],
    interactRadius: 2.1,
    conversations: [
      [
        {
          speaker: 'SORROW',
          mood: 'Calm',
          line: 'The ripples fade quickly when you stop striking the water. Thank you for letting us breathe.',
          duration: 3.6,
        },
        {
          speaker: 'RAGE',
          mood: 'Quiet',
          line: 'Hmph... fine. Five minutes by the pond. Then we check the forge.',
          duration: 3.0,
        },
      ],
    ],
  },
  {
    id: 'OBSERVATION_TERRACE',
    displayName: 'Observation Terrace',
    actionLabel: 'Look Out Over the Valley',
    position: [-5.4, 0, -12.6],
    interactRadius: 2.3,
    conversations: [
      [
        {
          speaker: 'CONVERGENCE',
          mood: 'Hopeful',
          line: 'Lantern lights along the distant ridge... People are rebuilding out there too.',
          duration: 3.4,
        },
        {
          speaker: 'SORROW',
          mood: 'Determined',
          line: 'The fracture in the sky still watches us, yet the valley stays warm beneath the sunset.',
          duration: 3.5,
        },
      ],
    ],
  },
];

/** Resolves the readable village district/landmark title for the clean Warden Haven HUD */
export function getHqZoneName(x: number, z: number): string {
  if (z < -7.2 && Math.abs(x) < 4.8) return 'CELESTIAL PASSAGE · FRACTURE GATE';
  if (z < -10.5 && Math.abs(x) >= 4.8) return 'OBSERVATION TERRACE';
  if (x < -6.2 && z < 2.2) return 'EMBER WORKSHOP';
  if (x > 6.2 && z < 2.2) return 'WARDEN HALL';
  if (x < -5.8 && z >= 2.2) return 'HOUSE OF MEMORIES';
  if (x > 5.5 && z >= 2.2) return 'UNBROKEN COURTYARD';
  if (z > 6.6 && Math.abs(x) <= 5.5) return 'GARDEN OF TOMORROW';
  if (Math.hypot(x - HQ_PLAZA_CENTER[0], z - HQ_PLAZA_CENTER[2]) < 5.6)
    return 'THE TREE OF TOMORROW · CENTRAL PLAZA';
  return 'WARDEN HAVEN';
}

export function isInHqTrainingZone(x: number, z: number): boolean {
  return x > 5.2 && z > 2.4;
}

export function isOnHqWoodenFloor(x: number, z: number): boolean {
  // Training Dojo wooden platform, Archive veranda, or Lotus Pond arched bridge
  if (x > 6.1 && z > 3.1) return true;
  if (Math.abs(x) < 1.3 && z > 8.0 && z < 10.3) return true;
  if (x < -7.8 && z > 4.6 && z < 9.0) return true;
  return false;
}

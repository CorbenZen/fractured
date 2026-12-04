import type {
  AbyssUpgradeDef,
  DifficultyTier,
  EchoImprintDef,
  EnemyKind,
  GameMode,
  HqUpgradeId,
  JournalEntryDef,
  MemoryFragmentDef,
  MemoryFragmentId,
  PlayerProgression,
  RegionAtlasDef,
  StoryChapterDef,
  TechniqueId,
  WardenProfileDef,
  WeaponId,
} from '../types';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  archetype: string;
  playstyleLabel: string;
  lore?: string;
  rageFormName?: string;
  sorrowFormName?: string;
  convergenceFormName?: string;
  rageStyle: string;
  sorrowStyle: string;
  rageComboPreview: string;
  sorrowComboPreview: string;
  heavyPreview: string;
  convergenceStyle: string;
  masteryPerk: string;
  baseDamage: number;
  attackCdRage: number;
  attackCdSorrow: number;
  reach: number;
  armorBreakMult: number;
  projectileSpeed: number;
  projectileRadius: number;
  craftShards: number;
  requiresStory?: boolean;
  requiresBoss?: boolean;
  requiredWardenLevel?: number;
}

/** Balanced weapon upgrade & mastery damage multiplier (1.0x at Lv1/Rank1 -> 1.92x at Lv10/Rank5). */
export function computeWeaponUpgradeMult(
  level = 1,
  masteryRank = 1,
): number {
  const safeLvl = Math.max(1, Math.min(10, Math.round(level)));
  const safeRank = Math.max(1, Math.min(5, Math.round(masteryRank)));
  return 1 + (safeLvl - 1) * 0.08 + (safeRank - 1) * 0.05;
}

export function computeEffectiveWeaponDamage(
  baseDamage: number,
  level = 1,
  masteryRank = 1,
): number {
  return Math.round(baseDamage * computeWeaponUpgradeMult(level, masteryRank));
}

/** Balanced single-currency weapon upgrade schedule (Echo Shards only). */
export function getWeaponUpgradeCost(currentLevel: number): number {
  const lvl = Math.max(1, currentLevel);
  if (lvl === 1) return 60;
  if (lvl === 2) return 110;
  if (lvl === 3) return 175;
  if (lvl === 4) return 250;
  return 250 + (lvl - 4) * 110;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  KATANA: {
    id: 'KATANA',
    name: 'Echo Katana',
    archetype: 'Signature Dual-Form Blade',
    playstyleLabel: 'Signature · Balanced',
    lore: 'Forged from a single fragment of the fractured world, the blade answers to two voices. In the hands of Rage, it becomes an instrument of courage. In the hands of Sorrow, an instrument of mercy. Yet the blade itself has never chosen between them.',
    rageFormName: 'CRIMSON WRATH',
    sorrowFormName: 'SILENT MERCY',
    convergenceFormName: 'HARMONY — THE UNBROKEN SOUL',
    rageStyle: 'Crimson Wrath: Commanding obsidian greatsword sweeps, diagonal cleaves, and a monumental cross-sever finisher.',
    sorrowStyle: 'Silent Mercy: Disciplined curved katana precision, fluid circular arcs, and piercing Echo Blade waves.',
    rageComboPreview: 'Wide Horizontal Sweep → Diagonal Greatsword Cleave → Monumental Cross-Sever',
    sorrowComboPreview: 'Precise Rising Cut → Fluid Circular Slash → Controlled Crescent Finisher',
    heavyPreview: 'Dual Crescent Severance: Coiled greatsword cleave (Rage) or drawn crescent wave (Sorrow)',
    convergenceStyle: 'Harmony — The Unbroken Soul: Unites Crimson Wrath’s commanding form with Silent Mercy’s grace across melee and range.',
    masteryPerk: 'Rank 2+: Evolves blade engravings & crest; 3rd-hit finisher fires a piercing resonance wave',
    baseDamage: 24,
    attackCdRage: 0.29,
    attackCdSorrow: 0.29,
    reach: 4.5,
    armorBreakMult: 1.35,
    projectileSpeed: 24,
    projectileRadius: 0.62,
    craftShards: 0,
  },
  GAUNTLETS: {
    id: 'GAUNTLETS',
    name: 'Fracture Gauntlets',
    archetype: 'Heavy Brawler',
    playstyleLabel: 'Heavy · Protection',
    rageStyle: 'Explosive close-quarters martial strikes that shatter armor and launch foes.',
    sorrowStyle: 'Composed open-palm kinetic bolts paired with extended Sanctuary wards.',
    rageComboPreview: 'Lead Jab → Rotating Power Cross → Rising Uppercut',
    sorrowComboPreview: 'Palm Ward Strike → Turning Sweep → Twin Spirit Pulse',
    heavyPreview: 'Titan Breaker: Coiled straight punch shockwave (Execution Mark in Rage)',
    convergenceStyle: 'Golden impact shockwaves paired with twin kinetic bursts',
    masteryPerk: 'Rank 2+: Armor breaks unleash a bonus shockwave burst',
    baseDamage: 23,
    attackCdRage: 0.28,
    attackCdSorrow: 0.31,
    reach: 3.5,
    armorBreakMult: 1.85,
    projectileSpeed: 20,
    projectileRadius: 0.45,
    craftShards: 80,
  },
  TWIN_BLADES: {
    id: 'TWIN_BLADES',
    name: 'Twin Phantom Blades',
    archetype: 'Dual Rushdown',
    playstyleLabel: 'Fast',
    rageStyle: 'Relentless alternating twin-dagger rips culminating in an airborne spin.',
    sorrowStyle: 'Agile dual spirit daggers with reduced Silent Step dodge cooldown.',
    rageComboPreview: 'Right Downward Rip → Left Cross-Slash → Scissor Whirlwind',
    sorrowComboPreview: 'Right Ribbon Slice → Left Pirouette Cut → Graceful Spin Flourish',
    heavyPreview: 'Phantom Cross: Crossed-dagger prep into an intersecting X-cleave burst',
    convergenceStyle: 'Split crimson & azure dual trails with synchronized cross-bolts',
    masteryPerk: 'Rank 2+: Every 3rd hit grants +8% Resonance & +15% speed burst',
    baseDamage: 16,
    attackCdRage: 0.2,
    attackCdSorrow: 0.23,
    reach: 3.4,
    armorBreakMult: 1.15,
    projectileSpeed: 26,
    projectileRadius: 0.36,
    craftShards: 140,
  },
  SCYTHE: {
    id: 'SCYTHE',
    name: 'Resonance Scythe',
    archetype: 'Reaping Crowd Control',
    playstyleLabel: 'Wide Area',
    rageStyle: 'Wide 240° weighted reaping arcs that pull packs inward and siphon HP.',
    sorrowStyle: 'Long-reach soul-reap waves that stagger and slow surrounding Echoes.',
    rageComboPreview: 'Wide Horizontal Sweep → Opposing Diagonal Reap → 360° Harvest',
    sorrowComboPreview: 'Flowing Horizon Arc → Rising Crescent Wave → Circular Tether Pulse',
    heavyPreview: "Reaper's Horizon: Deep two-handed coil into a wide crescent shockwave",
    convergenceStyle: 'Wide golden-violet reaping horizons launching piercing crescent waves',
    masteryPerk: 'Rank 2+: Reaping hits siphon +4 additional HP & +4 Resonance',
    baseDamage: 29,
    attackCdRage: 0.36,
    attackCdSorrow: 0.38,
    reach: 5.4,
    armorBreakMult: 1.55,
    projectileSpeed: 19,
    projectileRadius: 0.85,
    craftShards: 320,
    requiresStory: true,
  },
  SPIRIT_BOW: {
    id: 'SPIRIT_BOW',
    name: 'Spirit Bow',
    archetype: 'Long-Range Precision',
    playstyleLabel: 'Long Range · Precision',
    rageStyle: 'Agile hunter stance firing rapid crimson arrow shots and 3-arrow fan volleys.',
    sorrowStyle: 'Poised long-range archery releasing high-velocity piercing Spirit Arrows.',
    rageComboPreview: 'Quick Hunter Shot → Low Angled Shot → 3-Arrow Crimson Fan Volley',
    sorrowComboPreview: 'Piercing Spirit Arrow → Precision Follow-Up → Empowered Lance Shot',
    heavyPreview: 'Celestial Draw: 5-arrow crimson fan (Rage) or piercing Spirit Rail Shot (Sorrow)',
    convergenceStyle: 'Harmonized crimson-azure piercing volleys with golden arrow trails',
    masteryPerk: 'Rank 2+: Charged Heavy shots pierce all targets & restore +12 Resonance',
    baseDamage: 20,
    attackCdRage: 0.29,
    attackCdSorrow: 0.33,
    reach: 14.5,
    armorBreakMult: 1.25,
    projectileSpeed: 34,
    projectileRadius: 0.38,
    craftShards: 210,
  },
  GRAVITY_HAMMER: {
    id: 'GRAVITY_HAMMER',
    name: 'Gravity Hammer',
    archetype: 'Area Control & Armor Shatter',
    playstyleLabel: 'Heavy · Wide Area',
    rageStyle: 'Weighted sweeping hammer arcs and overhead seismic slams with 2.25x armor break.',
    sorrowStyle: 'Controlled gravitational pulses that draw packs together and stagger foes.',
    rageComboPreview: 'Weighted Flank Swing → Heavy Backswing → Overhead Seismic Crush',
    sorrowComboPreview: 'Gravity Wave Sweep → Counter Pull Arc → Staggering Well Slam',
    heavyPreview: 'Celestial Gravity Slam: Draws nearby Echoes inward before an earth-shaking crush',
    convergenceStyle: 'Golden gravity wells pulling foes into twin seismic shockwaves',
    masteryPerk: 'Rank 2+: Finisher & Heavy slams trigger a Gravity Well pull & +10 Resonance',
    baseDamage: 36,
    attackCdRage: 0.44,
    attackCdSorrow: 0.46,
    reach: 4.5,
    armorBreakMult: 2.25,
    projectileSpeed: 16,
    projectileRadius: 0.9,
    craftShards: 380,
    requiresBoss: true,
  },
};

export const WEAPON_ORDER: WeaponId[] = [
  'KATANA',
  'GAUNTLETS',
  'TWIN_BLADES',
  'SCYTHE',
  'SPIRIT_BOW',
  'GRAVITY_HAMMER',
];

export interface TechniqueDef {
  id: TechniqueId;
  name: string;
  desc: string;
  shardCost: number;
  requiresBoss?: boolean;
  requiredWardenLevel?: number;
  tag?: string;
}

export const TECHNIQUES: TechniqueDef[] = [
  {
    id: 'RESONANT_MEND',
    name: 'Resonant Mend',
    desc: 'Switching to Sorrow after landing a hit heals +18 HP and widens the Blue Shockwave.',
    shardCost: 120,
  },
  {
    id: 'COUNTER_MASTERY',
    name: 'Flash Counter Mastery',
    desc: 'Perfect Dodge extends Counter Ready to 4.2s and amplifies Flash Counter damage by +22%.',
    shardCost: 180,
  },
  {
    id: 'CONVERGENCE_CONDUIT',
    name: 'Dual-Soul Conduit',
    desc: 'Extends Convergence duration by +3.5s and boosts Resonance gain by +20%.',
    shardCost: 280,
    requiredWardenLevel: 3,
  },
  {
    id: 'SERAPH_AEGIS',
    name: 'Seraphic Aegis',
    desc: 'Guardian Technique: Breaking armor or triggering Echo Chain grants a 3.2s Sanctuary ward and +12 Resonance.',
    shardCost: 220,
    requiresBoss: true,
    tag: 'TITAN TECHNIQUE',
  },
  {
    id: 'TITAN_BREAKER_FLOW',
    name: 'Titan Breaker Flow',
    desc: 'Guardian Technique: Fully charged Heavy releases unleash a secondary golden shockwave with +35% armor break.',
    shardCost: 320,
    requiresBoss: true,
    tag: 'TITAN TECHNIQUE',
  },
];

export interface OutfitDef {
  id: PlayerProgression['outfitAccent'];
  name: string;
  desc: string;
  unlockedByDefault?: boolean;
  requiresStory?: boolean;
  requiresBoss?: boolean;
  shardCost?: number;
}

export const OUTFITS: OutfitDef[] = [
  {
    id: 'CLASSIC',
    name: 'Fractured Streetwear',
    desc: 'Asymmetrical obsidian coat with reactive crimson/azure scarf.',
    unlockedByDefault: true,
  },
  {
    id: 'WARDEN_GOLD',
    name: 'Warden Vanguard',
    desc: 'Ceremonial indigo-gold trim awarded for clearing Mission 01.',
    requiresStory: true,
  },
  {
    id: 'ECLIPSE',
    name: 'Abyssal Eclipse',
    desc: 'Midnight slate weave earned by defeating The Shattered Seraph.',
    requiresBoss: true,
  },
  {
    id: 'CRIMSON_SOVEREIGN',
    name: 'Crimson Sovereign',
    desc: 'Regal scarlet-trim Warden cloak forged with 160 Echo Shards.',
    shardCost: 160,
  },
];

export const MEMORY_FRAGMENTS_DATA: MemoryFragmentDef[] = [
  {
    id: 'LAST_PROMISE',
    name: 'Last Promise',
    synergyTag: 'DEFENSE → OFFENSE',
    effect: 'Successful defensive actions (Perfect Dodge / Sanctuary / Rescue) empower your next attack by +25% & +20% Resonance.',
    lore: '"Wait for me at the bell tower. No matter how loud the sky burns."',
    color: '#38bdf8',
  },
  {
    id: 'FADING_LAUGHTER',
    name: 'Fading Laughter',
    synergyTag: 'COMBO → SPEED',
    effect: 'Consecutive combo hits increase movement speed (up to +35%) and cut Dash cooldown by 25%.',
    lore: '"Before the fractures opened, children chased paper planes through these alleys."',
    color: '#fbbf24',
  },
  {
    id: 'UNBROKEN_WILL',
    name: 'Unbroken Will',
    synergyTag: 'DODGE → RESONANCE',
    effect: 'Perfect Dodges generate +25 extra Resonance, +25% Armor Break & +20 Max HP.',
    lore: '"Even cracked steel remembers the heat of the forge." — Recovered along the shattered overpass.',
    color: '#fb7185',
  },
  {
    id: 'SILENT_TEARS',
    name: 'Silent Tears',
    synergyTag: 'DAMAGE → SORROW SHIELD',
    effect: 'Switching to SORROW within 4s after taking damage deploys a 3.5s Sanctuary shield & heals +18 HP.',
    lore: '"He did not cry from weakness—only from knowing every life still worth saving."',
    color: '#67e8f9',
  },
  {
    id: 'CRIMSON_REGRET',
    name: 'Crimson Regret',
    synergyTag: 'COUNTER → RAGE SURGE',
    effect: 'Switching to RAGE after a dodge or counter empowers your next 3 melee hits (+22% dmg & shockwaves).',
    lore: '"If mercy arrives too late, let the blade remember why it swung."',
    color: '#f43f5e',
  },
  {
    id: 'SILENT_RESOLVE',
    name: 'Silent Resolve',
    synergyTag: 'WARDEN AEGIS',
    effect: '-18% Damage Taken & longer Sanctuary protective barrier duration.',
    lore: '"A Warden does not fight because they hate what stands ahead, but because they cherish what stands behind."',
    color: '#60a5fa',
  },
  {
    id: 'SHATTERED_HOPE',
    name: 'Shattered Hope',
    synergyTag: 'FINISHER & ULT',
    effect: '+18% Ultimate & Heavy Skill Damage; armor breaks emit an extra Resonance burst.',
    lore: '"The Shattered Seraph wept until its crown split into obsidian shards."',
    color: '#c084fc',
  },
];

export function getFragmentDef(id: MemoryFragmentId): MemoryFragmentDef {
  return (
    MEMORY_FRAGMENTS_DATA.find((f) => f.id === id) ?? MEMORY_FRAGMENTS_DATA[0]
  );
}

export interface EnemyArchetypeStats {
  hp: number;
  armor: number;
  speed: number;
  radius: number;
  damage: number;
  xp: number;
  score: number;
}

export const ELITE_MODIFIERS: Array<{
  id: import('../types').EliteModifier;
  label: string;
  color: string;
}> = [
  {id: 'REGENERATING', label: 'Regenerating', color: '#34d399'},
  {id: 'ARMOURED', label: 'Armoured', color: '#fbbf24'},
  {id: 'SWIFT', label: 'Swift', color: '#38bdf8'},
  {id: 'ELECTRIFIED', label: 'Electrified', color: '#facc15'},
  {id: 'SHIELDED', label: 'Shielded', color: '#60a5fa'},
  {id: 'FRACTURE_INFUSED', label: 'Fracture-Infused', color: '#c084fc'},
];

export interface CreatureBestiaryEntry {
  kind: EnemyKind;
  name: string;
  roleTag: string;
  habitat: string;
  behavior: string;
  isRare?: boolean;
}

export const CREATURE_BESTIARY: readonly CreatureBestiaryEntry[] = [
  {
    kind: 'HOLLOW',
    name: 'Porcelain Hollow',
    roleTag: 'Skirmisher',
    habitat: 'Lantern Crossing · Forgotten Station',
    behavior: 'Swift masked spirit that flanks in packs and darts back after claw sweeps.',
  },
  {
    kind: 'SHARDHOUND',
    name: 'Shardhound',
    roleTag: 'Stalker',
    habitat: 'Lantern Crossing · Crimson Shrine',
    behavior: 'Crystalline quadruped predator that crouches before launching linear pounces.',
  },
  {
    kind: 'WRAITH',
    name: 'Lantern Wraith',
    roleTag: 'Ranged Caster',
    habitat: 'Lantern Crossing · Glass Sanctuary',
    behavior: 'Hovering lantern spirit that kites laterally and fires luminous bolts.',
  },
  {
    kind: 'SENTINEL',
    name: 'Stone Sentinel',
    roleTag: 'Armored Bastion',
    habitat: 'All Sanctuaries',
    behavior: 'Blocks frontal light attacks with its kite shield—flank or shatter armor with Rage.',
  },
  {
    kind: 'LAMENT',
    name: 'Lament Cantor',
    roleTag: 'Support',
    habitat: 'Moon Garden · Glass Sanctuary',
    behavior: 'Rings golden chimes to mend and fortify nearby Echoes.',
  },
  {
    kind: 'BLOOM',
    name: 'Bloom Echo',
    roleTag: 'Hazard Caster',
    habitat: 'Lantern Crossing · Moon Garden',
    behavior: 'Unfolding botanical spirit that seeds lingering spore rings from mid-range.',
  },
  {
    kind: 'MIMIC',
    name: 'Reliquary Mimic',
    roleTag: 'Ambusher',
    habitat: 'Forgotten Station · Crystal Clearing',
    behavior: 'Disguises itself as an ornate reliquary chest before snapping open on approach.',
  },
  {
    kind: 'RAVAGER',
    name: 'Abyssal Ravager',
    roleTag: 'Heavy Bruiser',
    habitat: 'Crimson Shrine · Sanctuary Approach',
    behavior: 'Twin-cleaver horned brute alternating charging rushes and heavy ground slams.',
  },
  {
    kind: 'EMBER_FOX',
    name: 'Ember Fox',
    roleTag: 'Elemental Skirmisher',
    habitat: 'Crimson Shrine · Lantern Crossing',
    behavior: 'Agile flame-tailed fox that weaves laterally and dashes across scorched ember lanes.',
  },
  {
    kind: 'CRYSTAL_SCARAB',
    name: 'Crystal Scarab',
    roleTag: 'Carapace Tank',
    habitat: 'Forgotten Station · Glass Sanctuary',
    behavior: 'Faceted armored beetle whose crystal shell resists frontal blows until shattered by Heavy strikes.',
  },
  {
    kind: 'DREAM_WEAVER',
    name: 'Dream Weaver',
    roleTag: 'Field Mystic',
    habitat: 'Moon Garden · Glass Sanctuary',
    behavior: 'Drifting bell-canopy mystic that weaves twilight fields and pulses soothing resonance to allies.',
  },
  {
    kind: 'THORN_GUARDIAN',
    name: 'Thorn Guardian',
    roleTag: 'Botanical Juggernaut',
    habitat: 'Moon Garden · Crimson Shrine',
    behavior: 'Towering armored heartwood guardian with sweeping root-quake slams and briar bursts.',
  },
  {
    kind: 'ASTRAL_SERPENT',
    name: 'Astral Serpent',
    roleTag: 'Rare Celestial Apex',
    habitat: 'Glass Sanctuary · Moon Garden',
    behavior: 'Rare segmented starlight serpent weaving fluid aerial arcs, star orbs, and astral cross-waves.',
    isRare: true,
  },
  {
    kind: 'MOURNING_KING',
    name: 'The Shattered Seraph',
    roleTag: 'Titan Guardian',
    habitat: 'Celestial Sanctuary',
    behavior: 'Six-winged 3-phase celestial guardian wielding sweeping rings, charges, and cross cleaves.',
    isRare: true,
  },
];

export const ENEMY_ARCHETYPES: Record<EnemyKind, EnemyArchetypeStats> = {
  HOLLOW: {
    hp: 78,
    armor: 0,
    speed: 5.6,
    radius: 0.72,
    damage: 15,
    xp: 32,
    score: 90,
  },
  SHARDHOUND: {
    hp: 135,
    armor: 0,
    speed: 5.3,
    radius: 0.85,
    damage: 19,
    xp: 45,
    score: 130,
  },
  WRAITH: {
    hp: 122,
    armor: 0,
    speed: 3.6,
    radius: 0.78,
    damage: 18,
    xp: 48,
    score: 145,
  },
  SENTINEL: {
    hp: 395,
    armor: 165,
    speed: 3.1,
    radius: 1.15,
    damage: 26,
    xp: 105,
    score: 300,
  },
  LAMENT: {
    hp: 145,
    armor: 30,
    speed: 3.4,
    radius: 0.82,
    damage: 15,
    xp: 60,
    score: 185,
  },
  BLOOM: {
    hp: 132,
    armor: 20,
    speed: 2.7,
    radius: 0.88,
    damage: 19,
    xp: 62,
    score: 190,
  },
  MIMIC: {
    hp: 215,
    armor: 45,
    speed: 5.0,
    radius: 0.85,
    damage: 22,
    xp: 76,
    score: 230,
  },
  RAVAGER: {
    hp: 445,
    armor: 175,
    speed: 4.1,
    radius: 1.25,
    damage: 31,
    xp: 145,
    score: 420,
  },
  EMBER_FOX: {
    hp: 95,
    armor: 0,
    speed: 6.1,
    radius: 0.78,
    damage: 18,
    xp: 48,
    score: 150,
  },
  CRYSTAL_SCARAB: {
    hp: 225,
    armor: 110,
    speed: 4.0,
    radius: 0.92,
    damage: 23,
    xp: 84,
    score: 250,
  },
  DREAM_WEAVER: {
    hp: 150,
    armor: 25,
    speed: 3.7,
    radius: 0.85,
    damage: 19,
    xp: 72,
    score: 215,
  },
  THORN_GUARDIAN: {
    hp: 410,
    armor: 160,
    speed: 2.9,
    radius: 1.25,
    damage: 29,
    xp: 135,
    score: 380,
  },
  ASTRAL_SERPENT: {
    hp: 640,
    armor: 130,
    speed: 5.1,
    radius: 1.1,
    damage: 27,
    xp: 175,
    score: 520,
  },
  MOURNING_KING: {
    hp: 1650,
    armor: 340,
    speed: 3.9,
    radius: 1.9,
    damage: 34,
    xp: 400,
    score: 1800,
  },
};

export interface EncounterScalingFactors {
  hpMult: number;
  armorMult: number;
  dmgMult: number;
  bossHpMult: number;
  bossArmorMult: number;
}

/**
 * Authoritative progression & mode scaling across Story Chapters 1–6, Expedition, and Titan Raid.
 * Preserves weapon upgrade satisfaction while making each chapter and mode feel distinct.
 */
export function computeModeAndChapterScaling(
  mode: GameMode,
  storyChapterId: import('../types').StoryChapterId,
  difficulty: DifficultyTier,
): EncounterScalingFactors {
  const diff = DIFFICULTY_TIERS[difficulty] ?? DIFFICULTY_TIERS.NORMAL;
  if (mode === 'TRAINING_ARENA') {
    return {
      hpMult: 1.0,
      armorMult: 1.0,
      dmgMult: 0.85,
      bossHpMult: 1.0,
      bossArmorMult: 1.0,
    };
  }
  if (mode === 'STORY') {
    const chapterTable: Record<
      import('../types').StoryChapterId,
      {hp: number; armor: number; dmg: number; bossHp: number; bossArmor: number}
    > = {
      CH1_WORLD_BROKE: {hp: 0.92, armor: 0.85, dmg: 0.88, bossHp: 0.95, bossArmor: 0.94},
      CH2_ECHOES_YESTERDAY: {hp: 1.05, armor: 1.0, dmg: 1.0, bossHp: 1.05, bossArmor: 1.0},
      CH3_CITY_NEVER_WOKE: {hp: 1.18, armor: 1.1, dmg: 1.1, bossHp: 1.18, bossArmor: 1.1},
      CH4_MONSTER_MY_FACE: {hp: 1.32, armor: 1.2, dmg: 1.18, bossHp: 1.32, bossArmor: 1.2},
      CH5_LAST_PROMISE: {hp: 1.46, armor: 1.3, dmg: 1.26, bossHp: 1.46, bossArmor: 1.3},
      CH6_CONVERGENCE: {hp: 1.62, armor: 1.4, dmg: 1.34, bossHp: 1.75, bossArmor: 1.42},
    };
    const c = chapterTable[storyChapterId] ?? chapterTable.CH1_WORLD_BROKE;
    return {
      hpMult: diff.hpMult * c.hp,
      armorMult: diff.hpMult * c.armor,
      dmgMult: diff.dmgMult * c.dmg,
      bossHpMult: diff.hpMult * c.bossHp,
      bossArmorMult: diff.hpMult * c.bossArmor,
    };
  }
  if (mode === 'TITAN_RAID') {
    return {
      hpMult: diff.hpMult * 1.25,
      armorMult: diff.hpMult * 1.25,
      dmgMult: diff.dmgMult * 1.2,
      bossHpMult: diff.hpMult * 2.35,
      bossArmorMult: diff.hpMult * 1.75,
    };
  }
  if (mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE') {
    return {
      hpMult: diff.hpMult * 1.22,
      armorMult: diff.hpMult * 1.15,
      dmgMult: diff.dmgMult * 1.12,
      bossHpMult: diff.hpMult * 1.3,
      bossArmorMult: diff.hpMult * 1.2,
    };
  }
  if (mode === 'THE_ABYSS') {
    return {
      hpMult: diff.hpMult * 1.18,
      armorMult: diff.hpMult * 1.15,
      dmgMult: diff.dmgMult * 1.12,
      bossHpMult: diff.hpMult * 1.4,
      bossArmorMult: diff.hpMult * 1.25,
    };
  }
  return {
    hpMult: diff.hpMult * 1.1,
    armorMult: diff.hpMult * 1.05,
    dmgMult: diff.dmgMult * 1.05,
    bossHpMult: diff.hpMult * 1.2,
    bossArmorMult: diff.hpMult * 1.1,
  };
}

export const ECHO_IMPRINTS_DATA: EchoImprintDef[] = [
  {
    id: 'IMPRINT_SERAPH',
    enemyKind: 'MOURNING_KING',
    name: 'Seraph Imprint',
    unlockTarget: 1,
    effect: 'Successful Emotional Counters grant a 3.0s winged Sanctuary barrier.',
    color: '#fbbf24',
  },
  {
    id: 'IMPRINT_HOLLOW',
    enemyKind: 'HOLLOW',
    name: 'Hollow Imprint',
    unlockTarget: 3,
    effect: 'Every 3rd-hit combo releases a bonus spectral crescent slash.',
    color: '#fb7185',
  },
  {
    id: 'IMPRINT_SHARDHOUND',
    enemyKind: 'SHARDHOUND',
    name: 'Shardhound Imprint',
    unlockTarget: 3,
    effect: 'Dodging grants +28% movement speed for 2.5s.',
    color: '#f97316',
  },
  {
    id: 'IMPRINT_SENTINEL',
    enemyKind: 'SENTINEL',
    name: 'Sentinel Imprint',
    unlockTarget: 2,
    effect: 'Breaking enemy armor grants a 2.5s Sanctuary barrier.',
    color: '#fbbf24',
  },
  {
    id: 'IMPRINT_WRAITH',
    enemyKind: 'WRAITH',
    name: 'Wraith Imprint',
    unlockTarget: 2,
    effect: 'Switching manifestations launches a homing spirit bolt.',
    color: '#c084fc',
  },
  {
    id: 'IMPRINT_BLOOM',
    enemyKind: 'BLOOM',
    name: 'Bloom Imprint',
    unlockTarget: 2,
    effect: 'Perfect Counters emit a healing petal pulse (+16 HP).',
    color: '#34d399',
  },
];

export const HQ_RECONSTRUCTION_PROJECTS: Array<{
  id: HqUpgradeId;
  name: string;
  shardCost: number;
  minFragments: number;
  desc: string;
  rageLine: string;
  sorrowLine: string;
}> = [
  {
    id: 'GARDEN',
    name: 'Restore Rooftop Garden',
    shardCost: 45,
    minFragments: 1,
    desc: 'Revives weathered cherry planters into blooming sakura groves.',
    rageLine: 'RAGE: "Flowerpots won’t stop the fractures... still, Rei complains less when it looks nice."',
    sorrowLine: 'SORROW: "Even fragile blossoms take root again if someone tends them."',
  },
  {
    id: 'LANTERNS',
    name: 'Repair Paper Lanterns',
    shardCost: 65,
    minFragments: 2,
    desc: 'Strings warm sunset festival lanterns across the sanctuary deck.',
    rageLine: 'RAGE: "Hmph. At least I won’t trip over Nova’s toolboxes in the dark."',
    sorrowLine: 'SORROW: "Warm light on the rooftop... so survivors know someone is waiting."',
  },
  {
    id: 'WEAPON_RACK',
    name: 'Unlock Workshop Display',
    shardCost: 95,
    minFragments: 3,
    desc: 'Erects an illuminated Warden weapon rack beside the forge.',
    rageLine: 'RAGE: "Now THAT looks like a real vanguard outpost. Let’s fill every slot!"',
    sorrowLine: 'SORROW: "Tools to protect—not to break."',
  },
  {
    id: 'STATUE',
    name: 'Reconstruct Memorial Statue',
    shardCost: 135,
    minFragments: 4,
    desc: 'Rebuilds the central Guardian monument and restores archival photos.',
    rageLine: 'RAGE: "...Okay, fine. Keeping their memory standing beats leaving rubble."',
    sorrowLine: 'SORROW: "We remember them together. Neither of us carries this alone anymore."',
  },
];

export const ABYSS_UPGRADE_POOL: AbyssUpgradeDef[] = [
  {
    id: 'CRIMSON_AFTERIMAGE',
    name: 'Crimson Reflection',
    shortTag: '+45% Echo Damage',
    icon: 'soulEcho',
    desc: 'Rage Soul Echoes strike faster and deal +45% damage.',
    accent: '#F27B52',
  },
  {
    id: 'SILENT_RAIN',
    name: 'Tearfall',
    shortTag: '+14 HP on Switch',
    icon: 'sanctuary',
    desc: 'Emotional Counters and Soul Switches restore health.',
    accent: '#9BD8DD',
  },
  {
    id: 'TWIN_FANG',
    name: 'Twin Fang',
    shortTag: 'Twin Piercing Bolts',
    icon: 'weapons',
    desc: 'Switching manifestations launches two piercing spirit fangs.',
    accent: '#8AC9CE',
  },
  {
    id: 'MOURNING_FLAME',
    name: 'Mourning Flame',
    shortTag: 'Mark & Detonate',
    icon: 'rage',
    desc: 'Rage marks foes; Sorrow detonates marks for +42 bonus damage.',
    accent: '#F3CE80',
  },
  {
    id: 'PHANTOM_STEP',
    name: 'Phantom Step',
    shortTag: '+30% Dash & Counter',
    icon: 'dodge',
    desc: 'Extends Dash reach and adds a damaging pulse to Perfect Dodges.',
    accent: '#6599B1',
  },
  {
    id: 'CHAIN_FRACTURE',
    name: 'Shattered Memory',
    shortTag: 'Armor Break Blast',
    icon: 'rupture',
    desc: 'Breaking enemy armor or crystals unleashes a wide spectral shockwave.',
    accent: '#C987A0',
  },
];

/** Deterministic Mulberry32 PRNG for seeded Daily Expeditions (keeps gameplay RNG separate from decorative visuals) */
export function createSeededRng(seedKey: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export interface CombatLessonDef {
  id: number;
  title: string;
  shortGoal: string;
  desktopPrompt: string;
  mobilePrompt: string;
  accent: string;
  flagKey: keyof import('../types').TutorialProgressFlags;
}

export const COMBAT_LESSONS: CombatLessonDef[] = [
  {
    id: 1,
    title: 'Lesson 1 · Movement',
    shortGoal: 'Move Kael across the courtyard',
    desktopPrompt: 'Use W / A / S / D or Arrow Keys to move smoothly around Echoes and obstacles.',
    mobilePrompt: 'Drag the Left Floating Stick to steer Kael in any direction.',
    accent: '#8AC9CE',
    flagKey: 'moved',
  },
  {
    id: 2,
    title: 'Lesson 2 · Weapon Combinations',
    shortGoal: 'Chain a 3-hit Echo Katana combo',
    desktopPrompt: 'Tap Left-Click three times in rhythm to unleash your 3-hit Echo Katana finisher (or any equipped weapon).',
    mobilePrompt: 'Tap or hold the ATK button to chain a 3-hit Echo Katana combo.',
    accent: '#F27B52',
    flagKey: 'combo3',
  },
  {
    id: 3,
    title: 'Lesson 3 · Dodging & Dash Strike',
    shortGoal: 'Dodge danger & trigger a Dash Strike',
    desktopPrompt: 'Press Space to dash out of danger rings—tap Left-Click during or right after a dash for a weapon-specific Dash Strike!',
    mobilePrompt: 'Tap Skill (DODGE) to evade rings, then tap ATK mid-dash for a Dash Strike!',
    accent: '#F5EDE0',
    flagKey: 'dodged',
  },
  {
    id: 4,
    title: 'Lesson 4 · Rage & Sorrow',
    shortGoal: 'Switch manifestations',
    desktopPrompt: 'Press Q to shift between Rage (close impact) and Sorrow (ranged & wards).',
    mobilePrompt: 'Tap the SOUL button to switch between Rage and Sorrow mid-battle.',
    accent: '#9BD8DD',
    flagKey: 'switched',
  },
  {
    id: 5,
    title: 'Lesson 5 · Charged Heavy Actions',
    shortGoal: 'Charge and release a Heavy strike',
    desktopPrompt: 'Hold Right-Click or Shift until the golden charge fills, then release!',
    mobilePrompt: 'Tap the Skill button when HEAVY is shown to unleash your Heavy strike.',
    accent: '#F3CE80',
    flagKey: 'heavyCharged',
  },
  {
    id: 6,
    title: 'Lesson 6 · Special Abilities',
    shortGoal: 'Cast a Special or Ultimate skill',
    desktopPrompt: 'Press E for Rupture / Sanctuary, or R for Frenzy / Lament.',
    mobilePrompt: 'Tap the Skill button when RUPTURE, SANCTUARY, FRENZY, or LAMENT is ready.',
    accent: '#C987A0',
    flagKey: 'specialUsed',
  },
  {
    id: 7,
    title: 'Lesson 7 · Echo Chain & Perfect Dodge',
    shortGoal: 'Trigger Echo Chain or Perfect Dodge',
    desktopPrompt: 'Press Q right after hitting an enemy to leave a Soul Echo, or press Space right before an attack lands!',
    mobilePrompt: 'Tap SOUL right after landing a hit to summon a Soul Echo apparition!',
    accent: '#F27B52',
    flagKey: 'echoOrPerfect',
  },
  {
    id: 8,
    title: 'Lesson 8 · Convergence',
    shortGoal: 'Unite Rage & Sorrow at 100% Resonance',
    desktopPrompt: 'Fill Resonance to 100% (or tap Max Resonance in the Dojo), then press T for Convergence!',
    mobilePrompt: 'Fill Resonance to 100%, then tap the glowing CONVERGE Skill button!',
    accent: '#F3CE80',
    flagKey: 'converged',
  },
];

export const DIFFICULTY_TIERS: Record<
  DifficultyTier,
  {
    label: string;
    hpMult: number;
    dmgMult: number;
    rewardMult: number;
    badgeClass: string;
  }
> = {
  NORMAL: {
    label: 'Medium (Standard)',
    hpMult: 1.0,
    dmgMult: 1.0,
    rewardMult: 1.0,
    badgeClass: 'bg-[#2D473B] border-[#6E9B7D] text-[#F4EEE3]',
  },
  HARD: {
    label: 'Hard (1.4x)',
    hpMult: 1.35,
    dmgMult: 1.25,
    rewardMult: 1.4,
    badgeClass: 'bg-[#3D3122] border-[#DDBB79] text-[#DDBB79]',
  },
  NIGHTMARE: {
    label: 'Nightmare (1.9x)',
    hpMult: 1.75,
    dmgMult: 1.55,
    rewardMult: 1.9,
    badgeClass: 'bg-[#3B1E26] border-[#E06464] text-[#F4EEE3]',
  },
};

export interface ModeCardDef {
  mode: GameMode;
  title: string;
  tag: string;
  desc: string;
  accent: string;
}

export const DAILY_CHALLENGE_MODIFIERS = [
  {
    title: 'Twin Echo Surge + Swift Foes',
    desc: 'Soul Echoes deal +40% dmg, but Echoes move +18% faster.',
    echoMult: 1.4,
    enemySpeedMult: 1.18,
    healMult: 1.0,
  },
  {
    title: 'Fragile Mend + Crystal Cascade',
    desc: 'Healing -35%, but crystals & armor breaks emit massive bursts.',
    echoMult: 1.0,
    enemySpeedMult: 1.0,
    healMult: 0.65,
  },
  {
    title: 'Resonance Overdrive',
    desc: '+50% Resonance gain & foes hit +20% harder — switch rapidly!',
    echoMult: 1.25,
    enemySpeedMult: 1.1,
    healMult: 0.9,
  },
];

export function getDailyChallengeSeed(): {
  dateKey: string;
  mod: (typeof DAILY_CHALLENGE_MODIFIERS)[number];
} {
  const now = new Date();
  const dateKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}-${String(now.getUTCDate()).padStart(2, '0')}`;
  const hash = dateKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    dateKey,
    mod: DAILY_CHALLENGE_MODIFIERS[hash % DAILY_CHALLENGE_MODIFIERS.length],
  };
}

export type PrimaryExperienceMode =
  | 'STORY'
  | 'FRACTURE_EXPEDITION'
  | 'TITAN_RAID';

/**
 * Project Rebirth — Simplified Three Primary Experiences.
 * Legacy GameMode identifiers remain supported internally for save compatibility,
 * while players see exactly three clear adventures: Story, Expedition, and Titan Raid.
 */
export const MODE_CARDS: ModeCardDef[] = [
  {
    mode: 'STORY',
    title: 'Story',
    tag: 'CHAPTERS 1–6 · COMPLETE CAMPAIGN',
    desc: "Experience Kael's complete six-chapter journey from Lantern Crossing to Convergence alongside Rei, Nova, Mira, and Ash.",
    accent: '#DDBB79',
  },
  {
    mode: 'FRACTURE_EXPEDITION',
    title: 'Expedition',
    tag: 'REPEATABLE REGIONAL ADVENTURE',
    desc: 'Explore five living regions, discover roaming and rare Echoes, claim Expedition Blessings, and earn Echo Shards.',
    accent: '#72C6DE',
  },
  {
    mode: 'TITAN_RAID',
    title: 'Titan Raid',
    tag: 'CELESTIAL GUARDIAN ENCOUNTER',
    desc: 'Face The Shattered Seraph across three escalating phases to earn Echo Shards, Seraph Imprints, and Titan Technique unlocks.',
    accent: '#E06464',
  },
];

export const REGION_ATLAS: RegionAtlasDef[] = [
  {
    id: 'LANTERN_CROSSING',
    name: 'Lantern Crossing',
    subtitle: 'FLAGSHIP SUNSET VILLAGE',
    palette: ['#C77A79', '#E8B7BF', '#527F91'],
    atmosphere:
      'Sunset fantasy village with layered tiled storefronts, cherry blossom lanes, arched canal bridge, Memory Garden, Celestial Sanctuary, and Fractured Reality shifts.',
    inhabitants: 'Porcelain Hollow, Ember Fox, Bloom Echo, Thorn Guardian, Stone Sentinel & Astral Serpent',
    playableNow: true,
    skyTop: '#332B46',
    skyBottom: '#E7B38C',
    fogColor: '#4A405C',
    groundTint: '#D4D6CF',
    lanternColor: '#F5D99B',
  },
  {
    id: 'MOON_GARDEN',
    name: 'Moon Garden',
    subtitle: 'ENCHANTED MOONLIT GROVE',
    palette: ['#385C75', '#6B9FA4', '#A4C9C0'],
    atmosphere:
      'Ancient moonlit stone arches, moss-draped guardian statues, luminous spirit trees, and drifting spectral butterflies.',
    inhabitants: 'Dream Weaver, Thorn Guardian, Bloom Echo, Lament & Astral Serpent',
    playableNow: true,
    skyTop: '#162238',
    skyBottom: '#6B9FA4',
    fogColor: '#202C43',
    groundTint: '#FFFFFF',
    lanternColor: '#A4C9C0',
  },
  {
    id: 'CRIMSON_SHRINE',
    name: 'Crimson Shrine',
    subtitle: 'AUTUMN MOUNTAIN SANCTUARY',
    palette: ['#743F42', '#B66A4E', '#DAA15D'],
    atmosphere:
      'Vermilion autumn shrine pavilions, bronze ember braziers, golden maple groves, and swirling autumn leaves.',
    inhabitants: 'Ember Fox, Shardhound, Thorn Guardian, Ravager & Sentinel',
    playableNow: true,
    skyTop: '#2B1A26',
    skyBottom: '#B66A4E',
    fogColor: '#382630',
    groundTint: '#FFFFFF',
    lanternColor: '#DAA15D',
  },
  {
    id: 'FORGOTTEN_STATION',
    name: 'The Forgotten Station',
    subtitle: 'OVERGROWN RAILWAY SETTLEMENT',
    palette: ['#53636B', '#82958F', '#D7C6AB'],
    atmosphere:
      'Weathered railway platforms, arched station clocks, parked vintage carriages, stacked luggage, puddles, and gentle rain.',
    inhabitants: 'Crystal Scarab, Porcelain Hollow, Mimic, Sentinel & Wraith',
    playableNow: true,
    skyTop: '#1E2830',
    skyBottom: '#82958F',
    fogColor: '#29343D',
    groundTint: '#FFFFFF',
    lanternColor: '#D7C6AB',
  },
  {
    id: 'GLASS_SANCTUARY',
    name: 'Glass Sanctuary',
    subtitle: 'CELESTIAL CRYSTAL COLONNADE',
    palette: ['#7779A7', '#A7BDD5', '#F0E5CD'],
    atmosphere:
      'Pale marble colonnades, prismatic crystal spires, suspended celestial rings, and rising pastel starlight motes.',
    inhabitants: 'Astral Serpent, Dream Weaver, Crystal Scarab, Wraith & Sentinel',
    playableNow: true,
    skyTop: '#282644',
    skyBottom: '#A7BDD5',
    fogColor: '#34324F',
    groundTint: '#FFFFFF',
    lanternColor: '#F0E5CD',
  },
];

export const WARDEN_PROFILES: WardenProfileDef[] = [
  {
    id: 'KAEL',
    name: 'KAEL',
    role: 'Dual-Soul Vanguard',
    statusTag: 'PROTAGONIST · PLAYABLE',
    coatColor: '#201B26',
    hairColor: '#11131e',
    eyeColor: '#EB6755',
    accentColor: '#F4D490',
    motivation:
      'Preserve his humanity in a fractured world—choosing both courage and kindness.',
    relationshipToKael:
      'Wears a mended coat, a promise scarf, and a small golden pendant given to him when he had nothing.',
    secret:
      'Remembers the names of everyone he has helped, and notices flowers growing through cracked streets.',
    sampleLine:
      'CONVERGENCE: \"I don’t have to choose between being strong and being kind.\"',
  },
  {
    id: 'REI',
    name: 'REI',
    role: 'Lightning Blade Rival',
    statusTag: 'SUPPORTING ALLY · WARDEN HAVEN',
    coatColor: '#4c1d95',
    hairColor: '#e2e8f0',
    eyeColor: '#38bdf8',
    accentColor: '#38bdf8',
    motivation:
      'Prove that disciplined skill—not unstable anomalies—will close the fractures.',
    relationshipToKael:
      'Competitive rival who constantly tracks Kael’s combo scores and challenges him to beat her clear times.',
    secret:
      'Secretly covers Kael’s blind spots during raids whenever his Resonance spikes dangerously.',
    sampleLine:
      '"Don’t fall behind, Dual-Soul. Last one to clear the rift buys ramen back at Warden City."',
  },
  {
    id: 'NOVA',
    name: 'NOVA',
    role: 'Fracture Researcher & Smith',
    statusTag: 'SUPPORTING ALLY · EMBER FORGE',
    coatColor: '#0f766e',
    hairColor: '#facc15',
    eyeColor: '#34d399',
    accentColor: '#34d399',
    motivation:
      'Decode the harmonic blueprints behind the fractures and forge weapons that stabilize them.',
    relationshipToKael:
      'Curious scientist who treats Kael’s fractured core with awe—and occasional terrible coffee jokes.',
    secret:
      'Discovered geometric signatures inside the fractures matching pre-war Warden City blueprints.',
    sampleLine:
      '"Good news: your Resonance output broke my scanner! Bad news: that was my favorite scanner."',
  },
  {
    id: 'MIRA',
    name: 'MIRA',
    role: 'Protective Aegis Archivist',
    statusTag: 'SUPPORTING MENTOR · ARCHIVES',
    coatColor: '#1d4ed8',
    hairColor: '#7c2d12',
    eyeColor: '#fbbf24',
    accentColor: '#fbbf24',
    motivation:
      'Ensure no young Warden is treated as a weapon rather than a person.',
    relationshipToKael:
      'Protective big-sister figure who stood up to Command so Kael could stay on active duty.',
    secret:
      'Hides a damaged photo from The City That Never Woke showing Kael before his core shattered.',
    sampleLine:
      '"Your anger wants you to survive, Kael. Your tears remind you what survival is for."',
  },
  {
    id: 'ASH',
    name: 'ASH',
    role: 'Veteran Flame Warden',
    statusTag: 'VETERAN MENTOR · WARDEN HAVEN',
    coatColor: '#7f1d1d',
    hairColor: '#94a3b8',
    eyeColor: '#f97316',
    accentColor: '#f97316',
    motivation:
      'End the war he failed to stop ten years ago before the new generation pays its price.',
    relationshipToKael:
      'Dry-humoured veteran who trains Kael harshly—yet always slips extra Echo Shards into his pack.',
    secret:
      'Once fought side-by-side with THE ARCHITECT before the sky first cracked open.',
    sampleLine:
      '"Quit sulking and keep your guard up, kid. Even a cracked blade cuts clean if you mean it."',
  },
];

export const STORY_CHAPTERS: StoryChapterDef[] = [
  {
    number: 1,
    title: 'CHAPTER 1 · WHEN THE WORLD BROKE',
    region: 'Lantern Crossing',
    status: 'PLAYABLE',
    summary:
      'On a sunset rooftop, Kael witnesses a fresh sky fracture, awakens Sorrow mid-laughter upon hearing a trapped survivor, and faces The Shattered Seraph.',
    keyMystery:
      'The defeated Shattered Seraph whispers Kael’s name—and bears the geometric brand of The Architect.',
    featuredCast: 'Kael (Rage & Sorrow), Elena, The Shattered Seraph',
  },
  {
    number: 2,
    title: 'CHAPTER 2 · ECHOES OF YESTERDAY',
    region: 'Moon Garden',
    status: 'PLAYABLE',
    summary:
      'Kael, Rei, and Nova follow gentle Resonance signals through Moon Garden, recovering ordinary memories and restoring the Moon Sanctuary Shrine.',
    keyMystery:
      'Nova proves the fractures aren’t random disasters—someone is tuning memories like instruments.',
    featuredCast: 'Kael, Rei, Nova',
  },
  {
    number: 3,
    title: 'CHAPTER 3 · THE CITY THAT NEVER WOKE',
    region: 'Crimson Shrine',
    status: 'PLAYABLE',
    summary:
      'Veteran Warden Ash leads Kael into red-stone streets where Rage chooses to shield endangered civilians over chasing personal glory.',
    keyMystery:
      'Ash recognizes The Architect’s hexagonal brand from the pre-fracture Resonance Era.',
    featuredCast: 'Kael, Ash, Trapped Civilians',
  },
  {
    number: 4,
    title: 'CHAPTER 4 · A MONSTER WITH MY FACE',
    region: 'Inverted Fracture',
    status: 'PLAYABLE',
    summary:
      'Inside an inverted mirror dimension, Kael awakens three Memory Anchors and confronts his own adaptive Reflection as The Architect speaks.',
    keyMystery:
      'Rage confronts his pride and Sorrow confronts his isolation—refusing to let weakness define them.',
    featuredCast: 'Kael, Adaptive Reflection, The Architect',
  },
  {
    number: 5,
    title: 'CHAPTER 5 · THE LAST PROMISE',
    region: 'Glass Sanctuary',
    status: 'PLAYABLE',
    summary:
      'Across twilight crystalline waters, Sorrow rallies Rei and Nova to reach isolated Mira and coordinate the stabilization of three Prismatic Gateways.',
    keyMystery:
      'Compassion grows stronger when Kael finally trusts his friends to share the weight.',
    featuredCast: 'Kael, Mira, Rei, Nova',
  },
  {
    number: 6,
    title: 'CHAPTER 6 · CONVERGENCE',
    region: 'Celestial Domain & Warden Haven',
    status: 'PLAYABLE',
    summary:
      'Rage and Sorrow unite in voluntary Convergence alongside all four Wardens to confront The Architect—concluding in a playable Warden Haven epilogue.',
    keyMystery:
      'True strength combines courage, compassion, and self-respect without erasing the past.',
    featuredCast: 'Kael, All Wardens, The Architect',
  },
];

export const ARCHITECT_DOSSIER = {
  codename: 'THE ARCHITECT',
  title: 'Sovereign of the Fractured Resonance',
  knownFacts: [
    'Carves crystalline hexagonal seals onto powerful Echoes like The Shattered Seraph.',
    'Once worked alongside Veteran Warden Ash during the pre-fracture Resonance Era.',
    'Believes humanity’s pain can only be cured by sealing every conflicting emotion inside separated dimensions.',
  ],
};

export const HQ_NPC_BANTER: Record<
  'REI' | 'NOVA' | 'MIRA' | 'ASH',
  Array<{speaker: 'WARDEN' | 'RAGE' | 'SORROW'; mood: string; line: string}>
> = {
  REI: [
    {
      speaker: 'WARDEN',
      mood: 'Rival',
      line: 'REI: "Thirty-two Echoes in your last run? Cute. Beat my Expedition record and maybe I’ll admit you’re fast."',
    },
    {
      speaker: 'RAGE',
      mood: 'Smug',
      line: '"Hah! Hear that? Let’s go smash her time by twenty seconds just to see her face!"',
    },
  ],
  NOVA: [
    {
      speaker: 'WARDEN',
      mood: 'Curious',
      line: 'NOVA: "Every fracture core pulses like a heartbeat—and Kael, yours harmonizes with ALL of them. Someone engineered this."',
    },
    {
      speaker: 'SORROW',
      mood: 'Thoughtful',
      line: '"If someone built the fractures... then someone chose all this grief."',
    },
  ],
  MIRA: [
    {
      speaker: 'WARDEN',
      mood: 'Warm',
      line: 'MIRA: "You brought everyone home from the plaza, Kael. Don’t forget to breathe—and eat something that isn’t ration bars."',
    },
    {
      speaker: 'SORROW',
      mood: 'Relieved',
      line: '"Thank you, Mira. Having a place to come back to... makes the quiet less heavy."',
    },
  ],
  ASH: [
    {
      speaker: 'WARDEN',
      mood: 'Veteran',
      line: 'ASH: "That hexagonal scar on The Shattered Seraph’s crown... I’ve seen it once before. Stay sharp—The Architect is watching."',
    },
    {
      speaker: 'RAGE',
      mood: 'Determined',
      line: '"Whoever they are, if they come after our squad, they’ll meet both of us."',
    },
  ],
};

/** Post-Chapter-6 Playable Warden Haven Epilogue Conversations */
export const HQ_EPILOGUE_BANTER: Record<
  'REI' | 'NOVA' | 'MIRA' | 'ASH',
  Array<{speaker: 'WARDEN' | 'RAGE' | 'SORROW' | 'CONVERGENCE'; mood: string; line: string}>
> = {
  REI: [
    {
      speaker: 'WARDEN',
      mood: 'Rival',
      line: 'REI: "The sky above Lantern Crossing is clear for the first time in years... Fine, I’ll say it once: you fought well, Kael. Both of you."',
    },
    {
      speaker: 'RAGE',
      mood: 'Smug',
      line: '"Hah! Heard that, everybody? Now buy us that ramen—and don’t think I’m letting you win our next Expedition!"',
    },
  ],
  NOVA: [
    {
      speaker: 'WARDEN',
      mood: 'Warm',
      line: 'NOVA: "My scanners finally stopped exploding! The fractures are healing into steady Resonance—and the workshop is open whenever you want new gear."',
    },
    {
      speaker: 'SORROW',
      mood: 'Gentle',
      line: '"Thank you for never treating us like an anomaly, Nova. You helped us see the harmony inside the noise."',
    },
  ],
  MIRA: [
    {
      speaker: 'WARDEN',
      mood: 'Warm',
      line: 'MIRA: "Look at the Tree of Tomorrow, Kael. You kept your promise—not by carrying the world alone, but by letting all of us stand beside you."',
    },
    {
      speaker: 'CONVERGENCE',
      mood: 'Harmony',
      line: '"Warden Haven feels like home. Whatever tomorrow brings, we’re ready—together."',
    },
  ],
  ASH: [
    {
      speaker: 'WARDEN',
      mood: 'Veteran',
      line: 'ASH: "Ten years I carried that war like a stone in my chest. Watching you answer The Architect without losing your heart... you did better than we ever did, kid."',
    },
    {
      speaker: 'CONVERGENCE',
      mood: 'Harmony',
      line: '"You taught us that courage means showing up when it counts. Rest easy, Ash—the watch is in good hands."',
    },
  ],
};

export const GRATITUDE_JOURNAL_ENTRIES: JournalEntryDef[] = [
  {
    id: 'THE_FIRST_RAIN',
    title: 'The First Rain',
    icon: 'rain',
    paletteBg: '#182A35',
    paletteAccent: '#A9CAD0',
    observation: 'Cool droplets tapped softly along the cracked rooftop tiles above Warden HQ.',
    sorrowLine:
      '"I used to complain whenever it rained. Today, I was grateful that the earth still had something to drink."',
    rageLine: '"...At least the dust is gone."',
  },
  {
    id: 'THE_LAST_FLOWER',
    title: 'The Last Flower',
    icon: 'flower',
    paletteBg: '#35483D',
    paletteAccent: '#E6C98F',
    observation: 'A single pale blossom pushing upward through shattered stone pavement in Lantern Crossing.',
    sorrowLine:
      '"The whole world is breaking—and yet, something still chooses to grow. Today, that’s enough."',
    rageLine: '"Hmph. Stubborn little weed... kind of reminds me of us."',
  },
  {
    id: 'LOST_KEEPSAKE',
    title: 'A Returned Keepsake',
    icon: 'kindness',
    paletteBg: '#30273C',
    paletteAccent: '#D5B6A6',
    observation: 'An engraved brass charm recovered from the cobblestones and placed safely by the shrine.',
    sorrowLine: '"Even small kindnesses change how someone remembers a broken day."',
    rageLine:
      '"Don’t get the wrong idea. I just hate seeing people lose what’s important to them."',
  },
  {
    id: 'WARM_CUP',
    title: 'Still Warm Espresso',
    icon: 'meal',
    paletteBg: '#47252D',
    paletteAccent: '#F5C18B',
    observation: 'A humming brass café espresso kettle still dispensing bitter, comforting warmth.',
    sorrowLine: '"Somewhere, someone is praying for the ordinary day you wish would end."',
    rageLine: '"Whoever kept that espresso kettle warm deserves a medal. Now let’s move!"',
  },
  {
    id: 'RESTORED_LANTERN',
    title: 'Warm Lantern Light',
    icon: 'lantern',
    paletteBg: '#212536',
    paletteAccent: '#F4D490',
    observation: 'Hand-repaired paper lanterns swaying gently against the evening breeze.',
    sorrowLine: '"We cannot change yesterday. But we can still decide what tomorrow becomes."',
    rageLine: '"Okay, fine. It looks a little less depressing up here now."',
  },
  {
    id: 'RELEASED_FROM_GRIEF',
    title: 'Beneath The Mask',
    icon: 'peace',
    paletteBg: '#212536',
    paletteAccent: '#8DC7CD',
    observation: 'The Shattered Seraph fell silent—leaving behind a memory rather than malice.',
    sorrowLine: '"We never truly know how much pain someone carries. That’s reason enough to be gentle."',
    rageLine: '"...Tomorrow we try again. Together."',
  },
  {
    id: 'MOON_LANTERNS',
    title: 'Moonlit Paper Lanterns',
    icon: 'lantern',
    paletteBg: '#162838',
    paletteAccent: '#72C6DE',
    observation: 'Chipped teacups, a festival ribbon, and chalk hopscotch glowing beneath Moon Garden’s arches.',
    sorrowLine: '"Gratitude doesn’t pretend nothing broke. It simply refuses to overlook what still shines."',
    rageLine: '"Seeing Rei and Nova laugh under those lanterns... yeah, that was worth fighting for."',
  },
  {
    id: 'ASHES_PROMISE',
    title: 'Ash’s Quiet Weight',
    icon: 'rage',
    paletteBg: '#2B1B24',
    paletteAccent: '#E06464',
    observation: 'Three evacuated families waving back from the red-stone bridge while autumn leaves drifted past Ash’s cloak.',
    sorrowLine: '"You stepped in front of them without waiting for applause."',
    rageLine: '"Courage isn’t bragging about who you beat. It’s standing where nobody else can."',
  },
  {
    id: 'CRACKED_MIRROR',
    title: 'Two Halves in the Glass',
    icon: 'fragment',
    paletteBg: '#1D1A33',
    paletteAccent: '#B69BE8',
    observation: 'A fallen prism reflecting both crimson flame and azure light without turning either into a monster.',
    sorrowLine: '"Admitting I was afraid to lean on others hurt—but it finally let me breathe."',
    rageLine: '"Our flaws are real. They just don’t get to choose who we become."',
  },
  {
    id: 'SHARED_BURDEN',
    title: 'Hands That Held The Bridge',
    icon: 'sanctuary',
    paletteBg: '#202B44',
    paletteAccent: '#72C6DE',
    observation: 'Mira’s Aegis ward, Nova’s harmonic beam, and Rei’s blade locking into rhythm beside Kael across Glass Sanctuary.',
    sorrowLine: '"Compassion was never meant to be solitary. Asking for help saved all of us."',
    rageLine: '"Not a bad squad, huh? Next time you try carrying the sky alone, I’m calling Mira."',
  },
  {
    id: 'CONVERGENCE_DAWN',
    title: 'Dawn Over Warden Haven',
    icon: 'convergence',
    paletteBg: '#2A2538',
    paletteAccent: '#DDBB79',
    observation: 'Morning light breaking over the restored Tree of Tomorrow as the last sky fractures gently faded.',
    sorrowLine: '"We didn’t erase our grief—we learned how to live kindly alongside it."',
    rageLine: '"Courage, compassion, and self-respect. Ready for whatever comes next, partner?"',
  },
];

export const CONTEXTUAL_BARKS = {
  RAGE_LOW_HP: [
    'HA! Still breathing? Then keep your feet planted!',
    'Getting bruised means we’re still in the fight!',
  ],
  SORROW_LOW_HP: [
    'Don’t neglect yourself, Kael... breathe and step back when you must.',
    'One wound doesn’t mean the end. Guard your heart.',
  ],
  RAGE_COUNTER: [
    'Power means nothing if you only use it on those who can’t fight back!',
    'Being afraid isn’t a reason to run—sometimes it’s why you stand!',
  ],
  SORROW_COUNTER: [
    'Being gentle doesn’t mean letting anyone trample us.',
    'Kindness needs boundaries too. Step aside!',
  ],
  RAGE_DEFEAT: [
    'HA! That didn’t work. Get up—now we know what to change.',
    'We lost? Good. Next round we read their swing first.',
  ],
  SORROW_DEFEAT: [
    'Rest for a moment. One defeat does not erase everything you’ve learned.',
    'Don’t mistake one difficult battle for a failed journey.',
  ],
};

export const INTERNAL_COMBAT_BANTER: Array<{
  lines: Array<{speaker: 'RAGE' | 'SORROW'; mood: string; text: string}>;
}> = [
  {
    lines: [
      {
        speaker: 'RAGE',
        mood: 'Skeptical',
        text: 'Why are you still afraid?',
      },
      {
        speaker: 'SORROW',
        mood: 'Steady',
        text: 'Because I have something worth losing.',
      },
      {
        speaker: 'RAGE',
        mood: 'Determined',
        text: '...Then we protect it.',
      },
    ],
  },
  {
    lines: [
      {
        speaker: 'RAGE',
        mood: 'Tired',
        text: 'We barely survived that.',
      },
      {
        speaker: 'SORROW',
        mood: 'Gentle',
        text: 'But we survived.',
      },
      {
        speaker: 'RAGE',
        mood: 'Defensive',
        text: 'That’s supposed to make me happy?',
      },
      {
        speaker: 'SORROW',
        mood: 'Warm',
        text: 'Perhaps not happy. Just grateful.',
      },
    ],
  },
  {
    lines: [
      {
        speaker: 'SORROW',
        mood: 'Thoughtful',
        text: 'What if helping them means getting hurt again?',
      },
      {
        speaker: 'RAGE',
        mood: 'Protective',
        text: 'Then set a line. Being kind doesn’t mean becoming everyone’s punching bag.',
      },
    ],
  },
  {
    lines: [
      {
        speaker: 'RAGE',
        mood: 'Angry',
        text: 'It tried to destroy us. Why let it go?',
      },
      {
        speaker: 'SORROW',
        mood: 'Calm',
        text: 'Because it has stopped fighting.',
      },
      {
        speaker: 'RAGE',
        mood: 'Determined',
        text: '...Fine. If it turns cruel again, I’m handling it.',
      },
    ],
  },
];

export type BountyEventType =
  | 'PERFECT_DODGE'
  | 'SOUL_COMBO'
  | 'ARMOR_BREAK'
  | 'EXECUTION'
  | 'MODE_CLEAR';

export interface BountyDef {
  id: string;
  title: string;
  event: BountyEventType;
  target: number;
  rewardShards: number;
}

export const BOUNTY_CATALOG: BountyDef[] = [
  {
    id: 'PERFECT_DODGES',
    title: 'Untouchable Reflex (Perfect Dodges)',
    event: 'PERFECT_DODGE',
    target: 3,
    rewardShards: 85,
  },
  {
    id: 'SOUL_SWITCH_COMBOS',
    title: 'Dual-Soul Harmony (Switch Combos)',
    event: 'SOUL_COMBO',
    target: 3,
    rewardShards: 95,
  },
  {
    id: 'ARMOR_BREAKS',
    title: 'Shatter the Guard (Break Echo Armor)',
    event: 'ARMOR_BREAK',
    target: 2,
    rewardShards: 85,
  },
  {
    id: 'EXECUTION_FINISHERS',
    title: 'Marked for Ruin (Execution Finishers)',
    event: 'EXECUTION',
    target: 2,
    rewardShards: 100,
  },
  {
    id: 'WARDEN_OPERATIONS',
    title: 'Field Veteran (Complete Operations)',
    event: 'MODE_CLEAR',
    target: 2,
    rewardShards: 140,
  },
];

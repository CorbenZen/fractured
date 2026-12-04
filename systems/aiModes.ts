import * as THREE from 'three';
import type {
  AiTeamFighter,
  MirrorDuelRuntime,
} from '../components/AiCombatants';
import type {StoryAllyId} from '../data/storyCampaign';
import type {ArenaThemeId, GameMode, Personality} from '../types';
import type {EnemyLogic} from './combatSystem';
import {resolveCreatureObstaclePush} from './expeditionDirector';

export function createInitialMirrorRuntime(hpMult = 1): MirrorDuelRuntime {
  return {
    active: true,
    x: 0,
    y: 0,
    z: -14,
    vx: 0,
    vz: 0,
    rotY: 0,
    hp: Math.round(1450 * hpMult),
    maxHp: Math.round(1450 * hpMult),
    personality: 'SORROW',
    moving: false,
    attackTimer: 0,
    attackCombo: 0,
    heavyTimer: 0,
    dashTimer: 0,
    slamTimer: 0,
    sanctuaryLeft: 0,
    hitFlash: 0,
    stunTimer: 0,
    telegraphType: 'none',
    telegraphTimer: 0,
    telegraphDuration: 0.75,
    telegraphRadius: 4.5,
    attackCd: 1.2,
    chargeDirX: 0,
    chargeDirZ: 1,
    chargeLeft: 0,
    playerBasicStreak: 0,
    playerRangeStreak: 0,
    adaptMessageTimer: 0,
  };
}

export function createAiClashRoster(mode: GameMode): AiTeamFighter[] {
  if (mode === 'FRACTURE_CONTROL') {
    return [
      {
        id: 'ai-ally-rei',
        characterId: 'REI',
        label: 'AI WARDEN REI',
        team: 'ALLY',
        role: 'WARDEN_BLADE',
        coatColor: '#4c1d95',
        hairColor: '#e2e8f0',
        eyeColor: '#38bdf8',
        x: -3.5,
        z: 11,
        rotY: 0,
        hp: 260,
        maxHp: 260,
        attackCd: 0.8,
        respawnLeft: 0,
        hitFlash: 0,
      },
    ];
  }
  if (mode !== 'WARDEN_CLASH') return [];
  return [
    {
      id: 'ai-ally-rei',
      characterId: 'REI',
      label: 'AI WARDEN REI',
      team: 'ALLY',
      role: 'WARDEN_BLADE',
      coatColor: '#2F2758',
      hairColor: '#DCE4F0',
      eyeColor: '#72C6DE',
      x: -4,
      z: 11,
      rotY: 0,
      hp: 260,
      maxHp: 260,
      attackCd: 0.8,
      respawnLeft: 0,
      hitFlash: 0,
    },
    {
      id: 'ai-ally-nova',
      characterId: 'NOVA',
      label: 'AI WARDEN NOVA',
      team: 'ALLY',
      role: 'WARDEN_ORB',
      coatColor: '#0f766e',
      hairColor: '#facc15',
      eyeColor: '#34d399',
      x: 4,
      z: 11,
      rotY: 0,
      hp: 240,
      maxHp: 240,
      attackCd: 1.0,
      respawnLeft: 0,
      hitFlash: 0,
    },
    {
      id: 'ai-rival-1',
      label: 'AI RIVAL · VEX',
      team: 'RIVAL',
      role: 'WARDEN_BLADE',
      coatColor: '#881337',
      hairColor: '#18181b',
      eyeColor: '#fb7185',
      x: -4.5,
      z: -15,
      rotY: Math.PI,
      hp: 260,
      maxHp: 260,
      attackCd: 1.0,
      respawnLeft: 0,
      hitFlash: 0,
    },
    {
      id: 'ai-rival-2',
      label: 'AI RIVAL · KIRA',
      team: 'RIVAL',
      role: 'WARDEN_ORB',
      coatColor: '#7c2d12',
      hairColor: '#cbd5e1',
      eyeColor: '#fb923c',
      x: 4.5,
      z: -15,
      rotY: Math.PI,
      hp: 240,
      maxHp: 240,
      attackCd: 1.2,
      respawnLeft: 0,
      hitFlash: 0,
    },
    {
      id: 'ai-rival-3',
      label: 'AI RIVAL · DORN',
      team: 'RIVAL',
      role: 'ARCHIVIST',
      coatColor: '#312e81',
      hairColor: '#451a03',
      eyeColor: '#f43f5e',
      x: 0,
      z: -17,
      rotY: Math.PI,
      hp: 280,
      maxHp: 280,
      attackCd: 1.1,
      respawnLeft: 0,
      hitFlash: 0,
    },
  ];
}

export interface MirrorAiCallbacks {
  onAdaptNotice: (msg: string) => void;
  onMirrorShot: (
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    dmg: number,
    isBlue: boolean,
  ) => boolean | void;
  onMirrorRing: (x: number, z: number, radius: number, dmg: number) => void;
  onMirrorSlashHit: (dmg: number) => void;
}

export function stepMirrorReflection(
  m: MirrorDuelRuntime,
  playerX: number,
  playerZ: number,
  playerPersonality: Personality,
  dmgMult: number,
  dt: number,
  cb: MirrorAiCallbacks,
  region: ArenaThemeId = 'FORGOTTEN_STATION',
) {
  if (!m.active || m.hp <= 0) return;

  m.hitFlash = Math.max(0, m.hitFlash - dt);
  m.stunTimer = Math.max(0, m.stunTimer - dt);
  m.attackTimer = Math.max(0, m.attackTimer - dt);
  m.heavyTimer = Math.max(0, m.heavyTimer - dt);
  m.dashTimer = Math.max(0, m.dashTimer - dt);
  m.slamTimer = Math.max(0, m.slamTimer - dt);
  m.sanctuaryLeft = Math.max(0, m.sanctuaryLeft - dt);
  m.adaptMessageTimer = Math.max(0, m.adaptMessageTimer - dt);

  m.x += m.vx * dt;
  m.z += m.vz * dt;
  m.vx *= Math.exp(-8 * dt);
  m.vz *= Math.exp(-8 * dt);
  m.x = THREE.MathUtils.clamp(m.x, -22, 22);
  m.z = THREE.MathUtils.clamp(m.z, -22, 22);

  if (m.stunTimer > 0) {
    m.moving = false;
    m.telegraphType = 'none';
    return;
  }

  // Counter-mirror Kael's active personality!
  const desiredSoul: Personality =
    playerPersonality === 'RAGE'
      ? 'SORROW'
      : playerPersonality === 'SORROW'
        ? 'RAGE'
        : 'CONVERGENCE';
  if (m.personality !== desiredSoul && m.telegraphTimer <= 0) {
    m.personality = desiredSoul;
    if (m.adaptMessageTimer <= 0) {
      m.adaptMessageTimer = 3.5;
      cb.onAdaptNotice(
        desiredSoul === 'SORROW'
          ? 'Mirror shifted to SORROW to counter your Rage!'
          : desiredSoul === 'RAGE'
            ? 'Mirror shifted to RAGE to rush down your Sorrow!'
            : 'Mirror matched your CONVERGENCE!',
      );
    }
  }

  const dx = playerX - m.x;
  const dz = playerZ - m.z;
  const dist = Math.hypot(dx, dz) || 0.01;
  m.rotY = Math.atan2(dx, dz) + Math.PI;

  if (m.telegraphTimer > 0) {
    m.telegraphTimer -= dt;
    m.moving = false;
    if (m.telegraphTimer <= 0) {
      m.slamTimer = 0.35;
      cb.onMirrorRing(m.x, m.z, m.telegraphRadius, Math.round(24 * dmgMult));
      m.telegraphType = 'none';
    }
    return;
  }

  m.attackCd = Math.max(0, m.attackCd - dt);

  // Adaptive response to repeated attack habits!
  if (m.playerBasicStreak >= 3) {
    m.playerBasicStreak = 0;
    m.dashTimer = 0.25;
    m.vx -= (dx / dist) * 16;
    m.vz -= (dz / dist) * 16;
    m.sanctuaryLeft = 2.6;
    cb.onAdaptNotice('Mirror adapted to repeated melee — Evaded & Shielded!');
  } else if (m.playerRangeStreak >= 3) {
    m.playerRangeStreak = 0;
    m.dashTimer = 0.25;
    m.vx += (dx / dist) * 18;
    m.vz += (dz / dist) * 18;
    cb.onAdaptNotice('Mirror adapted to ranged spam — Closed distance!');
  }

  if (m.personality === 'SORROW') {
    // Keeps spacing & fires blue crescent Echo Blades
    if (dist < 6.5) {
      m.x -= (dx / dist) * 5.2 * dt;
      m.z -= (dz / dist) * 5.2 * dt;
      m.moving = true;
    } else if (dist > 11.5) {
      m.x += (dx / dist) * 5.2 * dt;
      m.z += (dz / dist) * 5.2 * dt;
      m.moving = true;
    } else {
      m.moving = false;
    }
    if (m.attackCd <= 0) {
      const fired =
        cb.onMirrorShot(
          m.x,
          1.2,
          m.z,
          dx,
          dz,
          Math.round(16 * dmgMult),
          true,
        ) !== false;
      if (fired) {
        m.attackCd = 1.15;
        m.attackTimer = 0.24;
      } else {
        m.attackCd = 0.16;
      }
    }
  } else {
    // RAGE / CONVERGENCE rushes down with melee combos & Rupture slams
    if (dist > 2.3) {
      m.x += (dx / dist) * 6.8 * dt;
      m.z += (dz / dist) * 6.8 * dt;
      m.moving = true;
    } else {
      m.moving = false;
    }
    if (m.attackCd <= 0) {
      if (dist < 3.5 && Math.random() < 0.38) {
        m.attackCd = 1.9;
        m.telegraphType = 'ring';
        m.telegraphDuration = 0.65;
        m.telegraphTimer = 0.65;
        m.telegraphRadius = 4.4;
      } else if (dist < 3.4) {
        m.attackCd = 0.85;
        m.attackTimer = 0.24;
        m.attackCombo = (m.attackCombo + 1) % 3;
        cb.onMirrorSlashHit(Math.round(18 * dmgMult));
      } else {
        const fired =
          cb.onMirrorShot(
            m.x,
            1.2,
            m.z,
            dx,
            dz,
            Math.round(15 * dmgMult),
            false,
          ) !== false;
        if (fired) {
          m.attackCd = 1.4;
          m.heavyTimer = 0.35;
        } else {
          m.attackCd = 0.16;
        }
      }
    }
  }

  const mirrorProxy = {x: m.x, z: m.z, radius: 0.85};
  resolveCreatureObstaclePush(mirrorProxy, region);
  m.x = mirrorProxy.x;
  m.z = mirrorProxy.z;
}

export function stepAiTeamFighters(
  fighters: AiTeamFighter[],
  zonePos: [number, number, number],
  playerX: number,
  playerZ: number,
  dmgMult: number,
  dt: number,
  cb: {
    onShoot: (
      fromAlly: boolean,
      x: number,
      y: number,
      z: number,
      dx: number,
      dz: number,
      dmg: number,
    ) => boolean | void;
    onHitPlayer: (dmg: number, label: string) => void;
    onZoneTick: (allyCount: number, rivalCount: number) => void;
  },
) {
  let allyInZone = 0;
  let rivalInZone = 0;

  for (const f of fighters) {
    f.hitFlash = Math.max(0, f.hitFlash - dt);
    if (f.respawnLeft > 0) {
      f.respawnLeft = Math.max(0, f.respawnLeft - dt);
      if (f.respawnLeft === 0) {
        f.hp = f.maxHp;
        f.x = f.team === 'ALLY' ? -4 : 4;
        f.z = f.team === 'ALLY' ? 11 : -16;
      }
      continue;
    }

    f.attackCd = Math.max(0, f.attackCd - dt);

    // Find nearest opponent (or zone anchor)
    let tx = zonePos[0];
    let tz = zonePos[2];
    let nearestDist = 999;
    let targetFighter: AiTeamFighter | null = null;
    let targetIsPlayer = false;

    for (const other of fighters) {
      if (other.team === f.team || other.respawnLeft > 0 || other.hp <= 0)
        continue;
      const d = Math.hypot(other.x - f.x, other.z - f.z);
      if (d < nearestDist) {
        nearestDist = d;
        targetFighter = other;
      }
    }
    if (f.team === 'RIVAL') {
      const dp = Math.hypot(playerX - f.x, playerZ - f.z);
      if (dp < nearestDist) {
        nearestDist = dp;
        targetFighter = null;
        targetIsPlayer = true;
      }
    }

    if (targetIsPlayer) {
      tx = playerX;
      tz = playerZ;
    } else if (targetFighter && nearestDist < 12) {
      tx = targetFighter.x;
      tz = targetFighter.z;
    }

    const dx = tx - f.x;
    const dz = tz - f.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    f.rotY = Math.atan2(dx, dz) + Math.PI;

    f.attackAnim = Math.max(0, (f.attackAnim ?? 0) - dt * 3.2);
    const prefDist = f.role === 'WARDEN_ORB' ? 7.5 : 2.2;
    if (dist > prefDist) {
      f.x += (dx / dist) * 4.6 * dt;
      f.z += (dz / dist) * 4.6 * dt;
      f.moving = true;
    } else {
      f.moving = false;
    }

    if (f.attackCd <= 0 && nearestDist < 12) {
      if (f.role === 'WARDEN_ORB' || nearestDist > 2.8) {
        const fired =
          cb.onShoot(
            f.team === 'ALLY',
            f.x,
            1.2,
            f.z,
            dx,
            dz,
            f.team === 'ALLY' ? 18 : Math.round(12 * dmgMult),
          ) !== false;
        if (fired) {
          f.attackCd = f.role === 'WARDEN_ORB' ? 1.5 : 1.15;
          f.attackAnim = 1.0;
        } else {
          f.attackCd = 0.16;
        }
      } else if (targetIsPlayer) {
        f.attackCd = 1.15;
        f.attackAnim = 1.0;
        cb.onHitPlayer(
          Math.round(13 * dmgMult),
          `${f.label} — Dash [Space] or Counter!`,
        );
      } else if (targetFighter) {
        f.attackCd = 1.15;
        f.attackAnim = 1.0;
        targetFighter.hp = Math.max(0, targetFighter.hp - 22);
        targetFighter.hitFlash = 0.14;
        if (targetFighter.hp <= 0) targetFighter.respawnLeft = 5.0;
      }
    }

    if (Math.hypot(f.x - zonePos[0], f.z - zonePos[2]) < 5.4) {
      if (f.team === 'ALLY') allyInZone += 1;
      else rivalInZone += 1;
    }
  }

  cb.onZoneTick(allyInZone, rivalInZone);
}

const STORY_ALLY_PRESETS: Record<
  StoryAllyId,
  {
    id: string;
    label: string;
    role: AiTeamFighter['role'];
    coatColor: string;
    hairColor: string;
    eyeColor: string;
    offsetX: number;
    offsetZ: number;
  }
> = {
  REI: {
    id: 'story-ally-rei',
    label: 'WARDEN REI',
    role: 'WARDEN_BLADE',
    coatColor: '#2F2758',
    hairColor: '#DCE4F0',
    eyeColor: '#72C6DE',
    offsetX: -2.4,
    offsetZ: 1.4,
  },
  NOVA: {
    id: 'story-ally-nova',
    label: 'WARDEN NOVA',
    role: 'WARDEN_ORB',
    coatColor: '#1E4C52',
    hairColor: '#E5BE5E',
    eyeColor: '#6E9B7D',
    offsetX: 2.4,
    offsetZ: 1.4,
  },
  MIRA: {
    id: 'story-ally-mira',
    label: 'WARDEN MIRA',
    role: 'ARCHIVIST',
    coatColor: '#253D69',
    hairColor: '#6B3424',
    eyeColor: '#DDBB79',
    offsetX: -2.6,
    offsetZ: -1.4,
  },
  ASH: {
    id: 'story-ally-ash',
    label: 'VETERAN ASH',
    role: 'WARDEN_BLADE',
    coatColor: '#562229',
    hairColor: '#8D98A8',
    eyeColor: '#E06464',
    offsetX: 2.6,
    offsetZ: -1.2,
  },
};

export function createStoryAllies(
  allyIds: readonly StoryAllyId[],
  spawnPos: [number, number, number],
): AiTeamFighter[] {
  return allyIds.map((aid) => {
    const p = STORY_ALLY_PRESETS[aid];
    return {
      id: p.id,
      characterId: aid,
      label: p.label,
      team: 'ALLY',
      role: p.role,
      coatColor: p.coatColor,
      hairColor: p.hairColor,
      eyeColor: p.eyeColor,
      x: THREE.MathUtils.clamp(spawnPos[0] + p.offsetX, -20.5, 20.5),
      z: THREE.MathUtils.clamp(spawnPos[2] + p.offsetZ, -20.5, 20.5),
      rotY: 0,
      hp: 340,
      maxHp: 340,
      attackCd: 0.9,
      respawnLeft: 0,
      hitFlash: 0,
      moving: false,
      attackAnim: 0,
    };
  });
}

export function createSingleStoryAlly(
  allyId: StoryAllyId,
  x: number,
  z: number,
): AiTeamFighter {
  const p = STORY_ALLY_PRESETS[allyId];
  return {
    id: p.id,
    characterId: allyId,
    label: p.label,
    team: 'ALLY',
    role: p.role,
    coatColor: p.coatColor,
    hairColor: p.hairColor,
    eyeColor: p.eyeColor,
    x: THREE.MathUtils.clamp(x, -20.5, 20.5),
    z: THREE.MathUtils.clamp(z, -20.5, 20.5),
    rotY: 0,
    hp: 360,
    maxHp: 360,
    attackCd: 0.7,
    respawnLeft: 0,
    hitFlash: 0,
    moving: false,
    attackAnim: 0,
  };
}

/**
 * Cooperative Story Ally AI: Rei, Nova, Mira, and Ash follow Kael across regions,
 * respect regional obstacles, and actively assist against live Story Echoes and Bosses.
 */
export function stepStoryAllies(
  fighters: AiTeamFighter[],
  enemies: readonly EnemyLogic[],
  playerX: number,
  playerZ: number,
  dt: number,
  region: ArenaThemeId,
  cb: {
    onAllyShoot: (
      x: number,
      y: number,
      z: number,
      dx: number,
      dz: number,
      dmg: number,
    ) => boolean | void;
    onAllyMeleeHit: (enemy: EnemyLogic, dmg: number) => void;
  },
) {
  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    if (f.team !== 'ALLY') continue;
    f.hitFlash = Math.max(0, f.hitFlash - dt);
    if (f.respawnLeft > 0) {
      f.respawnLeft = Math.max(0, f.respawnLeft - dt);
      if (f.respawnLeft === 0) {
        f.hp = f.maxHp;
        f.x = THREE.MathUtils.clamp(playerX + (i % 2 === 0 ? -2.2 : 2.2), -20, 20);
        f.z = THREE.MathUtils.clamp(playerZ + 1.4, -20, 20);
      }
      continue;
    }

    f.attackCd = Math.max(0, f.attackCd - dt);

    // Find nearest alive enemy within assist engagement radius
    let bestEnemy: EnemyLogic | null = null;
    let bestDist = 15.5;
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (!e.alive) continue;
      const d = Math.hypot(e.x - f.x, e.z - f.z);
      if (d < bestDist) {
        bestDist = d;
        bestEnemy = e;
      }
    }

    // Regroup near Kael if far away (> 18m across obstacles/canal) so allies never get stranded
    const distPlayer = Math.hypot(playerX - f.x, playerZ - f.z);
    if (distPlayer > 18.5) {
      f.x = THREE.MathUtils.clamp(playerX + (i % 2 === 0 ? -1.8 : 1.8), -20, 20);
      f.z = THREE.MathUtils.clamp(playerZ + 1.2, -20, 20);
      const tpProxy = {x: f.x, z: f.z, radius: 0.72};
      resolveCreatureObstaclePush(tpProxy, region);
      f.x = tpProxy.x;
      f.z = tpProxy.z;
    }
    const angleSlot = ((i + 0.5) / Math.max(1, fighters.length)) * Math.PI * 1.1 + 0.45;
    const followX = playerX + Math.cos(angleSlot) * 2.8;
    const followZ = playerZ + Math.sin(angleSlot) * 2.2;

    let tx = bestEnemy && distPlayer < 15.5 ? bestEnemy.x : followX;
    let tz = bestEnemy && distPlayer < 15.5 ? bestEnemy.z : followZ;
    // Route around the east/west canal banks via Celestial Bridge or West Stones
    if ((f.z > 8.95 && tz < 5.05) || (f.z < 5.05 && tz > 8.95)) {
      const dMain = Math.abs(f.x) + Math.abs(tx);
      const dWest = Math.abs(f.x + 10.5) + Math.abs(tx + 10.5);
      tx = dWest < dMain ? -10.5 : 0;
      tz = 7.0;
    }
    const dx = tx - f.x;
    const dz = tz - f.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    f.rotY = Math.atan2(dx, dz) + Math.PI;

    f.attackAnim = Math.max(0, (f.attackAnim ?? 0) - dt * 3.2);
    const prefDist = bestEnemy ? (f.role === 'WARDEN_BLADE' ? 2.1 : 6.4) : 1.1;
    if (dist > prefDist) {
      const moveSpd = distPlayer > 11 ? 7.6 : 5.2;
      f.x += (dx / dist) * moveSpd * dt;
      f.z += (dz / dist) * moveSpd * dt;
      f.moving = true;
    } else {
      f.moving = false;
    }

    // Soft separation between allies
    for (let k = 0; k < fighters.length; k++) {
      if (k === i) continue;
      const other = fighters[k];
      const sx = f.x - other.x;
      const sz = f.z - other.z;
      const sd = Math.hypot(sx, sz);
      if (sd > 0.01 && sd < 1.35) {
        f.x += (sx / sd) * (1.35 - sd) * 2.2 * dt;
        f.z += (sz / sd) * (1.35 - sd) * 2.2 * dt;
      }
    }

    const proxy = {x: f.x, z: f.z, radius: 0.72};
    resolveCreatureObstaclePush(proxy, region);
    f.x = proxy.x;
    f.z = proxy.z;

    if (bestEnemy && f.attackCd <= 0 && bestDist < 12.5) {
      const dmg = f.role === 'WARDEN_BLADE' ? 9 : 7;
      if (f.role === 'WARDEN_BLADE' && bestDist < 2.8) {
        f.attackCd = f.role === 'WARDEN_BLADE' ? 1.15 : 1.45;
        f.attackAnim = 1.0;
        cb.onAllyMeleeHit(bestEnemy, dmg);
      } else {
        const fired =
          cb.onAllyShoot(
            f.x,
            1.2,
            f.z,
            bestEnemy.x - f.x,
            bestEnemy.z - f.z,
            dmg,
          ) !== false;
        if (fired) {
          f.attackCd = f.role === 'WARDEN_BLADE' ? 1.15 : 1.45;
          f.attackAnim = 1.0;
        } else {
          f.attackCd = 0.16;
        }
      }
    }
  }
}

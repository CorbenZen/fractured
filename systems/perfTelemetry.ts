import type * as THREE from 'three';
import type {
  DiagnosticIsolationPreset,
  DiagnosticRenderOverrides,
  MaxFpsCap,
  QualityPreference,
  QualityTier,
  TargetFpsPreference,
} from '../types';

function detectDevBuild(): boolean {
  try {
    const metaEnv = (
      import.meta as unknown as {
        env?: {DEV?: boolean; PROD?: boolean; MODE?: string};
      }
    ).env;
    if (metaEnv) {
      if (metaEnv.PROD === true) return false;
      if (metaEnv.DEV === true) return true;
      if (metaEnv.MODE === 'development' || metaEnv.MODE === 'test') {
        return true;
      }
      return false;
    }
  } catch {}
  try {
    const procEnv = (
      globalThis as unknown as {process?: {env?: {NODE_ENV?: string}}}
    ).process?.env;
    if (
      procEnv?.NODE_ENV === 'development' ||
      procEnv?.NODE_ENV === 'test'
    ) {
      return true;
    }
  } catch {}
  return false;
}

const IS_DEV_BUILD = detectDevBuild();

const FRAME_HISTORY_SIZE = 180;
const BENCHMARK_MAX_SAMPLES = 16384; // 64 KB bounded Float32 buffer
const SLOW_FRAME_REP_CAP = 16; // Representative timeline samples
const SLOW_FRAME_WORST_CAP = 32; // Worst spikes retained across full session (48 max)
const LOADING_HISTORY_CAP = 12;
const RECENT_OP_CAP = 16;
const RECENT_LONGTASK_CAP = 512;
const GPU_QUERY_RING_CAP = 4;

export type BottleneckClassification =
  | 'CONFIRMED_GPU'
  | 'LIKELY_GPU'
  | 'CPU'
  | 'MIXED'
  | 'UNKNOWN';

export type BottleneckConfidence = 'HIGH' | 'MEDIUM' | 'LOW';

export type BenchmarkPhase =
  | 'GAMEPLAY'
  | 'CINEMATIC'
  | 'PAUSED'
  | 'SUSPENDED'
  | 'LOADING'
  | 'SHADER_PREP';

export interface RecentExpensiveOp {
  tag: string;
  durationMs: number;
  atMs: number;
  detail?: string;
}

export interface LoadingBenchmarkRecord {
  scenario: string;
  mode: string;
  totalLoadingMs: number;
  texturePrepMs: number;
  shaderPrepMs: number;
  shaderMethod: 'compileAsync' | 'compileSync' | 'cached' | 'failed';
  firstPlayableFrameLatencyMs: number | null;
  timestampIso: string;
}

export interface HardwareDiagnosticsSummary {
  browserUserAgent: string;
  platform: string;
  hardwareConcurrency: number | null;
  deviceMemoryGB: number | null;
  webglVersion: 'WebGL2' | 'WebGL1' | 'Unavailable';
  hardwareAccelerationStatus: 'ACTIVE' | 'UNAVAILABLE_OR_PRIVACY_RESTRICTED' | 'CONTEXT_LOST';
  webglRenderer: string;
  webglVendor: string;
  contextAttributes: Record<string, unknown> | null;
  canvasCssWidth: number | null;
  canvasCssHeight: number | null;
  drawingBufferWidth: number | null;
  drawingBufferHeight: number | null;
  windowDevicePixelRatio: number;
  activeResolutionScale: number;
  rendererCapabilities: {
    maxTextures: number | null;
    maxTextureSize: number | null;
    maxVertexUniforms: number | null;
    maxSamples: number | null;
    precision: string | null;
  };
  actualRenderedFps: number;
  requestedRenderCap: MaxFpsCap;
  targetFpsPref: TargetFpsPreference;
  supportedExtensions: {
    disjointTimerQueryWebgl2: boolean;
    parallelShaderCompile: boolean;
    performanceMemory: boolean;
    longTaskObserver: boolean;
  };
}

export interface SlowFrameEvent {
  frameIndex: number;
  frameStartMs: number;
  frameEndMs: number;
  elapsedSec: number;
  frameMs: number;
  phase: 'GAMEPLAY' | 'CINEMATIC';
  scenario: string;
  dpr: number;
  totalAdvanceMs: number;
  cpuSimMs: number;
  frameCallbackMs: number;
  unmeasuredAdvanceMs: number;
  renderSubmitMs: number;
  renderPasses: number;
  enemyAiMs: number | null;
  projectileMs: number | null;
  charAnimMs: number | null;
  envAnimMs: number | null;
  reactCommits: number;
  reactCommitMs: number;
  drawCalls: number;
  drawCallDelta: number;
  triangles: number;
  programs: number;
  programDelta: number;
  textures: number;
  textureDelta: number;
  geometries: number;
  enemies: number | null;
  projectiles: number | null;
  particles: number | null;
  heapMB: number | null;
  heapDeltaMB: number | null;
  longTaskOverlapMs: number;
  longTaskScripts: string[];
  dprChanged: boolean;
  recentOps: string[];
  suspectedCause: string;
  confidence: BottleneckConfidence;
}

export interface ScenarioSegmentStat {
  scenario: string;
  activeGameMode: string;
  frameCount: number;
  durationSec: number;
  avgFps: number;
  p95FrameMs: number;
  worstFrameMs: number;
  drawCallsAvg: number;
}

export interface FracturedPerfSnapshot {
  detailedProfiling: boolean;
  detailedLocked: boolean;
  qualityPref: QualityPreference;
  resolvedQuality: QualityTier;
  targetFpsPref: TargetFpsPreference;
  maxFpsPref: MaxFpsCap;
  dprMode: DiagnosticRenderOverrides['dprMode'];
  diagnosticPreset: DiagnosticIsolationPreset;
  bottleneck: BottleneckClassification;
  bottleneckConfidence: BottleneckConfidence;
  bottleneckReason: string;
  dpr: number;
  avgFps: number;
  renderedFps: number;
  browserCallbacksPerSec: number;
  simulationUpdatesPerSec: number;
  renderPassesPerFrame: number;
  onePercentLowFps: number;
  p99Fps: number;
  emaMs: number;
  medianMs: number;
  p95Ms: number;
  p99Ms: number;
  gpuAvailable: boolean;
  gpuMs: number | null;
  gpuValidSamples: number;
  gpuMissingSamples: number;
  gpuDisjointCount: number;
  physicsAvailable: boolean;
  physicsMs: number | null;
  physicsUpdatesPerSec: number | null;
  totalAdvanceMs: number | null;
  cpuSimMs: number | null;
  lightCpuMs: number | null;
  frameCallbackMs: number | null;
  unmeasuredAdvanceMs: number | null;
  renderSubmitMs: number | null;
  enemyAiMs: number | null;
  projectileMs: number | null;
  charAnimMs: number | null;
  envAnimMs: number | null;
  reactCommitsPerSec: number | null;
  reactCommitMs: number | null;
  drawCalls: number;
  triangles: number;
  activeMeshes: number | null;
  geometries: number;
  textures: number;
  programs: number;
  activeProjectiles: number | null;
  particleCount: number | null;
  enemyCount: number | null;
  memoryUsedMB: number | null;
  loadingDurationMs: number | null;
  shaderPrepDurationMs: number | null;
  firstPlayableFrameLatencyMs: number | null;
  longTaskSupported: boolean;
  loafSupported: boolean;
  recentLongTasksCount: number;
  skippedCapTicksTotal: number;
  previewEnvDetected: boolean;
  hardwareHint: string;
  hardwareDiagnostics: HardwareDiagnosticsSummary | null;
  samples: number;
  timestampIso: string;
}

export interface BenchmarkSessionMeta {
  scenario: string;
  activeGameMode: string;
  qualityPreset: QualityPreference;
  resolvedQuality: QualityTier;
  targetFpsPref: TargetFpsPreference;
  maxFpsPref: MaxFpsCap;
  diagnosticOverrides?: DiagnosticRenderOverrides;
}

export interface BenchmarkSessionReport {
  version: 'APEX-VII-1.0';
  status: 'IDLE' | 'RECORDING' | 'COMPLETED';
  detailedProfilingAtStart: boolean;
  detailedProfilingAtCompletion: boolean;
  detailedProfilingEnabled: boolean;
  targetDurationSec: 30 | 60;
  actualRecordedDurationSec: number;
  activeGameplayDurationSec: number;
  cinematicDurationSec: number;
  wallClockDurationSec: number;
  accountedTotalSec: number;
  unreconciledDeltaSec: number;
  scenario: string;
  activeGameMode: string;
  mixedScenarios: boolean;
  scenarioTransitionNote: string | null;
  scenarioSegments: ScenarioSegmentStat[];
  qualityPreset: QualityPreference;
  resolvedQuality: QualityTier;
  resolutionScaleAvg: number;
  resolutionScaleMin: number;
  resolutionScaleMax: number;
  resolutionScaleFinal: number;
  dprResizeCount: number;
  targetFpsPref: TargetFpsPreference;
  maxFpsPref: MaxFpsCap;
  diagnosticOverrides: DiagnosticRenderOverrides;
  bottleneckPrimary: BottleneckClassification;
  bottleneckConfidence: BottleneckConfidence;
  bottleneckReason: string;
  avgFps: number;
  actualRenderedFps: number;
  onePercentLowFps: number;
  medianFrameMs: number;
  p95FrameMs: number;
  p99FrameMs: number;
  maxFrameMs: number;
  frameCount: number;
  browserAnimationCallbacksTotal: number;
  browserAnimationCallbacksPerSec: number;
  skippedCapTicksTotal: number;
  simulationUpdatesTotal: number;
  simulationSubstepsTotal: number;
  renderedFramesTotal: number;
  renderPassesTotal: number;
  renderPassesAvgPerFrame: number;
  activeGameplayFrames: number;
  cinematicFrames: number;
  framesOver33_3ms: number;
  framesOver50ms: number;
  framesOver100ms: number;
  totalAdvanceMsAvg: number | null;
  totalAdvanceMsPeak: number | null;
  cpuSimMsAvg: number | null;
  cpuSimMsPeak: number | null;
  frameCallbackMsAvg: number | null;
  frameCallbackMsPeak: number | null;
  unmeasuredAdvanceMsAvg: number | null;
  unmeasuredAdvanceMsPeak: number | null;
  renderSubmitMsAvg: number | null;
  renderSubmitMsPeak: number | null;
  enemyAiMsAvg: number | null;
  enemyAiMsPeak: number | null;
  projectileMsAvg: number | null;
  projectileMsPeak: number | null;
  charAnimMsAvg: number | null;
  charAnimMsPeak: number | null;
  envAnimMsAvg: number | null;
  envAnimMsPeak: number | null;
  gpuRenderMsAvg: number | null;
  gpuRenderMsPeak: number | null;
  gpuAvailable: boolean;
  gpuValidSamples: number;
  gpuMissingSamples: number;
  gpuDisjointCount: number;
  physicsAvailable: boolean;
  physicsMsAvg: number | null;
  physicsUpdatesTotal: number | null;
  drawCallsAvg: number;
  drawCallsPeak: number;
  trianglesAvg: number;
  trianglesPeak: number;
  enemyCountAvg: number | null;
  enemyCountPeak: number | null;
  projectileCountAvg: number | null;
  projectileCountPeak: number | null;
  particleCountAvg: number | null;
  particleCountPeak: number | null;
  reactCommitsTotal: number;
  reactCommitsPerSec: number;
  reactCommitMsAvg: number | null;
  memoryStartMB: number | null;
  memorySettled5sMB: number | null;
  memoryEndMB: number | null;
  memoryPostInitDeltaMB: number | null;
  memoryPeakMB: number | null;
  geometriesStart: number;
  geometriesEnd: number;
  geometriesPeak: number;
  texturesStart: number;
  texturesEnd: number;
  texturesPeak: number;
  programsStart: number;
  programsEnd: number;
  programsPeak: number;
  loadingDurationMs: number | null;
  shaderPrepDurationMs: number | null;
  firstPlayableFrameLatencyMs: number | null;
  loadingBenchmarks: LoadingBenchmarkRecord[];
  longTaskSupported: boolean;
  loafSupported: boolean;
  longTaskCountDuringSession: number;
  longTaskTotalMsDuringSession: number;
  longTaskScriptAttribution: Array<{script: string; count: number; totalMs: number}>;
  telemetrySelfMsAvg: number | null;
  telemetrySelfMsPeak: number | null;
  previewEnvDetected: boolean;
  loadingPhaseCount: number;
  loadingPhaseDurationSec: number;
  shaderPrepPhaseCount: number;
  shaderPrepPhaseDurationSec: number;
  pausedIntervalsCount: number;
  pausedDurationSec: number;
  suspendedIntervalsCount: number;
  suspendedDurationSec: number;
  skippedWarmupFrames: number;
  skippedWarmupDurationSec: number;
  unexplainedRenderGapDurationSec: number;
  slowFrameEventCount: number;
  slowFrameTotalOverThreshold: number;
  slowFrameEvents: SlowFrameEvent[];
  hardwareHint: string;
  hardwareDiagnostics: HardwareDiagnosticsSummary | null;
  unsupportedMetrics: string[];
  startedAtIso: string;
  finishedAtIso: string;
}

export interface BenchmarkLiveStatus {
  state: 'IDLE' | 'RECORDING' | 'COMPLETED';
  targetDurationSec: 30 | 60;
  elapsedSec: number;
  wallElapsedSec: number;
  frameCount: number;
  renderedFps: number;
  slowCount50: number;
  slowCount100: number;
  detailedProfiling: boolean;
  detailedLocked: boolean;
  hasReport: boolean;
}

export const DEFAULT_DIAGNOSTIC_OVERRIDES: DiagnosticRenderOverrides = {
  preset: 'NORMAL',
  dprMode: 'ADAPTIVE',
  fixedCameraLock: false,
  hideDecor: false,
  hideContactShadows: false,
  hideTransparentVfx: false,
  hideSupportingCast: false,
  simplifiedScene: false,
  minimalWebglScene: false,
};

export function buildDiagnosticOverridesForPreset(
  preset: DiagnosticIsolationPreset,
  dprMode: DiagnosticRenderOverrides['dprMode'] = 'ADAPTIVE',
  fixedCameraLock = false,
): DiagnosticRenderOverrides {
  return {
    preset,
    dprMode,
    fixedCameraLock,
    hideDecor: preset === 'NO_DECOR' || preset === 'SIMPLIFIED_SCENE',
    hideContactShadows:
      preset === 'NO_CONTACT_SHADOWS' || preset === 'SIMPLIFIED_SCENE',
    hideTransparentVfx:
      preset === 'NO_TRANSPARENT_VFX' || preset === 'SIMPLIFIED_SCENE',
    hideSupportingCast:
      preset === 'NO_SUPPORTING_CAST' || preset === 'SIMPLIFIED_SCENE',
    simplifiedScene: preset === 'SIMPLIFIED_SCENE',
    minimalWebglScene: preset === 'MINIMAL_WEBGL',
  };
}

export function detectInitialAutoQuality(): {
  tier: QualityTier;
  hint: string;
} {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {tier: 'MEDIUM', hint: 'headless'};
  }
  const cores = navigator.hardwareConcurrency || 4;
  const memGb =
    (navigator as unknown as {deviceMemory?: number}).deviceMemory ?? 8;
  const coarse =
    window.matchMedia?.('(pointer: coarse)').matches ?? false;
  let rendererStr = '';
  try {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        rendererStr = String(
          gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '',
        );
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    c.width = 0;
    c.height = 0;
  } catch {
    rendererStr = '';
  }

  const lower = rendererStr.toLowerCase();
  const isIntegratedOrSoftware =
    /intel|uhd|iris|hd graphics|swiftshader|llvmpipe|mesa|mali|adreno|apple gpu|radeon graphics/i.test(
      lower,
    ) && !/rtx|gtx|rx \d{4}|radeon rx/i.test(lower);

  if (
    coarse ||
    cores <= 4 ||
    memGb <= 4 ||
    /uhd|hd graphics|swiftshader|llvmpipe/i.test(lower)
  ) {
    return {
      tier: 'LOW',
      hint: rendererStr || `cores:${cores}/mem:${memGb}GB`,
    };
  }
  if (isIntegratedOrSoftware || cores <= 8) {
    return {
      tier: 'MEDIUM',
      hint: rendererStr || `cores:${cores}/mem:${memGb}GB`,
    };
  }
  return {
    tier: 'MEDIUM',
    hint: rendererStr || `cores:${cores}/mem:${memGb}GB`,
  };
}

function readJsHeapUsedMB(): number | null {
  if (typeof performance === 'undefined') return null;
  const perfMem = (
    performance as unknown as {
      memory?: {usedJSHeapSize?: number};
    }
  ).memory;
  if (!perfMem?.usedJSHeapSize) return null;
  return Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10;
}

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

interface ScenarioAccum {
  scenario: string;
  activeGameMode: string;
  frames: number[];
  durationSec: number;
  worstMs: number;
  drawCallsSum: number;
}

class PerfMonitor {
  private detailedEnabled = false;
  private frameRing = new Float32Array(FRAME_HISTORY_SIZE);
  private sortedScratch = new Float32Array(FRAME_HISTORY_SIZE);
  private writeIdx = 0;
  private filled = 0;

  // Separate Frame Cadence & Pipeline Counters (APEX-038)
  private winStartMs = nowMs();
  private winBrowserCallbacks = 0;
  private winSimUpdates = 0;
  private winRenderedFrames = 0;
  private winRenderPasses = 0;
  private browserCallbacksPerSec = 0;
  private simUpdatesPerSec = 0;
  private renderedFps = 0;
  private avgRenderPassesPerFrame = 1;
  private totalSkippedCapTicks = 0;

  // Per-frame execution accumulators owned exclusively by ONE completed frame (APEX-039)
  private curFrameRenderPasses = 0;
  private curFrameDrawCalls = 0;
  private curFrameTriangles = 0;
  private curFrameRenderSubmitMs = 0;
  private curFrameTotalAdvanceMs = 0;
  private curFrameCallbackNonRenderMs = 0;
  private curFrameUnmeasuredAdvanceMs = 0;
  private curCpuSimMs = 0;
  private curSimUpdates = 0;
  private curSimSubsteps = 0;
  private curEnemyAiMs = 0;
  private curProjectileMs = 0;
  private curCharAnimMs = 0;
  private curEnvAnimMs = 0;
  private curLightSimCpuMs = 0;

  // Last completed frame metrics (read consistently by publish & slow-frame logger)
  private lastCompletedDrawCalls = 0;
  private lastCompletedTriangles = 0;
  private lastCompletedRenderPasses = 0;
  private lastCompletedRenderSubmitMs = 0;
  private lastCompletedTotalAdvanceMs = 0;
  private lastCompletedCallbackMs = 0;
  private lastCompletedUnmeasuredMs = 0;
  private lastCompletedCpuSimMs = 0;
  private lastCompletedEnemyAiMs = 0;
  private lastCompletedProjectileMs = 0;
  private lastCompletedCharAnimMs = 0;
  private lastCompletedEnvAnimMs = 0;

  // EMAs
  private emaLightCpuMs = 0;
  private emaFrameCbMs = 0;
  private emaTotalAdvanceMs = 0;
  private emaUnmeasuredAdvanceMs = 0;
  private emaRenderCpuMs = 0;
  private emaCpuSimMs = 0;
  private emaEnemyAiMs = 0;
  private emaProjectileMs = 0;
  private emaCharAnimMs = 0;
  private emaEnvAnimMs = 0;
  private emaGpuMs: number | null = null;
  private lastResolvedGpuMs: number | null = null;

  // True React commit tracking via React.Profiler
  private reactCommits = 0;
  private reactCommitsPerSec = 0;
  private reactCommitDurAcc = 0;
  private curFrameReactCommits = 0;
  private curFrameReactCommitMs = 0;
  private emaReactCommitMs = 0;
  private reactWindowStart = nowMs();

  private lastProgramsCount = 0;
  private lastTexturesCount = 0;
  private lastGeometriesCount = 0;
  private prevBenchDrawCalls = 0;
  private prevBenchPrograms = 0;
  private prevBenchTextures = 0;
  private prevBenchDpr = 0;

  // Entity counts stay null until genuinely reported by Scene/Game
  private activeProjectiles: number | null = null;
  private particleCount: number | null = null;
  private enemyCount: number | null = null;
  private hardwareHint = '';
  private cachedHwDiagnostics: HardwareDiagnosticsSummary | null = null;
  private lastActiveRenderer: THREE.WebGLRenderer | null = null;

  // Loading & Shader Preparation Benchmark Records (APEX-040)
  private loadingStartMs: number | null = null;
  private loadingEndMs: number | null = null;
  private lastLoadingDurationMs: number | null = null;
  private lastTexturePrepMs = 0;
  private lastShaderPrepMs: number | null = null;
  private lastShaderMethod: LoadingBenchmarkRecord['shaderMethod'] = 'cached';
  private lastFirstPlayableLatencyMs: number | null = null;
  private awaitingFirstPlayable = false;
  private loadingHistory: LoadingBenchmarkRecord[] = [];

  // LongTask + Chromium LoAF (long-animation-frame) Observer with interval clipping & union
  private longTaskSupported = false;
  private loafSupported = false;
  private longTasks: Array<{
    key: string;
    kind: 'loaf' | 'longtask';
    startMs: number;
    endMs: number;
    durationMs: number;
    blockingMs: number;
    styleLayoutMs: number;
    scripts: string[];
  }> = [];
  private seenLongTaskKeys = new Set<string>();
  private previewEnvDetected =
    typeof window !== 'undefined' &&
    ((window.parent !== undefined && window.parent !== window) ||
      window.location?.hostname === 'test.com' ||
      Boolean((window as unknown as {__PLAYGROUND_PREVIEW__?: boolean}).__PLAYGROUND_PREVIEW__));

  private recentOps: RecentExpensiveOp[] = [];
  private curFrameDprChanged = false;

  // WebGL2 Non-Blocking Multi-Slot GPU Timer Ring (opt-in Detailed mode ONLY)
  private boundCtx: WebGL2RenderingContext | null = null;
  private gpuTimerExt: {
    TIME_ELAPSED_EXT: number;
    GPU_DISJOINT_EXT: number;
  } | null | undefined = undefined;
  private gpuQueryRing: WebGLQuery[] = [];
  private gpuActiveQuery: WebGLQuery | null = null;
  private gpuValidSamples = 0;
  private gpuMissingSamples = 0;
  private gpuDisjointCount = 0;
  private renderErrorLastLogMs = new Map<string, number>();
  private renderErrorCounts = new Map<string, number>();
  private hookedRenderers = new WeakSet<THREE.WebGLRenderer>();
  private staticHwCacheByRenderer = new WeakMap<
    THREE.WebGLRenderer,
    {
      webglVersion: HardwareDiagnosticsSummary['webglVersion'];
      hwStatus: HardwareDiagnosticsSummary['hardwareAccelerationStatus'];
      webglRenderer: string;
      webglVendor: string;
      ctxAttrs: Record<string, unknown> | null;
      hasDisjointTimer: boolean;
      hasParallelCompile: boolean;
      maxTextures: number | null;
      maxTextureSize: number | null;
      maxVertexUniforms: number | null;
      maxSamples: number | null;
      precision: string | null;
    }
  >();

  private diagOverrides: DiagnosticRenderOverrides = {...DEFAULT_DIAGNOSTIC_OVERRIDES};

  // --------------------------------------------------------------------------
  // Bounded Full-Session Benchmark Recorder with Exact Wall-Clock Reconciliation (APEX-041)
  // --------------------------------------------------------------------------
  private benchState: 'IDLE' | 'RECORDING' | 'COMPLETED' = 'IDLE';
  private benchTargetSec: 30 | 60 = 30;
  private benchFrames = new Float32Array(BENCHMARK_MAX_SAMPLES);
  private benchSorted = new Float32Array(BENCHMARK_MAX_SAMPLES);
  private benchCount = 0;
  private benchActiveSec = 0;
  private benchActiveGameplaySec = 0;
  private benchActiveGameplayFrames = 0;
  private benchCinematicSec = 0;
  private benchCinematicFrames = 0;
  private currentActivePhase: 'GAMEPLAY' | 'CINEMATIC' = 'GAMEPLAY';
  private benchMaxFrameMs = 0;
  private benchStartWallMs = 0;
  private benchEndWallMs = 0;
  private benchLastTickWallMs = 0;
  private benchStartIso = '';
  private benchEndIso = '';
  private benchMeta: BenchmarkSessionMeta = {
    scenario: 'MENU',
    activeGameMode: 'STORY',
    qualityPreset: 'AUTO',
    resolvedQuality: 'MEDIUM',
    targetFpsPref: 'AUTO',
    maxFpsPref: 'UNLIMITED',
  };
  private benchDprSum = 0;
  private benchDprMin = Infinity;
  private benchDprMax = 0;
  private benchDprLast = 1;
  private benchDprResizeCount = 0;
  private benchOver33 = 0;
  private benchOver50 = 0;
  private benchOver100 = 0;
  private benchTotalAdvanceSum = 0;
  private benchTotalAdvancePeak = 0;
  private benchCpuSimSum = 0;
  private benchCpuSimPeak = 0;
  private benchFrameCbSum = 0;
  private benchFrameCbPeak = 0;
  private benchUnmeasuredSum = 0;
  private benchUnmeasuredPeak = 0;
  private benchRenderCpuSum = 0;
  private benchRenderCpuPeak = 0;
  private benchAiSum = 0;
  private benchAiPeak = 0;
  private benchProjSum = 0;
  private benchProjPeak = 0;
  private benchCharSum = 0;
  private benchCharPeak = 0;
  private benchEnvSum = 0;
  private benchEnvPeak = 0;
  private benchGpuSamples = 0;
  private benchGpuSum = 0;
  private benchGpuPeak = 0;
  private benchGpuMissing = 0;
  private benchGpuDisjoint = 0;
  private benchDcSum = 0;
  private benchDcPeak = 0;
  private benchTriSum = 0;
  private benchTriPeak = 0;
  private benchBrowserCbTotal = 0;
  private benchSkippedCapTicks = 0;
  private benchSimUpdatesTotal = 0;
  private benchSimSubstepsTotal = 0;
  private benchRenderedFramesTotal = 0;
  private benchRenderPassesTotal = 0;
  private benchGeoStart = 0;
  private benchGeoPeak = 0;
  private benchTexStart = 0;
  private benchTexPeak = 0;
  private benchProgStart = 0;
  private benchProgPeak = 0;
  private benchTelemetrySelfSum = 0;
  private benchTelemetrySelfPeak = 0;
  private benchTelemetrySelfSamples = 0;
  private benchEnemySamples = 0;
  private benchEnemySum = 0;
  private benchEnemyPeak = 0;
  private benchProjCountSamples = 0;
  private benchProjCountSum = 0;
  private benchProjCountPeak = 0;
  private benchPartSamples = 0;
  private benchPartSum = 0;
  private benchPartPeak = 0;
  private benchReactCommitsTotal = 0;
  private benchReactCommitDurSum = 0;
  private benchMemStartMB: number | null = null;
  private benchMemSettled5sMB: number | null = null;
  private benchMemEndMB: number | null = null;
  private benchMemPeakMB: number | null = null;
  private benchLastHeapMB: number | null = null;

  // Monotonic mutually-exclusive wall-clock phase intervals
  private benchOpenNonFramePhase:
    | null
    | {kind: 'PAUSED' | 'SUSPENDED' | 'LOADING' | 'SHADER_PREP'; startMs: number} = null;
  private benchLoadingCount = 0;
  private benchLoadingSec = 0;
  private benchShaderPrepCount = 0;
  private benchShaderPrepSec = 0;
  private benchPausedCount = 0;
  private benchPausedSec = 0;
  private benchSuspendedCount = 0;
  private benchSuspendedSec = 0;
  private benchSkippedWarmupFrames = 0;
  private benchSkippedWarmupSec = 0;
  private benchUnexplainedGapSec = 0;

  private benchSlowRepEvents: SlowFrameEvent[] = [];
  private benchSlowWorstEvents: SlowFrameEvent[] = [];
  private benchSlowTotalCount = 0;
  private benchScenarioSegments: ScenarioAccum[] = [];

  private benchDetailedAtStart = false;
  private benchDetailedAtCompletion = false;

  private benchBottleneckCounts: Record<BottleneckClassification, number> = {
    CONFIRMED_GPU: 0,
    LIKELY_GPU: 0,
    CPU: 0,
    MIXED: 0,
    UNKNOWN: 0,
  };
  private benchCompletedReport: BenchmarkSessionReport | null = null;

  public latest: FracturedPerfSnapshot = {
    detailedProfiling: false,
    detailedLocked: false,
    qualityPref: 'AUTO',
    resolvedQuality: 'MEDIUM',
    targetFpsPref: 'AUTO',
    maxFpsPref: 'UNLIMITED',
    dprMode: 'ADAPTIVE',
    diagnosticPreset: 'NORMAL',
    bottleneck: 'UNKNOWN',
    bottleneckConfidence: 'LOW',
    bottleneckReason: 'Insufficient frame data',
    dpr: 1,
    avgFps: 60,
    renderedFps: 60,
    browserCallbacksPerSec: 60,
    simulationUpdatesPerSec: 60,
    renderPassesPerFrame: 1,
    onePercentLowFps: 60,
    p99Fps: 60,
    emaMs: 16.7,
    medianMs: 16.7,
    p95Ms: 16.7,
    p99Ms: 16.7,
    gpuAvailable: false,
    gpuMs: null,
    gpuValidSamples: 0,
    gpuMissingSamples: 0,
    gpuDisjointCount: 0,
    physicsAvailable: false,
    physicsMs: null,
    physicsUpdatesPerSec: null,
    totalAdvanceMs: null,
    cpuSimMs: null,
    lightCpuMs: null,
    frameCallbackMs: null,
    unmeasuredAdvanceMs: null,
    renderSubmitMs: null,
    enemyAiMs: null,
    projectileMs: null,
    charAnimMs: null,
    envAnimMs: null,
    reactCommitsPerSec: null,
    reactCommitMs: null,
    drawCalls: 0,
    triangles: 0,
    activeMeshes: null,
    geometries: 0,
    textures: 0,
    programs: 0,
    activeProjectiles: null,
    particleCount: null,
    enemyCount: null,
    memoryUsedMB: null,
    loadingDurationMs: null,
    shaderPrepDurationMs: null,
    firstPlayableFrameLatencyMs: null,
    longTaskSupported: false,
    loafSupported: false,
    recentLongTasksCount: 0,
    skippedCapTicksTotal: 0,
    previewEnvDetected: this.previewEnvDetected,
    hardwareHint: '',
    hardwareDiagnostics: null,
    samples: 0,
    timestampIso: '',
  };

  constructor() {
    if (IS_DEV_BUILD) {
      this.initLongTaskObserver();
    }
    if (IS_DEV_BUILD && typeof window !== 'undefined') {
      const w = window as unknown as Record<string, unknown>;
      w.__FRACTURED_PERF__ = this.latest;
      w.__FRACTURED_PERF_EXPORT__ = () => this.exportBenchmarkReport();
      w.__FRACTURED_PERF_CONTROL__ = {
        enableDetailed: (v: boolean) => this.setDetailedEnabled(Boolean(v)),
        reset: () => this.resetSamples(),
        exportJson: () => this.exportBenchmarkReport(),
        startBenchmark: (sec: 30 | 60 = 30, meta?: Partial<BenchmarkSessionMeta>) =>
          this.startBenchmark(sec, meta),
        stopBenchmark: () => this.stopBenchmark(),
        resetBenchmark: () => this.resetBenchmark(),
        getBenchmarkReport: () => this.buildBenchmarkReport(),
        getHardwareDiagnostics: () => this.collectHardwareDiagnostics(),
      };
    }
  }

  private pushLongTaskEntry(
    kind: 'loaf' | 'longtask',
    startMs: number,
    durationMs: number,
    blockingMs = 0,
    styleLayoutMs = 0,
    scripts: string[] = [],
  ): void {
    const endMs = startMs + Math.max(0, durationMs);
    const key = `${kind}:${Math.round(startMs * 10)}:${Math.round(endMs * 10)}`;
    if (this.seenLongTaskKeys.has(key)) return;
    this.seenLongTaskKeys.add(key);

    if (this.longTasks.length >= RECENT_LONGTASK_CAP) {
      const dropped = this.longTasks.shift();
      if (dropped) this.seenLongTaskKeys.delete(dropped.key);
    }
    this.longTasks.push({
      key,
      kind,
      startMs,
      endMs,
      durationMs: Math.max(0, durationMs),
      blockingMs: Math.max(0, blockingMs),
      styleLayoutMs: Math.max(0, styleLayoutMs),
      scripts,
    });

    // Retroactively update any already-recorded slow frame overlapping this delayed observer entry!
    this.reattributeSlowFramesForRange(startMs, endMs);
  }

  private reattributeSlowFramesForRange(rangeStartMs: number, rangeEndMs: number): void {
    const updateList = (arr: SlowFrameEvent[]) => {
      for (let i = 0; i < arr.length; i++) {
        const ev = arr[i];
        if (ev.frameEndMs <= rangeStartMs || ev.frameStartMs >= rangeEndMs) continue;
        const {overlapMs, scripts} = this.getOverlappingLongTaskStats(
          ev.frameStartMs,
          ev.frameEndMs,
        );
        if (overlapMs > ev.longTaskOverlapMs || scripts.length > ev.longTaskScripts.length) {
          ev.longTaskOverlapMs = overlapMs;
          ev.longTaskScripts = scripts;
          if (
            ev.suspectedCause === 'UNINSTRUMENTED_DRIVER_VSYNC_OR_COMPOSITOR_WAIT' ||
            ev.suspectedCause === 'UNKNOWN'
          ) {
            if (overlapMs >= ev.frameMs * 0.55) {
              ev.suspectedCause =
                scripts.length > 0
                  ? `BROWSER_LONG_TASK(${scripts[0]})`
                  : 'BROWSER_MAIN_THREAD_LONG_TASK';
              ev.confidence = 'HIGH';
            }
          }
        }
      }
    };
    updateList(this.benchSlowRepEvents);
    updateList(this.benchSlowWorstEvents);
  }

  private initLongTaskObserver(): void {
    if (typeof PerformanceObserver === 'undefined') return;
    const supported = (
      PerformanceObserver as unknown as {supportedEntryTypes?: string[]}
    ).supportedEntryTypes;

    if (!supported || supported.includes('long-animation-frame')) {
      try {
        const loafObs = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          for (let i = 0; i < entries.length; i++) {
            const e = entries[i] as PerformanceEntry & {
              blockingDuration?: number;
              renderStart?: number;
              styleAndLayoutStart?: number;
              scripts?: Array<{
                sourceURL?: string;
                sourceFunctionName?: string;
                invoker?: string;
                invokerType?: string;
                duration?: number;
              }>;
            };
            const dur = e.duration || 0;
            if (dur < 50) continue;
            const start = e.startTime || nowMs();
            const scriptsOut: string[] = [];
            if (Array.isArray(e.scripts)) {
              const sortedScripts = [...e.scripts].sort(
                (a, b) => (b.duration || 0) - (a.duration || 0),
              );
              for (let si = 0; si < sortedScripts.length && si < 3; si++) {
                const sc = sortedScripts[si];
                const fnName = sc.sourceFunctionName || sc.invoker || sc.invokerType || 'script';
                const fileHint = sc.sourceURL
                  ? sc.sourceURL.split('/').pop()?.split('?')[0] ?? ''
                  : '';
                const label = fileHint ? `${fnName}@${fileHint}` : fnName;
                scriptsOut.push(`${label}(${Math.round(sc.duration || 0)}ms)`);
              }
            }
            const styleLayoutMs =
              typeof e.styleAndLayoutStart === 'number' && e.styleAndLayoutStart > 0
                ? Math.max(0, start + dur - e.styleAndLayoutStart)
                : 0;
            this.pushLongTaskEntry(
              'loaf',
              start,
              dur,
              e.blockingDuration || 0,
              styleLayoutMs,
              scriptsOut,
            );
          }
        });
        loafObs.observe({type: 'long-animation-frame', buffered: false} as PerformanceObserverInit);
        this.loafSupported = true;
      } catch {
        this.loafSupported = false;
      }
    }

    if (!supported || supported.includes('longtask')) {
      try {
        const obs = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          for (let i = 0; i < entries.length; i++) {
            const e = entries[i];
            const dur = e.duration || 0;
            const start = e.startTime || nowMs();
            this.pushLongTaskEntry('longtask', start, dur);
          }
        });
        obs.observe({entryTypes: ['longtask']});
        this.longTaskSupported = true;
      } catch {
        this.longTaskSupported = false;
      }
    }
  }

  /** Test helper for feeding synthetic longtask/LoAF entries with exact timestamps. */
  recordLongTaskForTest(
    startMs: number,
    durationMs: number,
    kind: 'loaf' | 'longtask' = 'longtask',
    scripts: string[] = [],
  ): void {
    if (!IS_DEV_BUILD) return;
    this.pushLongTaskEntry(kind, startMs, durationMs, Math.max(0, durationMs - 50), 0, scripts);
  }

  markMeasureStart(label: string): void {
    if (!this.detailedEnabled || typeof performance === 'undefined') return;
    try {
      performance.mark(`${label}:start`);
    } catch {}
  }

  markMeasureEnd(label: string): void {
    if (!this.detailedEnabled || typeof performance === 'undefined') return;
    try {
      performance.measure(label, `${label}:start`);
      performance.clearMarks(`${label}:start`);
      performance.clearMeasures(label);
    } catch {}
  }

  isDevelopmentBuild(): boolean {
    return IS_DEV_BUILD;
  }

  hasTelemetryConsumer(): boolean {
    return IS_DEV_BUILD || this.benchState === 'RECORDING';
  }

  isDetailedEnabled(): boolean {
    return IS_DEV_BUILD && this.detailedEnabled;
  }

  isDetailedLocked(): boolean {
    return this.benchState === 'RECORDING';
  }

  isBenchmarkActive(): boolean {
    return IS_DEV_BUILD && this.benchState === 'RECORDING';
  }

  setDetailedEnabled(enabled: boolean): boolean {
    if (!IS_DEV_BUILD) {
      this.detailedEnabled = false;
      return false;
    }
    if (this.benchState === 'RECORDING') {
      return false;
    }
    if (this.detailedEnabled === enabled) return true;
    this.detailedEnabled = enabled;
    if (!this.detailedEnabled) {
      this.cleanupGpuQueryState();
      this.resetCurrentFrameAccumulators();
    } else {
      this.reactCommits = 0;
      this.reactCommitDurAcc = 0;
      this.reactWindowStart = nowMs();
    }
    this.latest.detailedProfiling = enabled;
    return true;
  }

  getDiagnosticOverrides(): DiagnosticRenderOverrides {
    if (!IS_DEV_BUILD) return DEFAULT_DIAGNOSTIC_OVERRIDES;
    return this.diagOverrides;
  }

  setDiagnosticOverrides(next: Partial<DiagnosticRenderOverrides>): void {
    if (!IS_DEV_BUILD) return;
    this.diagOverrides = {...this.diagOverrides, ...next};
  }

  resetDiagnosticOverrides(): void {
    this.diagOverrides = {...DEFAULT_DIAGNOSTIC_OVERRIDES};
  }

  resetCurrentFrameAccumulators(): void {
    this.curFrameRenderPasses = 0;
    this.curFrameDrawCalls = 0;
    this.curFrameTriangles = 0;
    this.curFrameRenderSubmitMs = 0;
    this.curFrameTotalAdvanceMs = 0;
    this.curFrameCallbackNonRenderMs = 0;
    this.curFrameUnmeasuredAdvanceMs = 0;
    this.curCpuSimMs = 0;
    this.curSimUpdates = 0;
    this.curSimSubsteps = 0;
    this.curEnemyAiMs = 0;
    this.curProjectileMs = 0;
    this.curCharAnimMs = 0;
    this.curEnvAnimMs = 0;
    this.curLightSimCpuMs = 0;
    this.curFrameReactCommits = 0;
    this.curFrameReactCommitMs = 0;
    this.curFrameDprChanged = false;
  }

  resetSamples(): void {
    this.writeIdx = 0;
    this.filled = 0;
    this.winStartMs = nowMs();
    this.winBrowserCallbacks = 0;
    this.winSimUpdates = 0;
    this.winRenderedFrames = 0;
    this.winRenderPasses = 0;
    this.browserCallbacksPerSec = 0;
    this.simUpdatesPerSec = 0;
    this.renderedFps = 0;
    this.avgRenderPassesPerFrame = 1;
    this.totalSkippedCapTicks = 0;
    this.emaGpuMs = null;
    this.lastResolvedGpuMs = null;
    this.gpuValidSamples = 0;
    this.gpuMissingSamples = 0;
    this.gpuDisjointCount = 0;
    this.emaLightCpuMs = 0;
    this.emaFrameCbMs = 0;
    this.emaTotalAdvanceMs = 0;
    this.emaUnmeasuredAdvanceMs = 0;
    this.emaRenderCpuMs = 0;
    this.emaCpuSimMs = 0;
    this.emaEnemyAiMs = 0;
    this.emaProjectileMs = 0;
    this.emaCharAnimMs = 0;
    this.emaEnvAnimMs = 0;
    this.reactCommits = 0;
    this.reactCommitsPerSec = 0;
    this.reactCommitDurAcc = 0;
    this.emaReactCommitMs = 0;
    this.resetCurrentFrameAccumulators();
  }

  setHardwareHint(hint: string) {
    this.hardwareHint = hint;
  }

  collectHardwareDiagnostics(
    glOverride?: THREE.WebGLRenderer | null,
    dprOverride?: number,
    maxFpsOverride?: MaxFpsCap,
    targetFpsOverride?: TargetFpsPreference,
  ): HardwareDiagnosticsSummary {
    const gl = glOverride ?? this.lastActiveRenderer;
    const ua =
      typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
    const platform =
      typeof navigator !== 'undefined' ? navigator.platform || 'unknown' : 'unknown';
    const cores =
      typeof navigator !== 'undefined'
        ? navigator.hardwareConcurrency || null
        : null;
    const memGb =
      typeof navigator !== 'undefined'
        ? (navigator as unknown as {deviceMemory?: number}).deviceMemory ?? null
        : null;

    let webglVersion: HardwareDiagnosticsSummary['webglVersion'] = 'Unavailable';
    let hwStatus: HardwareDiagnosticsSummary['hardwareAccelerationStatus'] =
      'UNAVAILABLE_OR_PRIVACY_RESTRICTED';
    let webglRenderer = 'Unavailable (privacy/restricted)';
    let webglVendor = 'Unavailable (privacy/restricted)';
    let ctxAttrs: Record<string, unknown> | null = null;
    let cssW: number | null = null;
    let cssH: number | null = null;
    let dbW: number | null = null;
    let dbH: number | null = null;
    let maxTex: number | null = null;
    let maxTexSize: number | null = null;
    let maxVertUni: number | null = null;
    let maxSamples: number | null = null;
    let precision: string | null = null;
    let hasDisjointTimer = false;
    let hasParallelCompile = false;

    if (gl) {
      let cached = this.staticHwCacheByRenderer.get(gl);
      const ctx = gl.getContext();
      if (!cached || ctx?.isContextLost?.()) {
        webglVersion =
          typeof WebGL2RenderingContext !== 'undefined' &&
          ctx instanceof WebGL2RenderingContext
            ? 'WebGL2'
            : 'WebGL1';
        if (ctx.isContextLost()) {
          hwStatus = 'CONTEXT_LOST';
        } else {
          hwStatus = 'ACTIVE';
          try {
            const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
            if (dbg) {
              const r = ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
              const v = ctx.getParameter(dbg.UNMASKED_VENDOR_WEBGL);
              if (r) webglRenderer = String(r);
              if (v) webglVendor = String(v);
            } else {
              webglRenderer = String(ctx.getParameter(ctx.RENDERER) || 'Masked');
              webglVendor = String(ctx.getParameter(ctx.VENDOR) || 'Masked');
            }
            ctxAttrs = (ctx.getContextAttributes() ?? null) as Record<
              string,
              unknown
            > | null;
            hasDisjointTimer = Boolean(
              ctx.getExtension('EXT_disjoint_timer_query_webgl2'),
            );
            hasParallelCompile = Boolean(
              ctx.getExtension('KHR_parallel_shader_compile'),
            );
          } catch {}
        }
        maxTex = gl.capabilities.maxTextures ?? null;
        maxTexSize = gl.capabilities.maxTextureSize ?? null;
        maxVertUni = gl.capabilities.maxVertexUniforms ?? null;
        maxSamples = gl.capabilities.maxSamples ?? null;
        precision = gl.capabilities.precision ?? null;
        cached = {
          webglVersion,
          hwStatus,
          webglRenderer,
          webglVendor,
          ctxAttrs,
          hasDisjointTimer,
          hasParallelCompile,
          maxTextures: maxTex,
          maxTextureSize: maxTexSize,
          maxVertexUniforms: maxVertUni,
          maxSamples,
          precision,
        };
        if (hwStatus === 'ACTIVE') {
          this.staticHwCacheByRenderer.set(gl, cached);
        }
      } else {
        webglVersion = cached.webglVersion;
        hwStatus = cached.hwStatus;
        webglRenderer = cached.webglRenderer;
        webglVendor = cached.webglVendor;
        ctxAttrs = cached.ctxAttrs;
        hasDisjointTimer = cached.hasDisjointTimer;
        hasParallelCompile = cached.hasParallelCompile;
        maxTex = cached.maxTextures;
        maxTexSize = cached.maxTextureSize;
        maxVertUni = cached.maxVertexUniforms;
        maxSamples = cached.maxSamples;
        precision = cached.precision;
      }

      const dom = gl.domElement;
      if (dom) {
        cssW = dom.clientWidth || null;
        cssH = dom.clientHeight || null;
        dbW = dom.width || null;
        dbH = dom.height || null;
      }
    }

    const summary: HardwareDiagnosticsSummary = {
      browserUserAgent: ua,
      platform,
      hardwareConcurrency: cores,
      deviceMemoryGB: memGb,
      webglVersion,
      hardwareAccelerationStatus: hwStatus,
      webglRenderer,
      webglVendor,
      contextAttributes: ctxAttrs,
      canvasCssWidth: cssW,
      canvasCssHeight: cssH,
      drawingBufferWidth: dbW,
      drawingBufferHeight: dbH,
      windowDevicePixelRatio:
        typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      activeResolutionScale: Number(
        (dprOverride ?? this.latest.dpr).toFixed(2),
      ),
      rendererCapabilities: {
        maxTextures: maxTex,
        maxTextureSize: maxTexSize,
        maxVertexUniforms: maxVertUni,
        maxSamples,
        precision,
      },
      actualRenderedFps: this.renderedFps || this.latest.avgFps,
      requestedRenderCap: maxFpsOverride ?? this.latest.maxFpsPref,
      targetFpsPref: targetFpsOverride ?? this.latest.targetFpsPref,
      supportedExtensions: {
        disjointTimerQueryWebgl2: hasDisjointTimer,
        parallelShaderCompile: hasParallelCompile,
        performanceMemory: readJsHeapUsedMB() !== null,
        longTaskObserver: this.longTaskSupported || this.loafSupported,
      },
    };
    this.cachedHwDiagnostics = summary;
    return summary;
  }

  // --------------------------------------------------------------------------
  // Explicit Frame Pipeline Ownership (APEX-038 / APEX-039)
  // --------------------------------------------------------------------------
  recordBrowserAnimationCallback(capGatedSkipped = false): void {
    this.winBrowserCallbacks += 1;
    if (capGatedSkipped) {
      this.totalSkippedCapTicks += 1;
    }
    if (this.benchState === 'RECORDING') {
      this.benchBrowserCbTotal += 1;
      if (capGatedSkipped) {
        this.benchSkippedCapTicks += 1;
      }
    }
    this.flushCadenceWindowIfReady();
  }

  recordSimulationStep(substeps = 1): void {
    this.curSimUpdates += 1;
    this.curSimSubsteps += Math.max(1, substeps);
    this.winSimUpdates += 1;
    if (this.benchState === 'RECORDING') {
      this.benchSimUpdatesTotal += 1;
      this.benchSimSubstepsTotal += Math.max(1, substeps);
    }
  }

  private flushCadenceWindowIfReady(): void {
    const t = nowMs();
    const elapsed = t - this.winStartMs;
    if (elapsed >= 1000) {
      const invSec = 1000 / Math.max(1, elapsed);
      this.browserCallbacksPerSec = Math.round(this.winBrowserCallbacks * invSec);
      this.simUpdatesPerSec = Math.round(this.winSimUpdates * invSec);
      this.renderedFps = Math.round(this.winRenderedFrames * invSec);
      this.avgRenderPassesPerFrame =
        this.winRenderedFrames > 0
          ? Number((this.winRenderPasses / this.winRenderedFrames).toFixed(2))
          : 0;
      this.winBrowserCallbacks = 0;
      this.winSimUpdates = 0;
      this.winRenderedFrames = 0;
      this.winRenderPasses = 0;
      this.winStartMs = t;
    }
  }

  /** Called strictly ONCE right before calling R3F `advance(now)`. */
  beginFrameExecution(): void {
    this.resetCurrentFrameAccumulators();
  }

  /** Called if `advance()` throws so the failed attempt is never counted as a rendered frame. */
  abortFailedFrameExecution(): void {
    this.resetCurrentFrameAccumulators();
    if (this.gpuActiveQuery && this.boundCtx && this.gpuTimerExt) {
      if (!this.boundCtx.isContextLost()) {
        try {
          this.boundCtx.endQuery(this.gpuTimerExt.TIME_ELAPSED_EXT);
          this.boundCtx.deleteQuery(this.gpuActiveQuery);
        } catch {}
      }
      this.gpuActiveQuery = null;
    }
  }

  /**
   * Called strictly ONCE immediately after R3F `advance(now)` completes.
   * Binds `totalAdvanceMs`, `renderSubmitMs`, `renderPasses`, `frameCallbackMs`,
   * `drawCalls`, `triangles`, and subsystem timers cleanly to this exact completed frame!
   */
  endFrameExecution(
    totalAdvanceMs: number,
    gl?: THREE.WebGLRenderer | null,
  ): void {
    this.winRenderedFrames += 1;
    this.winRenderPasses += this.curFrameRenderPasses;
    if (this.benchState === 'RECORDING') {
      this.benchRenderedFramesTotal += 1;
      this.benchRenderPassesTotal += this.curFrameRenderPasses;
    }

    if (gl) {
      this.lastProgramsCount = gl.info.programs?.length ?? 0;
      this.lastTexturesCount = gl.info.memory.textures;
      this.lastGeometriesCount = gl.info.memory.geometries;
      if (this.benchState === 'RECORDING') {
        if (this.benchGeoStart === 0) this.benchGeoStart = this.lastGeometriesCount;
        if (this.benchTexStart === 0) this.benchTexStart = this.lastTexturesCount;
        if (this.benchProgStart === 0) this.benchProgStart = this.lastProgramsCount;
        if (this.lastGeometriesCount > this.benchGeoPeak) this.benchGeoPeak = this.lastGeometriesCount;
        if (this.lastTexturesCount > this.benchTexPeak) this.benchTexPeak = this.lastTexturesCount;
        if (this.lastProgramsCount > this.benchProgPeak) this.benchProgPeak = this.lastProgramsCount;
      }
    }

    if (this.gpuActiveQuery && this.boundCtx && this.gpuTimerExt) {
      if (!this.boundCtx.isContextLost()) {
        try {
          this.boundCtx.endQuery(this.gpuTimerExt.TIME_ELAPSED_EXT);
          if (this.gpuQueryRing.length < GPU_QUERY_RING_CAP) {
            this.gpuQueryRing.push(this.gpuActiveQuery);
          } else {
            this.boundCtx.deleteQuery(this.gpuActiveQuery);
          }
        } catch {}
      }
      this.gpuActiveQuery = null;
    }

    const safeTotal = Math.max(0, totalAdvanceMs);
    const submitMs = Math.max(0, this.curFrameRenderSubmitMs);
    const callbackNonRenderMs = Math.max(0, safeTotal - submitMs);
    const measuredCpuSimMs = this.detailedEnabled
      ? Math.max(this.curCpuSimMs, this.curLightSimCpuMs)
      : this.curLightSimCpuMs;
    const measuredSubsystems =
      measuredCpuSimMs +
      (this.detailedEnabled ? this.curCharAnimMs + this.curEnvAnimMs : 0);
    const unmeasuredMs = Math.max(0, callbackNonRenderMs - measuredSubsystems);

    this.curFrameTotalAdvanceMs = safeTotal;
    this.curFrameCallbackNonRenderMs = callbackNonRenderMs;
    this.curFrameUnmeasuredAdvanceMs = unmeasuredMs;

    this.lastCompletedDrawCalls = this.curFrameDrawCalls;
    this.lastCompletedTriangles = this.curFrameTriangles;
    this.lastCompletedRenderPasses = this.curFrameRenderPasses;
    this.lastCompletedRenderSubmitMs = submitMs;
    this.lastCompletedTotalAdvanceMs = safeTotal;
    this.lastCompletedCallbackMs = callbackNonRenderMs;
    this.lastCompletedUnmeasuredMs = unmeasuredMs;
    this.lastCompletedCpuSimMs = Math.max(this.curCpuSimMs, this.curLightSimCpuMs);
    this.lastCompletedEnemyAiMs = this.curEnemyAiMs;
    this.lastCompletedProjectileMs = this.curProjectileMs;
    this.lastCompletedCharAnimMs = this.curCharAnimMs;
    this.lastCompletedEnvAnimMs = this.curEnvAnimMs;

    this.flushCadenceWindowIfReady();
  }

  // --------------------------------------------------------------------------
  // Loading & Shader Preparation Tracking (APEX-040)
  // --------------------------------------------------------------------------
  markLoadingStart(): void {
    this.loadingStartMs = nowMs();
    this.loadingEndMs = null;
    this.lastShaderPrepMs = null;
    this.awaitingFirstPlayable = true;
    this.setNonFramePhase('LOADING');
  }

  markShaderPrepStart(): void {
    this.setNonFramePhase('SHADER_PREP');
  }

  recordShaderPrepResult(
    durationMs: number,
    method: LoadingBenchmarkRecord['shaderMethod'],
  ): void {
    this.lastShaderPrepMs = Number(Math.max(0, durationMs).toFixed(2));
    this.lastShaderMethod = method;
    this.markExpensiveOp(`PREWARM_SHADERS:${method}`, this.lastShaderPrepMs);
  }

  markLoadingComplete(): void {
    if (this.loadingStartMs !== null && this.loadingEndMs === null) {
      this.loadingEndMs = nowMs();
      this.lastLoadingDurationMs = Number(
        Math.max(0, this.loadingEndMs - this.loadingStartMs).toFixed(2),
      );
      this.markExpensiveOp('ARENA_LOAD_PREP', this.lastLoadingDurationMs);
    }
    if (
      this.benchOpenNonFramePhase &&
      (this.benchOpenNonFramePhase.kind === 'LOADING' ||
        this.benchOpenNonFramePhase.kind === 'SHADER_PREP')
    ) {
      this.closeNonFramePhase(nowMs());
    }
  }

  markFirstPlayableFrame(): void {
    if (!this.awaitingFirstPlayable || this.loadingStartMs === null) return;
    this.awaitingFirstPlayable = false;
    const t = nowMs();
    if (this.loadingEndMs === null) {
      this.loadingEndMs = t;
      this.lastLoadingDurationMs = Number(
        Math.max(0, t - this.loadingStartMs).toFixed(2),
      );
    }
    this.lastFirstPlayableLatencyMs = Number(
      Math.max(0, t - this.loadingStartMs).toFixed(2),
    );
    const rec: LoadingBenchmarkRecord = {
      scenario: this.benchMeta.scenario,
      mode: this.benchMeta.activeGameMode,
      totalLoadingMs: this.lastLoadingDurationMs ?? 0,
      texturePrepMs: Number(this.lastTexturePrepMs.toFixed(2)),
      shaderPrepMs: this.lastShaderPrepMs ?? 0,
      shaderMethod: this.lastShaderMethod,
      firstPlayableFrameLatencyMs: this.lastFirstPlayableLatencyMs,
      timestampIso: new Date().toISOString(),
    };
    this.lastTexturePrepMs = 0;
    if (this.loadingHistory.length >= LOADING_HISTORY_CAP) {
      this.loadingHistory.shift();
    }
    this.loadingHistory.push(rec);
    this.markExpensiveOp(
      'FIRST_PLAYABLE_FRAME',
      this.lastFirstPlayableLatencyMs,
    );
  }

  markDprChanged(prevDpr: number, nextDpr: number): void {
    if (Math.abs(nextDpr - prevDpr) < 0.005) return;
    this.curFrameDprChanged = true;
    this.markExpensiveOp(
      'DPR_RESIZE',
      0,
      `${prevDpr.toFixed(2)}->${nextDpr.toFixed(2)}`,
    );
    if (this.benchState === 'RECORDING') {
      this.benchDprResizeCount += 1;
    }
  }

  recordRenderError(
    phase: 'INITIALIZATION' | 'SIMULATION' | 'RENDERING',
    err: unknown,
    context: {
      map: string;
      gameMode: string;
      cinematic: string;
      missionStage: string;
    },
  ): {message: string; signature: string; occurrences: number} {
    const msg =
      err instanceof Error
        ? err.message || err.name
        : typeof err === 'string'
          ? err
          : 'Unknown rendering failure';
    const signature = `${phase}|${context.gameMode}|${context.map}|${msg}`;
    const prevCount = this.renderErrorCounts.get(signature) ?? 0;
    const occurrences = prevCount + 1;
    this.renderErrorCounts.set(signature, occurrences);

    const t = nowMs();
    const lastLog = this.renderErrorLastLogMs.get(signature) ?? -1e9;
    if (t - lastLog >= 5000) {
      this.renderErrorLastLogMs.set(signature, t);
      console.error(
        `[FRACTURED ${phase} ERROR #${occurrences}] map=${context.map} mode=${context.gameMode} stage=${context.missionStage} cinematic=${context.cinematic}: ${msg}`,
        err,
      );
    }
    this.markExpensiveOp(`ERR:${phase}`, 0, msg.slice(0, 48));
    return {message: msg, signature, occurrences};
  }

  markExpensiveOp(tag: string, durationMs = 0, detail?: string): void {
    if (tag === 'ENV_TEXTURE_GEN') {
      this.lastTexturePrepMs += Math.max(0, durationMs);
    }
    if (!IS_DEV_BUILD && !tag.startsWith('ERR:')) return;
    const t = nowMs();
    if (this.recentOps.length >= RECENT_OP_CAP) {
      this.recentOps.shift();
    }
    this.recentOps.push({
      tag,
      durationMs: Number(Math.max(0, durationMs).toFixed(2)),
      atMs: t,
      detail,
    });
  }

  recordLightCpuSample(simMs: number): void {
    if (!Number.isFinite(simMs) || simMs < 0) return;
    this.curLightSimCpuMs = simMs;
  }

  recordFrameCallbackAdd(ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) return;
    this.curFrameCallbackNonRenderMs += ms;
  }

  recordReactCommit(actualDurationMs: number) {
    if (this.benchState === 'RECORDING') {
      this.benchReactCommitsTotal += 1;
      this.benchReactCommitDurSum += actualDurationMs;
      this.curFrameReactCommits += 1;
      this.curFrameReactCommitMs += actualDurationMs;
    }
    if (!this.detailedEnabled && this.benchState !== 'RECORDING') return;
    this.reactCommits += 1;
    this.reactCommitDurAcc += actualDurationMs;
    const now = nowMs();
    const elapsed = now - this.reactWindowStart;
    if (elapsed >= 1000) {
      this.reactCommitsPerSec = Math.round(
        (this.reactCommits * 1000) / Math.max(1, elapsed),
      );
      this.emaReactCommitMs = Number(
        (this.reactCommitDurAcc / Math.max(1, this.reactCommits)).toFixed(2),
      );
      this.reactCommits = 0;
      this.reactCommitDurAcc = 0;
      this.reactWindowStart = now;
    }
  }

  addCpuSimMs(ms: number) {
    if (!this.detailedEnabled) return;
    this.curCpuSimMs += ms;
  }
  addEnemyAiMs(ms: number) {
    if (!this.detailedEnabled) return;
    this.curEnemyAiMs += ms;
  }
  addProjectileMs(ms: number) {
    if (!this.detailedEnabled) return;
    this.curProjectileMs += ms;
  }
  addCharAnimMs(ms: number) {
    if (!this.detailedEnabled) return;
    this.curCharAnimMs += ms;
  }
  addEnvAnimMs(ms: number) {
    if (!this.detailedEnabled) return;
    this.curEnvAnimMs += ms;
  }

  setEntityCounts(
    projectiles: number | null,
    particles: number | null,
    enemies: number | null,
  ) {
    this.activeProjectiles = projectiles;
    this.particleCount = particles;
    this.enemyCount = enemies;
  }

  onWebGLContextLost(): void {
    this.cleanupGpuQueryState();
    this.gpuTimerExt = undefined;
    this.boundCtx = null;
    this.emaGpuMs = null;
    this.lastResolvedGpuMs = null;
    this.markExpensiveOp('WEBGL_CONTEXT_LOST', 0);
  }

  private cleanupGpuQueryState(): void {
    if (this.boundCtx && !this.boundCtx.isContextLost()) {
      if (this.gpuActiveQuery && this.gpuTimerExt) {
        try {
          this.boundCtx.endQuery(this.gpuTimerExt.TIME_ELAPSED_EXT);
          this.boundCtx.deleteQuery(this.gpuActiveQuery);
        } catch {}
      }
      for (let i = 0; i < this.gpuQueryRing.length; i++) {
        try {
          this.boundCtx.deleteQuery(this.gpuQueryRing[i]);
        } catch {}
      }
    }
    this.gpuActiveQuery = null;
    this.gpuQueryRing.length = 0;
  }

  private resolveAndBeginRenderGpuQuery(ctx: WebGL2RenderingContext): void {
    if (!this.detailedEnabled || ctx.isContextLost()) return;
    if (this.boundCtx !== ctx) {
      this.cleanupGpuQueryState();
      this.boundCtx = ctx;
      this.gpuTimerExt = ctx.getExtension('EXT_disjoint_timer_query_webgl2');
      this.emaGpuMs = null;
      this.lastResolvedGpuMs = null;
    }
    if (!this.gpuTimerExt) return;
    // Already recording a query for this frame (multi-pass gl.render inside single advance())
    if (this.gpuActiveQuery) return;

    // Poll any ready asynchronous queries without blocking or calling gl.finish()
    if (this.gpuQueryRing.length > 0) {
      const disjoint = Boolean(ctx.getParameter(this.gpuTimerExt.GPU_DISJOINT_EXT));
      if (disjoint) {
        this.gpuDisjointCount += this.gpuQueryRing.length;
        if (this.benchState === 'RECORDING') {
          this.benchGpuDisjoint += this.gpuQueryRing.length;
        }
        for (let i = 0; i < this.gpuQueryRing.length; i++) {
          ctx.deleteQuery(this.gpuQueryRing[i]);
        }
        this.gpuQueryRing.length = 0;
      } else {
        while (this.gpuQueryRing.length > 0) {
          const head = this.gpuQueryRing[0];
          const available = ctx.getQueryParameter(head, ctx.QUERY_RESULT_AVAILABLE);
          if (!available) break;
          this.gpuQueryRing.shift();
          const ns = Number(ctx.getQueryParameter(head, ctx.QUERY_RESULT) || 0);
          ctx.deleteQuery(head);
          const ms = ns / 1e6;
          if (Number.isFinite(ms) && ms > 0 && ms < 250) {
            this.gpuValidSamples += 1;
            this.lastResolvedGpuMs = ms;
            this.emaGpuMs =
              this.emaGpuMs === null ? ms : this.emaGpuMs * 0.88 + ms * 0.12;
            if (this.benchState === 'RECORDING') {
              this.benchGpuSamples += 1;
              this.benchGpuSum += ms;
              if (ms > this.benchGpuPeak) this.benchGpuPeak = ms;
            }
          } else {
            this.gpuMissingSamples += 1;
            if (this.benchState === 'RECORDING') this.benchGpuMissing += 1;
          }
        }
      }
    }

    if (this.gpuQueryRing.length < GPU_QUERY_RING_CAP) {
      const q = ctx.createQuery();
      if (q) {
        ctx.beginQuery(this.gpuTimerExt.TIME_ELAPSED_EXT, q);
        this.gpuActiveQuery = q;
      }
    } else {
      this.gpuMissingSamples += 1;
      if (this.benchState === 'RECORDING') this.benchGpuMissing += 1;
    }
  }

  /** Test hook for validating GPU query sample accounting counters without requiring hardware WebGL2. */
  recordGpuSampleTest(validMs: number | null, disjoint = false): void {
    if (disjoint) {
      this.gpuDisjointCount += 1;
      if (this.benchState === 'RECORDING') this.benchGpuDisjoint += 1;
      return;
    }
    if (validMs === null || !Number.isFinite(validMs) || validMs <= 0) {
      this.gpuMissingSamples += 1;
      if (this.benchState === 'RECORDING') this.benchGpuMissing += 1;
      return;
    }
    this.gpuValidSamples += 1;
    this.lastResolvedGpuMs = validMs;
    this.emaGpuMs =
      this.emaGpuMs === null ? validMs : this.emaGpuMs * 0.88 + validMs * 0.12;
    if (this.benchState === 'RECORDING') {
      this.benchGpuSamples += 1;
      this.benchGpuSum += validMs;
      if (validMs > this.benchGpuPeak) this.benchGpuPeak = validMs;
    }
  }

  attachRenderer(gl: THREE.WebGLRenderer): void {
    this.lastActiveRenderer = gl;
    if (this.hookedRenderers.has(gl)) return;
    this.hookedRenderers.add(gl);
    const origRender = gl.render.bind(gl);
    gl.render = ((scene: THREE.Scene, camera: THREE.Camera) => {
      if (this.detailedEnabled) {
        const ctx = gl.getContext();
        if (ctx instanceof WebGL2RenderingContext) {
          this.resolveAndBeginRenderGpuQuery(ctx);
        }
      }
      const t0 = nowMs();
      const res = origRender(scene, camera);
      const t1 = nowMs();
      this.curFrameRenderPasses += 1;
      this.curFrameRenderSubmitMs += Math.max(0, t1 - t0);
      this.curFrameDrawCalls += gl.info.render.calls;
      this.curFrameTriangles += gl.info.render.triangles;
      return res;
    }) as typeof gl.render;
  }

  classifyBottleneckDetailed(
    emaMs: number,
    budgetMs: number,
    cpuFrameHintMs?: number,
    dprIneffective = false,
    dprConfirmedEffective = false,
  ): {
    classification: BottleneckClassification;
    confidence: BottleneckConfidence;
    reason: string;
  } {
    const detailedCpuMs =
      this.detailedEnabled && this.emaTotalAdvanceMs > 0
        ? this.emaTotalAdvanceMs
        : 0;
    const cpuMs =
      cpuFrameHintMs !== undefined
        ? cpuFrameHintMs
        : Math.max(detailedCpuMs, this.emaLightCpuMs);

    if (this.detailedEnabled && this.emaGpuMs !== null) {
      const cpuHigh = cpuMs >= budgetMs * 0.52;
      const gpuHigh = this.emaGpuMs >= budgetMs * 0.65;
      if (cpuHigh && gpuHigh) {
        return {
          classification: 'MIXED',
          confidence: 'HIGH',
          reason: `CPU ${cpuMs.toFixed(1)}ms + GPU ${this.emaGpuMs.toFixed(1)}ms`,
        };
      }
      if (gpuHigh && this.emaGpuMs >= cpuMs * 1.15) {
        return {
          classification: 'CONFIRMED_GPU',
          confidence: 'HIGH',
          reason: `WebGL2 timer ${this.emaGpuMs.toFixed(1)}ms vs CPU ${cpuMs.toFixed(1)}ms`,
        };
      }
      if (cpuHigh && this.emaGpuMs < budgetMs * 0.55) {
        return {
          classification: 'CPU',
          confidence: 'HIGH',
          reason: `CPU ${cpuMs.toFixed(1)}ms while GPU ${this.emaGpuMs.toFixed(1)}ms`,
        };
      }
      if (emaMs > budgetMs) {
        return {
          classification: 'MIXED',
          confidence: 'MEDIUM',
          reason: 'Combined CPU/GPU/browser pacing',
        };
      }
      return {
        classification: 'UNKNOWN',
        confidence: 'HIGH',
        reason: 'Within frame budget',
      };
    }

    if (emaMs <= budgetMs * 0.94) {
      return {
        classification: 'UNKNOWN',
        confidence: 'HIGH',
        reason: 'Within frame budget',
      };
    }

    if (dprIneffective) {
      if (cpuMs >= budgetMs * 0.55) {
        return {
          classification: 'CPU',
          confidence: 'HIGH',
          reason: `DPR probe ineffective; CPU ${cpuMs.toFixed(1)}ms`,
        };
      }
      return {
        classification: 'UNKNOWN',
        confidence: 'LOW',
        reason: 'DPR ineffective & JS CPU low (uninstrumented driver/compositor wait)',
      };
    }

    if (cpuMs > 0) {
      if (cpuMs >= budgetMs * 0.64 && cpuMs >= emaMs * 0.55) {
        return {
          classification: 'CPU',
          confidence: 'HIGH',
          reason: `Measured JS CPU ${cpuMs.toFixed(1)}ms`,
        };
      }
      if (cpuMs >= budgetMs * 0.4 && emaMs > budgetMs * 1.08) {
        return {
          classification: 'MIXED',
          confidence: 'MEDIUM',
          reason: `CPU ${cpuMs.toFixed(1)}ms + render/driver overhead`,
        };
      }
      if (dprConfirmedEffective) {
        return {
          classification: 'LIKELY_GPU',
          confidence: 'MEDIUM',
          reason: `DPR reduction improved EMA; low JS CPU (${cpuMs.toFixed(1)}ms)`,
        };
      }
      if (cpuMs < budgetMs * 0.35 && emaMs > budgetMs * 1.12) {
        return {
          classification: 'LIKELY_GPU',
          confidence: 'LOW',
          reason: `Low JS CPU (${cpuMs.toFixed(1)}ms) without GPU timer`,
        };
      }
    }

    return {
      classification: 'UNKNOWN',
      confidence: 'LOW',
      reason: 'No direct GPU timer or decisive CPU spike',
    };
  }

  classifyBottleneck(
    emaMs: number,
    budgetMs: number,
    cpuFrameHintMs?: number,
    dprIneffective = false,
  ): BottleneckClassification {
    return this.classifyBottleneckDetailed(
      emaMs,
      budgetMs,
      cpuFrameHintMs,
      dprIneffective,
    ).classification;
  }

  recordCompletedFrameMetrics(frameIntervalMs: number) {
    this.frameRing[this.writeIdx] = frameIntervalMs;
    this.writeIdx = (this.writeIdx + 1) % FRAME_HISTORY_SIZE;
    if (this.filled < FRAME_HISTORY_SIZE) this.filled += 1;

    const frameLightCpu =
      this.lastCompletedCpuSimMs + this.lastCompletedRenderSubmitMs;
    if (frameLightCpu > 0) {
      this.emaLightCpuMs =
        this.emaLightCpuMs > 0
          ? this.emaLightCpuMs * 0.88 + frameLightCpu * 0.12
          : frameLightCpu;
    }
    if (this.lastCompletedTotalAdvanceMs > 0) {
      this.emaTotalAdvanceMs =
        this.emaTotalAdvanceMs > 0
          ? this.emaTotalAdvanceMs * 0.88 + this.lastCompletedTotalAdvanceMs * 0.12
          : this.lastCompletedTotalAdvanceMs;
    }
    if (this.lastCompletedCallbackMs >= 0) {
      this.emaFrameCbMs =
        this.emaFrameCbMs > 0
          ? this.emaFrameCbMs * 0.88 + this.lastCompletedCallbackMs * 0.12
          : this.lastCompletedCallbackMs;
    }
    if (this.lastCompletedUnmeasuredMs >= 0) {
      this.emaUnmeasuredAdvanceMs =
        this.emaUnmeasuredAdvanceMs > 0
          ? this.emaUnmeasuredAdvanceMs * 0.88 + this.lastCompletedUnmeasuredMs * 0.12
          : this.lastCompletedUnmeasuredMs;
    }
    if (this.lastCompletedRenderSubmitMs > 0) {
      this.emaRenderCpuMs =
        this.emaRenderCpuMs > 0
          ? this.emaRenderCpuMs * 0.88 + this.lastCompletedRenderSubmitMs * 0.12
          : this.lastCompletedRenderSubmitMs;
    }

    if (this.detailedEnabled) {
      this.emaCpuSimMs =
        this.emaCpuSimMs * 0.9 + this.lastCompletedCpuSimMs * 0.1;
      this.emaEnemyAiMs =
        this.emaEnemyAiMs * 0.9 + this.lastCompletedEnemyAiMs * 0.1;
      this.emaProjectileMs =
        this.emaProjectileMs * 0.9 + this.lastCompletedProjectileMs * 0.1;
      this.emaCharAnimMs =
        this.emaCharAnimMs * 0.9 + this.lastCompletedCharAnimMs * 0.1;
      this.emaEnvAnimMs =
        this.emaEnvAnimMs * 0.9 + this.lastCompletedEnvAnimMs * 0.1;
    }
  }

  /** Backwards-compatible alias for unit tests. */
  recordFrame(ms: number) {
    this.recordCompletedFrameMetrics(ms);
  }

  // --------------------------------------------------------------------------
  // Exact Monotonic Wall-Clock Phase Accounting (APEX-041)
  // --------------------------------------------------------------------------
  private closeNonFramePhase(atMs: number): void {
    const open = this.benchOpenNonFramePhase;
    if (!open || this.benchState !== 'RECORDING') {
      this.benchOpenNonFramePhase = null;
      return;
    }
    const durSec = Math.max(0, (atMs - open.startMs) / 1000);
    if (open.kind === 'PAUSED') {
      this.benchPausedSec += durSec;
    } else if (open.kind === 'SUSPENDED') {
      this.benchSuspendedSec += durSec;
    } else if (open.kind === 'LOADING') {
      this.benchLoadingSec += durSec;
    } else if (open.kind === 'SHADER_PREP') {
      this.benchShaderPrepSec += durSec;
    }
    this.benchOpenNonFramePhase = null;
    this.benchLastTickWallMs = Math.max(this.benchLastTickWallMs, atMs);
  }

  private setNonFramePhase(
    kind: 'PAUSED' | 'SUSPENDED' | 'LOADING' | 'SHADER_PREP' | null,
  ): void {
    if (this.benchState !== 'RECORDING') return;
    const t = nowMs();
    if (kind === null) {
      this.closeNonFramePhase(t);
      return;
    }
    if (this.benchOpenNonFramePhase?.kind === kind) return;
    this.closeNonFramePhase(t);
    // Count any wall-clock gap since previous tick before entering this non-frame phase
    if (this.benchLastTickWallMs > 0) {
      const preGap = Math.max(0, (t - this.benchLastTickWallMs) / 1000);
      if (preGap > 0.002) {
        this.benchUnexplainedGapSec += preGap;
      }
    }
    this.benchLastTickWallMs = t;
    this.benchOpenNonFramePhase = {kind, startMs: t};
    if (kind === 'PAUSED') this.benchPausedCount += 1;
    else if (kind === 'SUSPENDED') this.benchSuspendedCount += 1;
    else if (kind === 'LOADING') this.benchLoadingCount += 1;
    else if (kind === 'SHADER_PREP') this.benchShaderPrepCount += 1;
  }

  startBenchmark(
    durationSec: 30 | 60 = 30,
    meta?: Partial<BenchmarkSessionMeta>,
  ): void {
    if (!IS_DEV_BUILD) return;
    this.resetBenchmark();
    this.benchTargetSec = durationSec;
    this.benchState = 'RECORDING';
    this.benchDetailedAtStart = this.detailedEnabled;
    this.benchDetailedAtCompletion = this.detailedEnabled;
    const t = nowMs();
    this.benchStartWallMs = t;
    this.benchLastTickWallMs = t;
    this.benchStartIso = new Date().toISOString();
    this.benchMemStartMB = readJsHeapUsedMB();
    this.benchMemSettled5sMB = null;
    this.benchMemPeakMB = this.benchMemStartMB;
    this.benchLastHeapMB = this.benchMemStartMB;
    this.benchGeoStart = this.lastGeometriesCount;
    this.benchGeoPeak = this.lastGeometriesCount;
    this.benchTexStart = this.lastTexturesCount;
    this.benchTexPeak = this.lastTexturesCount;
    this.benchProgStart = this.lastProgramsCount;
    this.benchProgPeak = this.lastProgramsCount;
    this.prevBenchDrawCalls = this.lastCompletedDrawCalls;
    this.prevBenchPrograms = this.lastProgramsCount;
    this.prevBenchTextures = this.lastTexturesCount;
    this.prevBenchDpr = 0;
    if (meta) {
      this.benchMeta = {
        ...this.benchMeta,
        ...meta,
        diagnosticOverrides: meta.diagnosticOverrides ?? {...this.diagOverrides},
      };
    } else {
      this.benchMeta.diagnosticOverrides = {...this.diagOverrides};
    }
    this.reactCommits = 0;
    this.reactCommitDurAcc = 0;
    this.reactWindowStart = t;
    this.resetCurrentFrameAccumulators();
  }

  stopBenchmark(): BenchmarkSessionReport {
    if (this.benchState === 'RECORDING') {
      const t = nowMs();
      this.closeNonFramePhase(t);
      if (this.benchLastTickWallMs > 0) {
        const tailGap = Math.max(0, (t - this.benchLastTickWallMs) / 1000);
        if (tailGap > 0.002) {
          this.benchUnexplainedGapSec += tailGap;
        }
      }
      this.benchEndWallMs = t;
      this.benchDetailedAtCompletion = this.detailedEnabled;
      this.benchState = 'COMPLETED';
      this.benchEndIso = new Date().toISOString();
      this.benchMemEndMB = readJsHeapUsedMB();
      this.benchCompletedReport = this.buildBenchmarkReport();
    }
    return this.buildBenchmarkReport();
  }

  resetBenchmark(): void {
    this.benchState = 'IDLE';
    this.benchCount = 0;
    this.benchActiveSec = 0;
    this.benchActiveGameplaySec = 0;
    this.benchActiveGameplayFrames = 0;
    this.benchCinematicSec = 0;
    this.benchCinematicFrames = 0;
    this.benchMaxFrameMs = 0;
    this.benchStartWallMs = 0;
    this.benchEndWallMs = 0;
    this.benchLastTickWallMs = 0;
    this.benchStartIso = '';
    this.benchEndIso = '';
    this.benchDprSum = 0;
    this.benchDprMin = Infinity;
    this.benchDprMax = 0;
    this.benchDprLast = 1;
    this.benchDprResizeCount = 0;
    this.benchOver33 = 0;
    this.benchOver50 = 0;
    this.benchOver100 = 0;
    this.benchTotalAdvanceSum = 0;
    this.benchTotalAdvancePeak = 0;
    this.benchCpuSimSum = 0;
    this.benchCpuSimPeak = 0;
    this.benchFrameCbSum = 0;
    this.benchFrameCbPeak = 0;
    this.benchUnmeasuredSum = 0;
    this.benchUnmeasuredPeak = 0;
    this.benchRenderCpuSum = 0;
    this.benchRenderCpuPeak = 0;
    this.benchAiSum = 0;
    this.benchAiPeak = 0;
    this.benchProjSum = 0;
    this.benchProjPeak = 0;
    this.benchCharSum = 0;
    this.benchCharPeak = 0;
    this.benchEnvSum = 0;
    this.benchEnvPeak = 0;
    this.benchGpuSamples = 0;
    this.benchGpuSum = 0;
    this.benchGpuPeak = 0;
    this.benchGpuMissing = 0;
    this.benchGpuDisjoint = 0;
    this.benchDcSum = 0;
    this.benchDcPeak = 0;
    this.benchTriSum = 0;
    this.benchTriPeak = 0;
    this.benchBrowserCbTotal = 0;
    this.benchSkippedCapTicks = 0;
    this.benchSimUpdatesTotal = 0;
    this.benchSimSubstepsTotal = 0;
    this.benchRenderedFramesTotal = 0;
    this.benchRenderPassesTotal = 0;
    this.benchGeoStart = 0;
    this.benchGeoPeak = 0;
    this.benchTexStart = 0;
    this.benchTexPeak = 0;
    this.benchProgStart = 0;
    this.benchProgPeak = 0;
    this.benchTelemetrySelfSum = 0;
    this.benchTelemetrySelfPeak = 0;
    this.benchTelemetrySelfSamples = 0;
    this.benchEnemySamples = 0;
    this.benchEnemySum = 0;
    this.benchEnemyPeak = 0;
    this.benchProjCountSamples = 0;
    this.benchProjCountSum = 0;
    this.benchProjCountPeak = 0;
    this.benchPartSamples = 0;
    this.benchPartSum = 0;
    this.benchPartPeak = 0;
    this.benchReactCommitsTotal = 0;
    this.benchReactCommitDurSum = 0;
    this.benchMemStartMB = null;
    this.benchMemSettled5sMB = null;
    this.benchMemEndMB = null;
    this.benchMemPeakMB = null;
    this.benchLastHeapMB = null;
    this.benchOpenNonFramePhase = null;
    this.benchLoadingCount = 0;
    this.benchLoadingSec = 0;
    this.benchShaderPrepCount = 0;
    this.benchShaderPrepSec = 0;
    this.benchPausedCount = 0;
    this.benchPausedSec = 0;
    this.benchSuspendedCount = 0;
    this.benchSuspendedSec = 0;
    this.benchSkippedWarmupFrames = 0;
    this.benchSkippedWarmupSec = 0;
    this.benchUnexplainedGapSec = 0;
    this.benchSlowRepEvents = [];
    this.benchSlowWorstEvents = [];
    this.benchSlowTotalCount = 0;
    this.benchScenarioSegments = [];
    this.benchDetailedAtStart = this.detailedEnabled;
    this.benchDetailedAtCompletion = this.detailedEnabled;
    this.benchBottleneckCounts = {
      CONFIRMED_GPU: 0,
      LIKELY_GPU: 0,
      CPU: 0,
      MIXED: 0,
      UNKNOWN: 0,
    };
    this.benchCompletedReport = null;
  }

  setBenchmarkPaused(paused: boolean): void {
    if (this.benchState !== 'RECORDING') return;
    if (paused) {
      this.setNonFramePhase('PAUSED');
    } else if (this.benchOpenNonFramePhase?.kind === 'PAUSED') {
      this.closeNonFramePhase(nowMs());
    }
  }

  setBenchmarkSuspended(hidden: boolean): void {
    if (this.benchState !== 'RECORDING') return;
    if (hidden) {
      this.setNonFramePhase('SUSPENDED');
    } else if (this.benchOpenNonFramePhase?.kind === 'SUSPENDED') {
      this.closeNonFramePhase(nowMs());
    }
  }

  /** Tracks nested scene init duration in recentOps without adding onto wall-clock frame sums. */
  recordSceneInitMs(ms: number, label = 'SCENE_INIT'): void {
    this.markExpensiveOp(label, ms);
  }

  recordSkippedWarmupFrame(rawDtSec: number): void {
    const t = nowMs();
    if (this.benchState === 'RECORDING') {
      this.closeNonFramePhase(t);
      const wallGapSec =
        this.benchLastTickWallMs > 0
          ? Math.max(0, (t - this.benchLastTickWallMs) / 1000)
          : Math.max(0, rawDtSec);
      const accountedSec =
        Number.isFinite(wallGapSec) && wallGapSec > 0 && wallGapSec < 2.5
          ? wallGapSec
          : Math.max(0, Math.min(rawDtSec, 0.85));
      this.benchSkippedWarmupFrames += 1;
      this.benchSkippedWarmupSec += accountedSec;
      this.benchLastTickWallMs = t;
    }
    this.resetCurrentFrameAccumulators();
  }

  recordSuspendedTick(rawDtSec: number): void {
    const t = nowMs();
    if (this.benchState === 'RECORDING') {
      this.closeNonFramePhase(t);
      this.benchSuspendedCount += 1;
      const wallGapSec =
        this.benchLastTickWallMs > 0
          ? Math.max(0, (t - this.benchLastTickWallMs) / 1000)
          : rawDtSec;
      const clamped =
        Number.isFinite(wallGapSec) && wallGapSec > 0 && wallGapSec < 3600
          ? wallGapSec
          : Math.max(0, Math.min(rawDtSec, 3600));
      this.benchSuspendedSec += clamped;
      this.benchLastTickWallMs = t;
    }
    this.resetCurrentFrameAccumulators();
  }

  recordPausedTick(dtSec: number): void {
    if (this.benchState === 'RECORDING' && !this.benchOpenNonFramePhase) {
      const t = nowMs();
      const wallGapSec =
        this.benchLastTickWallMs > 0
          ? Math.max(0, (t - this.benchLastTickWallMs) / 1000)
          : dtSec;
      this.benchPausedSec += Math.max(0, Math.min(wallGapSec, 2.0));
      this.benchLastTickWallMs = t;
    }
    this.resetCurrentFrameAccumulators();
  }

  setActivePhase(phase: 'GAMEPLAY' | 'CINEMATIC'): void {
    this.currentActivePhase = phase;
  }

  updateBenchmarkMeta(meta: Partial<BenchmarkSessionMeta>): void {
    this.benchMeta = {...this.benchMeta, ...meta};
  }

  private getOverlappingLongTaskStats(
    winStartMs: number,
    winEndMs: number,
  ): {
    count: number;
    overlapMs: number;
    scripts: string[];
    scriptStats: Array<{script: string; count: number; totalMs: number}>;
  } {
    if (winEndMs <= winStartMs || this.longTasks.length === 0) {
      return {count: 0, overlapMs: 0, scripts: [], scriptStats: []};
    }
    const clipped: Array<{s: number; e: number}> = [];
    const scriptTotals = new Map<string, {count: number; totalMs: number}>();
    const seenScripts: string[] = [];

    for (let i = 0; i < this.longTasks.length; i++) {
      const lt = this.longTasks[i];
      const cs = Math.max(winStartMs, lt.startMs);
      const ce = Math.min(winEndMs, lt.endMs);
      if (ce <= cs) continue;
      clipped.push({s: cs, e: ce});
      const clippedDur = ce - cs;
      for (let si = 0; si < lt.scripts.length; si++) {
        const sc = lt.scripts[si];
        if (seenScripts.length < 4 && !seenScripts.includes(sc)) {
          seenScripts.push(sc);
        }
        const prev = scriptTotals.get(sc);
        if (prev) {
          prev.count += 1;
          prev.totalMs += clippedDur;
        } else {
          scriptTotals.set(sc, {count: 1, totalMs: clippedDur});
        }
      }
    }

    if (clipped.length === 0) {
      return {count: 0, overlapMs: 0, scripts: [], scriptStats: []};
    }

    // Merge overlapping intervals (union) so LoAF + longtask or overlaps never double-count
    clipped.sort((a, b) => a.s - b.s);
    let unionCount = 1;
    let curS = clipped[0].s;
    let curE = clipped[0].e;
    let totalUnion = 0;
    for (let i = 1; i < clipped.length; i++) {
      const iv = clipped[i];
      if (iv.s <= curE) {
        if (iv.e > curE) curE = iv.e;
      } else {
        totalUnion += curE - curS;
        curS = iv.s;
        curE = iv.e;
        unionCount += 1;
      }
    }
    totalUnion += curE - curS;

    const scriptStats = Array.from(scriptTotals.entries())
      .map(([script, st]) => ({
        script,
        count: st.count,
        totalMs: Number(st.totalMs.toFixed(2)),
      }))
      .sort((a, b) => b.totalMs - a.totalMs)
      .slice(0, 8);

    return {
      count: unionCount,
      overlapMs: Number(totalUnion.toFixed(2)),
      scripts: seenScripts,
      scriptStats,
    };
  }

  private diagnoseSlowFrame(
    frameMs: number,
    totalAdvanceMs: number,
    cpuMs: number,
    renderCpuMs: number,
    reactMs: number,
    drawCallDelta: number,
    programDelta: number,
    textureDelta: number,
    heapDeltaMB: number | null,
    longTaskOverlapMs: number,
    dprChanged: boolean,
    ops: RecentExpensiveOp[],
  ): {cause: string; confidence: BottleneckConfidence} {
    for (let i = ops.length - 1; i >= 0; i--) {
      const op = ops[i];
      if (op.tag.includes('SHADER') || op.tag.includes('PREWARM') || programDelta > 0) {
        return {cause: 'SHADER_COMPILE_OR_PROGRAM_LINK', confidence: 'HIGH'};
      }
      if (op.tag.includes('TEXTURE') || textureDelta >= 2) {
        return {cause: 'TEXTURE_GEN_OR_UPLOAD', confidence: 'HIGH'};
      }
      if (op.tag.includes('LOAD') || op.tag.includes('SCENE_INIT')) {
        return {cause: 'SCENE_INIT_TRANSITION', confidence: 'HIGH'};
      }
      if (op.tag.includes('SPAWN')) {
        return {cause: 'ENEMY_SPAWN_BATCH', confidence: 'MEDIUM'};
      }
      if (op.tag.includes('SAVE')) {
        return {cause: 'SAVE_SERIALIZATION', confidence: 'MEDIUM'};
      }
    }
    if (dprChanged || ops.some((o) => o.tag === 'DPR_RESIZE')) {
      return {cause: 'DPR_FRAMEBUFFER_RESIZE', confidence: 'HIGH'};
    }
    if (reactMs >= Math.max(14, frameMs * 0.35)) {
      return {cause: 'REACT_COMMIT_SPIKE', confidence: 'HIGH'};
    }
    if (heapDeltaMB !== null && heapDeltaMB <= -4.0) {
      return {cause: 'GC_COLLECTION_SUSPECTED', confidence: 'MEDIUM'};
    }
    if (drawCallDelta >= 150) {
      return {cause: 'DRAW_CALL_SPIKE', confidence: 'MEDIUM'};
    }
    if (longTaskOverlapMs >= frameMs * 0.55) {
      return {cause: 'BROWSER_MAIN_THREAD_LONG_TASK', confidence: 'HIGH'};
    }
    if (totalAdvanceMs >= frameMs * 0.55) {
      return {cause: 'R3F_ADVANCE_OR_PHYSICS_CPU_SPIKE', confidence: 'HIGH'};
    }
    if (cpuMs >= frameMs * 0.55) {
      return {cause: 'JS_SIMULATION_SPIKE', confidence: 'HIGH'};
    }
    if (renderCpuMs >= frameMs * 0.45) {
      return {cause: 'WEBGL_RENDER_SUBMISSION', confidence: 'HIGH'};
    }
    if (longTaskOverlapMs === 0 && totalAdvanceMs < 14 && renderCpuMs < 18) {
      return {
        cause: 'UNINSTRUMENTED_DRIVER_VSYNC_OR_COMPOSITOR_WAIT',
        confidence: 'LOW',
      };
    }
    return {cause: 'UNKNOWN', confidence: 'LOW'};
  }

  private pushSlowFrameEvent(ev: SlowFrameEvent): void {
    this.benchSlowTotalCount += 1;
    if (
      this.benchSlowRepEvents.length < SLOW_FRAME_REP_CAP &&
      (this.benchSlowRepEvents.length < 8 || (this.benchSlowTotalCount & 15) === 0)
    ) {
      this.benchSlowRepEvents.push(ev);
      return;
    }
    if (this.benchSlowWorstEvents.length < SLOW_FRAME_WORST_CAP) {
      this.benchSlowWorstEvents.push(ev);
      return;
    }
    let minIdx = 0;
    for (let i = 1; i < this.benchSlowWorstEvents.length; i++) {
      if (
        this.benchSlowWorstEvents[i].frameMs <
        this.benchSlowWorstEvents[minIdx].frameMs
      ) {
        minIdx = i;
      }
    }
    if (ev.frameMs > this.benchSlowWorstEvents[minIdx].frameMs) {
      this.benchSlowWorstEvents[minIdx] = ev;
    }
  }

  /**
   * Records ONE completed active frame into the benchmark session using consistent
   * monotonic wall-clock deltas so active + phase buckets reconcile to `wallClockDurationSec`.
   */
  recordBenchmarkActiveFrame(
    frameMs: number,
    dpr: number,
    drawCalls: number,
    triangles: number,
    bottleneck: BottleneckClassification,
    meta?: Partial<BenchmarkSessionMeta>,
    phase: 'GAMEPLAY' | 'CINEMATIC' = this.currentActivePhase,
  ): void {
    if (this.benchState !== 'RECORDING') return;
    const t = nowMs();
    this.closeNonFramePhase(t);
    if (meta) {
      this.benchMeta = {...this.benchMeta, ...meta};
    }

    // Reconcile wall-clock gap: wallElapsed = frameMs + unexplainedGap
    if (this.benchLastTickWallMs > 0) {
      const wallStepMs = Math.max(0, t - this.benchLastTickWallMs);
      const residualMs = wallStepMs - frameMs;
      if (residualMs > 0.5) {
        this.benchUnexplainedGapSec += residualMs / 1000;
      }
    }
    this.benchLastTickWallMs = t;

    const idx = this.benchCount;
    if (idx < BENCHMARK_MAX_SAMPLES) {
      this.benchFrames[idx] = frameMs;
      this.benchCount = idx + 1;
    }
    const frameSec = frameMs / 1000;
    this.benchActiveSec += frameSec;
    if (phase === 'CINEMATIC') {
      this.benchCinematicSec += frameSec;
      this.benchCinematicFrames += 1;
    } else {
      this.benchActiveGameplaySec += frameSec;
      this.benchActiveGameplayFrames += 1;
    }
    if (frameMs > this.benchMaxFrameMs) {
      this.benchMaxFrameMs = frameMs;
    }

    const curScenario = this.benchMeta.scenario;
    const curMode = this.benchMeta.activeGameMode;
    let seg =
      this.benchScenarioSegments[this.benchScenarioSegments.length - 1];
    if (!seg || seg.scenario !== curScenario) {
      seg = {
        scenario: curScenario,
        activeGameMode: curMode,
        frames: [],
        durationSec: 0,
        worstMs: 0,
        drawCallsSum: 0,
      };
      this.benchScenarioSegments.push(seg);
    }
    if (seg.frames.length < BENCHMARK_MAX_SAMPLES) {
      seg.frames.push(frameMs);
    }
    seg.durationSec += frameSec;
    if (frameMs > seg.worstMs) seg.worstMs = frameMs;
    seg.drawCallsSum += drawCalls;

    if (frameMs > 33.3) this.benchOver33 += 1;
    if (frameMs > 50.0) this.benchOver50 += 1;
    if (frameMs > 100.0) this.benchOver100 += 1;

    this.benchDprSum += dpr;
    if (dpr < this.benchDprMin) this.benchDprMin = dpr;
    if (dpr > this.benchDprMax) this.benchDprMax = dpr;
    const dprChangedHere =
      this.curFrameDprChanged ||
      (this.prevBenchDpr > 0 && Math.abs(dpr - this.prevBenchDpr) >= 0.01);
    this.prevBenchDpr = dpr;
    this.benchDprLast = dpr;

    const totalAdvMs = this.lastCompletedTotalAdvanceMs;
    const cpuMs = this.lastCompletedCpuSimMs;
    const renderCpuMs = this.lastCompletedRenderSubmitMs;
    const frameCbMs = this.lastCompletedCallbackMs;
    const unmeasuredMs = this.lastCompletedUnmeasuredMs;

    this.benchTotalAdvanceSum += totalAdvMs;
    if (totalAdvMs > this.benchTotalAdvancePeak) this.benchTotalAdvancePeak = totalAdvMs;
    this.benchCpuSimSum += cpuMs;
    if (cpuMs > this.benchCpuSimPeak) this.benchCpuSimPeak = cpuMs;
    this.benchFrameCbSum += frameCbMs;
    if (frameCbMs > this.benchFrameCbPeak) this.benchFrameCbPeak = frameCbMs;
    this.benchUnmeasuredSum += unmeasuredMs;
    if (unmeasuredMs > this.benchUnmeasuredPeak) this.benchUnmeasuredPeak = unmeasuredMs;
    this.benchRenderCpuSum += renderCpuMs;
    if (renderCpuMs > this.benchRenderCpuPeak) this.benchRenderCpuPeak = renderCpuMs;

    if (this.detailedEnabled) {
      this.benchAiSum += this.lastCompletedEnemyAiMs;
      if (this.lastCompletedEnemyAiMs > this.benchAiPeak) this.benchAiPeak = this.lastCompletedEnemyAiMs;
      this.benchProjSum += this.lastCompletedProjectileMs;
      if (this.lastCompletedProjectileMs > this.benchProjPeak) this.benchProjPeak = this.lastCompletedProjectileMs;
      this.benchCharSum += this.lastCompletedCharAnimMs;
      if (this.lastCompletedCharAnimMs > this.benchCharPeak) this.benchCharPeak = this.lastCompletedCharAnimMs;
      this.benchEnvSum += this.lastCompletedEnvAnimMs;
      if (this.lastCompletedEnvAnimMs > this.benchEnvPeak) this.benchEnvPeak = this.lastCompletedEnvAnimMs;
    }

    // GPU sample counters are updated asynchronously in resolveAndBeginRenderGpuQuery
    this.lastResolvedGpuMs = null;

    this.benchDcSum += drawCalls;
    if (drawCalls > this.benchDcPeak) this.benchDcPeak = drawCalls;

    this.benchTriSum += triangles;
    if (triangles > this.benchTriPeak) this.benchTriPeak = triangles;

    if (this.enemyCount !== null) {
      this.benchEnemySamples += 1;
      this.benchEnemySum += this.enemyCount;
      if (this.enemyCount > this.benchEnemyPeak) this.benchEnemyPeak = this.enemyCount;
    }
    if (this.activeProjectiles !== null) {
      this.benchProjCountSamples += 1;
      this.benchProjCountSum += this.activeProjectiles;
      if (this.activeProjectiles > this.benchProjCountPeak) {
        this.benchProjCountPeak = this.activeProjectiles;
      }
    }
    if (this.particleCount !== null) {
      this.benchPartSamples += 1;
      this.benchPartSum += this.particleCount;
      if (this.particleCount > this.benchPartPeak) {
        this.benchPartPeak = this.particleCount;
      }
    }

    this.benchBottleneckCounts[bottleneck] += 1;

    const slowThreshold = this.benchMeta.maxFpsPref === 30 ? 45.0 : 50.0;
    const isSlowFrame = frameMs >= slowThreshold;
    let curHeap: number | null = null;
    if (isSlowFrame || (idx & 15) === 0) {
      curHeap = readJsHeapUsedMB();
      if (curHeap !== null) {
        this.benchMemEndMB = curHeap;
        if (this.benchMemSettled5sMB === null && t - this.benchStartWallMs >= 5000) {
          this.benchMemSettled5sMB = curHeap;
        }
        if (this.benchMemPeakMB === null || curHeap > this.benchMemPeakMB) {
          this.benchMemPeakMB = curHeap;
        }
      }
    }

    const dcDelta = drawCalls - this.prevBenchDrawCalls;
    const progDelta = this.lastProgramsCount - this.prevBenchPrograms;
    const texDelta = this.lastTexturesCount - this.prevBenchTextures;
    this.prevBenchDrawCalls = drawCalls;
    this.prevBenchPrograms = this.lastProgramsCount;
    this.prevBenchTextures = this.lastTexturesCount;

    if (isSlowFrame) {
      const recentWindow: RecentExpensiveOp[] = [];
      for (let oi = 0; oi < this.recentOps.length; oi++) {
        if (t - this.recentOps[oi].atMs <= 450) {
          recentWindow.push(this.recentOps[oi]);
        }
      }
      const heapDelta =
        curHeap !== null && this.benchLastHeapMB !== null
          ? Number((curHeap - this.benchLastHeapMB).toFixed(2))
          : null;
      const frameStartMs = t - frameMs;
      const ltStats = this.getOverlappingLongTaskStats(frameStartMs, t);
      const longTaskOverlapMs = ltStats.overlapMs;
      const diag = this.diagnoseSlowFrame(
        frameMs,
        totalAdvMs,
        cpuMs,
        renderCpuMs,
        this.curFrameReactCommitMs,
        dcDelta,
        progDelta,
        texDelta,
        heapDelta,
        longTaskOverlapMs,
        dprChangedHere,
        recentWindow,
      );
      this.pushSlowFrameEvent({
        frameIndex: idx,
        frameStartMs,
        frameEndMs: t,
        elapsedSec: Number(((t - this.benchStartWallMs) / 1000).toFixed(2)),
        frameMs: Number(frameMs.toFixed(2)),
        phase,
        scenario: curScenario,
        dpr: Number(dpr.toFixed(2)),
        totalAdvanceMs: Number(totalAdvMs.toFixed(2)),
        cpuSimMs: Number(cpuMs.toFixed(2)),
        frameCallbackMs: Number(frameCbMs.toFixed(2)),
        unmeasuredAdvanceMs: Number(unmeasuredMs.toFixed(2)),
        renderSubmitMs: Number(renderCpuMs.toFixed(2)),
        renderPasses: this.lastCompletedRenderPasses,
        enemyAiMs: this.detailedEnabled
          ? Number(this.lastCompletedEnemyAiMs.toFixed(2))
          : null,
        projectileMs: this.detailedEnabled
          ? Number(this.lastCompletedProjectileMs.toFixed(2))
          : null,
        charAnimMs: this.detailedEnabled
          ? Number(this.lastCompletedCharAnimMs.toFixed(2))
          : null,
        envAnimMs: this.detailedEnabled
          ? Number(this.lastCompletedEnvAnimMs.toFixed(2))
          : null,
        reactCommits: this.curFrameReactCommits,
        reactCommitMs: Number(this.curFrameReactCommitMs.toFixed(2)),
        drawCalls,
        drawCallDelta: dcDelta,
        triangles,
        programs: this.lastProgramsCount,
        programDelta: progDelta,
        textures: this.lastTexturesCount,
        textureDelta: texDelta,
        geometries: this.lastGeometriesCount,
        enemies: this.enemyCount,
        projectiles: this.activeProjectiles,
        particles: this.particleCount,
        heapMB: curHeap,
        heapDeltaMB: heapDelta,
        longTaskOverlapMs,
        longTaskScripts: ltStats.scripts,
        dprChanged: dprChangedHere,
        recentOps: recentWindow.map(
          (o) =>
            `${o.tag}(${o.durationMs}ms${o.detail ? `:${o.detail}` : ''})`,
        ),
        suspectedCause: diag.cause,
        confidence: diag.confidence,
      });
    }
    if (curHeap !== null) {
      this.benchLastHeapMB = curHeap;
    }

    if (
      this.benchActiveSec >= this.benchTargetSec ||
      this.benchCount >= BENCHMARK_MAX_SAMPLES
    ) {
      this.stopBenchmark();
    }
  }

  getBenchmarkStatus(): BenchmarkLiveStatus {
    const wallElapsed =
      this.benchState === 'RECORDING' && this.benchStartWallMs > 0
        ? (nowMs() - this.benchStartWallMs) / 1000
        : this.benchState === 'COMPLETED' && this.benchStartWallMs > 0
          ? (this.benchEndWallMs - this.benchStartWallMs) / 1000
          : 0;
    return {
      state: this.benchState,
      targetDurationSec: this.benchTargetSec,
      elapsedSec: Number(this.benchActiveSec.toFixed(1)),
      wallElapsedSec: Number(Math.max(0, wallElapsed).toFixed(1)),
      frameCount: this.benchCount,
      renderedFps: this.renderedFps,
      slowCount50: this.benchOver50,
      slowCount100: this.benchOver100,
      detailedProfiling: this.detailedEnabled,
      detailedLocked: this.benchState === 'RECORDING',
      hasReport: this.benchCount > 0 || this.benchCompletedReport !== null,
    };
  }

  buildBenchmarkReport(): BenchmarkSessionReport {
    if (this.benchState === 'COMPLETED' && this.benchCompletedReport) {
      return this.benchCompletedReport;
    }
    const count = this.benchCount;
    let avgMs = 16.7;
    let medianMs = 16.7;
    let p95Ms = 16.7;
    let p99Ms = 16.7;
    let onePercentLowAvgMs = 16.7;

    if (count > 0) {
      let sum = 0;
      for (let i = 0; i < count; i++) {
        const v = this.benchFrames[i];
        this.benchSorted[i] = v;
        sum += v;
      }
      avgMs = sum / count;
      const view = this.benchSorted.subarray(0, count);
      view.sort();
      medianMs = view[Math.floor(count * 0.5)];
      p95Ms = view[Math.min(count - 1, Math.floor(count * 0.95))];
      p99Ms = view[Math.min(count - 1, Math.floor(count * 0.99))];

      const slowCount = Math.max(1, Math.floor(count * 0.01));
      let slowSum = 0;
      for (let i = count - slowCount; i < count; i++) {
        slowSum += view[i];
      }
      onePercentLowAvgMs = slowSum / slowCount;
    }

    const endWall =
      this.benchState === 'COMPLETED' && this.benchEndWallMs > 0
        ? this.benchEndWallMs
        : nowMs();
    const wallSec =
      this.benchStartWallMs > 0
        ? Math.max(this.benchActiveSec, (endWall - this.benchStartWallMs) / 1000)
        : 0;

    let openPauseSec = this.benchPausedSec;
    let openSuspendSec = this.benchSuspendedSec;
    let openLoadSec = this.benchLoadingSec;
    let openShaderSec = this.benchShaderPrepSec;
    if (this.benchState === 'RECORDING' && this.benchOpenNonFramePhase) {
      const extra = Math.max(
        0,
        (endWall - this.benchOpenNonFramePhase.startMs) / 1000,
      );
      if (this.benchOpenNonFramePhase.kind === 'PAUSED') openPauseSec += extra;
      else if (this.benchOpenNonFramePhase.kind === 'SUSPENDED')
        openSuspendSec += extra;
      else if (this.benchOpenNonFramePhase.kind === 'LOADING')
        openLoadSec += extra;
      else if (this.benchOpenNonFramePhase.kind === 'SHADER_PREP')
        openShaderSec += extra;
    }

    const gapSec = Math.max(0, this.benchUnexplainedGapSec);
    const accountedTotal =
      this.benchActiveSec +
      openPauseSec +
      openSuspendSec +
      openLoadSec +
      openShaderSec +
      this.benchSkippedWarmupSec +
      gapSec;
    const unreconciled = Number((wallSec - accountedTotal).toFixed(2));

    const memEnd = readJsHeapUsedMB() ?? this.benchMemEndMB;
    const detailedAtStart = this.benchDetailedAtStart;
    const detailedAtEnd =
      this.benchState === 'RECORDING'
        ? this.detailedEnabled
        : this.benchDetailedAtCompletion;
    const detailedUsed = detailedAtStart && detailedAtEnd;
    const gpuAvail =
      (detailedUsed && Boolean(this.gpuTimerExt)) || this.benchGpuSamples > 0;
    const unsupported: string[] = [
      'physicsMs / physicsUpdates (Rapier WASM internal fixed step count/timing not exposed)',
    ];
    if (!detailedUsed) {
      unsupported.push(
        'enemyAiMs / projectileMs / charAnimMs / envAnimMs / gpuRenderMs (Detailed profiling OFF)',
      );
    } else if (!gpuAvail) {
      unsupported.push(
        'gpuRenderMs (EXT_disjoint_timer_query_webgl2 unavailable)',
      );
    }
    if (this.benchMemStartMB === null && memEnd === null) {
      unsupported.push(
        'memoryUsedMB (performance.memory unavailable in this browser)',
      );
    }
    if (!this.longTaskSupported) {
      unsupported.push('longTask (PerformanceObserver longtask unavailable)');
    }

    let primaryBottleneck: BottleneckClassification = 'UNKNOWN';
    let bestCount = -1;
    (
      [
        'CONFIRMED_GPU',
        'LIKELY_GPU',
        'CPU',
        'MIXED',
        'UNKNOWN',
      ] as BottleneckClassification[]
    ).forEach((k) => {
      if (this.benchBottleneckCounts[k] > bestCount) {
        bestCount = this.benchBottleneckCounts[k];
        primaryBottleneck = k;
      }
    });

    const segmentsOut: ScenarioSegmentStat[] = this.benchScenarioSegments.map(
      (s) => {
        const sorted = [...s.frames].sort((a, b) => a - b);
        const fAvgMs =
          s.frames.length > 0
            ? s.frames.reduce((acc, x) => acc + x, 0) / s.frames.length
            : 16.7;
        const p95 =
          sorted.length > 0
            ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]
            : 0;
        return {
          scenario: s.scenario,
          activeGameMode: s.activeGameMode,
          frameCount: s.frames.length,
          durationSec: Number(s.durationSec.toFixed(2)),
          avgFps:
            s.frames.length > 0 ? Math.round(1000 / Math.max(1, fAvgMs)) : 0,
          p95FrameMs: Number(p95.toFixed(2)),
          worstFrameMs: Number(s.worstMs.toFixed(2)),
          drawCallsAvg:
            s.frames.length > 0
              ? Math.round(s.drawCallsSum / s.frames.length)
              : 0,
        };
      },
    );
    const mixedScenarios = segmentsOut.length > 1;
    const scenarioLabelFinal = mixedScenarios
      ? `MIXED(${segmentsOut.map((s) => s.scenario).join(' -> ')})`
      : this.benchMeta.scenario;
    const scenarioNote = mixedScenarios
      ? 'Benchmark spanned multiple scenarios/transitions. Restart benchmark after loading for isolated gameplay measurements.'
      : null;

    const mergedSlow = [
      ...this.benchSlowRepEvents,
      ...this.benchSlowWorstEvents,
    ].sort((a, b) => a.frameIndex - b.frameIndex);

    const invCount = count > 0 ? 1 / count : 0;
    const bottleneckDiag = this.classifyBottleneckDetailed(
      avgMs,
      this.benchMeta.maxFpsPref === 30 ? 33.3 : 16.7,
      count > 0 ? this.benchTotalAdvanceSum * invCount : undefined,
      false,
    );
    const hwDiag = this.collectHardwareDiagnostics(
      this.lastActiveRenderer,
      this.benchDprLast,
      this.benchMeta.maxFpsPref,
      this.benchMeta.targetFpsPref,
    );
    const sessionLtStats = this.getOverlappingLongTaskStats(
      this.benchStartWallMs,
      endWall,
    );
    const postInitHeapDelta =
      this.benchMemSettled5sMB !== null && memEnd !== null
        ? Number((memEnd - this.benchMemSettled5sMB).toFixed(2))
        : null;

    return {
      version: 'APEX-VII-1.0',
      status: this.benchState,
      detailedProfilingAtStart: detailedAtStart,
      detailedProfilingAtCompletion: detailedAtEnd,
      detailedProfilingEnabled: detailedUsed,
      targetDurationSec: this.benchTargetSec,
      actualRecordedDurationSec: Number(this.benchActiveSec.toFixed(2)),
      activeGameplayDurationSec: Number(this.benchActiveGameplaySec.toFixed(2)),
      cinematicDurationSec: Number(this.benchCinematicSec.toFixed(2)),
      wallClockDurationSec: Number(wallSec.toFixed(2)),
      accountedTotalSec: Number(accountedTotal.toFixed(2)),
      unreconciledDeltaSec: unreconciled,
      scenario: scenarioLabelFinal,
      activeGameMode: this.benchMeta.activeGameMode,
      mixedScenarios,
      scenarioTransitionNote: scenarioNote,
      scenarioSegments: segmentsOut,
      qualityPreset: this.benchMeta.qualityPreset,
      resolvedQuality: this.benchMeta.resolvedQuality,
      resolutionScaleAvg:
        count > 0
          ? Number((this.benchDprSum * invCount).toFixed(2))
          : this.latest.dpr,
      resolutionScaleMin:
        this.benchDprMin < Infinity
          ? Number(this.benchDprMin.toFixed(2))
          : this.latest.dpr,
      resolutionScaleMax:
        this.benchDprMax > 0
          ? Number(this.benchDprMax.toFixed(2))
          : this.latest.dpr,
      resolutionScaleFinal: Number(this.benchDprLast.toFixed(2)),
      dprResizeCount: this.benchDprResizeCount,
      targetFpsPref: this.benchMeta.targetFpsPref,
      maxFpsPref: this.benchMeta.maxFpsPref,
      diagnosticOverrides:
        this.benchMeta.diagnosticOverrides ?? {...this.diagOverrides},
      bottleneckPrimary: primaryBottleneck,
      bottleneckConfidence: bottleneckDiag.confidence,
      bottleneckReason: bottleneckDiag.reason,
      avgFps: count > 0 ? Math.round(1000 / Math.max(1, avgMs)) : 0,
      actualRenderedFps:
        this.benchActiveSec > 0.1
          ? Math.round(
              this.benchRenderedFramesTotal /
                Math.max(0.1, this.benchActiveSec + this.benchSkippedWarmupSec),
            )
          : count > 0
            ? Math.round(1000 / Math.max(1, avgMs))
            : 0,
      onePercentLowFps:
        count > 0 ? Math.round(1000 / Math.max(1, onePercentLowAvgMs)) : 0,
      medianFrameMs: count > 0 ? Number(medianMs.toFixed(2)) : 0,
      p95FrameMs: count > 0 ? Number(p95Ms.toFixed(2)) : 0,
      p99FrameMs: count > 0 ? Number(p99Ms.toFixed(2)) : 0,
      maxFrameMs: count > 0 ? Number(this.benchMaxFrameMs.toFixed(2)) : 0,
      frameCount: count,
      browserAnimationCallbacksTotal: this.benchBrowserCbTotal,
      browserAnimationCallbacksPerSec:
        this.benchActiveSec > 0.1
          ? Math.round(this.benchBrowserCbTotal / Math.max(0.1, wallSec))
          : 0,
      skippedCapTicksTotal: this.benchSkippedCapTicks,
      simulationUpdatesTotal: this.benchSimUpdatesTotal,
      simulationSubstepsTotal: this.benchSimSubstepsTotal,
      renderedFramesTotal: this.benchRenderedFramesTotal,
      renderPassesTotal: this.benchRenderPassesTotal,
      renderPassesAvgPerFrame:
        this.benchRenderedFramesTotal > 0
          ? Number(
              (this.benchRenderPassesTotal / this.benchRenderedFramesTotal).toFixed(2),
            )
          : 0,
      activeGameplayFrames: this.benchActiveGameplayFrames,
      cinematicFrames: this.benchCinematicFrames,
      framesOver33_3ms: this.benchOver33,
      framesOver50ms: this.benchOver50,
      framesOver100ms: this.benchOver100,
      totalAdvanceMsAvg:
        count > 0 ? Number((this.benchTotalAdvanceSum * invCount).toFixed(2)) : null,
      totalAdvanceMsPeak:
        count > 0 ? Number(this.benchTotalAdvancePeak.toFixed(2)) : null,
      cpuSimMsAvg:
        count > 0 ? Number((this.benchCpuSimSum * invCount).toFixed(2)) : null,
      cpuSimMsPeak:
        count > 0 ? Number(this.benchCpuSimPeak.toFixed(2)) : null,
      frameCallbackMsAvg:
        count > 0 ? Number((this.benchFrameCbSum * invCount).toFixed(2)) : null,
      frameCallbackMsPeak:
        count > 0 ? Number(this.benchFrameCbPeak.toFixed(2)) : null,
      unmeasuredAdvanceMsAvg:
        count > 0 ? Number((this.benchUnmeasuredSum * invCount).toFixed(2)) : null,
      unmeasuredAdvanceMsPeak:
        count > 0 ? Number(this.benchUnmeasuredPeak.toFixed(2)) : null,
      renderSubmitMsAvg:
        count > 0 ? Number((this.benchRenderCpuSum * invCount).toFixed(2)) : null,
      renderSubmitMsPeak:
        count > 0 ? Number(this.benchRenderCpuPeak.toFixed(2)) : null,
      enemyAiMsAvg:
        detailedUsed && count > 0
          ? Number((this.benchAiSum * invCount).toFixed(2))
          : null,
      enemyAiMsPeak:
        detailedUsed && count > 0 ? Number(this.benchAiPeak.toFixed(2)) : null,
      projectileMsAvg:
        detailedUsed && count > 0
          ? Number((this.benchProjSum * invCount).toFixed(2))
          : null,
      projectileMsPeak:
        detailedUsed && count > 0 ? Number(this.benchProjPeak.toFixed(2)) : null,
      charAnimMsAvg:
        detailedUsed && count > 0
          ? Number((this.benchCharSum * invCount).toFixed(2))
          : null,
      charAnimMsPeak:
        detailedUsed && count > 0 ? Number(this.benchCharPeak.toFixed(2)) : null,
      envAnimMsAvg:
        detailedUsed && count > 0
          ? Number((this.benchEnvSum * invCount).toFixed(2))
          : null,
      envAnimMsPeak:
        detailedUsed && count > 0 ? Number(this.benchEnvPeak.toFixed(2)) : null,
      gpuRenderMsAvg:
        this.benchGpuSamples > 0
          ? Number((this.benchGpuSum / this.benchGpuSamples).toFixed(2))
          : null,
      gpuRenderMsPeak:
        this.benchGpuSamples > 0 ? Number(this.benchGpuPeak.toFixed(2)) : null,
      gpuAvailable: gpuAvail,
      gpuValidSamples: this.benchGpuSamples,
      gpuMissingSamples: this.benchGpuMissing,
      gpuDisjointCount: this.benchGpuDisjoint,
      physicsAvailable: false,
      physicsMsAvg: null,
      physicsUpdatesTotal: null,
      drawCallsAvg: count > 0 ? Math.round(this.benchDcSum * invCount) : 0,
      drawCallsPeak: this.benchDcPeak,
      trianglesAvg: count > 0 ? Math.round(this.benchTriSum * invCount) : 0,
      trianglesPeak: this.benchTriPeak,
      enemyCountAvg:
        this.benchEnemySamples > 0
          ? Number((this.benchEnemySum / this.benchEnemySamples).toFixed(1))
          : null,
      enemyCountPeak: this.benchEnemySamples > 0 ? this.benchEnemyPeak : null,
      projectileCountAvg:
        this.benchProjCountSamples > 0
          ? Number(
              (this.benchProjCountSum / this.benchProjCountSamples).toFixed(1),
            )
          : null,
      projectileCountPeak:
        this.benchProjCountSamples > 0 ? this.benchProjCountPeak : null,
      particleCountAvg:
        this.benchPartSamples > 0
          ? Number((this.benchPartSum / this.benchPartSamples).toFixed(1))
          : null,
      particleCountPeak:
        this.benchPartSamples > 0 ? this.benchPartPeak : null,
      reactCommitsTotal: this.benchReactCommitsTotal,
      reactCommitsPerSec:
        this.benchActiveSec > 0.1
          ? Number((this.benchReactCommitsTotal / this.benchActiveSec).toFixed(2))
          : 0,
      reactCommitMsAvg:
        this.benchReactCommitsTotal > 0
          ? Number(
              (
                this.benchReactCommitDurSum / this.benchReactCommitsTotal
              ).toFixed(2),
            )
          : null,
      memoryStartMB: this.benchMemStartMB,
      memorySettled5sMB: this.benchMemSettled5sMB,
      memoryEndMB: memEnd,
      memoryPostInitDeltaMB: postInitHeapDelta,
      memoryPeakMB: this.benchMemPeakMB,
      geometriesStart: this.benchGeoStart,
      geometriesEnd: this.lastGeometriesCount,
      geometriesPeak: Math.max(this.benchGeoPeak, this.lastGeometriesCount),
      texturesStart: this.benchTexStart,
      texturesEnd: this.lastTexturesCount,
      texturesPeak: Math.max(this.benchTexPeak, this.lastTexturesCount),
      programsStart: this.benchProgStart,
      programsEnd: this.lastProgramsCount,
      programsPeak: Math.max(this.benchProgPeak, this.lastProgramsCount),
      loadingDurationMs: this.lastLoadingDurationMs,
      shaderPrepDurationMs: this.lastShaderPrepMs,
      firstPlayableFrameLatencyMs: this.lastFirstPlayableLatencyMs,
      loadingBenchmarks: [...this.loadingHistory],
      longTaskSupported: this.longTaskSupported,
      loafSupported: this.loafSupported,
      longTaskCountDuringSession: sessionLtStats.count,
      longTaskTotalMsDuringSession: sessionLtStats.overlapMs,
      longTaskScriptAttribution: sessionLtStats.scriptStats,
      telemetrySelfMsAvg:
        this.benchTelemetrySelfSamples > 0
          ? Number(
              (this.benchTelemetrySelfSum / this.benchTelemetrySelfSamples).toFixed(3),
            )
          : null,
      telemetrySelfMsPeak:
        this.benchTelemetrySelfSamples > 0
          ? Number(this.benchTelemetrySelfPeak.toFixed(3))
          : null,
      previewEnvDetected: this.previewEnvDetected,
      loadingPhaseCount: this.benchLoadingCount,
      loadingPhaseDurationSec: Number(openLoadSec.toFixed(2)),
      shaderPrepPhaseCount: this.benchShaderPrepCount,
      shaderPrepPhaseDurationSec: Number(openShaderSec.toFixed(2)),
      pausedIntervalsCount: this.benchPausedCount,
      pausedDurationSec: Number(openPauseSec.toFixed(2)),
      suspendedIntervalsCount: this.benchSuspendedCount,
      suspendedDurationSec: Number(openSuspendSec.toFixed(2)),
      skippedWarmupFrames: this.benchSkippedWarmupFrames,
      skippedWarmupDurationSec: Number(this.benchSkippedWarmupSec.toFixed(2)),
      unexplainedRenderGapDurationSec: Number(gapSec.toFixed(2)),
      slowFrameEventCount: mergedSlow.length,
      slowFrameTotalOverThreshold: this.benchSlowTotalCount,
      slowFrameEvents: mergedSlow,
      hardwareHint: this.hardwareHint,
      hardwareDiagnostics: hwDiag,
      unsupportedMetrics: unsupported,
      startedAtIso: this.benchStartIso,
      finishedAtIso: this.benchEndIso || new Date().toISOString(),
    };
  }

  exportBenchmarkSummaryText(): string {
    const r = this.buildBenchmarkReport();
    if (r.frameCount === 0) {
      return `FRACTURED APEX PERF SNAPSHOT\nPreset: ${this.latest.qualityPref} (${this.latest.resolvedQuality}) · DPR ${this.latest.dpr} (${this.latest.dprMode}) · Target ${this.latest.targetFpsPref} · Cap ${this.latest.maxFpsPref}\nAvg FPS: ${this.latest.avgFps} | Rendered FPS: ${this.latest.renderedFps} | Browser rAF/s: ${this.latest.browserCallbacksPerSec} | Sim/s: ${this.latest.simulationUpdatesPerSec}\nP50/P95/P99: ${this.latest.medianMs}/${this.latest.p95Ms}/${this.latest.p99Ms} ms | Bottleneck: ${this.latest.bottleneck} (${this.latest.bottleneckConfidence})`;
    }
    return [
      `FRACTURED BENCHMARK (${r.status}, Det:${r.detailedProfilingAtStart ? 'ON' : 'OFF'}->${r.detailedProfilingAtCompletion ? 'ON' : 'OFF'})`,
      `Time Reconciliation: Active=${r.actualRecordedDurationSec}s (Play ${r.activeGameplayDurationSec}s + Cine ${r.cinematicDurationSec}s) + Load=${r.loadingPhaseDurationSec}s + Shader=${r.shaderPrepPhaseDurationSec}s + Paused=${r.pausedDurationSec}s + Susp=${r.suspendedDurationSec}s + Warmup=${r.skippedWarmupDurationSec}s + Gap=${r.unexplainedRenderGapDurationSec}s = ${r.accountedTotalSec}s / Wall ${r.wallClockDurationSec}s (Δ ${r.unreconciledDeltaSec}s)`,
      `Scenario: ${r.scenario} | DiagPreset: ${r.diagnosticOverrides.preset} | Preset: ${r.qualityPreset} (${r.resolvedQuality}) | DPR: ${r.resolutionScaleAvg} (${r.resolutionScaleMin}-${r.resolutionScaleMax}, resizes=${r.dprResizeCount}, mode=${r.diagnosticOverrides.dprMode})`,
      `Cadence: AvgFPS ${r.avgFps} | RenderedFPS ${r.actualRenderedFps} | 1%Low ${r.onePercentLowFps} | rAF/s ${r.browserAnimationCallbacksPerSec} | SimUpdates ${r.simulationUpdatesTotal} | RenderedFrames ${r.renderedFramesTotal} (${r.renderPassesAvgPerFrame} passes/f) | Cap ${r.maxFpsPref}`,
      `Frame Time (ms): P50 ${r.medianFrameMs} | P95 ${r.p95FrameMs} | P99 ${r.p99FrameMs} | Max ${r.maxFrameMs} | >33.3ms: ${r.framesOver33_3ms} | >50ms: ${r.framesOver50ms} | >100ms: ${r.framesOver100ms}`,
      `Workload (avg/peak ms): Advance ${r.totalAdvanceMsAvg ?? 'n/a'}/${r.totalAdvanceMsPeak ?? 'n/a'} | FrameCb ${r.frameCallbackMsAvg ?? 'n/a'}/${r.frameCallbackMsPeak ?? 'n/a'} | Submit ${r.renderSubmitMsAvg ?? 'n/a'}/${r.renderSubmitMsPeak ?? 'n/a'} | Unmeasured ${r.unmeasuredAdvanceMsAvg ?? 'n/a'} | GPU ${r.gpuRenderMsAvg ?? 'n/a'} (valid=${r.gpuValidSamples}, miss=${r.gpuMissingSamples}, disj=${r.gpuDisjointCount})`,
      `Render: DC ${r.drawCallsAvg}/${r.drawCallsPeak} | Tri ${r.trianglesAvg}/${r.trianglesPeak} | Geo ${r.geometriesStart}->${r.geometriesEnd} (pk ${r.geometriesPeak}) | SkippedCap ${r.skippedCapTicksTotal} | LongTasks: ${r.longTaskCountDuringSession} (${r.longTaskTotalMsDuringSession}ms) | SlowEvents: ${r.slowFrameEventCount}/${r.slowFrameTotalOverThreshold}`,
      `Heap: ${r.memoryStartMB ?? 'n/a'}->${r.memoryEndMB ?? 'n/a'}MB (5s=${r.memorySettled5sMB ?? 'n/a'}, postInitΔ=${r.memoryPostInitDeltaMB ?? 'n/a'}) | PreviewEnv: ${r.previewEnvDetected ? 'YES' : 'NO'} | Hardware: ${r.hardwareDiagnostics?.webglRenderer ?? r.hardwareHint}`,
    ].join('\n');
  }

  getLastFrameDrawStats(gl: THREE.WebGLRenderer): {
    drawCalls: number;
    triangles: number;
  } {
    return {
      drawCalls:
        this.lastCompletedDrawCalls > 0
          ? this.lastCompletedDrawCalls
          : gl.info.render.calls,
      triangles:
        this.lastCompletedTriangles > 0
          ? this.lastCompletedTriangles
          : gl.info.render.triangles,
    };
  }

  publish(
    gl: THREE.WebGLRenderer,
    scene: THREE.Scene,
    qualityPref: QualityPreference,
    resolvedQuality: QualityTier,
    dpr: number,
    emaMs: number,
    targetFpsPref: TargetFpsPreference = 'AUTO',
    maxFpsPref: MaxFpsCap = 'UNLIMITED',
    bottleneck: BottleneckClassification = 'UNKNOWN',
    bottleneckConfidence: BottleneckConfidence = 'LOW',
    bottleneckReason = '',
  ): FracturedPerfSnapshot {
    if (!this.hasTelemetryConsumer()) {
      return this.latest;
    }
    const selfT0 = nowMs();
    const count = this.filled;
    let avgMs = emaMs;
    let medianMs = emaMs;
    let p95Ms = emaMs;
    let p99Ms = emaMs;
    let onePercentLowAvgMs = emaMs;
    if (count > 0) {
      let sum = 0;
      for (let i = 0; i < count; i++) {
        const v = this.frameRing[i];
        this.sortedScratch[i] = v;
        sum += v;
      }
      avgMs = sum / count;
      const view = this.sortedScratch.subarray(0, count);
      view.sort();
      medianMs = view[Math.floor(count * 0.5)];
      p95Ms = view[Math.min(count - 1, Math.floor(count * 0.95))];
      p99Ms = view[Math.min(count - 1, Math.floor(count * 0.99))];

      const slowCount = Math.max(1, Math.floor(count * 0.01));
      let slowSum = 0;
      for (let i = count - slowCount; i < count; i++) {
        slowSum += view[i];
      }
      onePercentLowAvgMs = slowSum / slowCount;
    }

    const detailed = this.detailedEnabled;
    let meshCount: number | null = null;
    if (detailed) {
      let c = 0;
      scene.traverseVisible((obj) => {
        if ((obj as THREE.Mesh).isMesh) c += 1;
      });
      meshCount = c;
    }

    const memMb = readJsHeapUsedMB();
    const gpuAvailable = Boolean(detailed && this.gpuTimerExt);
    const {drawCalls, triangles} = this.getLastFrameDrawStats(gl);
    const hwDiag = this.collectHardwareDiagnostics(
      gl,
      dpr,
      maxFpsPref,
      targetFpsPref,
    );

    const snap: FracturedPerfSnapshot = {
      detailedProfiling: detailed,
      detailedLocked: this.benchState === 'RECORDING',
      qualityPref,
      resolvedQuality,
      targetFpsPref,
      maxFpsPref,
      dprMode: this.diagOverrides.dprMode,
      diagnosticPreset: this.diagOverrides.preset,
      bottleneck,
      bottleneckConfidence,
      bottleneckReason,
      dpr: Number(dpr.toFixed(2)),
      avgFps: Math.round(1000 / Math.max(1, avgMs)),
      renderedFps: this.renderedFps || Math.round(1000 / Math.max(1, avgMs)),
      browserCallbacksPerSec: this.browserCallbacksPerSec,
      simulationUpdatesPerSec: this.simUpdatesPerSec,
      renderPassesPerFrame: this.avgRenderPassesPerFrame,
      onePercentLowFps: Math.round(1000 / Math.max(1, onePercentLowAvgMs)),
      p99Fps: Math.round(1000 / Math.max(1, p99Ms)),
      emaMs: Number(emaMs.toFixed(2)),
      medianMs: Number(medianMs.toFixed(2)),
      p95Ms: Number(p95Ms.toFixed(2)),
      p99Ms: Number(p99Ms.toFixed(2)),
      gpuAvailable,
      gpuMs:
        gpuAvailable && this.emaGpuMs !== null
          ? Number(this.emaGpuMs.toFixed(2))
          : null,
      gpuValidSamples: this.gpuValidSamples,
      gpuMissingSamples: this.gpuMissingSamples,
      gpuDisjointCount: this.gpuDisjointCount,
      physicsAvailable: false,
      physicsMs: null,
      physicsUpdatesPerSec: null,
      totalAdvanceMs:
        this.emaTotalAdvanceMs > 0
          ? Number(this.emaTotalAdvanceMs.toFixed(2))
          : null,
      cpuSimMs: detailed ? Number(this.emaCpuSimMs.toFixed(2)) : null,
      lightCpuMs:
        this.emaLightCpuMs > 0
          ? Number(this.emaLightCpuMs.toFixed(2))
          : null,
      frameCallbackMs:
        this.emaFrameCbMs > 0 ? Number(this.emaFrameCbMs.toFixed(2)) : null,
      unmeasuredAdvanceMs:
        this.emaUnmeasuredAdvanceMs > 0
          ? Number(this.emaUnmeasuredAdvanceMs.toFixed(2))
          : null,
      renderSubmitMs:
        this.emaRenderCpuMs > 0
          ? Number(this.emaRenderCpuMs.toFixed(2))
          : null,
      enemyAiMs: detailed ? Number(this.emaEnemyAiMs.toFixed(2)) : null,
      projectileMs: detailed ? Number(this.emaProjectileMs.toFixed(2)) : null,
      charAnimMs: detailed ? Number(this.emaCharAnimMs.toFixed(2)) : null,
      envAnimMs: detailed ? Number(this.emaEnvAnimMs.toFixed(2)) : null,
      reactCommitsPerSec:
        detailed || this.benchState === 'RECORDING'
          ? this.reactCommitsPerSec
          : null,
      reactCommitMs:
        detailed || this.benchState === 'RECORDING'
          ? this.emaReactCommitMs
          : null,
      drawCalls,
      triangles,
      activeMeshes: meshCount,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      programs: gl.info.programs?.length ?? 0,
      activeProjectiles: this.activeProjectiles,
      particleCount: this.particleCount,
      enemyCount: this.enemyCount,
      memoryUsedMB: memMb,
      loadingDurationMs: this.lastLoadingDurationMs,
      shaderPrepDurationMs: this.lastShaderPrepMs,
      firstPlayableFrameLatencyMs: this.lastFirstPlayableLatencyMs,
      longTaskSupported: this.longTaskSupported,
      loafSupported: this.loafSupported,
      recentLongTasksCount: this.longTasks.length,
      skippedCapTicksTotal: this.totalSkippedCapTicks,
      previewEnvDetected: this.previewEnvDetected,
      hardwareHint: this.hardwareHint,
      hardwareDiagnostics: hwDiag,
      samples: count,
      timestampIso: new Date().toISOString(),
    };
    this.latest = snap;

    if (IS_DEV_BUILD && typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__FRACTURED_PERF__ = snap;
    }
    if (this.benchState === 'RECORDING') {
      const selfDur = Math.max(0, nowMs() - selfT0);
      this.benchTelemetrySelfSamples += 1;
      this.benchTelemetrySelfSum += selfDur;
      if (selfDur > this.benchTelemetrySelfPeak) {
        this.benchTelemetrySelfPeak = selfDur;
      }
    }
    return snap;
  }

  exportBenchmarkReport(): string {
    if (!IS_DEV_BUILD) return '{}';
    if (this.benchCount > 0 || this.benchCompletedReport) {
      return JSON.stringify(this.buildBenchmarkReport(), null, 2);
    }
    return JSON.stringify(
      {
        version: 'APEX-VII-1.0',
        reportType: 'LIVE_TELEMETRY_SNAPSHOT',
        scenario: this.benchMeta.scenario,
        activeGameMode: this.benchMeta.activeGameMode,
        diagnosticOverrides: this.diagOverrides,
        loadingBenchmarks: [...this.loadingHistory],
        ...this.latest,
        benchmarkStatus: this.getBenchmarkStatus(),
      },
      null,
      2,
    );
  }
}

export const perfMonitor = new PerfMonitor();

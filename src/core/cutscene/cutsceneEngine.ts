import type {
  AtmospherePreset,
  CutsceneCameraState,
  CutscenePlaybackState,
  CutsceneScript,
  CutsceneStep,
} from './types';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

function lerpVec3(
  from: [number, number, number],
  to: [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)];
}

export function getEffectiveStepDuration(step: CutsceneStep, script: CutsceneScript, shortMode: boolean): number {
  if (!shortMode || step.waitForInput) {
    return step.durationSec;
  }
  const fullTotal = script.steps.reduce((acc, s) => acc + (s.waitForInput ? 0 : s.durationSec), 0);
  const targetShort = script.shortVersionDurationSec ?? Math.min(12, fullTotal);
  if (fullTotal <= 0) return step.durationSec;
  const ratio = Math.min(1, targetShort / fullTotal);
  return Math.max(0.8, Number((step.durationSec * ratio).toFixed(2)));
}

function buildCameraStateAtStep(
  script: CutsceneScript,
  stepIndex: number,
  stepElapsedSec: number,
  shortMode: boolean,
): CutsceneCameraState {
  const clampedIdx = Math.max(0, Math.min(script.steps.length - 1, stepIndex));
  const current = script.steps[clampedIdx];
  const prev = clampedIdx > 0 ? script.steps[clampedIdx - 1] : current;

  const fallbackPos: [number, number, number] = [0, 120, 320];
  const fallbackLook: [number, number, number] = [0, 60, 0];

  const hasExplicitKeyframes = Boolean(current.cameraEndPos || current.cameraEndLookAt);
  const fromPos = hasExplicitKeyframes
    ? (current.cameraPos ?? prev.cameraEndPos ?? prev.cameraPos ?? fallbackPos)
    : (prev.cameraEndPos ?? prev.cameraPos ?? current.cameraPos ?? fallbackPos);
  const toPos = hasExplicitKeyframes
    ? (current.cameraEndPos ?? current.cameraPos ?? fromPos)
    : (current.cameraPos ?? fromPos);

  const fromLook = hasExplicitKeyframes
    ? (current.cameraLookAt ?? prev.cameraEndLookAt ?? prev.cameraLookAt ?? fallbackLook)
    : (prev.cameraEndLookAt ?? prev.cameraLookAt ?? current.cameraLookAt ?? fallbackLook);
  const toLook = hasExplicitKeyframes
    ? (current.cameraEndLookAt ?? current.cameraLookAt ?? fromLook)
    : (current.cameraLookAt ?? fromLook);

  const dur = getEffectiveStepDuration(current, script, shortMode);
  const rawProgress = dur > 0 ? Math.max(0, Math.min(1, stepElapsedSec / dur)) : 1;
  const t = smoothstep(rawProgress);

  let atmospherePreset: AtmospherePreset = 'normal';
  for (let i = 0; i <= clampedIdx; i += 1) {
    const preset = script.steps[i].atmospherePreset;
    if (preset) atmospherePreset = preset;
  }

  const allowFreeLook = current.lockInput === false;
  const orbitYawOffset = (current.cameraOrbitDeltaYaw ?? 0) * t;
  const fromFov = current.fov ?? 46;
  const toFov = current.endFov ?? fromFov;

  return {
    cameraPos: lerpVec3(fromPos, toPos, t),
    cameraLookAt: lerpVec3(fromLook, toLook, t),
    orbitYawOffset,
    atmospherePreset,
    allowFreeLook,
    fov: lerp(fromFov, toFov, t),
    cutOnEnter: Boolean(current.cutOnEnter || clampedIdx === 0),
    stepId: current.id,
    stepProgress: rawProgress,
  };
}

export function createCutscenePlayback(
  script: CutsceneScript,
  shortMode = false,
): CutscenePlaybackState {
  const firstStep = script.steps[0];
  const waitingForInput = Boolean(firstStep.waitForInput);
  return {
    scriptId: script.id,
    stepIndex: 0,
    stepElapsedSec: 0,
    totalElapsedSec: 0,
    shortMode,
    waitingForInput,
    finished: false,
    currentStep: firstStep,
    cameraState: buildCameraStateAtStep(script, 0, 0, shortMode),
    triggeredAudioSteps: [],
  };
}

export function consumeStepAudioCue(
  playback: CutscenePlaybackState,
): { nextState: CutscenePlaybackState; cue: CutsceneStep['audioCue'] | null } {
  const step = playback.currentStep;
  if (!step.audioCue || playback.triggeredAudioSteps.includes(step.id)) {
    return { nextState: playback, cue: null };
  }
  return {
    cue: step.audioCue,
    nextState: {
      ...playback,
      triggeredAudioSteps: [...playback.triggeredAudioSteps, step.id],
    },
  };
}

export function stepCutscenePlayback(
  playback: CutscenePlaybackState,
  script: CutsceneScript,
  dtSec: number,
): CutscenePlaybackState {
  if (playback.finished) return playback;

  const safeDt = Math.max(0, dtSec);
  let stepIndex = playback.stepIndex;
  let stepElapsedSec = playback.stepElapsedSec + safeDt;
  const totalElapsedSec = playback.totalElapsedSec + safeDt;
  let waitingForInput = playback.waitingForInput;

  while (stepIndex < script.steps.length) {
    const step = script.steps[stepIndex];
    if (step.waitForInput) {
      const effectiveDur = getEffectiveStepDuration(step, script, playback.shortMode);
      if (stepElapsedSec >= effectiveDur) {
        stepElapsedSec = effectiveDur;
        waitingForInput = true;
        break;
      }
      break;
    }

    const dur = getEffectiveStepDuration(step, script, playback.shortMode);
    if (stepElapsedSec < dur) {
      waitingForInput = false;
      break;
    }

    stepElapsedSec -= dur;
    if (stepIndex === script.steps.length - 1) {
      return {
        ...playback,
        stepIndex,
        stepElapsedSec: dur,
        totalElapsedSec,
        waitingForInput: false,
        finished: true,
        currentStep: step,
        cameraState: buildCameraStateAtStep(script, stepIndex, dur, playback.shortMode),
      };
    }
    stepIndex += 1;
    waitingForInput = Boolean(script.steps[stepIndex].waitForInput);
  }

  const currentStep = script.steps[stepIndex];
  return {
    ...playback,
    stepIndex,
    stepElapsedSec,
    totalElapsedSec,
    waitingForInput,
    finished: false,
    currentStep,
    cameraState: buildCameraStateAtStep(script, stepIndex, stepElapsedSec, playback.shortMode),
  };
}

export function advanceCutsceneWaitpoint(
  playback: CutscenePlaybackState,
  script: CutsceneScript,
): CutscenePlaybackState {
  if (playback.finished) return playback;
  if (playback.stepIndex >= script.steps.length - 1) {
    const last = script.steps[script.steps.length - 1];
    const dur = getEffectiveStepDuration(last, script, playback.shortMode);
    return {
      ...playback,
      stepElapsedSec: dur,
      waitingForInput: false,
      finished: true,
      currentStep: last,
      cameraState: buildCameraStateAtStep(script, playback.stepIndex, dur, playback.shortMode),
    };
  }
  const nextIndex = playback.stepIndex + 1;
  const nextStep = script.steps[nextIndex];
  return {
    ...playback,
    stepIndex: nextIndex,
    stepElapsedSec: 0,
    waitingForInput: Boolean(nextStep.waitForInput),
    finished: false,
    currentStep: nextStep,
    cameraState: buildCameraStateAtStep(script, nextIndex, 0, playback.shortMode),
  };
}

export function skipCutscenePlayback(
  playback: CutscenePlaybackState,
  script: CutsceneScript,
): CutscenePlaybackState {
  if (!script.skippable) return playback;
  const lastIndex = script.steps.length - 1;
  const lastStep = script.steps[lastIndex];
  const dur = getEffectiveStepDuration(lastStep, script, playback.shortMode);
  return {
    ...playback,
    stepIndex: lastIndex,
    stepElapsedSec: dur,
    waitingForInput: false,
    finished: true,
    currentStep: lastStep,
    cameraState: buildCameraStateAtStep(script, lastIndex, dur, playback.shortMode),
  };
}

import type { z } from 'zod';
import type { CutsceneScriptSchema, CutsceneStepSchema } from '../quests/schemas';

export type CutsceneStep = z.infer<typeof CutsceneStepSchema>;
export type CutsceneScript = z.infer<typeof CutsceneScriptSchema>;

export type AtmospherePreset = NonNullable<CutsceneStep['atmospherePreset']>;
export type CutsceneAudioCue = NonNullable<CutsceneStep['audioCue']>;

export interface CutsceneCameraState {
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
  orbitYawOffset: number;
  atmospherePreset: AtmospherePreset;
  allowFreeLook: boolean;
  fov?: number;
  cutOnEnter?: boolean;
  stepId?: string;
  stepProgress?: number;
  vignetteStrength?: number;
  blurAmount?: number;
}

export interface CutscenePlaybackState {
  scriptId: string;
  stepIndex: number;
  stepElapsedSec: number;
  totalElapsedSec: number;
  shortMode: boolean;
  waitingForInput: boolean;
  finished: boolean;
  currentStep: CutsceneStep;
  cameraState: CutsceneCameraState;
  triggeredAudioSteps: string[];
}

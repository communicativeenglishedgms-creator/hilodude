// Backwards-compatible facade re-exporting SoundCueType and JudgeRigEngine
export {
  JudgeRigEngine,
  JudgeRigEngine as GestureScheduler,
  createInitialJudgePose,
  type SoundCueType,
  type JudgeBehaviourState,
  type SubActionId,
  type JudgeRigPose,
  type EngineDebugOverride,
  type EngineTelemetry,
} from './JudgeRigEngine';

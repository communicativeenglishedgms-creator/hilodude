import type { IdleHabit, InterviewState, MouthBeakShape } from '@/src/constants/animalCast';
import { AnimalInterviewScene } from './AnimalInterviewScene';

export interface ProfessorOwlSceneProps {
  state?: InterviewState;
  beakShape?: MouthBeakShape;
  forcedHabit?: IdleHabit | null;
  reducedMotion?: boolean;
  className?: string;
}

/** Compatibility wrapper rendering Hoot (wise owl) inside the shared full-bleed animal scene. */
export function ProfessorOwlScene({
  state = 'idle',
  beakShape = 'closed',
  forcedHabit = null,
  reducedMotion = false,
  className = '',
}: ProfessorOwlSceneProps) {
  return (
    <AnimalInterviewScene
      animalId="hoot"
      state={state}
      mouthShape={beakShape}
      forcedHabit={forcedHabit}
      reducedMotion={reducedMotion}
      className={className}
    />
  );
}

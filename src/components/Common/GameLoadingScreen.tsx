import { ThinLoadingBar } from './ThinLoadingBar';

interface GameLoadingScreenProps {
  progress?: number;
}

export function GameLoadingScreen({ progress }: GameLoadingScreenProps) {
  return <ThinLoadingBar progress={progress} label="Loading" />;
}

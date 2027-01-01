import { ThinLoadingBar } from './ThinLoadingBar';

interface SimpleSpinnerProps {
  label?: string;
  fullScreen?: boolean;
}

export function SimpleSpinner({ label }: SimpleSpinnerProps) {
  return <ThinLoadingBar label={label || 'Loading'} />;
}

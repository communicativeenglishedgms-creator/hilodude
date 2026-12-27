import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  onRetry: () => void;
  onBack: () => void;
  label?: string;
}

interface State {
  hasError: boolean;
  message: string;
}

export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong while opening this movie.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[cinema-error-boundary]', error?.message, info?.componentStack?.slice(0, 300));
  }

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onRetry();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="fixed inset-0 z-50 bg-[#0A0F1A] text-slate-100 flex flex-col items-center justify-center p-6 text-center gap-4"
        >
          <AlertTriangle className="w-10 h-10 text-amber-400" />
          <h2 className="font-display font-bold text-xl">
            {this.props.label || 'Could not open this scene'}
          </h2>
          <p className="text-sm text-slate-300 max-w-md">{this.state.message}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={this.props.onBack}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

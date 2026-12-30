import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado al renderizar la escena 3D.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary capturó un error en la vista 3D:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#14171d] p-8 text-center">
          <div className="max-w-md rounded-xl border border-white/10 bg-[#1c2028] p-6">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#3a2224] text-[#f29b9b]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h2 className="font-display text-base font-semibold text-white">
              No se pudo mostrar el modelo 3D
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#e8b0a3] px-4 py-2 text-sm font-medium text-[#18161a] transition-colors hover:bg-[#f0c2b7] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Volver al maniquí de referencia
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

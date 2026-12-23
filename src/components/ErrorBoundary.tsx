import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = 'An unexpected error occurred while rendering this view.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error) displayMessage = parsed.error;
    } catch {
      if (error.message && error.message.length < 180) {
        displayMessage = error.message;
      }
    }
    return { hasError: true, message: displayMessage };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5E5E7] rounded-2xl p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#FFF3E8] text-[#FF6B00] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0D0D0D] mb-2">
              Something went wrong
            </h1>
            <p className="text-sm text-[#52525B] mb-6 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D0D0D] text-white text-sm font-semibold hover:bg-[#262629] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

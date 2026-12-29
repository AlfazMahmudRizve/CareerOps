'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  onResetDraft?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[ErrorBoundary] Caught rendering error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-red-500/20 bg-zinc-900/90 text-zinc-200 max-w-md mx-auto my-8"
        >
          <AlertTriangle className="h-10 w-10 text-amber-400 mb-3" />
          <h2 className="text-lg font-bold text-white mb-2">
            {this.props.title || 'Preview temporarily unavailable'}
          </h2>
          <p className="text-sm text-zinc-400 mb-5">
            {this.props.description ||
              'Something went wrong while rendering this panel. Your edits are safe—retry or reset the draft below.'}
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Try Again
            </button>
            {this.props.onResetDraft && (
              <button
                type="button"
                onClick={() => {
                  this.props.onResetDraft?.();
                  this.setState({ hasError: false });
                }}
                className="px-4 py-2 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-200 font-medium text-sm transition-colors"
              >
                Reset Saved Draft
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

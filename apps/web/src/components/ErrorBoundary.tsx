'use client';

import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Something went wrong',
    };
  }

  public override componentDidCatch(error: Error): void {
    console.error('[Karawowke UI] ErrorBoundary caught:', error);
  }

  public override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="stage-backdrop flex min-h-dvh items-center justify-center p-6">
          <div className="jukebox-card max-w-sm rounded-3xl p-7 text-center">
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#fffaf4]">
              {this.props.fallbackTitle ?? 'Oops'}
            </h2>
            {this.state.errorMessage && (
              <p className="mt-2 text-sm text-[#baa8d6]">{this.state.errorMessage}</p>
            )}
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMessage: null })}
              className="sing-btn sing-btn-pink mt-5 inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-[family-name:var(--font-display)] text-sm font-bold active:translate-y-0.5"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

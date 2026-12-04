import React from 'react';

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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const rawMessage = error instanceof Error ? error.message : String(error);
    return {
      hasError: true,
      message: rawMessage,
    };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo): void {
    console.error('Maison Shamima ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyDetail =
      'An unexpected session interruption occurred while synchronising your Maison Shamima profile.';
    try {
      const parsed = JSON.parse(this.state.message) as {
        error?: string;
        operationType?: string;
      };
      if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        friendlyDetail =
          'Your session lacks permission for this action. Please sign in with your verified Google account and try again.';
      }
    } catch {
      // Plain error message
    }

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F4EC] px-6 text-center text-[#14120F]">
        <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
        <h1 className="mt-4 font-display text-4xl text-[#14120F]">
          Atelier Session Notice
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-[#594630]">
          {friendlyDetail}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-8 border border-[#14120F] bg-[#14120F] px-7 py-3 text-xs tracking-[0.2em] uppercase text-[#F8F4EC] transition-colors hover:bg-[#29211C] cursor-pointer"
        >
          Return to Maison Shamima
        </button>
      </div>
    );
  }
}

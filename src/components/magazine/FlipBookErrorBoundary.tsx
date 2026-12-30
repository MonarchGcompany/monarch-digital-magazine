import { Component, type ErrorInfo, type ReactNode } from 'react';

interface FlipBookErrorBoundaryProps {
  onErrorFallback: () => void;
  fallback: ReactNode;
  children: ReactNode;
}

interface FlipBookErrorBoundaryState {
  hasError: boolean;
}

export class FlipBookErrorBoundary extends Component<
  FlipBookErrorBoundaryProps,
  FlipBookErrorBoundaryState
> {
  state: FlipBookErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): FlipBookErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onErrorFallback();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

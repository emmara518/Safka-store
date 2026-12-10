import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from './ui';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-white p-6 text-center"
        >
          <div className="max-w-md rounded-2xl border border-[#E8E8E8] bg-[#F7F7F7] p-8 space-y-4">
            <AlertTriangle className="w-10 h-10 text-[#D93636] mx-auto" />
            <h1 className="text-lg font-extrabold text-[#171717]">حدث خطأ غير متوقع</h1>
            <p className="text-sm text-neutral-600">
              نعتذر عن هذا الخلل. يرجى إعادة تحميل الصفحة للمتابعة.
            </p>
            <Button
              variant="primary"
              size="md"
              onClick={() => window.location.reload()}
            >
              إعادة تحميل الصفحة
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

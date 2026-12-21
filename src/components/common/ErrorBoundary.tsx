import React from 'react';
import { IconAlertCircleFilled, IconRefresh } from '@tabler/icons-react';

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

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Terjadi kesalahan tak terduga pada aplikasi:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F1E8] text-[#292D29] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-[#E0D8C8] rounded-xl p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#FDF2F2] text-[#9E2A2B] flex items-center justify-center mx-auto">
              <IconAlertCircleFilled size={26} />
            </div>
            <h1 className="text-xl font-bold text-[#103629]">Terjadi Kendala Aplikasi</h1>
            <p className="text-sm text-[#565B56] leading-relaxed">
              Halaman mengalami gangguan sementara saat ditampilkan. Silakan muat ulang browser untuk
              melanjutkan.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#174D38] hover:bg-[#103629] rounded-lg transition-colors cursor-pointer"
            >
              <IconRefresh size={16} />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

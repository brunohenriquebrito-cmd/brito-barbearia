import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Erro inesperado ao carregar o painel.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#111110] text-[#F5F3EE] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-white/15 bg-[#181715] p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#F5F3EE]">
              Não foi possível concluir a operação
            </h2>
            <p className="text-sm text-[#A8A29E]">
              Ocorreu uma falha de permissão ou conexão ao acessar os dados. Verifique sua conta
              Google conectada e tente novamente.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                this.props.onReset?.();
              }}
              className="rounded-lg bg-[#C98A3A] px-4 py-2 text-xs font-semibold text-[#111110] hover:bg-[#D99B4A]"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

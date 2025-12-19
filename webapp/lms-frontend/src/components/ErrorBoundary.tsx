import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Card, CardBody, Button } from './ui';
import { FaExclamationTriangle } from 'react-icons/fa';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({
      error,
      errorInfo
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div style={{
          padding: 'var(--spacing-4)',
          maxWidth: '600px',
          margin: '0 auto',
          minHeight: '50vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Card>
            <CardBody style={{ textAlign: 'center', padding: 'var(--spacing-6)' }}>
              <div style={{
                fontSize: 'var(--font-size-4xl)',
                color: 'var(--color-error)',
                marginBottom: 'var(--spacing-4)'
              }}>
                <FaExclamationTriangle />
              </div>
              
              <h2 style={{
                fontSize: 'var(--font-size-xl)',
                fontWeight: 'var(--font-weight-bold)',
                marginBottom: 'var(--spacing-2)',
                color: 'var(--color-text-primary)'
              }}>
                Coś poszło nie tak
              </h2>
              
              <p style={{
                fontSize: 'var(--font-size-base)',
                color: 'var(--color-text-secondary)',
                marginBottom: 'var(--spacing-4)'
              }}>
                Wystąpił nieoczekiwany błąd. Spróbuj odświeżyć stronę lub skontaktuj się z administratorem.
              </p>

              {import.meta.env.DEV && this.state.error && (
                <details style={{
                  marginBottom: 'var(--spacing-4)',
                  textAlign: 'left',
                  backgroundColor: 'var(--color-bg-secondary)',
                  padding: 'var(--spacing-3)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--font-size-sm)'
                }}>
                  <summary style={{ cursor: 'pointer', marginBottom: 'var(--spacing-2)' }}>
                    Szczegóły błędu (tylko w trybie deweloperskim)
                  </summary>
                  <pre style={{
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    color: 'var(--color-error)',
                    marginTop: 'var(--spacing-2)'
                  }}>
                    {this.state.error.toString()}
                    {this.state.errorInfo?.componentStack}
                  </pre>
                </details>
              )}

              <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'center' }}>
                <Button
                  variant="primary"
                  onClick={this.handleReset}
                >
                  Spróbuj ponownie
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => window.location.href = '/'}
                >
                  Wróć do strony głównej
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;





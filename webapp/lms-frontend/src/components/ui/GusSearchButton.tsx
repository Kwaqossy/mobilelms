import React, { useState } from 'react';
import { FaSearch, FaSpinner } from 'react-icons/fa';
import Button from './Button';
import { api } from '../../services/api';

export interface GusSearchButtonProps {
  type: 'ten' | 'regon' | 'rbe';
  query: string;
  onSuccess: (data: Record<string, unknown>) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
  className?: string;
}

const GusSearchButton: React.FC<GusSearchButtonProps> = ({
  type,
  query,
  onSuccess,
  onError,
  disabled = false,
  className = ''
}) => {
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!query || query.trim().length === 0) {
      onError?.('Wprowadź wartość do wyszukania');
      return;
    }

    setLoading(true);
    try {
      const result = await api.searchGus(type, query.trim());
      
      if (result.success && result.data && result.data.length > 0) {
        // Jeśli jest wiele wyników, użyj pierwszego
        onSuccess(result.data[0]);
      } else if (result.warning) {
        onError?.(result.warning);
      } else {
        onError?.('Nie znaleziono danych w bazie GUS');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Błąd podczas wyszukiwania w GUS';
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={handleSearch}
      disabled={disabled || loading || !query || query.trim().length === 0}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--spacing-2)',
        minWidth: 'auto'
      }}
    >
      {loading ? (
        <>
          <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}><FaSpinner /></span>
          <span>Szukam...</span>
        </>
      ) : (
        <>
          <FaSearch />
          <span>Szukaj w GUS</span>
        </>
      )}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </Button>
  );
};

export default GusSearchButton;




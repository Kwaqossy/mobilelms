import React, { useState, useEffect } from 'react';
import { FaSearch, FaSpinner, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import Input from './Input';
import Button from './Button';
import { api } from '../../services/api';

export interface GusSearchInputProps {
  type: 'ten' | 'regon' | 'rbe';
  value: string;
  onChange: (value: string) => void;
  onSuccess: (data: Record<string, unknown>) => void;
  onError?: (error: string) => void;
  placeholder?: string;
  label?: string;
  required?: boolean;
  autoSearch?: boolean; // Auto-search po wpisaniu pełnego NIP (10 cyfr)
  className?: string;
}

const GusSearchInput: React.FC<GusSearchInputProps> = ({
  type,
  value,
  onChange,
  onSuccess,
  onError,
  placeholder,
  label,
  required = false,
  autoSearch = false,
  className = ''
}) => {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  const typeLabels = {
    ten: { label: 'NIP', placeholder: '1234567890', length: 10 },
    regon: { label: 'REGON', placeholder: '123456789', length: 9 },
    rbe: { label: 'Numer rejestru', placeholder: 'KRS 123456', length: 0 }
  };

  const typeInfo = typeLabels[type];

  // Auto-search dla NIP (10 cyfr)
  useEffect(() => {
    if (autoSearch && type === 'ten' && value.replace(/\D/g, '').length === 10 && status === 'idle') {
      const timer = setTimeout(() => {
        handleSearch();
      }, 500); // Debounce 500ms
      return () => clearTimeout(timer);
    }
  }, [value, autoSearch, type, status]);

  const handleSearch = async () => {
    const cleanValue = value.replace(/\D/g, '');
    
    console.log(`[GusSearchInput] Starting search - type: ${type}, value: ${value}, cleanValue: ${cleanValue}`);
    
    if (!cleanValue || cleanValue.length === 0) {
      const msg = 'Wprowadź wartość do wyszukania';
      console.warn(`[GusSearchInput] ${msg}`);
      onError?.(msg);
      return;
    }

    if (type === 'ten' && cleanValue.length !== 10) {
      const msg = 'NIP musi składać się z 10 cyfr';
      console.warn(`[GusSearchInput] ${msg} - actual length: ${cleanValue.length}`);
      onError?.(msg);
      return;
    }

    if (type === 'regon' && cleanValue.length !== 9 && cleanValue.length !== 14) {
      const msg = 'REGON musi składać się z 9 lub 14 cyfr';
      console.warn(`[GusSearchInput] ${msg} - actual length: ${cleanValue.length}`);
      onError?.(msg);
      return;
    }

    setLoading(true);
    setStatus('idle');
    setStatusMessage('');

    try {
      console.log(`[GusSearchInput] Calling api.searchGus(${type}, ${cleanValue})`);
      const result = await api.searchGus(type, cleanValue);
      console.log(`[GusSearchInput] API response:`, result);
      
      if (result.success && result.data && result.data.length > 0) {
        // Jeśli jest wiele wyników, użyj pierwszego (główna siedziba)
        const companyData = result.data[0];
        console.log(`[GusSearchInput] SUCCESS - Found company:`, companyData.lastname || companyData.name);
        setStatus('success');
        setStatusMessage('Firma znaleziona w bazie GUS');
        onSuccess(companyData);
      } else if (result.warning) {
        console.warn(`[GusSearchInput] WARNING: ${result.warning}`);
        setStatus('error');
        setStatusMessage(result.warning);
        onError?.(result.warning);
      } else {
        console.warn(`[GusSearchInput] No data found - result:`, result);
        setStatus('error');
        const msg = 'Nie znaleziono danych w bazie GUS';
        setStatusMessage(msg);
        onError?.(msg);
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Błąd podczas wyszukiwania w GUS';
      console.error(`[GusSearchInput] ERROR:`, error);
      console.error(`[GusSearchInput] Error message:`, errorMessage);
      if (error instanceof Error) {
        console.error(`[GusSearchInput] Error stack:`, error.stack);
      }
      
      // Lepsze komunikaty błędów
      let userMessage = errorMessage;
      if (errorMessage.includes('Unauthorized') || errorMessage.includes('401')) {
        userMessage = 'Brak autoryzacji. Zaloguj się ponownie.';
      } else if (errorMessage.includes('Bad REGON API user key')) {
        userMessage = 'Błąd konfiguracji GUS API. Skontaktuj się z administratorem.';
      } else if (errorMessage.includes('No data found')) {
        userMessage = 'Nie znaleziono danych w bazie GUS dla podanego NIP/REGON.';
      } else if (errorMessage.includes('fetch') || errorMessage.includes('network')) {
        userMessage = 'Błąd połączenia z serwerem. Sprawdź połączenie internetowe.';
      }
      
      setStatus('error');
      setStatusMessage(userMessage);
      onError?.(userMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !loading) {
      handleSearch();
    }
  };

  return (
    <div className={`gus-search-input ${className}`} style={{ marginBottom: 'var(--spacing-4)' }}>
      {label && (
        <label style={{
          display: 'block',
          marginBottom: 'var(--spacing-2)',
          fontSize: 'var(--font-size-base)',
          fontWeight: 'var(--font-weight-semibold)',
          color: 'var(--color-text-primary)'
        }}>
          {label} {required && <span style={{ color: 'var(--color-error)' }}>*</span>}
        </label>
      )}

      <div style={{
        display: 'flex',
        gap: 'var(--spacing-2)',
        alignItems: 'flex-start'
      }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Input
            type="text"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setStatus('idle');
              setStatusMessage('');
            }}
            onKeyPress={handleKeyPress}
            placeholder={placeholder || typeInfo.placeholder}
            required={required}
            disabled={loading}
            style={{
              paddingRight: status !== 'idle' ? '40px' : undefined
            }}
          />
          
          {/* Status icon */}
          {status === 'success' && (
            <div style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-success)',
              display: 'flex',
              alignItems: 'center'
            }}>
              <FaCheckCircle />
            </div>
          )}
          {status === 'error' && (
            <div style={{
              position: 'absolute',
              right: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-error)',
              display: 'flex',
              alignItems: 'center'
            }}>
              <FaExclamationTriangle />
            </div>
          )}
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={handleSearch}
          disabled={loading || !value || value.trim().length === 0}
          style={{
            minWidth: '120px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--spacing-2)'
          }}
        >
          {loading ? (
            <>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>
                <FaSpinner />
              </span>
              <span>Szukam...</span>
            </>
          ) : (
            <>
              <FaSearch />
              <span>Szukaj</span>
            </>
          )}
        </Button>
      </div>

      {/* Status message */}
      {statusMessage && (
        <div style={{
          marginTop: 'var(--spacing-2)',
          fontSize: 'var(--font-size-sm)',
          color: status === 'success' ? 'var(--color-success)' : 'var(--color-error)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-1)',
          animation: 'fadeIn 0.3s ease-in'
        }}>
          {status === 'success' ? <FaCheckCircle /> : <FaExclamationTriangle />}
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Info text */}
      <div style={{
        marginTop: 'var(--spacing-1)',
        fontSize: 'var(--font-size-xs)',
        color: 'var(--color-text-secondary)'
      }}>
        {type === 'ten' && 'Wpisz 10-cyfrowy NIP i naciśnij Enter lub kliknij "Szukaj"'}
        {type === 'regon' && 'Wpisz 9 lub 14-cyfrowy REGON'}
        {type === 'rbe' && 'Wpisz numer w rejestrze (np. KRS 123456)'}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default GusSearchInput;




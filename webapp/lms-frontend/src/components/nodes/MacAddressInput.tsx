import React, { useState } from 'react';
import { FaCamera, FaTrash, FaTimes } from 'react-icons/fa';
import { Button } from '../ui';
import BarcodeScanner from '../scanner/BarcodeScanner';
import { formatMACAddress, validateMACAddress } from '../../utils/nodeValidation';

export interface MacAddressInputProps {
  value: string;
  onChange: (value: string) => void;
  onRemove?: () => void;
  showRemove?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
}

const MacAddressInput: React.FC<MacAddressInputProps> = ({
  value,
  onChange,
  onRemove,
  showRemove = false,
  disabled = false,
  autoFocus = false,
  placeholder = 'AA:BB:CC:DD:EE:FF'
}) => {
  const [showScanner, setShowScanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);

  const handleChange = (newValue: string) => {
    // Format MAC address as user types
    const formatted = formatMACAddress(newValue);
    onChange(formatted);

    // Clear error on change
    if (error) {
      setError(null);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Validate on blur if value is not empty
    if (value.trim()) {
      const validation = validateMACAddress(value);
      if (!validation.isValid) {
        setError(validation.error || null);
      }
    }
  };

  const handleScan = (decodedText: string) => {
    // Try to extract MAC address from scanned text
    // Could be just the MAC or could be a longer string containing MAC
    const macPattern = /([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})/;
    const match = decodedText.match(macPattern);

    if (match) {
      handleChange(match[0]);
    } else {
      // Try to format the scanned text as MAC
      handleChange(decodedText);
    }

    setShowScanner(false);
  };

  return (
    <div style={{ marginBottom: 'var(--spacing-2)' }}>
      <div style={{
        display: 'flex',
        gap: 'var(--spacing-2)',
        alignItems: 'flex-start'
      }}>
        <div style={{ flex: 1 }}>
          <input
            type="text"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={handleBlur}
            disabled={disabled}
            autoFocus={autoFocus}
            placeholder={placeholder}
            maxLength={17}
            style={{
              width: '100%',
              padding: 'var(--spacing-3)',
              borderRadius: 'var(--radius-md)',
              border: `1px solid ${error ? 'var(--color-error)' : isFocused ? 'var(--color-primary)' : 'var(--color-border)'}`,
              backgroundColor: disabled ? 'var(--color-bg-secondary)' : 'var(--color-bg-primary)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--font-size-base)',
              fontFamily: 'var(--font-family-mono)',
              outline: 'none',
              transition: 'border-color var(--transition-fast)',
              minHeight: 'var(--touch-target-min)'
            }}
          />
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowScanner(true)}
          disabled={disabled}
          title="Skanuj kod MAC"
          style={{
            minWidth: 'var(--touch-target-min)',
            minHeight: 'var(--touch-target-min)',
            padding: 'var(--spacing-2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <FaCamera size={18} />
        </Button>

        {showRemove && onRemove && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRemove}
            disabled={disabled}
            title="Usuń adres MAC"
            style={{
              minWidth: 'var(--touch-target-min)',
              minHeight: 'var(--touch-target-min)',
              padding: 'var(--spacing-2)',
              color: 'var(--color-error)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <FaTrash size={18} />
          </Button>
        )}
      </div>

      {error && (
        <div style={{
          color: 'var(--color-error)',
          fontSize: 'var(--font-size-sm)',
          marginTop: 'var(--spacing-1)',
          paddingLeft: 'var(--spacing-1)'
        }}>
          {error}
        </div>
      )}

      {/* Scanner Modal */}
      {showScanner && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.9)',
            zIndex: 'var(--z-index-modal)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--spacing-4)',
            paddingTop: 'calc(var(--spacing-4) + env(safe-area-inset-top))',
            paddingBottom: 'calc(var(--spacing-4) + env(safe-area-inset-bottom))'
          }}
          onClick={() => setShowScanner(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '500px',
              backgroundColor: 'var(--color-surface)',
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-xl)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: 'var(--spacing-4)',
              borderBottom: '1px solid var(--color-border)'
            }}>
              <h3 style={{
                margin: 0,
                fontSize: 'var(--font-size-lg)',
                fontWeight: 'var(--font-weight-semibold)',
                color: 'var(--color-text-primary)'
              }}>
                Skanuj adres MAC
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowScanner(false)}
                style={{
                  minWidth: 'var(--touch-target-min)',
                  minHeight: 'var(--touch-target-min)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <FaTimes size={20} />
              </Button>
            </div>

            {/* Scanner Body */}
            <div style={{ padding: 'var(--spacing-4)' }}>
              <BarcodeScanner
                onScan={handleScan}
                onError={(error) => console.error('Scanner error:', error)}
              />
              <div style={{
                marginTop: 'var(--spacing-4)',
                padding: 'var(--spacing-3)',
                backgroundColor: 'var(--color-bg-secondary)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-text-secondary)',
                textAlign: 'center'
              }}>
                Zeskanuj kod kreskowy lub QR kod zawierający adres MAC urządzenia
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MacAddressInput;

import React from 'react';
import Input from './Input';
import Button from './Button';
import { FaMapMarkerAlt, FaTrash } from 'react-icons/fa';

export interface AddressData {
  location_address_type?: number; // 0 = POSTAL, 1 = BILLING, 2 = LOCATION, etc.
  location_street_name?: string;
  location_house?: string;
  location_flat?: string;
  location_zip?: string;
  location_city_name?: string;
  location_state_name?: string;
  location_country_id?: number;
  location_postoffice?: string;
  location_longitude?: number | null;
  location_latitude?: number | null;
}

export interface AddressFormProps {
  address: AddressData;
  onChange: (address: AddressData) => void;
  onRemove?: () => void;
  onGetLocation?: () => void;
  addressType?: number;
  showRemove?: boolean;
  className?: string;
}

const AddressForm: React.FC<AddressFormProps> = ({
  address,
  onChange,
  onRemove,
  onGetLocation,
  addressType = 1, // Default: BILLING_ADDRESS
  showRemove = false,
  className = ''
}) => {
  const updateField = (field: keyof AddressData, value: string | number | null) => {
    onChange({
      ...address,
      [field]: value,
      location_address_type: addressType
    });
  };

  const addressTypeLabels: Record<number, string> = {
    0: 'Adres korespondencyjny',
    1: 'Adres rozliczeniowy',
    2: 'Adres lokalizacji',
    3: 'Domyślny adres lokalizacji',
    4: 'Adres odbiorcy'
  };

  return (
    <div className={`address-form ${className}`} style={{ marginBottom: 'var(--spacing-4)' }}>
      {addressTypeLabels[addressType] && (
        <div style={{
          marginBottom: 'var(--spacing-2)',
          fontSize: 'var(--font-size-sm)',
          fontWeight: 'var(--font-weight-medium)',
          color: 'var(--color-text-secondary)'
        }}>
          {addressTypeLabels[addressType]}
        </div>
      )}

      <div style={{ display: 'grid', gap: 'var(--spacing-3)' }}>
        {/* Ulica */}
        <div>
          <label style={{
            display: 'block',
            marginBottom: 'var(--spacing-1)',
            fontSize: '0.75rem',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: 'var(--color-text-secondary)'
          }}>
            Ulica
          </label>
          <Input
            type="text"
            value={address.location_street_name || ''}
            onChange={(e) => updateField('location_street_name', e.target.value)}
            placeholder="np. ul. Testowa"
            style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }}
          />
        </div>

        {/* Numer domu i mieszkania w jednym rzędzie */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-3)' }}>
          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--spacing-1)',
              fontSize: '0.75rem',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--color-text-secondary)'
            }}>
              Numer domu
            </label>
            <Input
              type="text"
              value={address.location_house || ''}
              onChange={(e) => updateField('location_house', e.target.value)}
              placeholder="1"
              style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }}
            />
          </div>
          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--spacing-1)',
              fontSize: '0.75rem',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--color-text-secondary)'
            }}>
              Numer mieszkania
            </label>
            <Input
              type="text"
              value={address.location_flat || ''}
              onChange={(e) => updateField('location_flat', e.target.value)}
              placeholder="2"
              style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }}
            />
          </div>
        </div>

        {/* Kod pocztowy i miasto w jednym rzędzie */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 'var(--spacing-3)' }}>
          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--spacing-1)',
              fontSize: '0.75rem',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--color-text-secondary)'
            }}>
              Kod pocztowy *
            </label>
            <Input
              type="text"
              value={address.location_zip || ''}
              onChange={(e) => updateField('location_zip', e.target.value)}
              placeholder="00-000"
              required
              style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }}
            />
          </div>
          <div>
            <label style={{
              display: 'block',
              marginBottom: 'var(--spacing-1)',
              fontSize: '0.75rem',
              fontWeight: '600',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--color-text-secondary)'
            }}>
              Miasto *
            </label>
            <Input
              type="text"
              value={address.location_city_name || ''}
              onChange={(e) => updateField('location_city_name', e.target.value)}
              placeholder="Warszawa"
              required
              style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }}
            />
          </div>
        </div>

        {/* Województwo */}
        <div>
          <label style={{
            display: 'block',
            marginBottom: 'var(--spacing-1)',
            fontSize: '0.75rem',
            fontWeight: '600',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: 'var(--color-text-secondary)'
          }}>
            Województwo
          </label>
          <Input
            type="text"
            value={address.location_state_name || ''}
            onChange={(e) => updateField('location_state_name', e.target.value)}
            placeholder="mazowieckie"
            style={{ backgroundColor: 'var(--color-surface-variant)', border: '1px solid var(--color-border)' }}
          />
        </div>

        {/* Przyciski akcji */}
        <div style={{
          display: 'flex',
          gap: 'var(--spacing-2)',
          justifyContent: showRemove ? 'space-between' : 'flex-end',
          marginTop: 'var(--spacing-2)'
        }}>
          {showRemove && onRemove && (
            <Button
              type="button"
              variant="error"
              size="sm"
              onClick={onRemove}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-2)' }}
            >
              <FaTrash />
              <span>Usuń adres</span>
            </Button>
          )}

          {onGetLocation && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onGetLocation}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--spacing-2)' }}
            >
              <FaMapMarkerAlt />
              <span>Pobierz lokalizację GPS</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AddressForm;




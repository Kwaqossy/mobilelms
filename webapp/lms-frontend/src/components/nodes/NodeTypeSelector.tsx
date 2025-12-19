import React from 'react';
import type { NodeType } from './nodeTypeOptions';
import { NODE_TYPE_OPTIONS } from './nodeTypeOptions';

export interface NodeTypeSelectorProps {
  value: NodeType;
  onChange: (type: NodeType) => void;
  error?: string;
  disabled?: boolean;
}

const NodeTypeSelector: React.FC<NodeTypeSelectorProps> = ({
  value,
  onChange,
  error,
  disabled = false
}) => {
  return (
    <div>
      <label style={{
        display: 'block',
        marginBottom: 'var(--spacing-1)',
        fontSize: 'var(--font-size-sm)',
        fontWeight: 'var(--font-weight-medium)',
        color: 'var(--color-text-primary)'
      }}>
        Typ urządzenia *
      </label>

      <select
        value={value}
        onChange={(e) => onChange(e.target.value as NodeType)}
        disabled={disabled}
        className="form-select"
        style={{
          border: `1px solid ${error ? 'var(--color-error)' : 'var(--color-border)'}`,
          cursor: disabled ? 'not-allowed' : 'pointer',
          outline: 'none',
          transition: 'border-color var(--transition-fast)'
        }}
        onFocus={(e) => {
          if (!error) {
            e.currentTarget.style.borderColor = 'var(--color-primary)';
          }
        }}
        onBlur={(e) => {
          if (!error) {
            e.currentTarget.style.borderColor = 'var(--color-border)';
          }
        }}
      >
        <option value="">Wybierz typ urządzenia</option>
        {NODE_TYPE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {error && (
        <div style={{
          color: 'var(--color-error)',
          fontSize: 'var(--font-size-sm)',
          marginTop: 'var(--spacing-1)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-1)'
        }}>
          {error}
        </div>
      )}

      {value && !error && (
        <div style={{
          marginTop: 'var(--spacing-2)',
          padding: 'var(--spacing-2)',
          backgroundColor: 'var(--color-bg-secondary)',
          borderRadius: 'var(--radius-sm)',
          fontSize: 'var(--font-size-sm)',
          color: 'var(--color-text-secondary)',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--spacing-2)'
        }}>
          {NODE_TYPE_OPTIONS.find(opt => opt.value === value)?.icon}
          <span>{NODE_TYPE_OPTIONS.find(opt => opt.value === value)?.description}</span>
        </div>
      )}
    </div>
  );
};

export default NodeTypeSelector;

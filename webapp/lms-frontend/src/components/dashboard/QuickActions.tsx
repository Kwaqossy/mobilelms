import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaQrcode, FaMapMarkedAlt, FaNetworkWired } from 'react-icons/fa';
import AddDropdown from './AddDropdown';

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: () => void;
  color?: 'primary' | 'success' | 'error';
  isDropdown?: boolean;
}

const QuickActions: React.FC = () => {
  const navigate = useNavigate();

  const actions: QuickAction[] = [
    {
      id: 'scanner',
      label: 'QR',
      icon: <FaQrcode size={20} />,
      action: () => {
        // TODO: Otwórz skaner kodów
        alert('Funkcja skanera będzie dostępna wkrótce');
      },
      color: 'primary'
    },
    {
      id: 'map',
      label: 'Mapa',
      icon: <FaMapMarkedAlt size={20} />,
      action: () => navigate('/map'),
      color: 'primary'
    },
    {
      id: 'add',
      label: 'Dodaj',
      icon: null, // AddDropdown will handle this
      action: () => { }, // Handled by AddDropdown
      isDropdown: true,
      color: 'success'
    },
    {
      id: 'ping',
      label: 'Ping',
      icon: <FaNetworkWired size={20} />,
      action: () => {
        // TODO: Otwórz Ping Tool
        alert('Funkcja Ping Tool będzie dostępna wkrótce');
      },
      color: 'primary'
    }
  ];

  return (
    <div style={{ marginBottom: 'var(--spacing-4)' }}>
      <h3
        style={{
          fontSize: 'var(--font-size-lg)',
          fontWeight: 'var(--font-weight-semibold)',
          marginBottom: 'var(--spacing-3)',
          color: 'var(--color-text-primary)'
        }}
      >
        Szybkie Akcje
      </h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)', // Fixed 2x2 grid
          gap: 'var(--spacing-3)'
        }}
      >
        {actions.map((action) => {
          if (action.isDropdown) {
            return <AddDropdown key={action.id} />;
          }

          return (
            <button
              key={action.id}
              onClick={action.action}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--spacing-2)',
                padding: 'var(--spacing-4)',
                minHeight: 'var(--touch-target-comfortable)',
                fontSize: 'var(--font-size-sm)',
                background: action.color === 'primary' ? 'var(--color-primary)' :
                  action.color === 'success' ? 'var(--color-success)' :
                    action.color === 'error' ? 'var(--color-error)' :
                      'var(--color-primary)',
                color: 'white',
                border: 'none',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                fontWeight: 'var(--font-weight-medium)'
              }}
              onMouseEnter={(e) => {
                if (action.color === 'primary') {
                  e.currentTarget.style.background = 'var(--color-primary-dark)';
                } else if (action.color === 'success') {
                  e.currentTarget.style.background = 'var(--color-success-dark)';
                } else if (action.color === 'error') {
                  e.currentTarget.style.background = 'var(--color-error-dark)';
                }
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                if (action.color === 'primary') {
                  e.currentTarget.style.background = 'var(--color-primary)';
                } else if (action.color === 'success') {
                  e.currentTarget.style.background = 'var(--color-success)';
                } else if (action.color === 'error') {
                  e.currentTarget.style.background = 'var(--color-error)';
                }
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div>{action.icon}</div>
              <span>{action.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default QuickActions;

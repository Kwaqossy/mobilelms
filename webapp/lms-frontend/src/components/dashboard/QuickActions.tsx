import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaQrcode, FaUserPlus, FaMapMarkedAlt, FaSearch, FaTicketAlt } from 'react-icons/fa';
import { Button } from '../ui';

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: () => void;
      color?: 'primary' | 'success' | 'error';
}

const QuickActions: React.FC = () => {
  const navigate = useNavigate();

  const actions: QuickAction[] = [
    {
      id: 'scanner',
      label: 'Skaner',
      icon: <FaQrcode size={20} />,
      action: () => {
        // TODO: Otwórz skaner kodów
        alert('Funkcja skanera będzie dostępna wkrótce');
      },
      color: 'primary'
    },
    {
      id: 'add-client',
      label: 'Dodaj klienta',
      icon: <FaUserPlus size={20} />,
      action: () => navigate('/clients/add'),
      color: 'success'
    },
    {
      id: 'map',
      label: 'Mapa',
      icon: <FaMapMarkedAlt size={20} />,
      action: () => navigate('/map'),
      color: 'primary'
    },
    {
      id: 'search',
      label: 'Wyszukaj',
      icon: <FaSearch size={20} />,
      action: () => {
        // TODO: Otwórz globalne wyszukiwanie
        const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      },
      color: 'primary'
    },
    {
      id: 'add-ticket',
      label: 'Nowe zgłoszenie',
      icon: <FaTicketAlt size={20} />,
      action: () => navigate('/tickets'),
      color: 'error'
    }
  ];

  return (
    <div style={{ marginBottom: 'var(--spacing-6)' }}>
      <h3 
        style={{ 
          fontSize: 'var(--font-size-lg)',
          fontWeight: 'var(--font-weight-semibold)',
          marginBottom: 'var(--spacing-3)',
          color: 'var(--color-text-primary)'
        }}
      >
        Szybkie akcje
      </h3>
      <div 
        style={{ 
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
          gap: 'var(--spacing-3)'
        }}
      >
        {actions.map((action) => (
          <Button
            key={action.id}
            variant={action.color || 'primary'}
            onClick={action.action}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--spacing-2)',
              padding: 'var(--spacing-4)',
              minHeight: 'var(--touch-target-comfortable)',
              fontSize: 'var(--font-size-sm)'
            }}
          >
            <div>{action.icon}</div>
            <span>{action.label}</span>
          </Button>
        ))}
      </div>
    </div>
  );
};

export default QuickActions;





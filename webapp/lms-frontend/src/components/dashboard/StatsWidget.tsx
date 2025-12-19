import React from 'react';
import { Card, CardBody } from '../ui';
import type { IconType } from 'react-icons';

interface StatsWidgetProps {
  value: number | string;
  label: string;
  icon?: IconType | React.ReactNode;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'info';
  onClick?: () => void;
}

const StatsWidget: React.FC<StatsWidgetProps> = ({ 
  value, 
  label, 
  icon: Icon, 
  color = 'primary',
  onClick 
}) => {
  const colorClasses = {
    primary: 'var(--color-primary)',
    success: 'var(--color-success)',
    warning: 'var(--color-warning)',
    error: 'var(--color-error)',
    info: 'var(--color-info)'
  };

  const bgColor = colorClasses[color];

  return (
    <Card 
      clickable={!!onClick}
      onClick={onClick}
      style={{ 
        flex: 1,
        minWidth: '120px',
        cursor: onClick ? 'pointer' : 'default'
      }}
    >
      <CardBody style={{ padding: 'var(--spacing-4)', textAlign: 'center' }}>
        {Icon && (
          <div 
            style={{ 
              fontSize: 'var(--font-size-2xl)',
              color: bgColor,
              marginBottom: 'var(--spacing-2)',
              display: 'flex',
              justifyContent: 'center'
            }}
          >
            {typeof Icon === 'function' ? <Icon /> : Icon}
          </div>
        )}
        <div 
          style={{ 
            fontSize: 'var(--font-size-3xl)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--color-text-primary)',
            marginBottom: 'var(--spacing-1)'
          }}
        >
          {value}
        </div>
        <div 
          style={{ 
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-secondary)',
            fontWeight: 'var(--font-weight-medium)'
          }}
        >
          {label}
        </div>
      </CardBody>
    </Card>
  );
};

export default StatsWidget;





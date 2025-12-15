import React from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface FABProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  extended?: boolean;
  children: ReactNode;
}

/**
 * Floating Action Button (FAB)
 * Główny przycisk akcji, zawsze dostępny w prawym dolnym rogu
 */
const FAB = React.forwardRef<HTMLButtonElement, FABProps>(
  ({ extended = false, className = '', children, ...props }, ref) => {
    const classes = [
      'fab',
      extended ? 'fab-extended' : '',
      className
    ].filter(Boolean).join(' ');

    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    );
  }
);

FAB.displayName = 'FAB';

export default FAB;

import React from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'error' | 'ghost';
  size?: 'sm' | 'base' | 'lg';
  icon?: boolean;
  block?: boolean;
  children: ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'base', icon = false, block = false, className = '', children, ...props }, ref) => {
    const variantClass = `btn-${variant}`;
    const sizeClass = size !== 'base' ? `btn-${size}` : '';
    const iconClass = icon ? 'btn-icon' : '';
    const blockClass = block ? 'btn-block' : '';

    const classes = [
      'btn',
      variantClass,
      sizeClass,
      iconClass,
      blockClass,
      className
    ].filter(Boolean).join(' ');

    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;

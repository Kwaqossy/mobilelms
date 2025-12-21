import React from 'react';

interface EmptyStateProps {
    icon?: React.ReactNode;
    title: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
    icon,
    title,
    description,
    action,
    className = ''
}) => {
    return (
        <div className={`empty-state ${className}`} style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--spacing-6)',
            textAlign: 'center',
            minHeight: '200px'
        }}>
            {icon && (
                <div className="empty-state-icon" style={{
                    fontSize: '3rem',
                    color: 'var(--color-text-tertiary)',
                    marginBottom: 'var(--spacing-3)'
                }}>
                    {icon}
                </div>
            )}
            <h3 className="empty-state-title" style={{
                margin: '0 0 var(--spacing-2) 0',
                color: 'var(--color-text-primary)'
            }}>
                {title}
            </h3>
            {description && (
                <p className="empty-state-description" style={{
                    margin: 0,
                    color: 'var(--color-text-secondary)',
                    maxWidth: '300px'
                }}>
                    {description}
                </p>
            )}
            {action && (
                <div className="empty-state-action" style={{ marginTop: 'var(--spacing-4)' }}>
                    {action}
                </div>
            )}
        </div>
    );
};

export default EmptyState;

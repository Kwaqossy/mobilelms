import React from 'react';
import { FaWifi } from 'react-icons/fa';
import { Card, CardBody } from '../ui';

interface NetworkStatusProps {
    online: number;
    total: number;
}

const NetworkStatus: React.FC<NetworkStatusProps> = ({ online, total }) => {
    const percentage = total > 0 ? Math.round((online / total) * 100) : 0;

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
                Status Sieci
            </h3>
            <Card>
                <CardBody>
                    <div style={{ textAlign: 'center', padding: 'var(--spacing-4)' }}>
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 'var(--spacing-2)',
                                marginBottom: 'var(--spacing-3)'
                            }}
                        >
                            <FaWifi
                                size={32}
                                color={percentage > 80 ? 'var(--color-success)' : percentage > 50 ? 'var(--color-warning)' : 'var(--color-error)'}
                            />
                            <h4
                                style={{
                                    fontSize: 'var(--font-size-xl)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    margin: 0,
                                    color: 'var(--color-text-primary)'
                                }}
                            >
                                Komputery Online
                            </h4>
                        </div>

                        <div
                            style={{
                                fontSize: '3rem',
                                fontWeight: 'var(--font-weight-bold)',
                                lineHeight: 1,
                                marginBottom: 'var(--spacing-2)',
                                background: 'linear-gradient(135deg, var(--color-success), var(--color-success-dark))',
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                                backgroundClip: 'text'
                            }}
                        >
                            {online} <span style={{ fontSize: '2rem', color: 'var(--color-text-secondary)' }}>/ {total}</span>
                        </div>

                        <div
                            style={{
                                fontSize: 'var(--font-size-lg)',
                                color: 'var(--color-text-secondary)',
                                fontWeight: 'var(--font-weight-medium)'
                            }}
                        >
                            {percentage}% aktywnych
                        </div>

                        {/* Progress Bar */}
                        <div
                            style={{
                                marginTop: 'var(--spacing-4)',
                                height: '8px',
                                background: 'var(--color-background-secondary)',
                                borderRadius: 'var(--radius-full)',
                                overflow: 'hidden'
                            }}
                        >
                            <div
                                style={{
                                    height: '100%',
                                    width: `${percentage}%`,
                                    background: percentage > 80
                                        ? 'linear-gradient(90deg, var(--color-success), var(--color-success-dark))'
                                        : percentage > 50
                                            ? 'linear-gradient(90deg, var(--color-warning), var(--color-warning-dark))'
                                            : 'linear-gradient(90deg, var(--color-error), var(--color-error-dark))',
                                    transition: 'width 0.3s ease',
                                    borderRadius: 'var(--radius-full)'
                                }}
                            />
                        </div>
                    </div>
                </CardBody>
            </Card>
        </div>
    );
};

export default NetworkStatus;

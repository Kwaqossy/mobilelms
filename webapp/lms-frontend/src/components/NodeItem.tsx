import React, { useState } from 'react';
import { FaServer, FaLock } from 'react-icons/fa';
import { Card, CardBody, Button, Badge } from './ui';
import { api } from '../services/api';

export interface Node {
    id: number;
    name: string;
    type?: string;
    ip?: string;
    ip_address?: string; // API returns this
    mac?: string;
    access?: number; // 1 = connected, 0 = disconnected
    warning?: number; // 1 = warning enabled
    lastonline?: number;
    online?: boolean;
    info?: string;
}

interface NodeItemProps {
    node: Node;
    onClick?: () => void;
}

const NodeItem: React.FC<NodeItemProps> = ({ node, onClick }) => {
    const [pinging, setPinging] = useState(false);
    const [pingResult, setPingResult] = useState<{ success: boolean; time?: number; error?: string } | null>(null);

    const handlePing = async (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent card click
        setPinging(true);
        setPingResult(null);
        try {
            // Prefer ip_address from API, fallback to ip
            const ipToPing = node.ip_address || node.ip;
            if (!ipToPing) throw new Error('No IP');

            const res = await api.ping(ipToPing);
            if (res.success) {
                setPingResult({ success: true, time: res.time });
            } else {
                setPingResult({ success: false });
            }
        } catch (err) {
            setPingResult({ success: false, error: 'Błąd' });
        } finally {
            setPinging(false);
        }
    };

    const isOnline = node.online;
    const hasAccess = node.access === 1;
    const hasWarning = node.warning === 1;
    const ipDisplay = node.ip_address || node.ip || 'Brak IP';

    return (
        <Card clickable onClick={onClick} style={{ marginBottom: 'var(--spacing-2)' }}>
            <CardBody>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
                    {/* Icon Status */}
                    <div style={{ position: 'relative' }}>
                        <div
                            style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: 'var(--border-radius-full)',
                                backgroundColor: 'var(--color-background-tertiary)',
                                color: 'var(--color-text-secondary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 'var(--font-size-lg)',
                            }}
                        >
                            <FaServer />
                        </div>
                        {/* Status Dot */}
                        <div style={{
                            position: 'absolute',
                            top: -2,
                            right: -2,
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: isOnline ? 'var(--color-success)' : 'var(--color-error)',
                            border: '2px solid var(--color-background-primary)',
                        }} />

                        {!hasAccess && (
                            <div style={{
                                position: 'absolute',
                                bottom: -2,
                                right: -2,
                                backgroundColor: 'var(--color-error)',
                                color: 'white',
                                borderRadius: '50%',
                                width: '16px',
                                height: '16px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '10px'
                            }}>
                                <FaLock />
                            </div>
                        )}
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                            <h4 style={{ margin: 0, fontSize: 'var(--font-size-base)', fontWeight: 'var(--font-weight-semibold)' }}>
                                {node.name || 'Bez nazwy'}
                            </h4>
                            <Badge variant="neutral">#{node.id}</Badge>
                            {hasWarning && <Badge variant="warning">Notice</Badge>}
                        </div>

                        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginTop: '2px', display: 'flex', flexDirection: 'column' }}>
                            <span>IP: {ipDisplay}</span>
                            {node.mac && <span>MAC: {node.mac}</span>}
                        </div>

                        {pingResult && (
                            <div style={{ fontSize: '11px', marginTop: '4px', color: pingResult.success ? 'var(--color-success)' : 'var(--color-error)' }}>
                                {pingResult.success ?
                                    `Ping: ${pingResult.time}ms` :
                                    `Ping nieudany ${pingResult.error ? `(${pingResult.error})` : ''}`
                                }
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 'var(--spacing-2)' }}>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handlePing}
                            disabled={pinging}
                            style={{ minWidth: '80px' }}
                        >
                            {pinging ? (
                                <span className="spinner spinner-sm" />
                            ) : (
                                'Ping'
                            )}
                        </Button>
                    </div>
                </div>
            </CardBody>
        </Card>
    );
};

export default NodeItem;

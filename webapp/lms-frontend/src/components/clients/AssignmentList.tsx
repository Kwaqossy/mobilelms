import React, { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader, Badge, Button } from '../ui';
import { api } from '../../services/api';
import { Plus, Wifi, Tv, Phone, Package, AlertCircle, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import type { Assignment, AssignmentsResponse } from '../../types/assignments';
import { SERVICE_TYPE_NAMES, PERIOD_NAMES, formatSpeed, formatDate } from '../../types/assignments';

interface AssignmentListProps {
    customerId: number;
    onAddAssignment?: () => void;
    refreshTrigger?: number;
}

const AssignmentList: React.FC<AssignmentListProps> = ({
    customerId,
    onAddAssignment,
    refreshTrigger
}) => {
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchAssignments = async () => {
            setLoading(true);
            setError(null);
            try {
                const data: AssignmentsResponse = await api.getCustomerAssignments(customerId);
                setAssignments(data.assignments || []);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Błąd pobierania zobowiązań');
                console.error('Fetch assignments error:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchAssignments();
    }, [customerId, refreshTrigger]);

    const getServiceIcon = (type: number | null) => {
        switch (type) {
            case 1: return <Wifi size={16} />;
            case 2: return <Phone size={16} />;
            case 3: return <Tv size={16} />;
            default: return <Package size={16} />;
        }
    };

    const getServiceColor = (type: number | null): 'primary' | 'success' | 'warning' | 'neutral' => {
        switch (type) {
            case 1: return 'primary';
            case 2: return 'success';
            case 3: return 'warning';
            default: return 'neutral';
        }
    };

    if (loading) {
        return (
            <Card style={{ marginBottom: 'var(--spacing-4)' }}>
                <CardHeader>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>Zobowiązania</h3>
                    </div>
                </CardHeader>
                <CardBody>
                    <div style={{ textAlign: 'center', padding: 'var(--spacing-4)' }}>
                        <div className="spinner"></div>
                        <p style={{ marginTop: 'var(--spacing-2)', color: 'var(--color-text-secondary)' }}>
                            Ładowanie zobowiązań...
                        </p>
                    </div>
                </CardBody>
            </Card>
        );
    }

    return (
        <Card style={{ marginBottom: 'var(--spacing-4)' }}>
            <CardHeader>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>
                        Zobowiązania
                        {assignments.length > 0 && (
                            <Badge variant="neutral" style={{ marginLeft: 'var(--spacing-2)' }}>
                                {assignments.length}
                            </Badge>
                        )}
                    </h3>
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={onAddAssignment}
                        style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}
                    >
                        <Plus size={16} />
                        Dodaj
                    </Button>
                </div>
            </CardHeader>
            <CardBody style={{ padding: 0 }}>
                {error && (
                    <div style={{
                        padding: 'var(--spacing-4)',
                        color: 'var(--color-error)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-2)'
                    }}>
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                {!error && assignments.length === 0 && (
                    <div style={{
                        padding: 'var(--spacing-6)',
                        textAlign: 'center',
                        color: 'var(--color-text-secondary)'
                    }}>
                        <Package size={48} style={{ marginBottom: 'var(--spacing-2)', opacity: 0.5 }} />
                        <p style={{ margin: 0 }}>Brak zobowiązań</p>
                        <p style={{ margin: 'var(--spacing-1) 0 0', fontSize: 'var(--font-size-sm)' }}>
                            Kliknij "Dodaj" aby przypisać taryfę
                        </p>
                    </div>
                )}

                {assignments.map((assignment, index) => (
                    <div
                        key={assignment.id}
                        style={{
                            padding: 'var(--spacing-3) var(--spacing-4)',
                            borderBottom: index < assignments.length - 1 ? '1px solid var(--color-border)' : 'none',
                            backgroundColor: assignment.suspended ? 'var(--color-surface-secondary)' : 'transparent',
                        }}
                    >
                        {/* Header */}
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            marginBottom: 'var(--spacing-2)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                                <Badge variant={getServiceColor(assignment.tariff_type)}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        {getServiceIcon(assignment.tariff_type)}
                                        {SERVICE_TYPE_NAMES[assignment.tariff_type || 4] || 'Inne'}
                                    </span>
                                </Badge>
                                {assignment.suspended && (
                                    <Badge variant="error">Zawieszone</Badge>
                                )}
                            </div>
                            <div style={{
                                textAlign: 'right',
                                fontWeight: 'bold',
                                color: 'var(--color-text-primary)'
                            }}>
                                {assignment.value.toFixed(2)} {assignment.currency}
                                <div style={{
                                    fontSize: 'var(--font-size-xs)',
                                    fontWeight: 'normal',
                                    color: 'var(--color-text-secondary)'
                                }}>
                                    {PERIOD_NAMES[assignment.period] || 'miesięcznie'}
                                </div>
                            </div>
                        </div>

                        {/* Tariff name */}
                        <div style={{
                            fontSize: 'var(--font-size-base)',
                            fontWeight: '500',
                            color: 'var(--color-text-primary)',
                            marginBottom: 'var(--spacing-1)'
                        }}>
                            {assignment.tariff_name || 'Zobowiązanie bez taryfy'}
                        </div>

                        {/* Speed info for internet tariffs */}
                        {assignment.tariff_type === 1 && (assignment.downrate > 0 || assignment.uprate > 0) && (
                            <div style={{
                                display: 'flex',
                                gap: 'var(--spacing-3)',
                                fontSize: 'var(--font-size-sm)',
                                color: 'var(--color-text-secondary)',
                                marginTop: 'var(--spacing-1)'
                            }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <ArrowDownCircle size={14} style={{ color: 'var(--color-success)' }} />
                                    {formatSpeed(assignment.downrate)}
                                </span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <ArrowUpCircle size={14} style={{ color: 'var(--color-primary)' }} />
                                    {formatSpeed(assignment.uprate)}
                                </span>
                            </div>
                        )}

                        {/* Dates */}
                        {(assignment.datefrom > 0 || assignment.dateto > 0) && (
                            <div style={{
                                fontSize: 'var(--font-size-xs)',
                                color: 'var(--color-text-tertiary)',
                                marginTop: 'var(--spacing-2)'
                            }}>
                                {assignment.datefrom > 0 && `Od: ${formatDate(assignment.datefrom)}`}
                                {assignment.datefrom > 0 && assignment.dateto > 0 && ' • '}
                                {assignment.dateto > 0 && `Do: ${formatDate(assignment.dateto)}`}
                            </div>
                        )}

                        {/* Note */}
                        {assignment.note && (
                            <div style={{
                                fontSize: 'var(--font-size-xs)',
                                color: 'var(--color-text-secondary)',
                                marginTop: 'var(--spacing-1)',
                                fontStyle: 'italic'
                            }}>
                                {assignment.note}
                            </div>
                        )}
                    </div>
                ))}
            </CardBody>
        </Card>
    );
};

export default AssignmentList;

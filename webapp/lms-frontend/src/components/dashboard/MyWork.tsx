import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTicketAlt, FaInbox } from 'react-icons/fa';
import { Card, CardBody } from '../ui';

interface MyWorkProps {
    myTickets: {
        new: number;
        open: number;
    };
    queueTickets: number;
}

const MyWork: React.FC<MyWorkProps> = ({ myTickets, queueTickets }) => {
    const navigate = useNavigate();
    const totalMyTickets = myTickets.new + myTickets.open;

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
                Moja Praca
            </h3>
            <Card>
                <CardBody>
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: 'var(--spacing-4)'
                        }}
                    >
                        {/* Moje zgłoszenia */}
                        <div
                            onClick={() => navigate('/tickets?mine=1')}
                            style={{
                                cursor: 'pointer',
                                padding: 'var(--spacing-3)',
                                borderRadius: 'var(--radius-md)',
                                transition: 'background 0.2s ease',
                                background: 'transparent'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'var(--color-background-secondary)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'transparent';
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-2)' }}>
                                <FaTicketAlt size={18} color="var(--color-primary)" />
                                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                                    Moje zgłoszenia
                                </div>
                            </div>
                            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-text-primary)' }}>
                                {totalMyTickets}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: 'var(--spacing-1)' }}>
                                {myTickets.new > 0 && `${myTickets.new} nowych`}
                                {myTickets.new > 0 && myTickets.open > 0 && ', '}
                                {myTickets.open > 0 && `${myTickets.open} otwartych`}
                            </div>
                        </div>

                        {/* Kolejka helpdesk */}
                        <div
                            onClick={() => navigate('/tickets?status=0')}
                            style={{
                                cursor: 'pointer',
                                padding: 'var(--spacing-3)',
                                borderRadius: 'var(--radius-md)',
                                transition: 'background 0.2s ease',
                                background: 'transparent'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'var(--color-background-secondary)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'transparent';
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-2)' }}>
                                <FaInbox size={18} color="var(--color-error)" />
                                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                                    Kolejka helpdesk
                                </div>
                            </div>
                            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-text-primary)' }}>
                                {queueTickets}
                            </div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', marginTop: 'var(--spacing-1)' }}>
                                {queueTickets > 0 ? 'nowych zgłoszeń' : 'brak nowych'}
                            </div>
                        </div>
                    </div>
                </CardBody>
            </Card>
        </div>
    );
};

export default MyWork;

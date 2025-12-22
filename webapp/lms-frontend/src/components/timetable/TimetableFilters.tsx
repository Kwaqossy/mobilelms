import React from 'react';
import { FaTimes } from 'react-icons/fa';
import { Button } from '../ui';

interface TimetableFiltersProps {
    isOpen: boolean;
    onClose: () => void;
    date: string;
    setDate: (date: string) => void;
    forward: number;
    setForward: (days: number) => void;
    closed: 'open' | 'closed' | 'all';
    setClosed: (status: 'open' | 'closed' | 'all') => void;
}

const TimetableFilters: React.FC<TimetableFiltersProps> = ({
    isOpen,
    onClose,
    date,
    setDate,
    forward,
    setForward,
    closed,
    setClosed,
}) => {
    if (!isOpen) return null;

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                zIndex: 1000,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
            }}
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                style={{
                    backgroundColor: 'var(--color-background)',
                    borderTopLeftRadius: 'var(--border-radius-lg)',
                    borderTopRightRadius: 'var(--border-radius-lg)',
                    padding: 'var(--spacing-4)',
                    boxShadow: 'var(--shadow-xl)',
                    animation: 'slideUp 0.3s ease-out',
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)' }}>
                    <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>Filtry</h3>
                    <button
                        onClick={onClose}
                        style={{
                            background: 'none',
                            border: 'none',
                            padding: 'var(--spacing-2)',
                            cursor: 'pointer',
                            color: 'var(--color-text-secondary)',
                        }}
                    >
                        <FaTimes size={20} />
                    </button>
                </div>

                <div style={{ display: 'grid', gap: 'var(--spacing-4)' }}>
                    <div>
                        <label className="form-label">Data startu</label>
                        <input
                            type="date"
                            className="input"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            style={{ width: '100%' }}
                        />
                    </div>

                    <div>
                        <label className="form-label">Zakres</label>
                        <div style={{ display: 'flex', gap: 'var(--spacing-2)', flexWrap: 'wrap' }}>
                            {[1, 3, 7, 14].map((days) => (
                                <button
                                    key={days}
                                    className={`btn btn-sm ${forward === days ? 'btn-primary' : 'btn-ghost'}`}
                                    onClick={() => setForward(days)}
                                    style={{ flex: 1 }}
                                >
                                    {days === 1 ? 'Dzisiaj' : `${days} dni`}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="form-label">Status</label>
                        <select
                            className="form-select"
                            value={closed}
                            onChange={(e) => setClosed(e.target.value as any)}
                            style={{ width: '100%' }}
                        >
                            <option value="open">Otwarte</option>
                            <option value="closed">Zamknięte</option>
                            <option value="all">Wszystkie</option>
                        </select>
                    </div>

                    <Button variant="primary" onClick={onClose} style={{ marginTop: 'var(--spacing-2)' }}>
                        Pokaż wyniki
                    </Button>
                </div>
            </div>
            <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
        </div>
    );
};

export default TimetableFilters;

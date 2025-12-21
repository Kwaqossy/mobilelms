import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaPlus, FaUser, FaServer, FaNetworkWired, FaTicketAlt } from 'react-icons/fa';

interface AddOption {
    id: string;
    label: string;
    icon: React.ReactNode;
    action: () => void;
}

const AddDropdown: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    const options: AddOption[] = [
        {
            id: 'add-client',
            label: 'Dodaj Klienta',
            icon: <FaUser size={16} />,
            action: () => {
                navigate('/clients/add');
                setIsOpen(false);
            }
        },
        {
            id: 'add-node',
            label: 'Dodaj Komputer',
            icon: <FaServer size={16} />,
            action: () => {
                // TODO: Wymaga wyboru klienta najpierw
                alert('Wybierz najpierw klienta, aby dodać komputer');
                setIsOpen(false);
            }
        },
        {
            id: 'add-device',
            label: 'Dodaj Urządzenie',
            icon: <FaNetworkWired size={16} />,
            action: () => {
                // TODO: Future feature
                alert('Funkcja dostępna wkrótce');
                setIsOpen(false);
            }
        },
        {
            id: 'add-ticket',
            label: 'Dodaj Zgłoszenie',
            icon: <FaTicketAlt size={16} />,
            action: () => {
                navigate('/tickets/create');
                setIsOpen(false);
            }
        }
    ];

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div ref={dropdownRef} style={{ position: 'relative', width: '100%' }}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 'var(--spacing-2)',
                    padding: 'var(--spacing-4)',
                    minHeight: 'var(--touch-target-comfortable)',
                    fontSize: 'var(--font-size-sm)',
                    background: 'var(--color-success)',
                    color: 'white',
                    border: 'none',
                    borderRadius: 'var(--radius-lg)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    fontWeight: 'var(--font-weight-medium)'
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--color-success-dark)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'var(--color-success)';
                    e.currentTarget.style.transform = 'translateY(0)';
                }}
            >
                <FaPlus size={20} />
                <span>Dodaj</span>
            </button>

            {isOpen && (
                <div
                    style={{
                        position: 'absolute',
                        top: 'calc(100% + var(--spacing-2))',
                        left: 0,
                        right: 0,
                        background: 'var(--color-background-primary)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                        zIndex: 1000,
                        overflow: 'hidden'
                    }}
                >
                    {options.map((option, index) => (
                        <button
                            key={option.id}
                            onClick={option.action}
                            style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--spacing-3)',
                                padding: 'var(--spacing-3)',
                                background: 'transparent',
                                border: 'none',
                                borderTop: index > 0 ? '1px solid var(--color-border)' : 'none',
                                cursor: 'pointer',
                                fontSize: 'var(--font-size-sm)',
                                color: 'var(--color-text-primary)',
                                textAlign: 'left',
                                transition: 'background 0.2s ease'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'var(--color-background-secondary)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'transparent';
                            }}
                        >
                            <div style={{ color: 'var(--color-success)' }}>{option.icon}</div>
                            <span>{option.label}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AddDropdown;

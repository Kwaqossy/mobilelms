import React, { useState, useEffect, useRef } from 'react';
import { api } from '../../services/api';
import { Input } from '../ui';
import { FaNetworkWired, FaTimes } from 'react-icons/fa';

interface NetDev {
    id: number;
    name: string;
    location: string;
    producer: string;
    model: string;
    ports: number;
    takenports: number;
    latitude: number | null;
    longitude: number | null;
}

interface NetDevSelectProps {
    value: number | null;
    onChange: (value: number | null) => void;
    disabled?: boolean;
}

const NetDevSelect: React.FC<NetDevSelectProps> = ({ value, onChange, disabled }) => {
    const [devices, setDevices] = useState<NetDev[]>([]);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedDev, setSelectedDev] = useState<NetDev | null>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);

    // Load selected device details on mount if value exists
    useEffect(() => {
        if (value && !selectedDev) {
            loadDevices(); // Ideally we should have an endpoint to get single device or filter by ID
        }
    }, [value]);

    useEffect(() => {
        if (isOpen) {
            loadDevices(search);
        }
    }, [isOpen, search]);

    useEffect(() => {
        // Find selected device object when devices list updates or value changes
        if (value && devices.length > 0) {
            const found = devices.find(d => d.id === value);
            if (found) setSelectedDev(found);
        } else if (!value) {
            setSelectedDev(null);
        }
    }, [value, devices]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const loadDevices = async (term: string = '') => {
        setLoading(true);
        try {
            const result = await api.getNetDevices(term);
            if (result && result.devices) {
                setDevices(result.devices);
            }
        } catch (err) {
            console.error('Error loading netdevices:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = (dev: NetDev) => {
        onChange(dev.id);
        setSelectedDev(dev);
        setIsOpen(false);
    };

    const clearSelection = (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange(null);
        setSelectedDev(null);
        setSearch('');
    };

    return (
        <div className="netdev-select" ref={wrapperRef}>
            <label style={{
                display: 'block',
                marginBottom: 'var(--spacing-1)',
                fontSize: 'var(--font-size-sm)',
                fontWeight: 'var(--font-weight-medium)',
                color: 'var(--color-text-primary)'
            }}>
                Urządzenie sieciowe (NetDev)
            </label>

            <div style={{ position: 'relative' }}>
                <div
                    onClick={() => !disabled && setIsOpen(!isOpen)}
                    style={{
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: 'var(--spacing-2)',
                        minHeight: '38px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        backgroundColor: disabled ? 'var(--color-bg-secondary)' : 'var(--color-bg-primary)',
                    }}
                >
                    {selectedDev ? (
                        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
                            <span style={{ fontWeight: 500 }}>{selectedDev.name}</span>
                            <span style={{ fontSize: '0.8em', color: 'var(--color-text-tertiary)' }}>
                                {selectedDev.location} {selectedDev.takenports}/{selectedDev.ports}
                            </span>
                        </div>
                    ) : (
                        <span style={{ color: 'var(--color-text-tertiary)' }}>Wybierz urządzenie...</span>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                        {selectedDev && !disabled && (
                            <button
                                onClick={clearSelection}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--color-text-tertiary)',
                                    cursor: 'pointer',
                                    padding: 0,
                                    display: 'flex'
                                }}
                            >
                                <FaTimes />
                            </button>
                        )}
                        <span style={{ color: 'var(--color-text-tertiary)' }}>
                            <FaNetworkWired />
                        </span>
                    </div>
                </div>

                {isOpen && (
                    <div style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1000,
                        backgroundColor: 'var(--color-bg-primary)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        marginTop: '4px',
                        boxShadow: 'var(--shadow-lg)',
                        maxHeight: '300px',
                        display: 'flex',
                        flexDirection: 'column'
                    }}>
                        <div style={{ padding: 'var(--spacing-2)', borderBottom: '1px solid var(--color-border)' }}>
                            <Input
                                autoFocus
                                placeholder="Szukaj urządzenia..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                        <div style={{ overflowY: 'auto', flex: 1 }}>
                            {loading ? (
                                <div style={{ padding: 'var(--spacing-3)', textAlign: 'center', color: 'var(--color-text-tertiary)' }}>
                                    Ładowanie...
                                </div>
                            ) : devices.length === 0 ? (
                                <div style={{ padding: 'var(--spacing-3)', textAlign: 'center', color: 'var(--color-text-tertiary)' }}>
                                    Brak wyników
                                </div>
                            ) : (
                                devices.map(dev => (
                                    <div
                                        key={dev.id}
                                        onClick={() => handleSelect(dev)}
                                        style={{
                                            padding: 'var(--spacing-2) var(--spacing-3)',
                                            cursor: 'pointer',
                                            borderBottom: '1px solid var(--color-border)',
                                            backgroundColor: dev.id === value ? 'var(--color-primary-light)' : 'transparent',
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-bg-secondary)'}
                                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = dev.id === value ? 'var(--color-primary-light)' : 'transparent'}
                                    >
                                        <div style={{ fontWeight: 500 }}>{dev.name}</div>
                                        <div style={{ fontSize: '0.85em', color: 'var(--color-text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                                            <span>{dev.location || dev.producer}</span>
                                            <span>Porty: {dev.takenports}/{dev.ports}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NetDevSelect;


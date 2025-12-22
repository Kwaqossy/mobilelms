import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Input } from '../ui';
import { FaSearch, FaTimes } from 'react-icons/fa';

interface IPSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (ip: string) => void;
    networkId: number | null;
}

const IPSelectionModal: React.FC<IPSelectionModalProps> = ({
    isOpen,
    onClose,
    onSelect,
    networkId
}) => {
    const [ips, setIps] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');

    useEffect(() => {
        if (isOpen && networkId) {
            loadIps();
        }
    }, [isOpen, networkId]);

    const loadIps = async () => {
        if (!networkId) return;
        setLoading(true);
        setError(null);
        try {
            // Fetch up to 256 IPs for the modal list
            const result = await api.getSuggestedIps(networkId, 256);
            setIps(result.ips || []);
        } catch (err) {
            console.error(err);
            setError('Nie udało się pobrać listy adresów IP');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    const filteredIps = ips.filter(ip => ip.includes(search));

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--spacing-4)'
        }}>
            <div style={{
                backgroundColor: 'var(--color-background)',
                borderRadius: 'var(--border-radius-lg)',
                width: '100%',
                maxWidth: '500px',
                maxHeight: '80vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: 'var(--shadow-xl)'
            }}>
                <div style={{
                    padding: 'var(--spacing-4)',
                    borderBottom: '1px solid var(--color-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)' }}>Wybierz adres IP</h3>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                        <FaTimes />
                    </button>
                </div>

                <div style={{ padding: 'var(--spacing-3)', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: '50%', left: 'var(--spacing-5)', transform: 'translateY(-50%)', zIndex: 1, pointerEvents: 'none', color: 'var(--color-text-secondary)' }}>
                        <FaSearch />
                    </div>
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Szukaj adresu..."
                        style={{ paddingLeft: 'var(--spacing-8)' }}
                    />
                </div>

                <div style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: 'var(--spacing-4)',
                }}>
                    {loading ? (
                        <div style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
                            <div className="spinner"></div>
                            <p style={{ marginTop: 'var(--spacing-2)' }}>Pobieranie wolnych adresów...</p>
                        </div>
                    ) : error ? (
                        <div className="alert alert-error">{error}</div>
                    ) : filteredIps.length === 0 ? (
                        <p style={{ textAlign: 'center' }}>Brak wolnych adresów.</p>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                            gap: 'var(--spacing-2)'
                        }}>
                            {filteredIps.map(ip => (
                                <button
                                    key={ip}
                                    onClick={() => {
                                        onSelect(ip);
                                        onClose();
                                    }}
                                    className="btn btn-ghost btn-sm"
                                    style={{
                                        border: '1px solid var(--color-border)',
                                        borderRadius: 'var(--radius-md)',
                                        padding: 'var(--spacing-2)',
                                        textAlign: 'center'
                                    }}
                                >
                                    {ip}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default IPSelectionModal;

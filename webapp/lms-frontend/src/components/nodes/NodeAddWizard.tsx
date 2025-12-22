import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import NodeFormContent from './NodeFormContent';
import { Input, Button, Card, CardBody } from '../ui';
import { FaSearch, FaUser, FaArrowRight, FaTimes, FaSpinner } from 'react-icons/fa';

interface CustomerResult {
    id: number;
    name: string;
    lastname: string;
    address: string;
    ten?: string;
}

const NodeAddWizard: React.FC = () => {
    const navigate = useNavigate();
    const [step, setStep] = useState<1 | 2>(1);
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

    // Search State
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<CustomerResult[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchInitiated, setSearchInitiated] = useState(false);

    // Debounced search
    useEffect(() => {
        if (query.length < 2) {
            setResults([]);
            setSearchInitiated(false);
            return;
        }

        const timeout = setTimeout(async () => {
            setLoading(true);
            setSearchInitiated(true);
            try {
                // Use global search but filter/expect customers
                const data = await api.globalSearch(query);
                setResults(data.results?.customers || []);
            } catch (err) {
                console.error('Search error:', err);
            } finally {
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timeout);
    }, [query]);

    const handleClientSelect = (clientId: number) => {
        setSelectedClientId(clientId.toString());
        setStep(2);
    };

    const handleCancel = () => {
        navigate('/');
    };

    return (
        <div className="container" style={{ maxWidth: '800px', margin: '0 auto', padding: 'var(--spacing-4)' }}>
            {step === 1 && (
                <div>
                    {/* Header */}
                    <div style={{ marginBottom: 'var(--spacing-6)' }}>
                        <Button
                            variant="ghost"
                            onClick={handleCancel}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 'var(--spacing-2)',
                                marginBottom: 'var(--spacing-2)',
                                padding: 0
                            }}
                        >
                            <FaTimes /> Anuluj
                        </Button>
                        <h1 className="page-title">Wybierz klienta</h1>
                        <p style={{ color: 'var(--color-text-secondary)' }}>
                            Wyszukaj klienta, do którego chcesz dodać nowy komputer.
                        </p>
                    </div>

                    {/* Search Box */}
                    <div style={{ position: 'relative', marginBottom: 'var(--spacing-4)' }}>
                        <Input
                            type="search"
                            placeholder="Szukaj klienta (nazwisko, adres, NIP)..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            autoFocus
                            style={{
                                paddingLeft: 'calc(var(--spacing-4) + 24px)',
                                fontSize: 'var(--font-size-lg)',
                                padding: 'var(--spacing-3) var(--spacing-4) var(--spacing-3) 48px'
                            }}
                        />
                        <div
                            style={{
                                position: 'absolute',
                                left: 'var(--spacing-4)',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                color: 'var(--color-text-secondary)',
                                pointerEvents: 'none',
                                fontSize: 'var(--font-size-lg)'
                            }}
                        >
                            {loading ? (
                                <span style={{ display: 'inline-flex', animation: 'spin 1s linear infinite' }}><FaSpinner /></span>
                            ) : (
                                <FaSearch />
                            )}
                        </div>
                    </div>

                    {/* Results List */}
                    <div style={{ display: 'grid', gap: 'var(--spacing-2)' }}>
                        {results.map((customer) => (
                            <Card
                                key={customer.id}
                                onClick={() => handleClientSelect(customer.id)}
                                className="hover-card"
                                style={{ cursor: 'pointer', transition: 'transform 0.1s ease, box-shadow 0.1s ease' }}
                            >
                                <CardBody style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', padding: 'var(--spacing-3)' }}>
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        backgroundColor: 'var(--color-primary-light)',
                                        color: 'var(--color-primary)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: 'var(--font-size-lg)'
                                    }}>
                                        <FaUser />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 'var(--font-weight-bold)', fontSize: 'var(--font-size-lg)' }}>
                                            {customer.lastname} {customer.name}
                                        </div>
                                        <div style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                                            {customer.address}
                                            {customer.ten && ` • NIP: ${customer.ten}`}
                                        </div>
                                    </div>
                                    <span style={{ color: 'var(--color-text-tertiary)' }}>
                                        <FaArrowRight />
                                    </span>
                                </CardBody>
                            </Card>
                        ))}

                        {/* No Results State */}
                        {searchInitiated && results.length === 0 && !loading && (
                            <div style={{ textAlign: 'center', padding: 'var(--spacing-8)', color: 'var(--color-text-secondary)' }}>
                                <p>Nie znaleziono klientów pasujących do zapytania "{query}"</p>
                            </div>
                        )}

                        {/* Usage Hint */}
                        {!searchInitiated && (
                            <div style={{ textAlign: 'center', padding: 'var(--spacing-8)', color: 'var(--color-text-tertiary)' }}>
                                Zacznij wpisywać, aby wyszukać...
                            </div>
                        )}
                    </div>
                </div>
            )}

            {step === 2 && selectedClientId && (
                <NodeFormContent
                    clientId={selectedClientId}
                    onSuccess={() => navigate(`/clients/${selectedClientId}`)} // Or maybe navigate to the new node? For now client detail is safe.
                    onCancel={() => setStep(1)}
                />
            )}

            <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .hover-card:hover {
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
          border-color: var(--color-primary);
        }
      `}</style>
        </div>
    );
};

export default NodeAddWizard;

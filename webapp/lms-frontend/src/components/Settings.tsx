import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaMoon, FaSun } from 'react-icons/fa';
import { Card, CardBody, Button } from './ui';

const Settings: React.FC = () => {
    const navigate = useNavigate();
    const [theme, setTheme] = useState<'light' | 'dark'>('light');

    useEffect(() => {
        // Odczytaj zapisany motyw z localStorage
        const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
        if (savedTheme) {
            setTheme(savedTheme);
            document.documentElement.setAttribute('data-theme', savedTheme);
        }
    }, []);

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
    };

    return (
        <div className="container">
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-4)' }}>
                <button
                    onClick={() => navigate('/')}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 'var(--spacing-2)',
                        color: 'var(--color-text-primary)',
                        display: 'flex',
                        alignItems: 'center'
                    }}
                >
                    <FaArrowLeft size={20} />
                </button>
                <h1 className="page-title" style={{ margin: 0 }}>Ustawienia</h1>
            </div>

            {/* Theme Switcher */}
            <Card>
                <CardBody>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h3 style={{ margin: 0, marginBottom: 'var(--spacing-1)', fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>
                                Motyw
                            </h3>
                            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                                {theme === 'light' ? 'Jasny' : 'Ciemny'}
                            </p>
                        </div>
                        <button
                            onClick={toggleTheme}
                            style={{
                                width: '56px',
                                height: '56px',
                                borderRadius: '50%',
                                border: 'none',
                                background: theme === 'light' ? 'var(--color-warning)' : 'var(--color-primary)',
                                color: 'white',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.3s ease',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'scale(1.1)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'scale(1)';
                            }}
                        >
                            {theme === 'light' ? <FaMoon size={24} /> : <FaSun size={24} />}
                        </button>
                    </div>
                </CardBody>
            </Card>

            {/* Placeholder dla przyszłych ustawień */}
            <div style={{ marginTop: 'var(--spacing-4)' }}>
                <Card>
                    <CardBody>
                        <h3 style={{ margin: 0, marginBottom: 'var(--spacing-2)', fontSize: 'var(--font-size-lg)', fontWeight: 'var(--font-weight-semibold)' }}>
                            Informacje
                        </h3>
                        <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                            <p style={{ margin: '0 0 var(--spacing-2) 0' }}>
                                <strong>Wersja:</strong> LMS PWA 1.0
                            </p>
                            <p style={{ margin: 0 }}>
                                <strong>Build:</strong> {new Date().toLocaleDateString('pl-PL')}
                            </p>
                        </div>
                    </CardBody>
                </Card>
            </div>

            {/* Przycisk powrotu */}
            <div style={{ marginTop: 'var(--spacing-6)' }}>
                <Button variant="primary" block onClick={() => navigate('/')}>
                    Powrót do Dashboard
                </Button>
            </div>
        </div>
    );
};

export default Settings;

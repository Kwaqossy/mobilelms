import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCog, FaSignOutAlt, FaUser } from 'react-icons/fa';

interface DashboardHeaderProps {
    userName: string;
    onLogout: () => void;
}

const DashboardHeader: React.FC<DashboardHeaderProps> = ({ userName, onLogout }) => {
    const navigate = useNavigate();

    return (
        <div
            style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--spacing-4)',
                paddingBottom: 'var(--spacing-3)',
                borderBottom: '1px solid var(--color-border)'
            }}
        >
            {/* Lewa strona: Avatar + Imię */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <div
                    style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 'var(--font-weight-bold)',
                        fontSize: 'var(--font-size-lg)'
                    }}
                >
                    <FaUser size={20} />
                </div>
                <div>
                    <h1
                        style={{
                            fontSize: 'var(--font-size-xl)',
                            fontWeight: 'var(--font-weight-semibold)',
                            margin: 0,
                            color: 'var(--color-text-primary)'
                        }}
                    >
                        {userName || 'Dashboard'}
                    </h1>
                </div>
            </div>

            {/* Prawa strona: Settings + Logout (małe ikony) */}
            <div style={{ display: 'flex', gap: 'var(--spacing-2)', alignItems: 'center' }}>
                <button
                    onClick={() => navigate('/settings')}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 'var(--spacing-2)',
                        color: 'var(--color-text-secondary)',
                        borderRadius: 'var(--radius-md)',
                        transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--color-background-secondary)';
                        e.currentTarget.style.color = 'var(--color-text-primary)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--color-text-secondary)';
                    }}
                    title="Ustawienia"
                >
                    <FaCog size={20} />
                </button>
                <button
                    onClick={onLogout}
                    style={{
                        background: 'transparent',
                        border: '1px solid var(--color-border)',
                        cursor: 'pointer',
                        padding: 'var(--spacing-2)',
                        color: 'var(--color-text-secondary)',
                        borderRadius: 'var(--radius-md)',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-1)',
                        fontSize: 'var(--font-size-sm)'
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--color-error)';
                        e.currentTarget.style.color = 'white';
                        e.currentTarget.style.borderColor = 'var(--color-error)';
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = 'var(--color-text-secondary)';
                        e.currentTarget.style.borderColor = 'var(--color-border)';
                    }}
                    title="Wyloguj"
                >
                    <FaSignOutAlt size={16} />
                    <span style={{ display: window.innerWidth > 768 ? 'inline' : 'none' }}>Wyloguj</span>
                </button>
            </div>
        </div>
    );
};

export default DashboardHeader;

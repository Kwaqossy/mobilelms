import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSignOutAlt, FaUser, FaSearch, FaTimes, FaSun, FaMoon, FaCog } from 'react-icons/fa';
import { useTheme } from '../../context/ThemeContext';
import GlobalSearch from '../GlobalSearch';

const Header: React.FC = () => {
  const navigate = useNavigate();
  const [showSearch, setShowSearch] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();

  const handleLogout = () => {
    // Usuń token i dane użytkownika z localStorage
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');
    localStorage.removeItem('user_credentials');

    // Przekieruj do strony logowania
    navigate('/login');
  };

  // Pobierz dane użytkownika z localStorage
  const userData = localStorage.getItem('user_data');
  let userName = 'Użytkownik';

  if (userData) {
    try {
      const user = JSON.parse(userData);
      userName = (user.name || user.login || 'Użytkownik').split(' ')[0];
    } catch (e) {
      console.error('Error parsing user data:', e);
    }
  }

  return (
    <>
      <header className="app-header">
        <div className="app-header-content">
          <div className="app-header-user">
            <span className="app-header-user-icon">
              <FaUser />
            </span>
            <span className="app-header-user-name">{userName}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              title={resolvedTheme === 'dark' ? "Zmień na tryb jasny" : "Zmień na tryb ciemny"}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '44px',
                height: '44px',
                padding: 0,
                borderRadius: 'var(--border-radius-full)',
                minWidth: 'auto',
                color: 'var(--color-primary)'
              }}
            >
              {resolvedTheme === 'dark' ? <FaSun size={20} /> : <FaMoon size={20} />}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => navigate('/settings')}
              title="Ustawienia"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '44px',
                height: '44px',
                padding: 0,
                borderRadius: 'var(--border-radius-full)',
                minWidth: 'auto',
                color: 'var(--color-text-secondary)'
              }}
            >
              <FaCog size={20} />
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowSearch(true)}
              title="Szukaj"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '44px',
                height: '44px',
                padding: 0,
                borderRadius: 'var(--border-radius-full)',
                minWidth: 'auto',
              }}
            >
              <FaSearch size={20} />
            </button>
            <button
              className="btn btn-ghost btn-sm app-header-logout"
              onClick={handleLogout}
              title="Wyloguj"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '44px',
                height: '44px',
                padding: 0,
                borderRadius: 'var(--border-radius-full)',
                minWidth: 'auto',
                color: 'var(--color-error)'
              }}
            >
              <FaSignOutAlt size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Search Modal */}
      {showSearch && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 9999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: 'var(--spacing-8)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowSearch(false);
            }
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '500px',
              padding: '0 var(--spacing-4)',
            }}
          >
            <div
              style={{
                backgroundColor: 'var(--color-background)',
                borderRadius: 'var(--border-radius-lg)',
                padding: 'var(--spacing-4)',
                boxShadow: 'var(--shadow-xl)',
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--spacing-3)',
              }}>
                <h3 style={{
                  margin: 0,
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 'var(--font-weight-semibold)',
                }}>
                  Szukaj
                </h3>
                <button
                  onClick={() => setShowSearch(false)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 'var(--spacing-2)',
                    cursor: 'pointer',
                    color: 'var(--color-text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <FaTimes />
                </button>
              </div>
              <GlobalSearch
                autoFocus
                onClose={() => setShowSearch(false)}
                variant="modal"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;

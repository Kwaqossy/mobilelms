import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaSignOutAlt, FaUser } from 'react-icons/fa';

const Header: React.FC = () => {
  const navigate = useNavigate();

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
      userName = user.name || user.login || 'Użytkownik';
    } catch (e) {
      console.error('Error parsing user data:', e);
    }
  }

  return (
    <header className="app-header">
      <div className="app-header-content">
        <div className="app-header-user">
          <span className="app-header-user-icon">
            <FaUser />
          </span>
          <span className="app-header-user-name">{userName}</span>
        </div>
        <button 
          className="btn btn-error btn-sm app-header-logout"
          onClick={handleLogout}
          title="Wyloguj"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 'var(--spacing-2)',
            minWidth: 'auto'
          }}
        >
          <FaSignOutAlt /> <span>Wyloguj</span>
        </button>
      </div>
    </header>
  );
};

export default Header;

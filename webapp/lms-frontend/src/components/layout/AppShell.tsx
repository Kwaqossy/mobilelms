import React from 'react';
import BottomNav from './BottomNav';
import Header from './Header';
import { Outlet, useLocation } from 'react-router-dom';
import { useTokenRefresh } from '../../hooks/useTokenRefresh';

const AppShell: React.FC = () => {
  const location = useLocation();
  // Hide BottomNav and Header on login page
  const showNav = location.pathname !== '/login';
  const showHeader = location.pathname !== '/login';
  
  // Auto-refresh token przed wygaśnięciem
  useTokenRefresh();

  return (
    <div className="page">
        {showHeader && <Header />}
        <main className="page-content">
            <Outlet />
        </main>
        {showNav && <BottomNav />}
    </div>
  );
};

export default AppShell;


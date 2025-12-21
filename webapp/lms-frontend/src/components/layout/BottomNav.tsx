import React from 'react';
import { NavLink } from 'react-router-dom';
import { FaUsers, FaTicketAlt, FaMapMarkedAlt, FaCalendarAlt } from 'react-icons/fa';

const BottomNav: React.FC = () => {
  const navItems = [
    { to: '/', icon: <FaUsers />, label: 'Dashboard' },
    { to: '/timetable', icon: <FaCalendarAlt />, label: 'Terminarz' },
    { to: '/tickets', icon: <FaTicketAlt />, label: 'Zgłoszenia' },
    { to: '/map', icon: <FaMapMarkedAlt />, label: 'Mapa' },
  ];

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `bottom-nav-item ${isActive ? 'active' : ''}`
          }
        >
          <div className="bottom-nav-icon">{item.icon}</div>
          <span className="bottom-nav-label">{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
};

export default BottomNav;

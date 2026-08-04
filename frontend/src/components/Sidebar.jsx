import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Users, 
  FolderKanban, 
  CheckSquare, 
  Settings, 
  ShieldCheck, 
  Sun, 
  Moon, 
  LogOut 
} from 'lucide-react';

const Sidebar = ({ isMobileOpen, toggleMobileSidebar }) => {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Admin', 'Sales Manager', 'Sales Executive'] },
    { name: 'Leads Pipeline', path: '/leads', icon: FolderKanban, roles: ['Admin', 'Sales Manager', 'Sales Executive'] },
    { name: 'Customers', path: '/customers', icon: Users, roles: ['Admin', 'Sales Manager', 'Sales Executive'] },
    { name: 'Task Manager', path: '/tasks', icon: CheckSquare, roles: ['Admin', 'Sales Manager', 'Sales Executive'] },
    { name: 'Organization Settings', path: '/admin-panel', icon: ShieldCheck, roles: ['Admin'] },
    { name: 'Profile Updates', path: '/profile', icon: Settings, roles: ['Admin', 'Sales Manager', 'Sales Executive'] },
  ];

  if (!user) return null;

  return (
    <aside className={`sidebar ${isMobileOpen ? 'active' : ''}`}>
      <div style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)' }}>
        <h2 style={{ fontSize: '1.25rem', letterSpacing: '1px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent)' }}>
          CRM<span>360</span>
        </h2>
      </div>

      <nav style={{ padding: '1.5rem 1rem', display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1 }}>
        {navItems.map(item => {
          if (!item.roles.includes(user.role)) return null;
          const IconComponent = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={toggleMobileSidebar}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '8px',
                color: isActive ? '#ffffff' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'var(--accent)' : 'transparent',
                fontWeight: isActive ? '600' : '500',
                fontSize: '0.9rem',
                textDecoration: 'none',
                transition: 'var(--transition-fast)'
              })}
            >
              <IconComponent size={18} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--border-color)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: 'var(--accent-glow)',
            color: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: '0.9rem'
          }}>
            {user.name ? user.name[0].toUpperCase() : 'U'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 'bold', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{user.role}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
          <button 
            type="button" 
            className="theme-toggle-btn" 
            onClick={toggleTheme} 
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <button 
            type="button" 
            className="theme-toggle-btn" 
            onClick={logout} 
            title="Sign Out"
            style={{ color: 'var(--danger)' }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

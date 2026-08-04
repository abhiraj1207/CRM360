import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, User, ShieldCheck, Mail, Calendar } from 'lucide-react';

const AdminPanel = () => {
  const { token, user } = useAuth();
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_URL}/auth/users`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setUsersList(data.users);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to synchronize user profiles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUsers();
    }
  }, [token]);

  const handleRoleChange = async (targetUserId, newRole) => {
    setMessage('');
    setErrorMsg('');
    try {
      const res = await fetch(`${API_URL}/auth/users/${targetUserId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: newRole })
      });
      
      const data = await res.json();
      if (data.success) {
        setMessage(`Upgraded role successfully for ${data.user.name} to ${newRole}`);
        fetchUsers();
      } else {
        setErrorMsg(data.message || 'Operation failed.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed connection to role service.');
    }
  };

  return (
    <div className="page-wrapper">
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Organization Management</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Review accounts directory and update role-based authorization parameters</p>
      </div>

      {message && (
        <div style={{ padding: '10px 14px', backgroundColor: 'var(--success-glow)', border: '1px solid var(--success)', borderRadius: '6px', color: 'var(--success)', fontSize: '0.8rem', marginBottom: '1.5rem' }}>
          {message}
        </div>
      )}

      {errorMsg && (
        <div style={{ padding: '10px 14px', backgroundColor: 'var(--danger-glow)', border: '1px solid var(--danger)', borderRadius: '6px', color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '1.5rem' }}>
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
          Retrieving accounts directory...
        </div>
      ) : (
        <div className="glass-pane table-container" style={{ padding: '1rem' }}>
          <table>
            <thead>
              <tr>
                <th>Profile Name</th>
                <th>Registered Email</th>
                <th>Registration Date</th>
                <th>Current Privilege</th>
                <th>Modify Authorization</th>
              </tr>
            </thead>
            <tbody>
              {usersList.map((item) => {
                const isSelf = item._id.toString() === user.id.toString();
                return (
                  <tr key={item._id}>
                    <td style={{ fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem' }}>
                        {item.name[0].toUpperCase()}
                      </div>
                      <span>{item.name} {isSelf && <small style={{ color: 'var(--accent)', fontWeight: 'bold' }}>(You)</small>}</span>
                    </td>
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                        <Mail size={14} style={{ color: 'var(--text-muted)' }} /> {item.email}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} /> {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td>
                      <span className={`badge`} style={{
                        backgroundColor: item.role === 'Admin' ? 'var(--danger-glow)' : item.role === 'Sales Manager' ? 'var(--success-glow)' : 'var(--info-glow)',
                        color: item.role === 'Admin' ? 'var(--danger)' : item.role === 'Sales Manager' ? 'var(--success)' : 'var(--info)'
                      }}>
                        {item.role}
                      </span>
                    </td>
                    <td>
                      <select
                        className="form-input"
                        value={item.role}
                        onChange={(e) => handleRoleChange(item._id, e.target.value)}
                        disabled={isSelf || user.role !== 'Admin'}
                        style={{ width: '160px', padding: '6px 10px', fontSize: '0.8rem' }}
                      >
                        <option value="Sales Executive">Sales Executive</option>
                        <option value="Sales Manager">Sales Manager</option>
                        <option value="Admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      
      {/* Alert box if not admin */}
      {user.role !== 'Admin' && (
        <div style={{ 
          marginTop: '1.5rem', 
          padding: '1rem', 
          backgroundColor: 'var(--warning-glow)', 
          border: '1px solid var(--warning)', 
          borderRadius: '8px',
          color: 'var(--warning)',
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-start'
        }}>
          <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h4 style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--warning)', marginBottom: '4px' }}>Administrative Mode Disabled</h4>
            <span style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>As a <b>{user.role}</b>, you can view the accounts directories list, but role modification dropdowns are disabled. Only logged-in System Administrators can update role privileges.</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;

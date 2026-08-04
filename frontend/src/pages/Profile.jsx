import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Lock, CheckCircle2, Shield } from 'lucide-react';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [updating, setUpdating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setErrorMsg('');
    setUpdating(true);

    const updateData = { name, email };
    if (password) {
      if (password.length < 6) {
        setErrorMsg('New password must be at least 6 characters.');
        setUpdating(false);
        return;
      }
      updateData.password = password;
    }

    const res = await updateProfile(updateData);
    setUpdating(false);

    if (res.success) {
      setMessage('Profile settings updated successfully!');
      setPassword('');
    } else {
      setErrorMsg(res.message || 'Error occurred updating profile.');
    }
  };

  // Generate roles permissions text mapping
  const getPermissions = () => {
    switch (user?.role) {
      case 'Admin':
        return [
          'Full read & write access across all pipelines',
          'Manage user accounts, upgrades, and system roles',
          'Delete customers, tasks and lead entities',
          'View automated system audit events'
        ];
      case 'Sales Manager':
        return [
          'Read and modify all accounts, leads and pipeline entities',
          'Delegate tasks and assign leads to team executives',
          'Delete customer and lead records',
          'View global sales counts and funnels'
        ];
      case 'Sales Executive':
        return [
          'Add new leads and customers into the pipeline',
          'Track and progress assigned leads through sales stages',
          'View and checkoff assigned task items',
          'Comment and add notes to logs'
        ];
      default:
        return [];
    }
  };

  return (
    <div className="page-wrapper">
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>User Profile Settings</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Modify credentials and review system accessibility rights</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '5fr 4fr', gap: '2rem' }}>
        {/* Profile editing card */}
        <div className="glass-pane" style={{ padding: '2.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.5rem' }}>Modify Credentials</h3>

          {message && (
            <div style={{ padding: '10px', backgroundColor: 'var(--success-glow)', border: '1px solid var(--success)', borderRadius: '6px', color: 'var(--success)', fontSize: '0.8rem', marginBottom: '1rem' }}>
              {message}
            </div>
          )}

          {errorMsg && (
            <div style={{ padding: '10px', backgroundColor: 'var(--danger-glow)', border: '1px solid var(--danger)', borderRadius: '6px', color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '1rem' }}>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-name">Full Name</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }} />
                <input
                  id="profile-name"
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  style={{ paddingLeft: '38px' }}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="profile-email">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }} />
                <input
                  id="profile-email"
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{ paddingLeft: '38px' }}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="profile-pwd">New Password (leave empty to keep current)</label>
              <div style={{ position: 'relative' }}>
                <Lock size={16} style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }} />
                <input
                  id="profile-pwd"
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ paddingLeft: '38px' }}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={updating}>
              {updating ? 'Updating...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* Roles and permissions display */}
        <div className="glass-pane" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem' }}>
            <span style={{
              width: '44px',
              height: '44px',
              borderRadius: '8px',
              backgroundColor: 'var(--accent-glow)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Shield size={22} />
            </span>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700' }}>Access & Role Privilege Scope</h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>You are authenticated as: <b>{user?.role}</b></span>
            </div>
          </div>

          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', lineHeight: '1.5' }}>
            The system employs Role-Based Access Control (RBAC) to enforce security partitions:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {getPermissions().map((perm, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                <CheckCircle2 size={16} style={{ color: 'var(--success)', marginTop: '2px', flexShrink: 0 }} />
                <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>{perm}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <style>{`
        @media (max-width: 768px) {
          div[style*="grid-template-columns: 5fr 4fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Profile;

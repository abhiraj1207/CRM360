import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Mail, ArrowRight, Lightbulb } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { forgotPassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setErrorMsg('');

    if (!email) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }

    setSubmitting(true);
    const res = await forgotPassword(email);
    setSubmitting(false);

    if (res.success) {
      setMessage(res.message);
      setTimeout(() => {
        navigate(`/reset-password?email=${encodeURIComponent(email)}`);
      }, 4000);
    } else {
      setErrorMsg(res.message || 'Error executing request. Verify the email is correct.');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(ellipse at bottom, #0f172a 0%, #020617 100%)',
      padding: '24px'
    }}>
      <div className="glass-pane" style={{
        maxWidth: '420px',
        width: '100%',
        padding: '2.5rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center'
      }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '12px',
          backgroundColor: 'var(--accent-glow)',
          color: 'var(--accent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1rem'
        }}>
          <ShieldCheck size={28} />
        </div>

        <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '4px' }}>Password Recovery</h2>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '2rem', textAlign: 'center' }}>
          We will generate a 6-digit OTP code to reset your password.
        </span>

        {message && (
          <div style={{
            width: '100%',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            color: 'var(--success)',
            fontSize: '0.8rem',
            padding: '10px 12px',
            borderRadius: '6px',
            marginBottom: '1rem',
            lineHeight: '1.4'
          }}>
            🎉 {message}
            <br />
            <span style={{ fontWeight: 'bold' }}>Redirecting to verification page...</span>
          </div>
        )}

        {errorMsg && (
          <div style={{
            width: '100%',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.2)',
            color: 'var(--danger)',
            fontSize: '0.8rem',
            padding: '10px 12px',
            borderRadius: '6px',
            marginBottom: '1rem',
            textAlign: 'center'
          }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="email-input">Registry Email</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }} />
              <input
                id="email-input"
                type="email"
                className="form-input"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ paddingLeft: '38px' }}
                disabled={submitting}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={submitting}>
            {submitting ? 'Requesting OTP...' : 'Send Recovery OTP'} <ArrowRight size={16} />
          </button>
        </form>

        <div style={{
          width: '100%',
          backgroundColor: 'var(--bg-tertiary)',
          border: '1px solid var(--border-color)',
          fontSize: '0.75rem',
          padding: '10px',
          borderRadius: '6px',
          marginTop: '1.5rem',
          color: 'var(--text-secondary)',
          display: 'flex',
          gap: '8px'
        }}>
          <div><Lightbulb size={16} style={{ color: 'var(--warning)' }} /></div>
          <span>Since this is a development server, the 6-digit OTP code will print directly in your <b>backend console logs</b>.</span>
        </div>

        <div style={{ marginTop: '2rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Remember your password? <Link to="/login" style={{ fontWeight: '700' }}>Login back</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;

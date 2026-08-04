import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Target, 
  CheckSquare, 
  CheckCircle, 
  DollarSign, 
  TrendingUp,
  Clock,
  ArrowRight
} from 'lucide-react';

const Dashboard = () => {
  const { token, user } = useAuth();
  const [stats, setStats] = useState(null);
  const [pipeline, setPipeline] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_URL}/dashboard/stats`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setPipeline(data.pipeline);
        setActivities(data.activities);
      } else {
        setErrorMsg(data.message || 'Error occurred loading stats.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to synchronize dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchStats();
    }
  }, [token]);

  if (loading) {
    return (
      <div className="page-wrapper" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading CRM aggregate data...</p>
      </div>
    );
  }

  // Calculate funnel percentages based on max stage count
  const getMaxPipelineValue = () => {
    if (!pipeline) return 1;
    const vals = Object.values(pipeline);
    return Math.max(...vals, 1);
  };

  const maxVal = getMaxPipelineValue();

  return (
    <div className="page-wrapper">
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Dashboard Overview</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Real-time sales insights and analytics report for you ({user.role})</p>
      </div>

      {errorMsg && (
        <div style={{ padding: '1rem', backgroundColor: 'var(--danger-glow)', border: '1px solid var(--danger)', borderRadius: '8px', color: 'var(--danger)', marginBottom: '1.5rem' }}>
          {errorMsg}
        </div>
      )}

      {stats && (
        <div className="stats-grid">
          {/* Total Customers */}
          <div className="glass-pane stat-card">
            <div className="stat-info">
              <h4>Total Customers</h4>
              <p>{stats.totalCustomers}</p>
            </div>
            <div className="stat-icon icon-blue">
              <Users size={24} />
            </div>
          </div>

          {/* Active Leads */}
          <div className="glass-pane stat-card">
            <div className="stat-info">
              <h4>Active Leads</h4>
              <p>{stats.activeLeads}</p>
            </div>
            <div className="stat-icon icon-yellow">
              <Target size={24} />
            </div>
          </div>

          {/* Pending Tasks */}
          <div className="glass-pane stat-card">
            <div className="stat-info">
              <h4>Pending Tasks</h4>
              <p>{stats.pendingTasks}</p>
            </div>
            <div className="stat-icon icon-red">
              <CheckSquare size={24} />
            </div>
          </div>

          {/* Closed Deals */}
          <div className="glass-pane stat-card">
            <div className="stat-info">
              <h4>Closed Deals</h4>
              <p>{stats.closedDeals}</p>
            </div>
            <div className="stat-icon icon-green">
              <CheckCircle size={24} />
            </div>
          </div>

          {/* Total revenue */}
          {(user.role === 'Admin' || user.role === 'Sales Manager') && (
            <div className="glass-pane stat-card">
              <div className="stat-info">
                <h4>Pipeline Value</h4>
                <p>${stats.totalRevenue.toLocaleString()}</p>
              </div>
              <div className="stat-icon icon-green" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)' }}>
                <DollarSign size={24} />
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '5fr 4fr', gap: '2rem', marginTop: '2rem' }}>
        {/* Pipeline Funnel visualization */}
        {pipeline && (
          <div className="glass-pane" style={{ padding: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={18} style={{ color: 'var(--accent)' }} /> Sales Funnel Progression
            </h3>
            <div className="funnel-container">
              {Object.entries(pipeline).map(([stage, count]) => {
                const percentage = maxVal > 0 ? (count / maxVal) * 100 : 0;
                return (
                  <div key={stage} className="funnel-bar-wrapper">
                    <span className="funnel-label">{stage}</span>
                    <div className="funnel-rail">
                      <div 
                        className="funnel-fill" 
                        style={{ 
                          width: `${percentage}%`,
                          backgroundColor: stage === 'Won' ? 'var(--success)' : stage === 'Lost' ? 'var(--danger)' : 'var(--accent)'
                        }} 
                      />
                    </div>
                    <span className="funnel-val">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Combined Activities log */}
        <div className="glass-pane" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={18} style={{ color: 'var(--accent)' }} /> Recent Activity Logs
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', maxHeight: '320px', paddingRight: '4px' }}>
            {activities.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)' }}>
                No recent activity logged in the CRM database.
              </div>
            ) : (
              activities.map((act) => (
                <div key={act.id} style={{ display: 'flex', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                  <div style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: act.type === 'lead' ? 'var(--warning-glow)' : 'var(--success-glow)',
                    color: act.type === 'lead' ? 'var(--warning)' : 'var(--success)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.7rem',
                    fontWeight: 'bold',
                    flexShrink: 0
                  }}>
                    {act.type === 'lead' ? 'L' : 'C'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flexGrow: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700' }}>
                        {act.subjectName} <span style={{ fontWeight: 'normal', color: 'var(--text-muted)' }}>({act.company || 'N/A'})</span>
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {new Date(act.date).toLocaleDateString()}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.8rem', fontWeight: '500', color: 'var(--accent)' }}>{act.action}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{act.details}</span>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Performed by: {act.performedBy}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      
      {/* Inject styling inside page-wrapper for responsiveness */}
      <style>{`
        @media (max-width: 991px) {
          div[style*="grid-template-columns: 5fr 4fr"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;

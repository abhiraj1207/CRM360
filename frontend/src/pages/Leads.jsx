import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  FolderKanban, 
  List, 
  Search, 
  Plus, 
  Mail, 
  Phone, 
  Building, 
  DollarSign, 
  User, 
  Calendar,
  X,
  MessageSquare,
  History,
  CheckCircle2,
  Trash2
} from 'lucide-react';

const Leads = () => {
  const { token, user } = useAuth();
  const [leads, setLeads] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'list'
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  
  // Form forms state
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newValue, setNewValue] = useState(0);
  const [newAssignedTo, setNewAssignedTo] = useState('');
  const [newStatus, setNewStatus] = useState('New');
  
  // Note additions state
  const [noteText, setNoteText] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const fetchLeads = async () => {
    try {
      let queryUrl = `${API_URL}/leads`;
      const params = [];
      if (search) params.push(`search=${encodeURIComponent(search)}`);
      if (statusFilter) params.push(`status=${encodeURIComponent(statusFilter)}`);
      if (params.length) queryUrl += `?${params.join('&')}`;

      const res = await fetch(queryUrl, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setLeads(data.leads);
      }
    } catch (err) {
      console.error('Error fetching leads:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeam = async () => {
    if (user.role === 'Sales Executive') return;
    try {
      const res = await fetch(`${API_URL}/auth/users`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setTeamMembers(data.users);
      }
    } catch (err) {
      console.error('Error fetching team:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchLeads();
      fetchTeam();
    }
  }, [token, search, statusFilter]);

  const handleCreateLead = async (e) => {
    e.preventDefault();
    if (!newName || !newEmail) {
      alert('Name and Email are required.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          phone: newPhone,
          company: newCompany,
          value: parseFloat(newValue) || 0,
          status: newStatus,
          assignedTo: newAssignedTo || undefined
        })
      });
      
      const data = await res.json();
      if (data.success) {
        fetchLeads();
        setShowAddModal(false);
        // Reset form
        setNewName('');
        setNewEmail('');
        setNewPhone('');
        setNewCompany('');
        setNewValue(0);
        setNewAssignedTo('');
        setNewStatus('New');
      } else {
        alert(data.message || 'Error occurred creating lead.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenDetail = async (lead) => {
    try {
      const res = await fetch(`${API_URL}/leads/${lead._id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setSelectedLead(data.lead);
        setShowDetailModal(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateStatus = async (statusVal) => {
    if (!selectedLead) return;
    try {
      const res = await fetch(`${API_URL}/leads/${selectedLead._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: statusVal })
      });
      const data = await res.json();
      if (data.success) {
        // Refresh details modal & active list
        setSelectedLead(data.lead);
        fetchLeads();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReassignLead = async (userId) => {
    if (!selectedLead) return;
    try {
      const res = await fetch(`${API_URL}/leads/${selectedLead._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ assignedTo: userId })
      });
      const data = await res.json();
      if (data.success) {
        setSelectedLead(data.lead);
        fetchLeads();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText || !selectedLead) return;

    try {
      const res = await fetch(`${API_URL}/leads/${selectedLead._id}/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ text: noteText })
      });
      const data = await res.json();
      if (data.success) {
        setSelectedLead(data.lead);
        setNoteText('');
        fetchLeads(); // update list in background
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleConvertLead = async () => {
    if (!selectedLead) return;
    if (!window.confirm(`Are you sure you want to convert "${selectedLead.name}" into a Customer customer record?`)) return;

    try {
      const res = await fetch(`${API_URL}/leads/${selectedLead._id}/convert`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        alert('🎉 Lead converted successfully into an active customer! Notifications are triggered for managers.');
        setShowDetailModal(false);
        fetchLeads();
      } else {
        alert(data.message || 'Conversion failed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteLead = async (leadId) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) return;
    try {
      const res = await fetch(`${API_URL}/leads/${leadId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setShowDetailModal(false);
        fetchLeads();
      } else {
        alert(data.message || 'Failed to delete lead.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Kanban setup
  const stages = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Won', 'Lost'];

  const getLeadsByStage = (stage) => {
    return leads.filter(l => l.status === stage);
  };

  const getStatusBadgeClass = (statusStr) => {
    switch(statusStr) {
      case 'New': return 'badge-new';
      case 'Contacted': return 'badge-contacted';
      case 'Qualified': return 'badge-qualified';
      case 'Proposal Sent': return 'badge-proposal';
      case 'Won': return 'badge-won';
      case 'Lost': return 'badge-lost';
      default: return '';
    }
  };

  return (
    <div className="page-wrapper">
      {/* Top Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Leads Pipeline</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Trace prospects flow and progress them through stages</p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {/* View Toggler */}
          <div className="glass-pane" style={{ display: 'flex', padding: '4px' }}>
            <button 
              type="button"
              onClick={() => setViewMode('kanban')}
              style={{
                background: viewMode === 'kanban' ? 'var(--accent)' : 'transparent',
                color: viewMode === 'kanban' ? '#fff' : 'var(--text-secondary)',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.8rem',
                fontWeight: '600'
              }}
            >
              <FolderKanban size={14} /> Kanban
            </button>
            <button
              type="button" 
              onClick={() => setViewMode('list')}
              style={{
                background: viewMode === 'list' ? 'var(--accent)' : 'transparent',
                color: viewMode === 'list' ? '#fff' : 'var(--text-secondary)',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.8rem',
                fontWeight: '600'
              }}
            >
              <List size={14} /> List View
            </button>
          </div>

          <button 
            type="button" 
            className="btn btn-primary"
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={16} /> Add Lead
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-pane" style={{ padding: '1rem', display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search leads by name, email, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '38px' }}
          />
        </div>

        {viewMode === 'list' && (
          <div style={{ width: '180px' }}>
            <select 
              className="form-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              {stages.map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Loading state */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
          Syncing lead pipeline...
        </div>
      ) : (
        <>
          {/* KANBAN PIPELINE */}
          {viewMode === 'kanban' && (
            <div className="kanban-board">
              {stages.map(stage => {
                const stageLeads = getLeadsByStage(stage);
                return (
                  <div key={stage} className="kanban-column">
                    <div className="kanban-column-header">
                      <span className="kanban-column-title">{stage}</span>
                      <span className="kanban-column-count">{stageLeads.length}</span>
                    </div>

                    <div className="kanban-card-list">
                      {stageLeads.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                          No leads
                        </div>
                      ) : (
                        stageLeads.map(lead => (
                          <div 
                            key={lead._id}
                            className="kanban-card"
                            onClick={() => handleOpenDetail(lead)}
                          >
                            <h4 className="kanban-card-title">{lead.name}</h4>
                            <p className="kanban-card-sub">{lead.company || 'Individual'}</p>
                            
                            <div className="kanban-card-footer">
                              <span className="kanban-card-price">${lead.value.toLocaleString()}</span>
                              <span className="kanban-card-owner">{lead.assignedTo?.name || 'Unassigned'}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* LIST TABLE VIEW */}
          {viewMode === 'list' && (
            <div className="glass-pane table-container" style={{ padding: '1rem' }}>
              {leads.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
                  No leads found matching your criteria.
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Company</th>
                      <th>Email</th>
                      <th>Value</th>
                      <th>Owner</th>
                      <th>Stage</th>
                      <th>Updated At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map(lead => (
                      <tr 
                        key={lead._id} 
                        onClick={() => handleOpenDetail(lead)}
                        style={{ cursor: 'pointer', transition: 'var(--transition-fast)' }}
                        hover-style={{ backgroundColor: 'var(--bg-tertiary)' }}
                      >
                        <td style={{ fontWeight: '700' }}>{lead.name}</td>
                        <td>{lead.company || '—'}</td>
                        <td>{lead.email}</td>
                        <td style={{ fontWeight: '700', color: 'var(--success)' }}>${lead.value.toLocaleString()}</td>
                        <td>{lead.assignedTo?.name || '—'}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(lead.status)}`}>{lead.status}</span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {new Date(lead.updatedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}

      {/* CREATE LEAD MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <button 
              onClick={() => setShowAddModal(false)}
              style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem' }}>Create New Lead</h3>

            <form onSubmit={handleCreateLead} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="lead-name">Name *</label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                  <input 
                    id="lead-name"
                    type="text" 
                    className="form-input" 
                    placeholder="Full name" 
                    value={newName} 
                    onChange={e => setNewName(e.target.value)}
                    style={{ paddingLeft: '34px' }}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="lead-email">Email Address *</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                  <input 
                    id="lead-email"
                    type="email" 
                    className="form-input" 
                    placeholder="name@email.com" 
                    value={newEmail} 
                    onChange={e => setNewEmail(e.target.value)}
                    style={{ paddingLeft: '34px' }}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="lead-phone">Phone</label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      id="lead-phone"
                      type="text" 
                      className="form-input" 
                      placeholder="Number" 
                      value={newPhone} 
                      onChange={e => setNewPhone(e.target.value)}
                      style={{ paddingLeft: '34px' }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="lead-company">Company</label>
                  <div style={{ position: 'relative' }}>
                    <Building size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      id="lead-company"
                      type="text" 
                      className="form-input" 
                      placeholder="Tech Corp" 
                      value={newCompany} 
                      onChange={e => setNewCompany(e.target.value)}
                      style={{ paddingLeft: '34px' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="lead-value">Deal Value ($)</label>
                  <div style={{ position: 'relative' }}>
                    <DollarSign size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      id="lead-value"
                      type="number" 
                      className="form-input" 
                      placeholder="5000" 
                      value={newValue} 
                      onChange={e => setNewValue(e.target.value)}
                      style={{ paddingLeft: '34px' }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="lead-status">Initial Stage</label>
                  <select 
                    id="lead-status"
                    className="form-input"
                    value={newStatus}
                    onChange={e => setNewStatus(e.target.value)}
                  >
                    {stages.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Assignee select for Admin/Manager */}
              {(user.role === 'Admin' || user.role === 'Sales Manager') && (
                <div className="form-group">
                  <label className="form-label" htmlFor="lead-assignee">Assign Representative</label>
                  <select 
                    id="lead-assignee"
                    className="form-input"
                    value={newAssignedTo}
                    onChange={e => setNewAssignedTo(e.target.value)}
                  >
                    <option value="">Assign to Yourself</option>
                    {teamMembers.map(member => (
                      <option key={member._id} value={member._id}>{member.name} ({member.role})</option>
                    ))}
                  </select>
                </div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
                Create Pipeline Lead
              </button>
            </form>
          </div>
        </div>
      )}

      {/* LEAD DETAILS WINDOW MODAL */}
      {showDetailModal && selectedLead && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '850px', width: '90%', display: 'grid', gridTemplateColumns: '4fr 5fr', gap: '2rem' }}>
            <button 
              onClick={() => setShowDetailModal(false)}
              style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>

            {/* Left Side: Information overview */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', borderRight: '1px solid var(--border-color)', paddingRight: '1.5rem' }}>
              <div>
                <span className={`badge ${getStatusBadgeClass(selectedLead.status)}`} style={{ marginBottom: '8px' }}>
                  {selectedLead.status}
                </span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: '800' }}>{selectedLead.name}</h3>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedLead.company || 'No Company'}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                  <Mail size={16} style={{ color: 'var(--text-muted)' }} />
                  <span>{selectedLead.email}</span>
                </div>
                {selectedLead.phone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                    <Phone size={16} style={{ color: 'var(--text-muted)' }} />
                    <span>{selectedLead.phone}</span>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                  <DollarSign size={16} style={{ color: 'var(--success)' }} />
                  <span style={{ fontWeight: 'bold' }}>Deal Value: ${selectedLead.value.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                  <User size={16} style={{ color: 'var(--text-muted)' }} />
                  <span>Assigned Representative: <b>{selectedLead.assignedTo?.name || 'Unassigned'}</b></span>
                </div>
              </div>

              {/* Status Update Sector */}
              <div className="form-group" style={{ marginTop: 'auto' }}>
                <label className="form-label" htmlFor="detail-status">Stage Progression</label>
                <select 
                  id="detail-status"
                  className="form-input"
                  value={selectedLead.status}
                  onChange={(e) => handleUpdateStatus(e.target.value)}
                >
                  {stages.map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              {/* Reassignment Dropdown (Manager/Admin Only) */}
              {(user.role === 'Admin' || user.role === 'Sales Manager') && (
                <div className="form-group">
                  <label className="form-label" htmlFor="detail-assignee">Reassign Lead Owner</label>
                  <select 
                    id="detail-assignee"
                    className="form-input"
                    value={selectedLead.assignedTo?._id || ''}
                    onChange={(e) => handleReassignLead(e.target.value)}
                  >
                    {teamMembers.map(member => (
                      <option key={member._id} value={member._id}>{member.name} ({member.role})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Convert to Customer Button */}
              {selectedLead.status === 'Won' && (
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={handleConvertLead}
                  style={{ backgroundColor: 'var(--success)', display: 'flex', justifyContent: 'center', width: '100%', gap: '8px' }}
                >
                  <CheckCircle2 size={16} /> Convert to Customer 🎉
                </button>
              )}

              {/* Delete trigger for Admins */}
              {(user.role === 'Admin' || user.role === 'Sales Manager') && (
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => handleDeleteLead(selectedLead._id)}
                  style={{ color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)', hover: { backgroundColor: 'var(--danger-glow)' } }}
                >
                  <Trash2 size={16} /> Delete Lead Record
                </button>
              )}
            </div>

            {/* Right Side: Notes and History Logs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', overflow: 'hidden', height: '480px' }}>
              
              {/* Notes Thread */}
              <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '800', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MessageSquare size={16} style={{ color: 'var(--accent)' }} /> Discussion Notes ({selectedLead.notes.length})
                </h4>
                
                <div style={{ 
                  flexGrow: 1, 
                  overflowY: 'auto', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: '6px', 
                  padding: '10px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '8px',
                  backgroundColor: 'var(--bg-primary)'
                }}>
                  {selectedLead.notes.length === 0 ? (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>No notes logs added yet. Write one below.</span>
                  ) : (
                    selectedLead.notes.map((note, idx) => (
                      <div key={idx} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '8px 12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 'bold' }}>{note.author}</span>
                          <span>{new Date(note.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-primary)', lineHeight: '1.4' }}>{note.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="Type note update..." 
                    value={noteText}
                    onChange={e => setNoteText(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '8px 14px' }}>
                    Post
                  </button>
                </form>
              </div>

              {/* History trail logs */}
              <div style={{ height: '180px', display: 'flex', flexDirection: 'column' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '800', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <History size={16} style={{ color: 'var(--accent)' }} /> Lead Activity Timeline
                </h4>
                <div style={{ 
                  flexGrow: 1, 
                  overflowY: 'auto', 
                  border: '1px solid var(--border-color)', 
                  borderRadius: '6px', 
                  padding: '8px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '6px',
                  backgroundColor: 'var(--bg-primary)'
                }}>
                  {selectedLead.history.map((hist, idx) => (
                    <div key={idx} style={{ fontSize: '0.75rem', lineHeights: '1.3' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{new Date(hist.date).toLocaleDateString()} — </span>
                      <b style={{ color: 'var(--accent)' }}>{hist.action}: </b>
                      <span>{hist.details}</span>
                      <span style={{ color: 'var(--text-muted)' }}> ({hist.performedBy})</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
      
      <style>{`
        tr:hover {
          background-color: var(--bg-tertiary) !important;
        }
        @media (max-width: 900px) {
          div[style*="grid-template-columns: 4fr 5fr"] {
            grid-template-columns: 1fr !important;
            height: 90vh !important;
            overflow-y: auto !important;
          }
          div[style*="height: 480px"] {
            height: auto !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Leads;

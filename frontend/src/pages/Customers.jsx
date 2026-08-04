import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Search, 
  Plus, 
  Mail, 
  Phone, 
  Building, 
  User, 
  X,
  History,
  Trash2,
  Edit2
} from 'lucide-react';

const Customers = () => {
  const { token, user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [status, setStatus] = useState('Active');
  const [assignedTo, setAssignedTo] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const fetchCustomers = async () => {
    try {
      let queryUrl = `${API_URL}/customers`;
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
        setCustomers(data.customers);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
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
      console.error('Error fetching team list:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCustomers();
      fetchTeam();
    }
  }, [token, search, statusFilter]);

  const handleCreateCustomer = async (e) => {
    e.preventDefault();
    if (!name || !email) {
      alert('Name and Email are required.');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          email,
          phone,
          company,
          status,
          assignedTo: assignedTo || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        fetchCustomers();
        setShowAddModal(false);
        // Reset forms
        setName('');
        setEmail('');
        setPhone('');
        setCompany('');
        setStatus('Active');
        setAssignedTo('');
      } else {
        alert(data.message || 'Failed to create customer');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenDetail = async (customer) => {
    try {
      const res = await fetch(`${API_URL}/customers/${customer._id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setSelectedCustomer(data.customer);
        // Load details into edit form
        setName(data.customer.name);
        setEmail(data.customer.email);
        setPhone(data.customer.phone || '');
        setCompany(data.customer.company || '');
        setStatus(data.customer.status);
        setAssignedTo(data.customer.assignedTo?._id || '');
        
        setIsEditing(false);
        setShowDetailModal(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCustomer = async (e) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    try {
      const res = await fetch(`${API_URL}/customers/${selectedCustomer._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          email,
          phone,
          company,
          status,
          assignedTo: assignedTo || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setSelectedCustomer(data.customer);
        setIsEditing(false);
        fetchCustomers();
      } else {
        alert(data.message || 'Error updating customer info.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCustomer = async (customerId) => {
    if (!window.confirm('Are you sure you want to delete this customer record?')) return;

    try {
      const res = await fetch(`${API_URL}/customers/${customerId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setShowDetailModal(false);
        fetchCustomers();
      } else {
        alert(data.message || 'Failed to delete customer');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="page-wrapper">
      {/* Top Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Customer Directory</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Display, search, and update client records</p>
        </div>

        <button 
          type="button" 
          className="btn btn-primary"
          onClick={() => {
            setName('');
            setEmail('');
            setPhone('');
            setCompany('');
            setStatus('Active');
            setAssignedTo('');
            setShowAddModal(true);
          }}
        >
          <Plus size={16} /> Add Customer
        </button>
      </div>

      {/* Filter and Search */}
      <div className="glass-pane" style={{ padding: '1rem', display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '14px', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            className="form-input" 
            placeholder="Search customers by name, email, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: '38px' }}
          />
        </div>

        <div style={{ width: '180px' }}>
          <select 
            className="form-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Table view */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
          Retrieving customer lists...
        </div>
      ) : (
        <div className="glass-pane table-container" style={{ padding: '1rem' }}>
          {customers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
              No customer logs found.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Created Date</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(cust => (
                  <tr 
                    key={cust._id} 
                    onClick={() => handleOpenDetail(cust)}
                    style={{ cursor: 'pointer', transition: 'var(--transition-fast)' }}
                  >
                    <td style={{ fontWeight: '700' }}>{cust.name}</td>
                    <td>{cust.company || '—'}</td>
                    <td>{cust.email}</td>
                    <td>{cust.phone || '—'}</td>
                    <td>{cust.assignedTo?.name || '—'}</td>
                    <td>
                      <span className={`badge ${cust.status === 'Active' ? 'badge-active' : 'badge-inactive'}`}>
                        {cust.status}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {new Date(cust.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '500px' }}>
            <button 
              onClick={() => setShowAddModal(false)}
              style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem' }}>Add Customer</h3>

            <form onSubmit={handleCreateCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="cust-name">Name *</label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                  <input 
                    id="cust-name"
                    type="text" 
                    className="form-input" 
                    placeholder="Full name" 
                    value={name} 
                    onChange={e => setName(e.target.value)}
                    style={{ paddingLeft: '34px' }}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="cust-email">Email Address *</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                  <input 
                    id="cust-email"
                    type="email" 
                    className="form-input" 
                    placeholder="name@email.com" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)}
                    style={{ paddingLeft: '34px' }}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="cust-phone">Phone</label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      id="cust-phone"
                      type="text" 
                      className="form-input" 
                      placeholder="Number" 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)}
                      style={{ paddingLeft: '34px' }}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="cust-company">Company</label>
                  <div style={{ position: 'relative' }}>
                    <Building size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      id="cust-company"
                      type="text" 
                      className="form-input" 
                      placeholder="Tech Corp" 
                      value={company} 
                      onChange={e => setCompany(e.target.value)}
                      style={{ paddingLeft: '34px' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="cust-status">Status</label>
                  <select 
                    id="cust-status"
                    className="form-input"
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                {/* Assignee select for Admin/Manager */}
                {(user.role === 'Admin' || user.role === 'Sales Manager') && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="cust-owner">Owner</label>
                    <select 
                      id="cust-owner"
                      className="form-input"
                      value={assignedTo}
                      onChange={e => setAssignedTo(e.target.value)}
                    >
                      <option value="">Assign to Yourself</option>
                      {teamMembers.map(member => (
                        <option key={member._id} value={member._id}>{member.name} ({member.role})</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
                Save Customer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER DETAILS MODAL (WITH EDIT OPTIONS) */}
      {showDetailModal && selectedCustomer && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '800px', width: '90%', display: 'grid', gridTemplateColumns: '4fr 5fr', gap: '2rem' }}>
            <button 
              onClick={() => setShowDetailModal(false)}
              style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>

            {/* Left Side: Detail metadata / Edit fields forms */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', borderRight: '1px solid var(--border-color)', paddingRight: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${selectedCustomer.status === 'Active' ? 'badge-active' : 'badge-inactive'}`}>
                  {selectedCustomer.status}
                </span>

                <button 
                  onClick={() => setIsEditing(prev => !prev)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.8rem',
                    fontWeight: 'bold'
                  }}
                >
                  <Edit2 size={14} /> {isEditing ? 'Cancel Edit' : 'Edit Info'}
                </button>
              </div>

              {isEditing ? (
                <form onSubmit={handleUpdateCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-name">Name</label>
                    <input 
                      id="edit-name"
                      type="text" 
                      className="form-input" 
                      value={name} 
                      onChange={e => setName(e.target.value)} 
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-email">Email</label>
                    <input 
                      id="edit-email"
                      type="email" 
                      className="form-input" 
                      value={email} 
                      onChange={e => setEmail(e.target.value)} 
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-phone">Phone</label>
                    <input 
                      id="edit-phone"
                      type="text" 
                      className="form-input" 
                      value={phone} 
                      onChange={e => setPhone(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="edit-company">Company</label>
                    <input 
                      id="edit-company"
                      type="text" 
                      className="form-input" 
                      value={company} 
                      onChange={e => setCompany(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label" htmlFor="edit-status">Status</label>
                      <select id="edit-status" className="form-input" value={status} onChange={e => setStatus(e.target.value)}>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>

                    {(user.role === 'Admin' || user.role === 'Sales Manager') && (
                      <div className="form-group">
                        <label className="form-label" htmlFor="edit-assignee">Owner</label>
                        <select id="edit-assignee" className="form-input" value={assignedTo} onChange={e => setAssignedTo(e.target.value)}>
                          {teamMembers.map(item => (
                            <option key={item._id} value={item._id}>{item.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '6px' }}>
                    Save Changes
                  </button>
                </form>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <div>
                    <h3 style={{ fontSize: '1.4rem', fontWeight: '800' }}>{selectedCustomer.name}</h3>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedCustomer.company || 'No Company'}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                      <Mail size={16} style={{ color: 'var(--text-muted)' }} />
                      <span>{selectedCustomer.email}</span>
                    </div>
                    {selectedCustomer.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                        <Phone size={16} style={{ color: 'var(--text-muted)' }} />
                        <span>{selectedCustomer.phone}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem' }}>
                      <User size={16} style={{ color: 'var(--text-muted)' }} />
                      <span>Account Owner: <b>{selectedCustomer.assignedTo?.name || 'Unassigned'}</b></span>
                    </div>
                  </div>

                  {/* Delete trigger for Admins / Managers */}
                  {(user.role === 'Admin' || user.role === 'Sales Manager') && (
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => handleDeleteCustomer(selectedCustomer._id)}
                      style={{ color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)', marginTop: 'auto' }}
                    >
                      <Trash2 size={16} /> Delete Customer Record
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Right Side: Customer history timeline log */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '420px' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <History size={16} style={{ color: 'var(--accent)' }} /> Customer Log Timeline
              </h4>

              <div style={{
                flexGrow: 1,
                overflowY: 'auto',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                backgroundColor: 'var(--bg-primary)'
              }}>
                {selectedCustomer.history.map((hist, idx) => (
                  <div key={idx} style={{ fontSize: '0.75rem', lineHeight: '1.4', borderBottom: '1px solid var(--border-color)', paddingBottom: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginBottom: '2px' }}>
                      <span style={{ fontWeight: 'bold', color: 'var(--accent)' }}>{hist.action}</span>
                      <span>{new Date(hist.date).toLocaleDateString()}</span>
                    </div>
                    <p style={{ color: 'var(--text-secondary)' }}>{hist.details}</p>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Updated By: {hist.performedBy}</span>
                  </div>
                ))}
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
        }
      `}</style>
    </div>
  );
};

export default Customers;

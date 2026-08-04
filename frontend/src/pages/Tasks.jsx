import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  CheckSquare, 
  Plus, 
  Calendar, 
  User, 
  Clock, 
  Trash2, 
  X,
  ClipboardList
} from 'lucide-react';

const Tasks = () => {
  const { token, user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API_URL}/tasks`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setTasks(data.tasks);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeam = async () => {
    // If not executive, load team members to delegate tasks to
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
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchTasks();
      fetchTeam();
    }
  }, [token]);

  const handleToggleStatus = async (task) => {
    const newStatus = task.status === 'Pending' ? 'Completed' : 'Pending';

    try {
      const res = await fetch(`${API_URL}/tasks/${task._id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        setTasks(prev => 
          prev.map(t => (t._id === task._id ? { ...t, status: newStatus } : t))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!title || !dueDate || (!assignedTo && user.role !== 'Sales Executive')) {
      alert('Please fill out all required fields.');
      return;
    }

    // Default to assigning to myself if executive or not chosen
    const targetAssignee = assignedTo || user.id;

    try {
      const res = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title,
          description,
          assignedTo: targetAssignee,
          dueDate
        })
      });
      const data = await res.json();
      if (data.success) {
        fetchTasks();
        setShowAddModal(false);
        // Reset forms
        setTitle('');
        setDescription('');
        setAssignedTo('');
        setDueDate('');
      } else {
        alert(data.message || 'Error creating task');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;

    try {
      const res = await fetch(`${API_URL}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setTasks(prev => prev.filter(t => t._id !== taskId));
      } else {
        alert(data.message || 'Not authorized to delete this task');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="page-wrapper">
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Task Manager</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Track, create, and delegate sales calls or contract follow-ups</p>
        </div>

        <button 
          type="button" 
          className="btn btn-primary"
          onClick={() => {
            setTitle('');
            setDescription('');
            setAssignedTo('');
            setDueDate('');
            setShowAddModal(true);
          }}
        >
          <Plus size={16} /> Create Task
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-secondary)' }}>
          Retrieving tasks checklist...
        </div>
      ) : (
        <div className="glass-pane" style={{ padding: '1rem', display: 'flex', flexDirection: 'column' }}>
          {tasks.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
              No tasks allocated to your account currently. Click "Create Task" to add one.
            </div>
          ) : (
            tasks.map(task => {
              const isCompleted = task.status === 'Completed';
              const isOverdue = new Date(task.dueDate) < new Date() && !isCompleted;
              
              return (
                <div 
                  key={task._id} 
                  className={`task-item ${isCompleted ? 'completed' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.25rem 1rem', borderBottom: '1px solid var(--border-color)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flexGrow: 1 }}>
                    {/* Tick Box Toggle */}
                    <input 
                      type="checkbox" 
                      checked={isCompleted}
                      onChange={() => handleToggleStatus(task)}
                      style={{
                        width: '20px',
                        height: '20px',
                        accentColor: 'var(--accent)',
                        cursor: 'pointer',
                        marginTop: '4px'
                      }}
                    />
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span className="task-text" style={{ 
                        fontWeight: '700', 
                        fontSize: '0.95rem',
                        color: isCompleted ? 'var(--text-muted)' : 'var(--text-primary)'
                      }}>
                        {task.title}
                      </span>
                      {task.description && (
                        <p style={{ 
                          fontSize: '0.8rem', 
                          color: isCompleted ? 'var(--text-muted)' : 'var(--text-secondary)',
                          lineHeight: '1.4'
                        }}>
                          {task.description}
                        </p>
                      )}
                      
                      {/* Meta information tags */}
                      <div style={{ display: 'flex', gap: '16px', marginTop: '6px', flexWrap: 'wrap' }}>
                        <span style={{ 
                          fontSize: '0.7rem', 
                          color: isOverdue ? 'var(--danger)' : 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontWeight: isOverdue ? 'bold' : 'normal'
                        }}>
                          <Calendar size={12} /> Due: {new Date(task.dueDate).toLocaleDateString()} {isOverdue && '(OVERDUE)'}
                        </span>
                        
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <User size={12} /> Assigned to: <b>{task.assignedTo?.name}</b>
                        </span>

                        {task.assignedBy?._id !== task.assignedTo?._id && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <ClipboardList size={12} /> Delegated by: {task.assignedBy?.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Delete Option */}
                  {(user.role === 'Admin' || user.role === 'Sales Manager' || task.assignedBy?._id === user.id) && (
                    <button 
                      onClick={() => handleDeleteTask(task._id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '8px',
                        borderRadius: '4px',
                        transition: 'var(--transition-fast)'
                      }}
                      hover-style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-glow)' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <button 
              onClick={() => setShowAddModal(false)}
              style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '1.5rem' }}>Create New Task</h3>

            <form onSubmit={handleCreateTask} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="task-title">Title *</label>
                <input 
                  id="task-title"
                  type="text" 
                  className="form-input" 
                  placeholder="Task subject / target" 
                  value={title} 
                  onChange={e => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="task-desc">Description</label>
                <textarea 
                  id="task-desc"
                  className="form-input" 
                  placeholder="Notes, details, or checklist instructions..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  style={{ minHeight: '80px', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="task-due">Due Date *</label>
                  <div style={{ position: 'relative' }}>
                    <Calendar size={16} style={{ position: 'absolute', left: '10px', top: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      id="task-due"
                      type="date" 
                      className="form-input" 
                      value={dueDate} 
                      onChange={e => setDueDate(e.target.value)}
                      style={{ paddingLeft: '34px' }}
                      required
                    />
                  </div>
                </div>

                {/* Delegate option for Admins/Managers */}
                <div className="form-group">
                  <label className="form-label" htmlFor="task-assigned">Assign Person</label>
                  {user.role === 'Sales Executive' ? (
                    <input 
                      id="task-assigned"
                      type="text"
                      className="form-input"
                      value={user.name}
                      disabled
                    />
                  ) : (
                    <select 
                      id="task-assigned"
                      className="form-input"
                      value={assignedTo}
                      onChange={e => setAssignedTo(e.target.value)}
                      required
                    >
                      <option value="">Select Assignee</option>
                      <option value={user.id}>{user.name} (Myself)</option>
                      {teamMembers.map(item => (
                        <option key={item._id} value={item._id}>{item.name} ({item.role})</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px' }}>
                Allocate Task
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;

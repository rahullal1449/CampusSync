import { useState, useEffect } from 'react';
import api from '../services/api';

function Students() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');

  // Form State for Add / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    rollNumber: '',
    email: '',
    phone: '',
    className: 'CS',
    section: 'A',
    semester: 1
  });

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/students${search ? `?search=${search}` : ''}`);
      setStudents(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [search]);

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({
      name: '',
      rollNumber: '',
      email: '',
      phone: '',
      className: 'CS',
      section: 'A',
      semester: 1
    });
    setShowModal(true);
  };

  const handleOpenEdit = (student) => {
    setEditingId(student._id);
    setFormData({
      name: student.name,
      rollNumber: student.rollNumber,
      email: student.email,
      phone: student.phone || '',
      className: student.className,
      section: student.section,
      semester: student.semester
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        await api.put(`/students/${editingId}`, formData);
        setSuccess('Student updated successfully!');
      } else {
        await api.post('/students', formData);
        setSuccess('Student added successfully!');
      }
      setShowModal(false);
      fetchStudents();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await api.delete(`/students/${id}`);
        setSuccess('Student deleted successfully!');
        fetchStudents();
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete student');
      }
    }
  };

  return (
    <div className="page-container">
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Student Management</h1>
          <p>Add, edit, view, and search college students.</p>
        </div>
        <button onClick={handleOpenAdd} className="btn btn-primary" style={{ width: 'auto' }}>
          + Add New Student
        </button>
      </div>

      {error && <div className="status-box error">{error}</div>}
      {success && <div className="status-box" style={{ backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#bbf7d0' }}>{success}</div>}

      <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
        <input
          type="text"
          placeholder="🔍 Search student by name, roll number, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: '0.75rem 1rem', border: '1px solid #cbd5e1', borderRadius: '6px', flex: 1 }}
        />
      </div>

      {loading ? (
        <div className="status-box loading">Loading students list...</div>
      ) : (
        <div className="table-container" style={{ marginTop: '1rem', overflowX: 'auto' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Class</th>
                <th>Section</th>
                <th>Sem</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                    No students found. Click "+ Add New Student" to get started.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st._id}>
                    <td><strong>{st.rollNumber}</strong></td>
                    <td>{st.name}</td>
                    <td>{st.email}</td>
                    <td>{st.phone || '-'}</td>
                    <td>{st.className}</td>
                    <td>{st.section}</td>
                    <td>{st.semester}</td>
                    <td>
                      <button onClick={() => handleOpenEdit(st)} className="btn-action edit">Edit</button>
                      <button onClick={() => handleDelete(st._id, st.name)} className="btn-action delete">Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Dialog for Add / Edit */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <h3>{editingId ? 'Edit Student' : 'Add New Student'}</h3>
            <form onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
              <div className="form-group">
                <label>Student Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Roll Number</label>
                  <input
                    type="text"
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label>Class Name</label>
                  <input
                    type="text"
                    value={formData.className}
                    onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Section</label>
                  <input
                    type="text"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Semester</label>
                  <input
                    type="number"
                    min="1"
                    max="8"
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Add Student'}
                </button>
                <button type="button" onClick={() => setShowModal(false)} className="btn" style={{ backgroundColor: '#e2e8f0', color: '#334155' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Students;

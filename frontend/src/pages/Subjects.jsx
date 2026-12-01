import { useState, useEffect } from 'react';
import api from '../services/api';

function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal & Form State
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    subjectCode: '',
    semester: 1,
    section: 'A'
  });

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const res = await api.get('/subjects');
      setSubjects(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch subjects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({
      name: '',
      subjectCode: '',
      semester: 1,
      section: 'A'
    });
    setShowModal(true);
  };

  const handleOpenEdit = (sub) => {
    setEditingId(sub._id);
    setFormData({
      name: sub.name,
      subjectCode: sub.subjectCode,
      semester: sub.semester,
      section: sub.section
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingId) {
        await api.put(`/subjects/${editingId}`, formData);
        setSuccess('Subject updated successfully!');
      } else {
        await api.post('/subjects', formData);
        setSuccess('Subject added successfully!');
      }
      setShowModal(false);
      fetchSubjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Operation failed');
    }
  };

  const handleDelete = async (id, code) => {
    if (window.confirm(`Are you sure you want to delete subject ${code}?`)) {
      try {
        await api.delete(`/subjects/${id}`);
        setSuccess('Subject deleted successfully!');
        fetchSubjects();
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete subject');
      }
    }
  };

  return (
    <div className="page-container">
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Subject Management</h1>
          <p>Add, edit, and organize academic subjects & courses.</p>
        </div>
        <button onClick={handleOpenAdd} className="btn btn-primary" style={{ width: 'auto' }}>
          + Add New Subject
        </button>
      </div>

      {error && <div className="status-box error">{error}</div>}
      {success && <div className="status-box" style={{ backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#bbf7d0' }}>{success}</div>}

      {loading ? (
        <div className="status-box loading">Loading subjects list...</div>
      ) : (
        <div className="table-container" style={{ marginTop: '1rem' }}>
          <table className="custom-table">
            <thead>
              <tr>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Semester</th>
                <th>Section</th>
                <th>Assigned Teacher</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {subjects.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: '#64748b', padding: '2rem' }}>
                    No subjects found. Click "+ Add New Subject" to create one.
                  </td>
                </tr>
              ) : (
                subjects.map((sub) => (
                  <tr key={sub._id}>
                    <td><strong>{sub.subjectCode}</strong></td>
                    <td>{sub.name}</td>
                    <td>Semester {sub.semester}</td>
                    <td>Section {sub.section}</td>
                    <td>{sub.teacherId?.name || 'Assigned'}</td>
                    <td>
                      <button onClick={() => handleOpenEdit(sub)} className="btn-action edit">Edit</button>
                      <button onClick={() => handleDelete(sub._id, sub.subjectCode)} className="btn-action delete">Delete</button>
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
            <h3>{editingId ? 'Edit Subject' : 'Add New Subject'}</h3>
            <form onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
              <div className="form-group">
                <label>Subject Name</label>
                <input
                  type="text"
                  placeholder="e.g. Database Management Systems"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Subject Code</label>
                <input
                  type="text"
                  placeholder="e.g. CS301"
                  value={formData.subjectCode}
                  onChange={(e) => setFormData({ ...formData, subjectCode: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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

                <div className="form-group">
                  <label>Section</label>
                  <input
                    type="text"
                    placeholder="A"
                    value={formData.section}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Add Subject'}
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

export default Subjects;

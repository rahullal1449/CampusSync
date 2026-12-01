import { useState, useEffect } from 'react';
import api from '../services/api';

function Attendance() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [students, setStudents] = useState([]);
  const [isAlreadyMarked, setIsAlreadyMarked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load Subject list on mount
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res = await api.get('/subjects');
        setSubjects(res.data);
        if (res.data.length > 0) {
          setSelectedSubject(res.data[0]._id);
        }
      } catch (err) {
        setError('Failed to load subjects list');
      }
    };
    fetchSubjects();
  }, []);

  const handleLoadSheet = async () => {
    if (!selectedSubject || !selectedDate) {
      setError('Please select both a subject and a date');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setSuccess('');
      const res = await api.get(`/attendance/sheet?subjectId=${selectedSubject}&date=${selectedDate}`);
      setStudents(res.data.students);
      setIsAlreadyMarked(res.data.isAlreadyMarked);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance sheet');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (studentId, newStatus) => {
    setStudents(prev =>
      prev.map(st => (st._id === studentId ? { ...st, status: newStatus } : st))
    );
  };

  const handleMarkAll = (status) => {
    setStudents(prev => prev.map(st => ({ ...st, status })));
  };

  const handleSaveAttendance = async () => {
    if (students.length === 0) {
      setError('No students available to mark attendance');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const payload = {
        subjectId: selectedSubject,
        date: selectedDate,
        attendanceData: students.map(st => ({
          studentId: st._id,
          status: st.status
        }))
      };

      const res = await api.post('/attendance/mark', payload);
      setSuccess(`Attendance saved successfully! (${res.data.count} records saved)`);
      setIsAlreadyMarked(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Mark Class Attendance</h1>
        <p>Select class details, date, and toggle present/absent status for students.</p>
      </div>

      {error && <div className="status-box error">{error}</div>}
      {success && <div className="status-box" style={{ backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#bbf7d0' }}>{success}</div>}

      {/* Selector Box */}
      <div className="auth-card" style={{ maxWidth: '100%', margin: '0', padding: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Select Subject</label>
            <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)}>
              {subjects.length === 0 && <option value="">No subjects available</option>}
              {subjects.map(sub => (
                <option key={sub._id} value={sub._id}>
                  {sub.subjectCode} - {sub.name} (Sem {sub.semester} Sec {sub.section})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Attendance Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <button onClick={handleLoadSheet} className="btn btn-primary" disabled={loading || !selectedSubject}>
            {loading ? 'Loading Sheet...' : 'Load Attendance Sheet'}
          </button>
        </div>
      </div>

      {/* Attendance Sheet Table */}
      {students.length > 0 && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <h3>
                Student List ({students.length} Students){' '}
                {isAlreadyMarked ? (
                  <span className="user-badge" style={{ backgroundColor: '#fef3c7', color: '#92400e', borderColor: '#fde68a' }}>
                    ✏️ Editing Existing Record
                  </span>
                ) : (
                  <span className="user-badge" style={{ backgroundColor: '#dbeafe', color: '#1e40af', borderColor: '#bfdbfe' }}>
                    🆕 New Attendance
                  </span>
                )}
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => handleMarkAll('present')}
                className="btn-action edit"
                style={{ backgroundColor: '#dcfce7', color: '#15803d' }}
              >
                All Present
              </button>
              <button
                onClick={() => handleMarkAll('absent')}
                className="btn-action delete"
                style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}
              >
                All Absent
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>Class / Section</th>
                  <th>Attendance Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => (
                  <tr key={st._id}>
                    <td><strong>{st.rollNumber}</strong></td>
                    <td>{st.name}</td>
                    <td>{st.className} - {st.section}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(st._id, 'present')}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '6px',
                            border: '1px solid',
                            cursor: 'pointer',
                            fontWeight: '600',
                            backgroundColor: st.status === 'present' ? '#22c55e' : '#f1f5f9',
                            color: st.status === 'present' ? '#ffffff' : '#64748b',
                            borderColor: st.status === 'present' ? '#16a34a' : '#cbd5e1'
                          }}
                        >
                          PRESENT
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(st._id, 'absent')}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '6px',
                            border: '1px solid',
                            cursor: 'pointer',
                            fontWeight: '600',
                            backgroundColor: st.status === 'absent' ? '#ef4444' : '#f1f5f9',
                            color: st.status === 'absent' ? '#ffffff' : '#64748b',
                            borderColor: st.status === 'absent' ? '#dc2626' : '#cbd5e1'
                          }}
                        >
                          ABSENT
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
            <button
              onClick={handleSaveAttendance}
              className="btn btn-primary"
              disabled={saving}
              style={{ width: 'auto', padding: '0.9rem 2.5rem', fontSize: '1rem' }}
            >
              {saving ? 'SAVING ATTENDANCE...' : '💾 SAVE ATTENDANCE'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Attendance;

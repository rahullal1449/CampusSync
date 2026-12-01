import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function getPercentageTone(percentage) {
  if (percentage >= 75) return 'good';
  if (percentage >= 60) return 'warn';
  return 'danger';
}

function AttendanceHistory() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';

  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({
    totalClasses: 0,
    presentClasses: 0,
    absentClasses: 0,
    percentage: 0
  });
  const [subjectWise, setSubjectWise] = useState([]);

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [filters, setFilters] = useState({
    studentId: '',
    subjectId: '',
    date: '',
    startDate: '',
    endDate: '',
    status: ''
  });

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load dropdown options (students for teachers, subjects for everyone)
  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const subjectRes = await api.get('/subjects');
        setSubjects(subjectRes.data);

        if (isTeacher) {
          const studentRes = await api.get('/students');
          setStudents(studentRes.data);
        }
      } catch (err) {
        console.error('Failed to load filter options:', err);
      }
    };
    fetchDropdowns();
  }, [isTeacher]);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (isTeacher && filters.studentId) params.append('studentId', filters.studentId);
      if (filters.subjectId) params.append('subjectId', filters.subjectId);
      if (filters.date) {
        params.append('date', filters.date);
      } else {
        if (filters.startDate) params.append('startDate', filters.startDate);
        if (filters.endDate) params.append('endDate', filters.endDate);
      }
      if (filters.status) params.append('status', filters.status);

      const queryString = params.toString();
      const res = await api.get(`/attendance${queryString ? `?${queryString}` : ''}`);
      setRecords(res.data.records || []);
      setSummary(
        res.data.summary || {
          totalClasses: 0,
          presentClasses: 0,
          absentClasses: 0,
          percentage: 0
        }
      );
      setSubjectWise(res.data.subjectWise || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance history');
    } finally {
      setLoading(false);
    }
  }, [filters, isTeacher]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => {
      const next = { ...prev, [field]: value };
      // Keep exact date and date-range mutually exclusive so filters stay predictable
      if (field === 'date' && value) {
        next.startDate = '';
        next.endDate = '';
      } else if ((field === 'startDate' || field === 'endDate') && value) {
        next.date = '';
      }
      return next;
    });
  };

  const handleResetFilters = () => {
    setFilters({
      studentId: '',
      subjectId: '',
      date: '',
      startDate: '',
      endDate: '',
      status: ''
    });
  };

  const handleToggleStatus = async (record) => {
    if (!isTeacher) return;
    const nextStatus = record.status === 'present' ? 'absent' : 'present';

    try {
      setUpdatingId(record._id);
      setError('');
      setSuccess('');
      await api.put(`/attendance/${record._id}`, { status: nextStatus });
      setSuccess(
        `Updated ${record.studentId?.name || 'student'} on ${record.date} to ${nextStatus.toUpperCase()}.`
      );
      await fetchHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update attendance status');
    } finally {
      setUpdatingId(null);
    }
  };

  const tone = getPercentageTone(summary.percentage);

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Attendance History &amp; Analytics</h1>
        <p>
          {isTeacher
            ? 'Filter attendance records by student, subject, or date range and track percentage breakdown.'
            : 'Review your personal attendance records and subject-wise percentage standing.'}
        </p>
      </div>

      {error && <div className="status-box error" role="alert">{error}</div>}
      {success && (
        <div
          className="status-box"
          role="status"
          style={{ backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#bbf7d0' }}
        >
          {success}
        </div>
      )}

      {/* Filter Panel */}
      <section className="filter-panel" aria-label="Attendance filters">
        <div className="filter-grid">
          {isTeacher && (
            <div className="form-group">
              <label htmlFor="filter-student">Student</label>
              <select
                id="filter-student"
                value={filters.studentId}
                onChange={(e) => handleFilterChange('studentId', e.target.value)}
              >
                <option value="">All Students</option>
                {students.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.rollNumber} — {st.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="filter-subject">Subject</label>
            <select
              id="filter-subject"
              value={filters.subjectId}
              onChange={(e) => handleFilterChange('subjectId', e.target.value)}
            >
              <option value="">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.subjectCode} — {sub.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-date">Specific Date</label>
            <input
              id="filter-date"
              type="date"
              value={filters.date}
              onChange={(e) => handleFilterChange('date', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-start">From Date</label>
            <input
              id="filter-start"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-end">To Date</label>
            <input
              id="filter-end"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="present">Present Only</option>
              <option value="absent">Absent Only</option>
            </select>
          </div>
        </div>

        <div className="filter-actions">
          <button type="button" onClick={handleResetFilters} className="btn-secondary-inline">
            Clear Filters
          </button>
        </div>
      </section>

      {/* Phase 12: Overall Percentage Summary */}
      <section aria-label="Attendance percentage summary">
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Attendance %</h3>
            <p className={`stat-number percentage-${tone}`}>{summary.percentage}%</p>
          </div>
          <div className="stat-card">
            <h3>Total Classes</h3>
            <p className="stat-number">{summary.totalClasses}</p>
          </div>
          <div className="stat-card">
            <h3>Present Classes</h3>
            <p className="stat-number" style={{ color: '#16a34a' }}>{summary.presentClasses}</p>
          </div>
          <div className="stat-card">
            <h3>Absent Classes</h3>
            <p className="stat-number" style={{ color: '#dc2626' }}>{summary.absentClasses}</p>
          </div>
        </div>
      </section>

      {/* Phase 12: Subject-wise Breakdown */}
      {subjectWise.length > 0 && (
        <section className="section-block" aria-labelledby="subject-breakdown-heading">
          <h2 id="subject-breakdown-heading" className="section-title">
            Subject-Wise Attendance Breakdown
          </h2>
          <div className="subject-stats-grid">
            {subjectWise.map((sub) => {
              const subTone = getPercentageTone(sub.percentage);
              return (
                <article key={sub.subjectId} className="subject-stat-card">
                  <div className="subject-stat-top">
                    <div>
                      <span className="subject-code-tag">{sub.subjectCode}</span>
                      <h3>{sub.subjectName}</h3>
                    </div>
                    <span className={`percentage-badge ${subTone}`}>{sub.percentage}%</span>
                  </div>

                  <div className="progress-track" aria-hidden="true">
                    <div
                      className={`progress-fill ${subTone}`}
                      style={{ width: `${Math.min(sub.percentage, 100)}%` }}
                    />
                  </div>

                  <div className="subject-stat-meta">
                    <span>Present: <strong>{sub.presentClasses}</strong></span>
                    <span>Absent: <strong>{sub.absentClasses}</strong></span>
                    <span>Total: <strong>{sub.totalClasses}</strong></span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Phase 11: Attendance History Table */}
      <section className="section-block" aria-labelledby="history-caption">
        <h2 id="history-caption" className="section-title">
          Attendance Records ({records.length})
        </h2>

        {loading ? (
          <div className="status-box loading">Loading attendance history...</div>
        ) : records.length === 0 ? (
          <div className="status-box">
            No attendance records match the selected filters.
          </div>
        ) : (
          <div
            tabIndex="0"
            role="region"
            aria-labelledby="history-caption"
            className="table-wrapper"
          >
            <table className={`custom-table responsive-history-table ${isTeacher ? 'has-actions' : ''}`}>
              <caption className="visually-hidden">
                Filtered attendance history records
              </caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  {isTeacher && <th scope="col">Roll No</th>}
                  {isTeacher && <th scope="col">Student</th>}
                  <th scope="col">Subject</th>
                  <th scope="col">Status</th>
                  <th scope="col">Marked By</th>
                  {isTeacher && <th scope="col">Action</th>}
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec._id}>
                    <th scope="row" className="row-header-cell">{rec.date}</th>
                    {isTeacher && (
                      <td data-label="Roll No">
                        <strong>{rec.studentId?.rollNumber || '-'}</strong>
                      </td>
                    )}
                    {isTeacher && (
                      <td data-label="Student">{rec.studentId?.name || 'Unknown'}</td>
                    )}
                    <td data-label="Subject">
                      {rec.subjectId
                        ? `${rec.subjectId.subjectCode} — ${rec.subjectId.name}`
                        : 'Unknown Subject'}
                    </td>
                    <td data-label="Status">
                      <span className={`status-chip ${rec.status}`}>
                        {rec.status.toUpperCase()}
                      </span>
                    </td>
                    <td data-label="Marked By">{rec.markedBy?.name || 'Teacher'}</td>
                    {isTeacher && (
                      <td data-label="Action">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(rec)}
                          disabled={updatingId === rec._id}
                          className={`btn-action ${rec.status === 'present' ? 'delete' : 'edit'}`}
                        >
                          {updatingId === rec._id
                            ? 'Updating...'
                            : rec.status === 'present'
                            ? 'Mark Absent'
                            : 'Mark Present'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AttendanceHistory;

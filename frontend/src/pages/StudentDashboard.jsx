import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function getPercentageTone(percentage) {
  if (percentage >= 75) return 'good';
  if (percentage >= 60) return 'warn';
  return 'danger';
}

function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMyAttendance = async () => {
      try {
        setLoading(true);
        const res = await api.get('/attendance/student/me');
        setData(res.data);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load your attendance summary');
      } finally {
        setLoading(false);
      }
    };

    fetchMyAttendance();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="status-box loading">Loading your attendance analytics...</div>
      </div>
    );
  }

  const summary = data?.summary || {
    totalClasses: 0,
    presentClasses: 0,
    absentClasses: 0,
    percentage: 0
  };
  const subjectWise = data?.subjectWise || [];
  const recentRecords = (data?.records || []).slice(0, 8);
  const student = data?.student;
  const tone = getPercentageTone(summary.percentage);

  return (
    <div className="page-container">
      <div className="dashboard-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1>Welcome, {student?.name || user?.name}</h1>
          <p>
            {student
              ? `Roll No: ${student.rollNumber} • ${student.className} Section ${student.section} • Semester ${student.semester}`
              : 'View your personal attendance records and subject performance.'}
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link to="/attendance-history" className="btn-hero-primary">
            View Full History
          </Link>
          <Link to="/profile" className="btn-hero-secondary">
            My Profile
          </Link>
        </div>
      </div>

      {error && <div className="status-box error" role="alert">{error}</div>}

      {/* Student Profile Snapshot */}
      {student && (
        <section className="dashboard-panel" aria-labelledby="student-profile-snap">
          <div className="panel-header">
            <h2 id="student-profile-snap">Profile Information</h2>
            <span className="subject-code-tag">Roll No: {student.rollNumber}</span>
          </div>
          <div className="profile-inline-grid">
            <div>
              <span className="meta-label">Email</span>
              <strong>{student.email}</strong>
            </div>
            <div>
              <span className="meta-label">Class</span>
              <strong>{student.className}</strong>
            </div>
            <div>
              <span className="meta-label">Section</span>
              <strong>Section {student.section}</strong>
            </div>
            <div>
              <span className="meta-label">Semester</span>
              <strong>Semester {student.semester}</strong>
            </div>
          </div>
        </section>
      )}

      {/* Overall Percentage Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Overall Attendance</h3>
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

      {/* Subject-wise Attendance */}
      <section className="section-block" aria-labelledby="student-subjects-heading">
        <h2 id="student-subjects-heading" className="section-title">
          Subject-Wise Attendance
        </h2>
        {subjectWise.length === 0 ? (
          <div className="status-box">
            No attendance has been marked for your classes yet.
          </div>
        ) : (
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
        )}
      </section>

      {/* Recent Attendance History */}
      {recentRecords.length > 0 && (
        <section className="section-block" aria-labelledby="recent-history-heading">
          <h2 id="recent-history-heading" className="section-title">
            Recent Attendance Records
          </h2>
          <div
            tabIndex="0"
            role="region"
            aria-labelledby="recent-history-heading"
            className="table-wrapper"
          >
            <table className="custom-table responsive-history-table">
              <caption className="visually-hidden">Recent class attendance records</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Subject</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentRecords.map((rec) => (
                  <tr key={rec._id}>
                    <th scope="row" className="row-header-cell">{rec.date}</th>
                    <td data-label="Subject">
                      {rec.subjectId
                        ? `${rec.subjectId.subjectCode} — ${rec.subjectId.name}`
                        : 'Subject'}
                    </td>
                    <td data-label="Status">
                      <span className={`status-chip ${rec.status}`}>
                        {rec.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default StudentDashboard;

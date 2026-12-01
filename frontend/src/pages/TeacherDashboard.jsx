import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function getPercentageTone(percentage) {
  if (percentage >= 75) return 'good';
  if (percentage >= 60) return 'warn';
  return 'danger';
}

function TeacherDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const today = new Date().toISOString().split('T')[0];
        const res = await api.get(`/attendance/dashboard?date=${today}`);
        setStats(res.data);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard statistics');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="status-box loading">Loading CampusSync teacher analytics...</div>
      </div>
    );
  }

  const overview = stats?.overview || {
    totalStudents: 0,
    totalSubjects: 0,
    todayPresent: 0,
    todayAbsent: 0,
    todayTotal: 0,
    todayPercentage: 0,
    overallPercentage: 0
  };
  const recentAttendance = stats?.recentAttendance || [];
  const subjectStats = stats?.subjectStats || [];
  const studentStats = stats?.studentStats || [];
  const dailyTrend = stats?.dailyTrend || [];
  const todayTone = getPercentageTone(overview.todayPercentage);

  return (
    <div className="page-container">
      <div className="dashboard-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1>Welcome, {user?.name}</h1>
          <p>Overview of students, subjects, and today&apos;s attendance ({stats?.date}).</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          <Link to="/attendance" className="btn-hero-primary">Mark Attendance</Link>
          <Link to="/reports" className="btn-hero-secondary">View Reports</Link>
        </div>
      </div>

      {error && <div className="status-box error" role="alert">{error}</div>}

      {/* Phase 13 Overview Cards */}
      <section aria-label="Dashboard key metrics">
        <div className="stats-grid dashboard-5-col">
          <div className="stat-card">
            <h3>Total Students</h3>
            <p className="stat-number">{overview.totalStudents}</p>
          </div>
          <div className="stat-card">
            <h3>Total Subjects</h3>
            <p className="stat-number">{overview.totalSubjects}</p>
          </div>
          <div className="stat-card">
            <h3>Today&apos;s Present</h3>
            <p className="stat-number" style={{ color: '#16a34a' }}>{overview.todayPresent}</p>
          </div>
          <div className="stat-card">
            <h3>Today&apos;s Absent</h3>
            <p className="stat-number" style={{ color: '#dc2626' }}>{overview.todayAbsent}</p>
          </div>
          <div className="stat-card">
            <h3>Today&apos;s Attendance %</h3>
            <p className={`stat-number percentage-${todayTone}`}>
              {overview.todayTotal > 0 ? `${overview.todayPercentage}%` : '—'}
            </p>
          </div>
        </div>
      </section>

      {/* Simple Visual Trend & Subject Statistics */}
      <div className="dashboard-two-col">
        <section className="dashboard-panel" aria-labelledby="trend-heading">
          <div className="panel-header">
            <h2 id="trend-heading">Recent Daily Attendance Trend</h2>
            <span className="panel-subtitle">Overall avg: {overview.overallPercentage}%</span>
          </div>

          {dailyTrend.length === 0 ? (
            <p className="empty-hint">Mark attendance for at least one class to view daily trends.</p>
          ) : (
            <div className="bar-chart" role="list" aria-label="Daily attendance percentages">
              {dailyTrend.map((day) => {
                const tone = getPercentageTone(day.percentage);
                return (
                  <div key={day.date} className="bar-col" role="listitem">
                    <span className="bar-value">{day.percentage}%</span>
                    <div className="bar-track" aria-hidden="true">
                      <div
                        className={`bar-fill ${tone}`}
                        style={{ height: `${Math.max(day.percentage, 6)}%` }}
                      />
                    </div>
                    <span className="bar-label">{day.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="dashboard-panel" aria-labelledby="subject-stats-heading">
          <div className="panel-header">
            <h2 id="subject-stats-heading">Subject Statistics</h2>
            <Link to="/subjects" className="panel-link">Manage Subjects</Link>
          </div>

          {subjectStats.length === 0 ? (
            <p className="empty-hint">No attendance marked across subjects yet.</p>
          ) : (
            <ul className="mini-stat-list">
              {subjectStats.map((sub) => {
                const tone = getPercentageTone(sub.percentage);
                return (
                  <li key={sub.subjectId} className="mini-stat-item">
                    <div className="mini-stat-row">
                      <span><strong>{sub.subjectCode}</strong> — {sub.subjectName}</span>
                      <span className={`percentage-badge ${tone}`}>{sub.percentage}%</span>
                    </div>
                    <div className="progress-track" aria-hidden="true">
                      <div
                        className={`progress-fill ${tone}`}
                        style={{ width: `${Math.min(sub.percentage, 100)}%` }}
                      />
                    </div>
                    <small className="mini-stat-sub">
                      Present {sub.presentClasses} / {sub.totalClasses} classes
                    </small>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Student Statistics & Recent Attendance */}
      <div className="dashboard-two-col">
        <section className="dashboard-panel" aria-labelledby="student-stats-heading">
          <div className="panel-header">
            <h2 id="student-stats-heading">Student Statistics</h2>
            <Link to="/students" className="panel-link">All Students</Link>
          </div>

          {studentStats.length === 0 ? (
            <p className="empty-hint">No student attendance records recorded yet.</p>
          ) : (
            <div tabIndex="0" role="region" aria-labelledby="student-stats-heading" className="table-wrapper">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th scope="col">Roll No</th>
                    <th scope="col">Student</th>
                    <th scope="col">Present / Total</th>
                    <th scope="col">%</th>
                  </tr>
                </thead>
                <tbody>
                  {studentStats.slice(0, 8).map((st) => {
                    const tone = getPercentageTone(st.percentage);
                    return (
                      <tr key={st.studentId}>
                        <td><strong>{st.rollNumber}</strong></td>
                        <td>{st.name}</td>
                        <td>{st.presentClasses} / {st.totalClasses}</td>
                        <td>
                          <span className={`percentage-badge ${tone}`}>{st.percentage}%</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dashboard-panel" aria-labelledby="recent-logs-heading">
          <div className="panel-header">
            <h2 id="recent-logs-heading">Recent Attendance</h2>
            <Link to="/attendance-history" className="panel-link">Full History</Link>
          </div>

          {recentAttendance.length === 0 ? (
            <p className="empty-hint">No recent attendance activity yet.</p>
          ) : (
            <div tabIndex="0" role="region" aria-labelledby="recent-logs-heading" className="table-wrapper">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Student</th>
                    <th scope="col">Subject</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttendance.map((rec) => (
                    <tr key={rec._id}>
                      <td>{rec.date}</td>
                      <td>{rec.studentId?.name || 'Student'}</td>
                      <td>{rec.subjectId?.subjectCode || 'Subject'}</td>
                      <td>
                        <span className={`status-chip ${rec.status}`}>
                          {rec.status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default TeacherDashboard;

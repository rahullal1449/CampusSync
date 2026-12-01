import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await api.get('/auth/profile');
        setProfile(res.data);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load user profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="status-box loading">Loading profile details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="status-box error" role="alert">{error}</div>
      </div>
    );
  }

  const studentInfo = profile?.studentProfile;

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>My Profile</h1>
        <p>Account and academic details registered with CampusSync.</p>
      </div>

      <div className="dashboard-two-col">
        <section className="dashboard-panel" aria-labelledby="account-info-heading">
          <div className="panel-header">
            <h2 id="account-info-heading">Account Information</h2>
            <span className="user-badge">{profile?.role?.toUpperCase()}</span>
          </div>

          <dl className="profile-dl">
            <div>
              <dt>Full Name</dt>
              <dd>{profile?.name}</dd>
            </div>
            <div>
              <dt>Email Address</dt>
              <dd>{profile?.email}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd style={{ textTransform: 'capitalize' }}>{profile?.role}</dd>
            </div>
            <div>
              <dt>Member Since</dt>
              <dd>
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString()
                  : 'N/A'}
              </dd>
            </div>
          </dl>
        </section>

        {studentInfo ? (
          <section className="dashboard-panel" aria-labelledby="academic-info-heading">
            <div className="panel-header">
              <h2 id="academic-info-heading">Student Academic Details</h2>
              <Link to="/student-dashboard" className="panel-link">Back to Dashboard</Link>
            </div>

            <dl className="profile-dl">
              <div>
                <dt>Roll Number</dt>
                <dd><strong>{studentInfo.rollNumber}</strong></dd>
              </div>
              <div>
                <dt>Class &amp; Section</dt>
                <dd>{studentInfo.className} — Section {studentInfo.section}</dd>
              </div>
              <div>
                <dt>Semester</dt>
                <dd>Semester {studentInfo.semester}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{studentInfo.phone || 'Not provided'}</dd>
              </div>
            </dl>
          </section>
        ) : (
          <section className="dashboard-panel" aria-labelledby="quick-links-heading">
            <div className="panel-header">
              <h2 id="quick-links-heading">Faculty Quick Links</h2>
            </div>
            <p className="empty-hint" style={{ marginBottom: '1rem' }}>
              Jump straight to classroom operations or attendance reports.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              <Link to="/teacher-dashboard" className="btn-hero-primary">Dashboard</Link>
              <Link to="/attendance" className="btn-hero-secondary">Mark Attendance</Link>
              <Link to="/reports" className="btn-hero-secondary">Reports</Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default Profile;

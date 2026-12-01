import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'teacher',
    rollNumber: '',
    className: 'CS',
    section: 'A',
    semester: 1
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!formData.name.trim()) {
      setError('Full name is required.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (formData.role === 'student' && !formData.rollNumber.trim()) {
      setError('Roll number is required for student accounts.');
      return;
    }

    setLoading(true);
    const result = await register({
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      semester: Number(formData.semester)
    });
    setLoading(false);

    if (result.success) {
      if (result.data.role === 'teacher') {
        navigate('/teacher-dashboard');
      } else {
        navigate('/student-dashboard');
      }
    } else {
      setError(result.error);
    }
  };

  return (
    <div className="page-container">
      <div className="auth-card">
        <h2>Create Your CampusSync Account</h2>

        {error && (
          <div className="status-box error" role="alert" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Prof. Alex Smith / Rahul Sharma"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-role">Register As</label>
            <select id="reg-role" name="role" value={formData.role} onChange={handleChange}>
              <option value="teacher">Teacher / Admin</option>
              <option value="student">Student</option>
            </select>
          </div>

          {formData.role === 'student' && (
            <>
              <div className="form-group">
                <label htmlFor="reg-roll">Roll Number</label>
                <input
                  id="reg-roll"
                  type="text"
                  name="rollNumber"
                  placeholder="CS101"
                  value={formData.rollNumber}
                  onChange={handleChange}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label htmlFor="reg-class">Class</label>
                  <input
                    id="reg-class"
                    type="text"
                    name="className"
                    value={formData.className}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="reg-section">Section</label>
                  <input
                    id="reg-section"
                    type="text"
                    name="section"
                    value={formData.section}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="reg-sem">Sem</label>
                  <input
                    id="reg-sem"
                    type="number"
                    name="semester"
                    min="1"
                    max="8"
                    value={formData.semester}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="user@college.edu"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={6}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;

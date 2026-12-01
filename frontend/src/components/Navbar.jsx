import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="site-header">
      <div className="navbar">
        <div className="nav-brand">
          <Link to="/">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M12 14l9-5-9-5-9 5 9 5z" />
              <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
            </svg>
            <span>CampusSync</span>
          </Link>
        </div>

        <nav className="nav-links" aria-label="Primary">
          {user ? (
            <>
              {user.role === 'teacher' ? (
                <>
                  <NavLink to="/teacher-dashboard" className="nav-item">Dashboard</NavLink>
                  <NavLink to="/students" className="nav-item">Students</NavLink>
                  <NavLink to="/subjects" className="nav-item">Subjects</NavLink>
                  <NavLink to="/attendance" className="nav-item">Mark Attendance</NavLink>
                  <NavLink to="/attendance-history" className="nav-item">History</NavLink>
                  <NavLink to="/reports" className="nav-item">Reports</NavLink>
                  <NavLink to="/profile" className="nav-item">Profile</NavLink>
                </>
              ) : (
                <>
                  <NavLink to="/student-dashboard" className="nav-item">Dashboard</NavLink>
                  <NavLink to="/attendance-history" className="nav-item">History</NavLink>
                  <NavLink to="/profile" className="nav-item">Profile</NavLink>
                </>
              )}
              <span className="user-badge">
                {user.name} ({user.role})
              </span>
              <button type="button" onClick={handleLogout} className="btn-logout">
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/" end className="nav-item">Home</NavLink>
              <NavLink to="/login" className="nav-item">Login</NavLink>
              <NavLink to="/register" className="nav-cta">Get Started</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;

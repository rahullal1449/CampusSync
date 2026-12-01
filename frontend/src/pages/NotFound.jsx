import { Link } from 'react-router-dom';

function NotFound() {
  return (
    <div className="page-container center-content">
      <div className="error-card">
        <h1>404</h1>
        <h2>Page Not Found</h2>
        <p>The page you are looking for does not exist.</p>
        <Link to="/" className="btn btn-primary" style={{ marginTop: '1rem', display: 'inline-block' }}>
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default NotFound;

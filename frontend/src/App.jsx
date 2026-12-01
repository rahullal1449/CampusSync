import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import Students from './pages/Students';
import Subjects from './pages/Subjects';
import Attendance from './pages/Attendance';
import AttendanceHistory from './pages/AttendanceHistory';
import Reports from './pages/Reports';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app">
          <a href="#main-content" className="skip-link visually-hidden">
            Skip to main content
          </a>
          <Navbar />
          <main id="main-content" className="main-content" tabIndex="-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              
              <Route 
                path="/teacher-dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <TeacherDashboard />
                  </ProtectedRoute>
                } 
              />

              <Route 
                path="/students" 
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <Students />
                  </ProtectedRoute>
                } 
              />

              <Route 
                path="/subjects" 
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <Subjects />
                  </ProtectedRoute>
                } 
              />

              <Route 
                path="/attendance" 
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <Attendance />
                  </ProtectedRoute>
                } 
              />

              <Route 
                path="/attendance-history" 
                element={
                  <ProtectedRoute allowedRoles={['teacher', 'student']}>
                    <AttendanceHistory />
                  </ProtectedRoute>
                } 
              />

              <Route 
                path="/reports" 
                element={
                  <ProtectedRoute allowedRoles={['teacher']}>
                    <Reports />
                  </ProtectedRoute>
                } 
              />

              <Route 
                path="/profile" 
                element={
                  <ProtectedRoute allowedRoles={['teacher', 'student']}>
                    <Profile />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/student-dashboard" 
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                } 
              />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;

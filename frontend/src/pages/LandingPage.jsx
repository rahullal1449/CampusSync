import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const DEMO_COURSES = [
  {
    id: 'cs301',
    label: 'CS301 • DBMS',
    meta: 'Section A • Sem 3',
    students: [
      { id: 1, roll: '101', name: 'Rahul Sharma', status: 'present' },
      { id: 2, roll: '102', name: 'Aman Verma', status: 'present' },
      { id: 3, roll: '103', name: 'Priya Nair', status: 'absent' },
      { id: 4, roll: '104', name: 'Sneha Patel', status: 'present' }
    ]
  },
  {
    id: 'cs302',
    label: 'CS302 • Operating Systems',
    meta: 'Section B • Sem 3',
    students: [
      { id: 1, roll: '201', name: 'Kabir Mehta', status: 'present' },
      { id: 2, roll: '202', name: 'Ananya Rao', status: 'present' },
      { id: 3, roll: '203', name: 'Rohan Das', status: 'present' },
      { id: 4, roll: '204', name: 'Meera Iyer', status: 'absent' }
    ]
  },
  {
    id: 'cs304',
    label: 'CS304 • Computer Networks',
    meta: 'Section A • Sem 5',
    students: [
      { id: 1, roll: '301', name: 'Vikram Singh', status: 'absent' },
      { id: 2, roll: '302', name: 'Ishita Bose', status: 'present' },
      { id: 3, roll: '303', name: 'Arjun Kapoor', status: 'present' },
      { id: 4, roll: '304', name: 'Neha Gupta', status: 'present' }
    ]
  }
];

const ROLE_SPOTLIGHTS = {
  teacher: {
    badge: 'Teacher & Admin Workspace',
    title: 'Mark Entire Classes in Seconds, Zero Duplicates.',
    description:
      'Manage student rosters, organize semester subjects, run daily roll calls, and export clean CSV reports from one fast dashboard.',
    highlights: [
      'One-click All Present / All Absent class roll calls',
      'Instant edit mode for past attendance dates without duplicates',
      '7-day attendance trends & student/subject risk insights',
      'Student-wise, Subject-wise, Class-wise & Date-wise CSV reports'
    ],
    metricLabel: 'Average Roll-Call Time',
    metricValue: '< 15 sec',
    ctaText: 'Start as Teacher',
    ctaPath: '/register'
  },
  student: {
    badge: 'Student Transparency Portal',
    title: 'Know Your Exact Attendance % Across Every Subject.',
    description:
      'Log in anytime to check your overall standing, inspect subject-by-subject percentages, and review every present or absent class.',
    highlights: [
      'Live Overall Attendance % with automatic 75% threshold alerts',
      'Subject-wise progress bars showing Present, Absent & Total',
      'Searchable & filterable personal attendance history',
      'Strict read-only isolation protected by JWT authorization'
    ],
    metricLabel: 'Real-Time Sync',
    metricValue: '100% Live',
    ctaText: 'Open Student Portal',
    ctaPath: '/login'
  }
};

function LandingPage() {
  const { user } = useAuth();
  const dashboardPath = user?.role === 'teacher' ? '/teacher-dashboard' : '/student-dashboard';

  // Live database metrics
  const [rawStats, setRawStats] = useState({
    totalStudents: 0,
    totalSubjects: 0,
    totalRecords: 0,
    overallPercentage: 0
  });
  const [displayStats, setDisplayStats] = useState({
    totalStudents: 0,
    totalSubjects: 0,
    totalRecords: 0,
    overallPercentage: 0
  });
  const [statsLoaded, setStatsLoaded] = useState(false);

  // Interactive Hero Roll-Call Simulator state
  const [activeCourseIndex, setActiveCourseIndex] = useState(0);
  const [demoRoster, setDemoRoster] = useState(DEMO_COURSES[0].students);

  // Interactive Role Spotlight state
  const [activeRole, setActiveRole] = useState('teacher');

  useEffect(() => {
    let cancelled = false;
    api
      .get('/public-stats')
      .then((res) => {
        if (!cancelled && res.data) {
          setRawStats(res.data);
          setStatsLoaded(true);
        }
      })
      .catch(() => {
        // Keep graceful defaults if backend is unreachable
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Animate numeric counters when stats load (only if user allows motion)
  useEffect(() => {
    if (!statsLoaded) return;

    const prefersMotion = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (!prefersMotion) {
      setDisplayStats(rawStats);
      return;
    }

    const duration = 700;
    const startTime = performance.now();
    let frameId;

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      setDisplayStats({
        totalStudents: Math.round(rawStats.totalStudents * eased),
        totalSubjects: Math.round(rawStats.totalSubjects * eased),
        totalRecords: Math.round(rawStats.totalRecords * eased),
        overallPercentage: Math.round(rawStats.overallPercentage * eased)
      });

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [rawStats, statsLoaded]);

  const handleCourseSelect = (index) => {
    setActiveCourseIndex(index);
    setDemoRoster(DEMO_COURSES[index].students.map((s) => ({ ...s })));
  };

  const handleToggleDemoStudent = (studentId) => {
    setDemoRoster((prev) =>
      prev.map((st) =>
        st.id === studentId
          ? { ...st, status: st.status === 'present' ? 'absent' : 'present' }
          : st
      )
    );
  };

  const demoPresentCount = demoRoster.filter((s) => s.status === 'present').length;
  const demoPercentage = Math.round((demoPresentCount / demoRoster.length) * 100);
  const demoTone = demoPercentage >= 75 ? 'good' : demoPercentage >= 50 ? 'warn' : 'danger';
  const activeCourse = DEMO_COURSES[activeCourseIndex];
  const spotlight = ROLE_SPOTLIGHTS[activeRole];

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section hero-backdrop" aria-labelledby="hero-heading">
        <div className="hero-content hero-enter">
          <span className="hero-badge">
            <span className="badge-dot" aria-hidden="true" />
            CampusSync • Live MERN Platform
          </span>
          <h1 id="hero-heading" className="hero-title">
            Smart Class Attendance, Built for Modern Campuses.
          </h1>
          <p className="hero-subtitle">
            CampusSync replaces paper registers and spreadsheets with instant roll calls,
            duplicate-proof MongoDB persistence, and real-time analytics for teachers and students.
          </p>

          <div className="hero-actions">
            {user ? (
              <Link to={dashboardPath} className="btn-hero-primary">
                Go to {user.role === 'teacher' ? 'Teacher' : 'Student'} Dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-hero-primary">
                  Get Started Free
                </Link>
                <Link to="/login" className="btn-hero-secondary">
                  Sign In
                </Link>
              </>
            )}
            <a href="#interactive-roles" className="btn-hero-ghost">
              Explore Workflows
            </a>
          </div>

          {/* Live Dynamic Database Counter Strip */}
          <ul className="live-stats-strip" aria-label="Live CampusSync database metrics">
            <li>
              <strong>{displayStats.totalStudents}</strong>
              <span>Students Enrolled</span>
            </li>
            <li>
              <strong>{displayStats.totalSubjects}</strong>
              <span>Active Subjects</span>
            </li>
            <li>
              <strong>{displayStats.totalRecords}</strong>
              <span>Classes Logged</span>
            </li>
            <li>
              <strong>{displayStats.overallPercentage}%</strong>
              <span>Avg Attendance</span>
            </li>
          </ul>
        </div>

        {/* Interactive Roll-Call Simulator Card */}
        <aside className="hero-preview hero-enter-delayed" aria-label="Interactive attendance sheet demo">
          <div className="preview-window interactive-card">
            <div className="preview-header">
              <div className="preview-dots" aria-hidden="true">
                <span></span>
                <span></span>
                <span></span>
              </div>
              <span className="preview-title">Interactive Roll-Call Demo</span>
              <span className="preview-pill">Try Clicking</span>
            </div>

            {/* Course Switcher Pills */}
            <div className="demo-course-tabs" role="group" aria-label="Select demo subject">
              {DEMO_COURSES.map((course, idx) => (
                <button
                  key={course.id}
                  type="button"
                  aria-pressed={activeCourseIndex === idx}
                  onClick={() => handleCourseSelect(idx)}
                  className={`demo-course-btn ${activeCourseIndex === idx ? 'active' : ''}`}
                >
                  {course.label.split(' • ')[0]}
                </button>
              ))}
            </div>

            <div className="preview-meta">
              <span>{activeCourse.label}</span>
              <span>{activeCourse.meta}</span>
            </div>

            <ul className="preview-list">
              {demoRoster.map((student) => (
                <li key={student.id} className="preview-row interactive-row">
                  <div>
                    <strong>{student.roll} · {student.name}</strong>
                    <span>Click status to toggle</span>
                  </div>
                  <button
                    type="button"
                    aria-pressed={student.status === 'present'}
                    onClick={() => handleToggleDemoStudent(student.id)}
                    className={`status-toggle-btn ${student.status}`}
                  >
                    {student.status === 'present' ? 'Present' : 'Absent'}
                  </button>
                </li>
              ))}
            </ul>

            <div className="preview-progress-wrap">
              <div className="preview-footer-row">
                <span>Live Class Attendance Rate ({demoPresentCount}/{demoRoster.length})</span>
                <strong className={`percentage-${demoTone}`}>{demoPercentage}%</strong>
              </div>
              <div className="progress-track" aria-hidden="true">
                <div
                  className={`progress-fill ${demoTone}`}
                  style={{ width: `${demoPercentage}%` }}
                />
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* Interactive Role Spotlight Switcher */}
      <section id="interactive-roles" className="landing-section" aria-labelledby="roles-heading">
        <div className="section-heading">
          <h2 id="roles-heading">Tailored for Both Sides of the Classroom</h2>
          <p>Switch between Teacher and Student perspectives to preview role-specific capabilities.</p>
        </div>

        <div className="spotlight-shell reveal-card">
          <div className="spotlight-switcher" role="group" aria-label="Choose role preview">
            <button
              type="button"
              aria-pressed={activeRole === 'teacher'}
              onClick={() => setActiveRole('teacher')}
              className={`spotlight-tab ${activeRole === 'teacher' ? 'active' : ''}`}
            >
              Teacher Workspace
            </button>
            <button
              type="button"
              aria-pressed={activeRole === 'student'}
              onClick={() => setActiveRole('student')}
              className={`spotlight-tab ${activeRole === 'student' ? 'active' : ''}`}
            >
              Student Portal
            </button>
          </div>

          <div key={activeRole} className="spotlight-panel">
            <div className="spotlight-copy">
              <span className="hero-badge">{spotlight.badge}</span>
              <h3>{spotlight.title}</h3>
              <p>{spotlight.description}</p>
              <ul className="feature-list">
                {spotlight.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="spotlight-aside">
              <div className="spotlight-metric-card">
                <span>{spotlight.metricLabel}</span>
                <strong>{spotlight.metricValue}</strong>
              </div>
              <Link to={user ? dashboardPath : spotlight.ctaPath} className="btn-hero-primary">
                {user ? 'Open Your Dashboard' : spotlight.ctaText}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Feature Cards with Scroll Reveal */}
      <section id="features" className="landing-section" aria-labelledby="features-heading">
        <div className="section-heading">
          <h2 id="features-heading">Everything You Need in One System</h2>
          <p>
            Clean, dedicated workflows so faculty mark attendance fast and students track
            standing effortlessly.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card interactive-card reveal-card">
            <div className="feature-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 14l9-5-9-5-9 5 9 5z" />
                <path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <h3>Student &amp; Subject CRUD</h3>
            <p>Manage classes, subjects, and searchable rosters in real time.</p>
            <ul className="feature-list">
              <li>Instant search by name, roll number, or email</li>
              <li>Semester &amp; section-filtered attendance sheets</li>
              <li>Safe validation and duplicate protection</li>
            </ul>
          </article>

          <article className="feature-card interactive-card reveal-card">
            <div className="feature-icon accent" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3>Analytics &amp; CSV Reports</h3>
            <p>Turn daily roll calls into actionable campus insights automatically.</p>
            <ul className="feature-list">
              <li>Student-wise, subject-wise, class-wise &amp; date-wise views</li>
              <li>Live 7-day trend bar charts on teacher dashboard</li>
              <li>One-click CSV export for academic records</li>
            </ul>
          </article>

          <article className="feature-card interactive-card reveal-card">
            <div className="feature-icon dark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
            </div>
            <h3>Production Security</h3>
            <p>Built with real-world authentication and database integrity safeguards.</p>
            <ul className="feature-list">
              <li>Bcrypt password hashing before MongoDB save</li>
              <li>Stateless JWT authentication &amp; role guards</li>
              <li>Compound index prevents duplicate attendance</li>
            </ul>
          </article>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="landing-section" aria-labelledby="workflow-heading">
        <div className="section-heading">
          <h2 id="workflow-heading">How It Works in 3 Simple Steps</h2>
          <p>From setting up your class roster to exporting verified attendance reports.</p>
        </div>

        <ol className="workflow-grid">
          <li className="workflow-step interactive-card reveal-card">
            <span className="step-number">01</span>
            <h3>Set Up Roster &amp; Subjects</h3>
            <p>
              Register as a teacher, add students with roll numbers and sections, and organize
              your semester subjects.
            </p>
          </li>
          <li className="workflow-step interactive-card reveal-card">
            <span className="step-number">02</span>
            <h3>Load Sheet &amp; Mark</h3>
            <p>
              Pick a subject and date to load matching students, toggle Present or Absent, and
              save directly to MongoDB Atlas.
            </p>
          </li>
          <li className="workflow-step interactive-card reveal-card">
            <span className="step-number">03</span>
            <h3>Track Trends &amp; Export</h3>
            <p>
              View live percentage breakdowns, edit past dates cleanly, and export attendance
              reports to CSV anytime.
            </p>
          </li>
        </ol>
      </section>

      {/* Tech Stack + CTA Banner */}
      <section className="cta-banner reveal-card" aria-labelledby="cta-heading">
        <div className="cta-copy">
          <h2 id="cta-heading">Ready to Launch CampusSync?</h2>
          <p>
            Start testing with a Teacher or Student account in seconds—powered by React, Vite,
            Express, and MongoDB Atlas.
          </p>
          <ul className="tech-pills" aria-label="Technology stack">
            <li>React + Vite</li>
            <li>Node.js + Express</li>
            <li>MongoDB Atlas</li>
            <li>JWT + bcryptjs</li>
          </ul>
        </div>

        <div className="cta-buttons">
          {user ? (
            <Link to={dashboardPath} className="btn-hero-primary">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn-hero-primary">
                Create Account
              </Link>
              <Link to="/login" className="btn-hero-light">
                Login
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>CampusSync • Full-Stack Class Attendance Platform</p>
        <nav aria-label="Footer">
          <Link to="/login">Login</Link>
          <Link to="/register">Register</Link>
        </nav>
      </footer>
    </div>
  );
}

export default LandingPage;

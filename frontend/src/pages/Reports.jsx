import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

function getPercentageTone(percentage) {
  if (percentage >= 75) return 'good';
  if (percentage >= 60) return 'warn';
  return 'danger';
}

const escapeCsvValue = (value) => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const REPORT_TYPES = [
  { id: 'studentWise', label: 'Student-Wise Report' },
  { id: 'subjectWise', label: 'Subject-Wise Report' },
  { id: 'classWise', label: 'Class-Wise Report' },
  { id: 'dateWise', label: 'Date-Wise Report' }
];

function Reports() {
  const [reportType, setReportType] = useState('studentWise');
  const [reportData, setReportData] = useState({
    summary: { totalClasses: 0, presentClasses: 0, absentClasses: 0, percentage: 0 },
    studentWise: [],
    subjectWise: [],
    classWise: [],
    dateWise: []
  });

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [filters, setFilters] = useState({
    subjectId: '',
    studentId: '',
    className: '',
    section: '',
    semester: '',
    startDate: '',
    endDate: ''
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const [stRes, subRes] = await Promise.all([
          api.get('/students'),
          api.get('/subjects')
        ]);
        setStudents(stRes.data);
        setSubjects(subRes.data);
      } catch (err) {
        console.error('Failed to load report filter options:', err);
      }
    };
    loadFilterOptions();
  }, []);

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, val]) => {
        if (val) params.append(key, val);
      });

      const queryString = params.toString();
      const res = await api.get(`/attendance/reports${queryString ? `?${queryString}` : ''}`);
      setReportData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate attendance reports');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleResetFilters = () => {
    setFilters({
      subjectId: '',
      studentId: '',
      className: '',
      section: '',
      semester: '',
      startDate: '',
      endDate: ''
    });
  };

  const uniqueClasses = [...new Set(students.map((s) => s.className).filter(Boolean))];
  const uniqueSections = [...new Set(students.map((s) => s.section).filter(Boolean))];

  const currentRows = reportData[reportType] || [];

  const handleExportCsv = () => {
    if (currentRows.length === 0) return;

    let headers = [];
    let rows = [];

    if (reportType === 'studentWise') {
      headers = ['Roll No', 'Student Name', 'Class', 'Section', 'Semester', 'Present', 'Absent', 'Total Classes', 'Attendance %'];
      rows = currentRows.map((r) => [
        r.rollNumber,
        r.name,
        r.className,
        r.section,
        r.semester,
        r.presentClasses,
        r.absentClasses,
        r.totalClasses,
        `${r.percentage}%`
      ]);
    } else if (reportType === 'subjectWise') {
      headers = ['Subject Code', 'Subject Name', 'Semester', 'Section', 'Present', 'Absent', 'Total Classes', 'Attendance %'];
      rows = currentRows.map((r) => [
        r.subjectCode,
        r.subjectName,
        r.semester,
        r.section,
        r.presentClasses,
        r.absentClasses,
        r.totalClasses,
        `${r.percentage}%`
      ]);
    } else if (reportType === 'classWise') {
      headers = ['Class', 'Section', 'Semester', 'Present', 'Absent', 'Total Records', 'Attendance %'];
      rows = currentRows.map((r) => [
        r.className,
        r.section,
        r.semester,
        r.presentClasses,
        r.absentClasses,
        r.totalClasses,
        `${r.percentage}%`
      ]);
    } else {
      headers = ['Date', 'Present', 'Absent', 'Total Records', 'Attendance %'];
      rows = currentRows.map((r) => [
        r.date,
        r.presentClasses,
        r.absentClasses,
        r.totalClasses,
        `${r.percentage}%`
      ]);
    }

    const csvContent = [
      headers.map(escapeCsvValue).join(','),
      ...rows.map((row) => row.map(escapeCsvValue).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campussync-${reportType}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const summary = reportData.summary || {
    totalClasses: 0,
    presentClasses: 0,
    absentClasses: 0,
    percentage: 0
  };
  const summaryTone = getPercentageTone(summary.percentage);

  return (
    <div className="page-container">
      <div className="dashboard-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1>Attendance Reports</h1>
          <p>Analyze student-wise, subject-wise, class-wise, and date-wise attendance and export CSV.</p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={currentRows.length === 0}
          className="btn-hero-primary"
          style={{ border: 'none', cursor: currentRows.length === 0 ? 'not-allowed' : 'pointer', opacity: currentRows.length === 0 ? 0.6 : 1 }}
        >
          Export CSV
        </button>
      </div>

      {error && <div className="status-box error" role="alert">{error}</div>}

      {/* Filters */}
      <section className="filter-panel" aria-label="Report filters">
        <div className="filter-grid">
          <div className="form-group">
            <label htmlFor="rep-subject">Subject</label>
            <select
              id="rep-subject"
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
            <label htmlFor="rep-student">Student</label>
            <select
              id="rep-student"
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

          <div className="form-group">
            <label htmlFor="rep-class">Class</label>
            <select
              id="rep-class"
              value={filters.className}
              onChange={(e) => handleFilterChange('className', e.target.value)}
            >
              <option value="">All Classes</option>
              {uniqueClasses.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="rep-section">Section</label>
            <select
              id="rep-section"
              value={filters.section}
              onChange={(e) => handleFilterChange('section', e.target.value)}
            >
              <option value="">All Sections</option>
              {uniqueSections.map((sec) => (
                <option key={sec} value={sec}>{sec}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="rep-semester">Semester</label>
            <select
              id="rep-semester"
              value={filters.semester}
              onChange={(e) => handleFilterChange('semester', e.target.value)}
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>Semester {sem}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="rep-start">From Date</label>
            <input
              id="rep-start"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="rep-end">To Date</label>
            <input
              id="rep-end"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>
        </div>

        <div className="filter-actions">
          <button type="button" onClick={handleResetFilters} className="btn-secondary-inline">
            Clear Filters
          </button>
        </div>
      </section>

      {/* Overall Summary */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Filtered Attendance %</h3>
          <p className={`stat-number percentage-${summaryTone}`}>{summary.percentage}%</p>
        </div>
        <div className="stat-card">
          <h3>Total Records</h3>
          <p className="stat-number">{summary.totalClasses}</p>
        </div>
        <div className="stat-card">
          <h3>Present</h3>
          <p className="stat-number" style={{ color: '#16a34a' }}>{summary.presentClasses}</p>
        </div>
        <div className="stat-card">
          <h3>Absent</h3>
          <p className="stat-number" style={{ color: '#dc2626' }}>{summary.absentClasses}</p>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="report-tabs" role="group" aria-label="Report view">
        {REPORT_TYPES.map((type) => (
          <button
            key={type.id}
            type="button"
            aria-pressed={reportType === type.id}
            onClick={() => setReportType(type.id)}
            className={`report-tab-btn ${reportType === type.id ? 'active' : ''}`}
          >
            {type.label}
          </button>
        ))}
      </div>

      {/* Active Report Table */}
      <section className="section-block" aria-labelledby="report-table-heading">
        <h2 id="report-table-heading" className="section-title">
          {REPORT_TYPES.find((t) => t.id === reportType)?.label} ({currentRows.length})
        </h2>

        {loading ? (
          <div className="status-box loading">Generating report...</div>
        ) : currentRows.length === 0 ? (
          <div className="status-box">No attendance records found for the selected filters.</div>
        ) : (
          <div
            tabIndex="0"
            role="region"
            aria-labelledby="report-table-heading"
            className="table-wrapper"
          >
            {reportType === 'studentWise' && (
              <table className="custom-table responsive-history-table">
                <thead>
                  <tr>
                    <th scope="col">Roll No</th>
                    <th scope="col">Student Name</th>
                    <th scope="col">Class / Section</th>
                    <th scope="col">Present</th>
                    <th scope="col">Absent</th>
                    <th scope="col">Total</th>
                    <th scope="col">Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {currentRows.map((row) => (
                    <tr key={row.studentId}>
                      <th scope="row" className="row-header-cell">{row.rollNumber}</th>
                      <td data-label="Student">{row.name}</td>
                      <td data-label="Class">{row.className} - {row.section} (Sem {row.semester})</td>
                      <td data-label="Present">{row.presentClasses}</td>
                      <td data-label="Absent">{row.absentClasses}</td>
                      <td data-label="Total">{row.totalClasses}</td>
                      <td data-label="Attendance %">
                        <span className={`percentage-badge ${getPercentageTone(row.percentage)}`}>
                          {row.percentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'subjectWise' && (
              <table className="custom-table responsive-history-table">
                <thead>
                  <tr>
                    <th scope="col">Code</th>
                    <th scope="col">Subject Name</th>
                    <th scope="col">Sem / Section</th>
                    <th scope="col">Present</th>
                    <th scope="col">Absent</th>
                    <th scope="col">Total</th>
                    <th scope="col">Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {currentRows.map((row) => (
                    <tr key={row.subjectId}>
                      <th scope="row" className="row-header-cell">{row.subjectCode}</th>
                      <td data-label="Subject">{row.subjectName}</td>
                      <td data-label="Sem / Sec">Sem {row.semester} • Sec {row.section}</td>
                      <td data-label="Present">{row.presentClasses}</td>
                      <td data-label="Absent">{row.absentClasses}</td>
                      <td data-label="Total">{row.totalClasses}</td>
                      <td data-label="Attendance %">
                        <span className={`percentage-badge ${getPercentageTone(row.percentage)}`}>
                          {row.percentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'classWise' && (
              <table className="custom-table responsive-history-table">
                <thead>
                  <tr>
                    <th scope="col">Class</th>
                    <th scope="col">Section</th>
                    <th scope="col">Semester</th>
                    <th scope="col">Present</th>
                    <th scope="col">Absent</th>
                    <th scope="col">Total</th>
                    <th scope="col">Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {currentRows.map((row) => (
                    <tr key={row.classKey}>
                      <th scope="row" className="row-header-cell">{row.className}</th>
                      <td data-label="Section">Section {row.section}</td>
                      <td data-label="Semester">Semester {row.semester}</td>
                      <td data-label="Present">{row.presentClasses}</td>
                      <td data-label="Absent">{row.absentClasses}</td>
                      <td data-label="Total">{row.totalClasses}</td>
                      <td data-label="Attendance %">
                        <span className={`percentage-badge ${getPercentageTone(row.percentage)}`}>
                          {row.percentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {reportType === 'dateWise' && (
              <table className="custom-table responsive-history-table">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Present</th>
                    <th scope="col">Absent</th>
                    <th scope="col">Total Marked</th>
                    <th scope="col">Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {currentRows.map((row) => (
                    <tr key={row.date}>
                      <th scope="row" className="row-header-cell">{row.date}</th>
                      <td data-label="Present">{row.presentClasses}</td>
                      <td data-label="Absent">{row.absentClasses}</td>
                      <td data-label="Total">{row.totalClasses}</td>
                      <td data-label="Attendance %">
                        <span className={`percentage-badge ${getPercentageTone(row.percentage)}`}>
                          {row.percentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default Reports;

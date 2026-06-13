'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import styles from './AdminDashboard.module.css';

const ADMIN_PASSWORD = 'ncc@admin2026';

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [applications, setApplications] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ total: 0, today: 0, departments: 0, skills: 0 });

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');

  const [selectedApp, setSelectedApp] = useState(null);
  const [excelLoading, setExcelLoading] = useState(false);

  // Check session on mount
  useEffect(() => {
    if (sessionStorage.getItem('adminAuth') === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  // Load applications when authenticated
  useEffect(() => {
    if (isAuthenticated) loadApplications();
  }, [isAuthenticated]);

  // Re-filter whenever search/filter/applications change
  useEffect(() => {
    applyFilters(applications, search, deptFilter, skillFilter);
  }, [applications, search, deptFilter, skillFilter]);

  async function loadApplications() {
    setLoading(true);
    try {
      const res = await fetch('/api/applications');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setApplications(data.documents);
      computeStats(data.documents);
    } catch (err) {
      alert('❌ Failed to load applications: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  function computeStats(docs) {
    const today = new Date().toDateString();
    const todayCount = docs.filter(d => new Date(d.$createdAt).toDateString() === today).length;
    const depts = new Set(docs.map(d => d.Department).filter(Boolean));
    const allSkills = new Set();
    docs.forEach(d => {
      if (d.SkillsInterests) d.SkillsInterests.split(',').forEach(s => allSkills.add(s.trim()));
    });
    setStats({ total: docs.length, today: todayCount, departments: depts.size, skills: allSkills.size });
  }

  function applyFilters(docs, s, dept, skill) {
    let result = docs;
    if (s) {
      const term = s.toLowerCase();
      result = result.filter(d =>
        (d.Name && d.Name.toLowerCase().includes(term)) ||
        (d.StudentID && d.StudentID.toLowerCase().includes(term)) ||
        (d.EmailAddress && d.EmailAddress.toLowerCase().includes(term)) ||
        (d.PhoneNumber && d.PhoneNumber.toLowerCase().includes(term))
      );
    }
    if (dept) result = result.filter(d => d.Department === dept);
    if (skill) result = result.filter(d => d.SkillsInterests && d.SkillsInterests.includes(skill));
    setFiltered(result);
  }

  function handleLogin(e) {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem('adminAuth', 'true');
      setIsAuthenticated(true);
    } else {
      setLoginError('❌ Incorrect password. Please try again.');
      setTimeout(() => setLoginError(''), 3000);
    }
  }

  function logout() {
    sessionStorage.removeItem('adminAuth');
    setIsAuthenticated(false);
    setApplications([]);
    setFiltered([]);
  }

  async function deleteApplication(id, name) {
    if (!confirm(`Are you sure you want to delete the application from "${name}"?\n\nThis action cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/applications/${id}`, { method: 'DELETE' });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      alert('✅ Application deleted successfully!');
      loadApplications();
    } catch (err) {
      alert('❌ Failed to delete: ' + err.message);
    }
  }

  function exportToCSV() {
    if (applications.length === 0) { alert('No applications to export!'); return; }
    let csv = 'App Number,Name,Student ID,Department,Email,WhatsApp,Application Date,Skills & Interests,Prior Knowledge,Why Join NCC,Submitted Date\n';
    applications.forEach(app => {
      csv += [
        `"${app.ApplicationNumber || ''}"`,
        `"${app.Name || ''}"`,
        `"${app.StudentID || ''}"`,
        `"${app.Department || ''}"`,
        `"${app.EmailAddress || ''}"`,
        `"${app.PhoneNumber || ''}"`,
        `"${app.ApplicationDate || ''}"`,
        `"${(app.SkillsInterests || '').replace(/"/g, '""')}"`,
        `"${(app.PriorKnowledge || '').replace(/"/g, '""')}"`,
        `"${(app.Whyjoinncc || '').replace(/"/g, '""')}"`,
        `"${new Date(app.$createdAt).toLocaleString()}"`,
      ].join(',') + '\n';
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NCC_Applications_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function exportToExcel() {
    if (applications.length === 0) { alert('No applications to export!'); return; }
    setExcelLoading(true);
    try {
      const res = await fetch('/api/export-excel');
      if (!res.ok) {
        const err = await res.json();
        alert('Export failed: ' + (err.error || res.statusText));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NCC_Applications_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Export failed: ' + err.message);
    } finally {
      setExcelLoading(false);
    }
  }

  // ── LOGIN SCREEN ──
  if (!isAuthenticated) {
    return (
      <div className={styles.loginScreen}>
        <div className={styles.loginContainer}>
          <div className={styles.loginHeader}>
            <div className={styles.logoModern}>
              <Image src="/ncc-logo.png" alt="NCC Logo" width={80} height={80} style={{ objectFit: 'contain' }} />
            </div>
            <h1>Admin Dashboard</h1>
            <p>Enter credentials to access the dashboard</p>
          </div>
          <form className={styles.loginForm} onSubmit={handleLogin}>
            <div className={styles.inputGroup}>
              <label htmlFor="adminPassword">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Password
              </label>
              <input type="password" id="adminPassword" placeholder="Enter admin password" required value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <button type="submit" className={styles.btnLogin}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
              </svg>
              Login
            </button>
            {loginError && <div className={`${styles.errorMessage} ${styles.show}`}>{loginError}</div>}
          </form>
        </div>
      </div>
    );
  }

  // ── DASHBOARD ──
  return (
    <div className={styles.dashboardScreen}>
      {/* Header */}
      <header className={styles.dashboardHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.logoModern}>
            <Image src="/ncc-logo.png" alt="NCC Logo" width={80} height={80} style={{ objectFit: 'contain' }} />
          </div>
          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage recruitment applications</p>
          </div>
        </div>
        <div className={styles.headerRight}>
          <button className={styles.btnRefresh} onClick={loadApplications}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
          <button className={styles.btnLogout} onClick={logout}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </header>

      {/* Stats */}
      <div className={styles.statsContainer}>
        {[
          { id: 'total', label: 'Total Applications', value: stats.total, gradient: 'linear-gradient(135deg,#667eea,#764ba2)', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
          { id: 'today', label: "Today's Applications", value: stats.today, gradient: 'linear-gradient(135deg,#10b981,#059669)', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
          { id: 'depts', label: 'Departments', value: stats.departments, gradient: 'linear-gradient(135deg,#f59e0b,#d97706)', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
          { id: 'skills', label: 'Unique Skills', value: stats.skills, gradient: 'linear-gradient(135deg,#ec4899,#be185d)', icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z' },
        ].map(({ id, label, value, gradient, icon }) => (
          <div key={id} className={styles.statCard}>
            <div className={styles.statIcon} style={{ background: gradient }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
              </svg>
            </div>
            <div className={styles.statContent}>
              <h3>{value}</h3>
              <p>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className={styles.filtersContainer}>
        <div className={styles.searchBox}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" placeholder="Search by name, ID, email..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
          <option value="">All Departments</option>
          {['CSE','EEE','TE','IPE','FDAE'].map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={skillFilter} onChange={e => setSkillFilter(e.target.value)}>
          <option value="">All Skills</option>
          {['Competitive Programming','Web Development','App Development','Graphics Design','Cyber Security','Robotics','Gaming'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className={styles.btnExport} onClick={exportToCSV}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export CSV
        </button>
        <button className={styles.btnExportExcel} onClick={exportToExcel} disabled={excelLoading}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          {excelLoading ? 'Generating…' : 'Export Excel'}
        </button>
      </div>

      {/* Table */}
      <div className={styles.tableContainer}>
        {loading && (
          <div className={styles.loadingState}>
            <div className={styles.spinner} />
            <p>Loading applications...</p>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className={styles.emptyState}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <h3>No Applications Found</h3>
            <p>No applications match your filters</p>
          </div>
        )}

        {!loading && filtered.length > 0 && (
          <table className={styles.table}>
            <thead className={styles.thead}>
              <tr>
                <th className={styles.th}>App No.</th><th className={styles.th}>Name</th><th className={styles.th}>Student ID</th><th className={styles.th}>Department</th>
                <th className={styles.th}>Email</th><th className={styles.th}>WhatsApp</th><th className={styles.th}>Skills</th>
                <th className={styles.th}>App. Date</th><th className={styles.th}>Submitted</th><th className={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(app => {
                const skills = app.SkillsInterests || 'N/A';
                const skillsDisplay = skills.length > 30 ? skills.slice(0, 30) + '…' : skills;
                const createdDate = new Date(app.$createdAt);
                const formattedDate = createdDate.toLocaleDateString() + ' ' + createdDate.toLocaleTimeString();
                const photoUrl = app.PhotoFileID
                  ? `${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT}/storage/buckets/${process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID}/files/${app.PhotoFileID}/view?project=${process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}`
                  : null;
                return (
                  <tr key={app.$id} className={styles.tbodyTr}>
                    <td className={styles.td}>{app.ApplicationNumber || '—'}</td>
                    <td className={styles.td}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {photoUrl ? (
                          <img src={photoUrl} alt={app.Name} className={styles.photoThumb} onError={(e) => { e.target.style.display = 'none'; }} />
                        ) : (
                          <div className={styles.photoThumbPlaceholder}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ width: 16, height: 16 }}>
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                          </div>
                        )}
                        <strong>{app.Name || 'N/A'}</strong>
                      </div>
                    </td>
                    <td className={styles.td}>{app.StudentID || 'N/A'}</td>
                    <td className={styles.td}>{app.Department || 'N/A'}</td>
                    <td className={styles.td}>{app.EmailAddress || 'N/A'}</td>
                    <td className={styles.td}>{app.PhoneNumber || 'N/A'}</td>
                    <td className={styles.td}><span className={`${styles.badge} ${styles.badgeSkills}`}>{skillsDisplay}</span></td>
                    <td className={styles.td}>{app.ApplicationDate || 'N/A'}</td>
                    <td className={styles.td}>{formattedDate}</td>
                    <td className={styles.td}>
                      <button className={styles.btnView} onClick={() => setSelectedApp(app)}>View</button>
                      <button className={styles.btnDelete} onClick={() => deleteApplication(app.$id, app.Name)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail Modal */}
      {selectedApp && (
        <div className={`${styles.modal} ${styles.show}`} onClick={e => { if (e.target === e.currentTarget) setSelectedApp(null); }}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h2>Application Details</h2>
              <button className={styles.btnClose} onClick={() => setSelectedApp(null)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className={styles.modalBody}>
              {/* Photo */}
              {selectedApp.PhotoFileID && (
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Applicant Photo</span>
                  <div className={styles.detailValue}>
                    <img
                      src={`${process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT}/storage/buckets/${process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID}/files/${selectedApp.PhotoFileID}/view?project=${process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}`}
                      alt={selectedApp.Name}
                      className={styles.applicantPhoto}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  </div>
                </div>
              )}
              {[
                ['Application Number', selectedApp.ApplicationNumber],
                ['Full Name', selectedApp.Name],
                ['Student ID', selectedApp.StudentID],
                ['Department', selectedApp.Department],
                ['Email Address', selectedApp.EmailAddress],
                ['Phone Number', selectedApp.PhoneNumber],
                ['Application Date', selectedApp.ApplicationDate],
                ['Skills & Interests', selectedApp.SkillsInterests],
                ['Prior Knowledge & Experience', selectedApp.PriorKnowledge],
                ['Why Join NITER Computer Club?', selectedApp.Whyjoinncc],
                ['Submitted At', new Date(selectedApp.$createdAt).toLocaleString()],
                ['Document ID', selectedApp.$id],
              ].map(([label, value]) => (
                <div key={label} className={styles.detailRow}>
                  <span className={styles.detailLabel}>{label}</span>
                  <div className={styles.detailValue}>{value || 'N/A'}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

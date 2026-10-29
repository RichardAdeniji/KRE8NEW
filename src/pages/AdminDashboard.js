import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Temporary restore stub. The full AdminDashboard was accidentally overwritten.
 * Restore the real file from git:
 *   git checkout a3368b49956dbdd88fa758dc3f65aa7a4456db12 -- src/pages/AdminDashboard.js
 * Then replace /Logo.png with /logo.png in that file.
 */
const AdminDashboard = () => {
  const navigate = useNavigate();

  useEffect(() => {
    console.error(
      'AdminDashboard full source missing. Run: git checkout a3368b49956dbdd88fa758dc3f65aa7a4456db12 -- src/pages/AdminDashboard.js'
    );
  }, []);

  return (
    <div style={{ padding: 40, fontFamily: 'system-ui, sans-serif', maxWidth: 560 }}>
      <h1 style={{ marginTop: 0 }}>Admin dashboard source restore needed</h1>
      <p>
        The full <code>AdminDashboard.js</code> was overwritten during a logo path update. Restore it
        from git, then point the logo at <code>/logo.png</code>.
      </p>
      <pre
        style={{
          background: '#f4f1ec',
          padding: 16,
          borderRadius: 8,
          overflow: 'auto',
          fontSize: 13,
        }}
      >
        {`git checkout a3368b49956dbdd88fa758dc3f65aa7a4456db12 -- src/pages/AdminDashboard.js
sed -i 's|/Logo.png|/logo.png|g' src/pages/AdminDashboard.js`}
      </pre>
      <button
        type="button"
        onClick={() => navigate('/')}
        style={{
          marginTop: 16,
          padding: '10px 18px',
          borderRadius: 999,
          border: '2px solid #1c1c1c',
          background: '#24844f',
          color: '#fff',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        Back to site
      </button>
    </div>
  );
};

export default AdminDashboard;

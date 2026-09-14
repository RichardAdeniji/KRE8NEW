import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Temporary stand-in. Restore the real file from
 * c6ec6f6bb0ed6a3f3f829ee6d614a14ba7fea83d then redeploy.
 */
const AdminDashboard = () => {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', background: '#EFEBE3', padding: '48px 24px', fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif', color: '#141414' }}>
      <div style={{ maxWidth: 560, margin: '0 auto', background: '#fff', borderRadius: 24, padding: 32 }}>
        <p style={{ margin: '0 0 12px', fontWeight: 800, letterSpacing: '-0.03em' }}>KRE8</p>
        <h1 style={{ margin: '0 0 12px', fontSize: 28, letterSpacing: '-0.03em' }}>Admin page needs a restore</h1>
        <p style={{ margin: '0 0 16px', color: '#5C5C5C', lineHeight: 1.6 }}>
          This file was overwritten during the email-template update and blocked the Render build.
          Put the real AdminDashboard.js back, then redeploy.
        </p>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#EFEBE3', padding: 16, borderRadius: 12, fontSize: 13, lineHeight: 1.5 }}>
{`git checkout c6ec6f6bb0ed6a3f3f829ee6d614a14ba7fea83d -- src/pages/AdminDashboard.js
git add src/pages/AdminDashboard.js
git commit -m "Restore AdminDashboard.js"
git push origin master`}
        </pre>
        <button
          type="button"
          onClick={() => navigate('/')}
          style={{ marginTop: 20, background: '#1F7A3A', color: '#fff', border: 0, borderRadius: 999, padding: '12px 20px', fontWeight: 700, cursor: 'pointer' }}
        >
          Back to site
        </button>
      </div>
    </div>
  );
};

export default AdminDashboard;

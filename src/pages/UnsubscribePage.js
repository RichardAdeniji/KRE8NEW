import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { buildApiUrl } from '../utils/api';

const cardStyle = {
  maxWidth: 480,
  width: '100%',
  background: '#fff',
  borderRadius: 24,
  padding: '40px 32px',
  textAlign: 'center',
  border: '2px solid #1c1c1c',
  boxShadow: '4px 4px 0 rgba(36, 132, 79, 0.22)',
};

const UnsubscribePage = () => {
  const [params] = useSearchParams();
  const email = (params.get('email') || '').trim();
  const [status, setStatus] = useState(email ? 'loading' : 'missing');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!email) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const url = `${buildApiUrl('/unsubscribe')}?email=${encodeURIComponent(email)}&format=json`;
        const res = await fetch(url, {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (res.ok && data.success) {
          setStatus('done');
          setMessage(data.message || 'You will not get KRE8 newsletters at this address.');
        } else if (res.status === 404) {
          setStatus('notfound');
          setMessage(data.message || 'No KRE8 account matched this email.');
        } else {
          setStatus('error');
          setMessage(data.message || 'The unsubscribe request did not complete. Try again.');
        }
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setMessage('Could not reach the server. Check your connection and try again.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [email]);

  const heading =
    status === 'loading'
      ? 'Unsubscribing…'
      : status === 'done'
        ? 'You are off the list.'
        : status === 'missing'
          ? 'Email missing'
          : status === 'notfound'
            ? 'Account not found'
            : 'Something broke';

  const body =
    status === 'loading'
      ? 'One moment while we update your preferences.'
      : status === 'missing'
        ? 'Use the unsubscribe link from the KRE8 email. The address has to be in the link.'
        : message;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#EFEBE3',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 16px',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        color: '#141414',
      }}
    >
      <Helmet>
        <title>Unsubscribe</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div style={cardStyle}>
        <p style={{ margin: '0 0 20px', fontWeight: 800, letterSpacing: '-0.03em', fontSize: 18 }}>
          <span
            style={{
              display: 'inline-block',
              width: 10,
              height: 10,
              background: '#1F7A3A',
              borderRadius: 3,
              marginRight: 8,
              verticalAlign: 'middle',
            }}
          />
          KRE8
        </p>
        <h1 style={{ margin: '0 0 12px', fontSize: 24, letterSpacing: '-0.03em' }}>{heading}</h1>
        <p style={{ margin: '0 0 20px', color: '#5C5C5C', lineHeight: 1.6 }}>{body}</p>
        {email ? (
          <p style={{ margin: '0 0 24px' }}>
            <span
              style={{
                display: 'inline-block',
                background: '#EFEBE3',
                color: '#141414',
                fontWeight: 600,
                padding: '8px 14px',
                borderRadius: 999,
                fontSize: 14,
                wordBreak: 'break-all',
              }}
            >
              {email}
            </span>
          </p>
        ) : null}
        {status === 'done' ? (
          <p style={{ margin: '0 0 24px', fontSize: 13, color: '#8A8A8A', lineHeight: 1.5 }}>
            You can turn newsletters back on from profile settings when you are signed in.
          </p>
        ) : null}
        <Link
          to="/"
          style={{
            display: 'inline-block',
            background: '#1F7A3A',
            color: '#ffffff',
            textDecoration: 'none',
            fontWeight: 700,
            padding: '14px 26px',
            borderRadius: 999,
          }}
        >
          Return to KRE8
        </Link>
      </div>
    </div>
  );
};

export default UnsubscribePage;

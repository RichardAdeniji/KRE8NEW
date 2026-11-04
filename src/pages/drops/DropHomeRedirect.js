import React from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';

/**
 * Drop detail page removed — deep links land on the homepage feed.
 * /drops/:slug → /home?focus=:slug
 */
export default function DropHomeRedirect() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const focus = slug || params.get('focus') || '';
  const q = focus ? `?focus=${encodeURIComponent(focus)}` : '';
  return <Navigate to={`/home${q}`} replace />;
}

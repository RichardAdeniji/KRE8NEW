import React from 'react';
import { Helmet } from 'react-helmet-async';
import { ORGANIZATION_SCHEMA, WEBSITE_SCHEMA } from '../seo/siteSeo';

/**
 * Global JSON-LD for Organization + WebSite.
 * Renders once at app root so every route inherits brand identity for crawlers.
 */
export default function SeoJsonLd() {
  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(ORGANIZATION_SCHEMA)}</script>
      <script type="application/ld+json">{JSON.stringify(WEBSITE_SCHEMA)}</script>
    </Helmet>
  );
}

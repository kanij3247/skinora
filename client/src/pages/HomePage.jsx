import React, { useEffect, useState } from 'react';
import { api } from '../api/backendApi.js';
import HomepageHeroBanner from '../components/HomepageHeroBanner.jsx';

/**
 * Homepage ( / ) — the ONE hero banner, nothing else.
 *
 * The banner's image, text, button and design all come from the Admin Dashboard
 * (tab "Homepage Hero Banner"), loaded from GET /api/hero-banner.
 * When the admin hides the banner (or it cannot be loaded), nothing is shown — no empty space.
 *
 * The header and footer come from the shared site layout in App.jsx.
 * Products, categories and concerns live on their own page:
 *   /shop        → all products, categories, concerns, filters and search
 */
export default function HomePage() {
  // undefined = still loading, null = hidden / unavailable
  const [banner, setBanner] = useState(undefined);

  useEffect(() => {
    let alive = true;
    api
      .getHeroBanner()
      .then((res) => alive && setBanner(res.banner || null))
      .catch(() => alive && setBanner(null));
    return () => {
      alive = false;
    };
  }, []);

  // Keeps the page from jumping while the banner loads (removed again if the banner is hidden).
  if (banner === undefined) return <div className="hero-banner-loading" aria-hidden="true" />;
  if (!banner) return null;
  return <HomepageHeroBanner banner={banner} />;
}

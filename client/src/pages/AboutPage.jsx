import React from 'react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Our Story</span>
      </nav>

      <div className="page-head">
        <div className="eyebrow">Because Real Matters</div>
        <h1>About Skinora</h1>
      </div>

      <div className="story-grid" style={{ paddingTop: 42 }}>
        <div className="story-collage">
          <img src="/images/story-textures.jpg" alt="Skinora gentle botanical textures" />
          <img src="/images/prod-cleanser-gel.jpg" alt="Minimalist Skinora skincare bottle" />
        </div>

        <div>
          <div className="eyebrow">Our Philosophy</div>
          <blockquote className="story-quote">
            “Real skin doesn’t need filter-perfect promises. It needs steady, authentic care.”
          </blockquote>
          <p style={{ color: 'var(--ink-soft)' }}>
            Skinora was created for people tired of noisy skincare marketing, dubious resellers, and
            ten-step routines nobody can keep up with. Every product we carry is 100% skincare—
            chosen for gentle barrier support, clear active concentrations, and honest results.
          </p>
          <p style={{ color: 'var(--ink-soft)', marginBottom: 26 }}>
            From low-pH daily cleansers and soothing heartleaf toners to clinical niacinamide serums
            and zero-white-cast SPF50+ sunscreens, we explain what each formula does and who it fits
            best — <strong>Because Real Matters</strong>.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Link to="/shop" className="btn btn-wine">
              Explore skincare
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';

/**
 * The ONE homepage hero banner. Everything shown here comes from the Admin Dashboard
 * ("Homepage Hero Banner"), loaded from GET /api/hero-banner — nothing is hard-coded.
 *
 * Used in two places:
 *  - the homepage (preview = false)
 *  - the Admin Dashboard live preview (preview = true, device = 'desktop' | 'mobile'):
 *    the button is not clickable there and the chosen device's image is shown.
 * Layout adapts to the banner's own width (CSS container queries), so the
 * 375px mobile preview looks exactly like a phone.
 */

const BUTTON_CLASS = {
  wine: 'btn btn-wine',
  gold: 'btn btn-gold',
  light: 'btn btn-light',
  outline: 'btn hero-banner-btn-outline'
};

function headingParts(heading, highlight) {
  const i = highlight ? heading.indexOf(highlight) : -1;
  if (i === -1) return heading;
  return (
    <>
      {heading.slice(0, i)}
      <em>{highlight}</em>
      {heading.slice(i + highlight.length)}
    </>
  );
}

function BannerImage({ banner, device }) {
  const desktop = banner.desktopImage;
  const mobile = banner.mobileImage;
  const alt = banner.imageAlt || '';
  const imgProps = { alt, className: 'hero-banner-img', decoding: 'async', fetchpriority: 'high' };

  // Admin preview: show exactly the image that device would get.
  if (device) {
    const src = device === 'mobile' ? mobile || desktop : desktop;
    return src ? (
      <div className="hero-banner-media">
        <img src={src} {...imgProps} />
      </div>
    ) : null;
  }
  if (desktop && mobile) {
    return (
      <div className="hero-banner-media">
        <picture>
          <source media="(max-width: 640px)" srcSet={mobile} />
          <img src={desktop} {...imgProps} />
        </picture>
      </div>
    );
  }
  if (desktop) {
    return (
      <div className="hero-banner-media">
        <img src={desktop} {...imgProps} />
      </div>
    );
  }
  if (mobile) {
    // Only a phone image was chosen: phones show it, larger screens show the background colour.
    return (
      <div className="hero-banner-media is-mobile-only">
        <img src={mobile} {...imgProps} />
      </div>
    );
  }
  return null;
}

export default function HomepageHeroBanner({ banner, preview = false, device }) {
  if (!banner) return null;

  const eyebrow = banner.eyebrow || '';
  const heading = banner.heading || '';
  const description = banner.description || '';
  const hasButton = Boolean(banner.buttonLabel && banner.buttonLink);
  const HeadingTag = preview ? 'div' : 'h1';
  const btnClass = BUTTON_CLASS[banner.buttonStyle] || BUTTON_CLASS.wine;
  const isExternal = /^https?:\/\//i.test(banner.buttonLink || '');

  let button = null;
  if (hasButton) {
    if (preview) {
      button = (
        <span className={btnClass} aria-hidden="true">
          {banner.buttonLabel}
        </span>
      );
    } else if (isExternal) {
      button = (
        <a href={banner.buttonLink} className={btnClass} target="_blank" rel="noopener noreferrer">
          {banner.buttonLabel}
        </a>
      );
    } else {
      button = (
        <Link to={banner.buttonLink} className={btnClass}>
          {banner.buttonLabel}
        </Link>
      );
    }
  }

  const hasText = Boolean(eyebrow || heading || description || hasButton);
  const classes = [
    'hero-banner',
    `hero-banner-h-${banner.height || 'tall'}`,
    `hero-banner-pos-${banner.textPosition || 'center'}`,
    `hero-banner-align-${banner.textAlign || 'center'}`,
    preview ? 'is-preview' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const style = {
    '--hb-text': banner.textColor || '#8b2f39',
    '--hb-bg': banner.backgroundColor || 'transparent',
    '--hb-overlay': banner.overlayColor || '#1d1716',
    '--hb-overlay-opacity': Math.min(80, Math.max(0, Number(banner.overlayOpacity) || 0)) / 100
  };

  return (
    <section className={classes} style={style} aria-label={heading || eyebrow || 'Skinora'}>
      <div className="hero-banner-frame">
        <BannerImage banner={banner} device={device} />
        {hasText && (
          <div className="wrap hero-banner-inner">
            <div className="hero-banner-content">
              {eyebrow && <div className="hero-banner-eyebrow">{eyebrow}</div>}
              {heading && (
                <HeadingTag className="hero-banner-title">{headingParts(heading, banner.headingHighlight || '')}</HeadingTag>
              )}
              {description && <p className="hero-banner-text">{description}</p>}
              {button && <div className="hero-banner-ctas">{button}</div>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

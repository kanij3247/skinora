import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, ImagePlus, RotateCcw, Save, Undo2 } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { ACCEPT_IMAGES, checkImageFile, formatBytes, readImageSize, sizeAdvice } from './imageUploadHelpers.js';

const SAFE_LINK = /^(\/(?!\/)[^\s<>"']*|https?:\/\/[^\s<>"']+)$/i;

/** Make an editable copy of a banner (always 2 images, 2 highlight lines). */
function toForm(b) {
  const imgs = [0, 1].map((i) => ({ url: b.images?.[i]?.url || '', caption: b.images?.[i]?.caption || '' }));
  return {
    eyebrow: b.eyebrow || '',
    heading: b.heading || '',
    headingHighlight: b.headingHighlight || '',
    description: b.description || '',
    primaryButton: { label: b.primaryButton?.label || '', link: b.primaryButton?.link || '' },
    secondaryButton: { label: b.secondaryButton?.label || '', link: b.secondaryButton?.link || '' },
    images: imgs,
    specs: [b.specs?.[0] || '', b.specs?.[1] || ''],
    isActive: b.isActive !== false
  };
}

function checkForm(f) {
  const errors = [];
  if (!f.heading.trim()) errors.push('Heading is required.');
  if (f.headingHighlight.trim() && !f.heading.includes(f.headingHighlight.trim())) {
    errors.push('The highlighted word must appear exactly as written in the heading (or leave it empty).');
  }
  const btn = (b, name, required) => {
    const label = b.label.trim();
    const link = b.link.trim();
    if (!label && !link) {
      if (required) errors.push(`${name}: button text and link are required.`);
      return;
    }
    if (!label) errors.push(`${name}: add the button text.`);
    if (!link) errors.push(`${name}: add the link.`);
    else if (!SAFE_LINK.test(link)) errors.push(`${name}: the link must start with / (e.g. /shop) or https://`);
  };
  btn(f.primaryButton, 'Main button', true);
  btn(f.secondaryButton, 'Second button', false);
  return errors;
}

function HeadingPreview({ heading, highlight }) {
  const i = highlight ? heading.indexOf(highlight) : -1;
  if (i === -1) return <>{heading || '—'}</>;
  return (
    <>
      {heading.slice(0, i)}
      <em>{highlight}</em>
      {heading.slice(i + highlight.length)}
    </>
  );
}

function BannerEditor({ banner, defaults, onSaved }) {
  const [form, setForm] = useState(() => toForm(banner));
  const [pending, setPending] = useState([null, null]); // [{ file, preview, size }] per image slot
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputs = [useRef(null), useRef(null)];

  // Free memory used by previews when they are replaced or the editor closes
  const pendingRef = useRef(pending);
  pendingRef.current = pending;
  useEffect(() => () => pendingRef.current.forEach((p) => p && URL.revokeObjectURL(p.preview)), []);

  const original = JSON.stringify(toForm(banner));
  const dirty = JSON.stringify(form) !== original || pending.some(Boolean);

  const set = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setNotice('');
  };
  const setButton = (which, field, value) => set({ [which]: { ...form[which], [field]: value } });
  const setImage = (i, field, value) =>
    set({ images: form.images.map((img, idx) => (idx === i ? { ...img, [field]: value } : img)) });

  const chooseFile = async (i, file) => {
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) {
      setErrors([problem]);
      return;
    }
    const preview = URL.createObjectURL(file);
    const size = await readImageSize(preview);
    setPending((prev) => {
      if (prev[i]) URL.revokeObjectURL(prev[i].preview);
      const next = [...prev];
      next[i] = { file, preview, size };
      return next;
    });
    setErrors([]);
    setNotice('');
  };

  const undoFile = (i) => {
    setPending((prev) => {
      if (prev[i]) URL.revokeObjectURL(prev[i].preview);
      const next = [...prev];
      next[i] = null;
      return next;
    });
  };

  const discard = () => {
    pending.forEach((p) => p && URL.revokeObjectURL(p.preview));
    setPending([null, null]);
    setForm(toForm(banner));
    setErrors([]);
    setNotice('');
  };

  const restoreOriginal = () => {
    if (!window.confirm(`Fill "${banner.name}" with its original text and images?\n\nNothing changes on the website until you press "Save changes".`)) return;
    pending.forEach((p) => p && URL.revokeObjectURL(p.preview));
    setPending([null, null]);
    setForm(toForm(defaults));
    setErrors([]);
    setNotice('Original text and images filled in. Press "Save changes" to put them back on the homepage.');
  };

  const save = async () => {
    const problems = checkForm(form);
    if (problems.length) {
      setErrors(problems);
      return;
    }
    setSaving(true);
    setErrors([]);
    try {
      // 1. Upload any newly chosen images into server/uploads/banners/
      const images = [...form.images];
      for (let i = 0; i < 2; i++) {
        if (pending[i]) {
          const res = await api.admin.uploadImage(pending[i].file, 'banners');
          images[i] = { ...images[i], url: res.url };
        }
      }
      // 2. Save the banner (only paths are stored in the database)
      const payload = {
        ...form,
        heading: form.heading.trim(),
        headingHighlight: form.headingHighlight.trim(),
        images,
        specs: form.specs.map((s) => s.trim()).filter(Boolean)
      };
      const res = await api.admin.updateBanner(banner.key, payload);
      pending.forEach((p) => p && URL.revokeObjectURL(p.preview));
      setPending([null, null]);
      setForm(toForm(res.banner));
      onSaved(res.banner);
      setNotice(
        res.banner.isActive
          ? 'Saved. The homepage now shows these changes (refresh the homepage if it is already open).'
          : 'Saved. This banner is now hidden from the homepage.'
      );
    } catch (err) {
      setErrors([err.message || 'Could not save the banner. Nothing was changed.']);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="banner-editor" aria-label={`Banner: ${banner.name}`}>
      <div className="banner-editor-head">
        <div>
          <h4>{banner.name}</h4>
          <div className="banner-editor-meta">
            <span className={`status-badge ${form.isActive ? 'is-delivered' : 'is-cancelled'}`}>
              {form.isActive ? 'Shown on homepage' : 'Hidden'}
            </span>
            <span>
              {banner.isCustomized && banner.updatedAt
                ? `Last saved ${new Date(banner.updatedAt).toLocaleString()}`
                : 'Original content (never edited)'}
            </span>
            {dirty && <span className="banner-unsaved">● Unsaved changes</span>}
          </div>
        </div>
        <label className="banner-toggle">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => set({ isActive: e.target.checked })}
          />
          Show this banner on the homepage
        </label>
      </div>

      <div className="banner-editor-grid">
        {/* Images */}
        <div>
          <div className="banner-editor-label">Images (shown side by side, square)</div>
          <div className="banner-image-slots">
            {[0, 1].map((i) => {
              const p = pending[i];
              const src = p ? p.preview : form.images[i].url;
              return (
                <div key={i} className="banner-image-slot">
                  <div className="banner-image-frame">
                    {src ? <img src={src} alt={`Banner image ${i + 1} preview`} /> : <span>No image</span>}
                    {p && <span className="img-badge is-new">New — not saved yet</span>}
                  </div>
                  {p && (
                    <div className="img-note">
                      {p.file.name} · {formatBytes(p.file.size)}
                      {p.size ? ` · ${p.size.width}×${p.size.height}px` : ''}
                      {sizeAdvice(p.size) && <div className="img-warn">{sizeAdvice(p.size)}</div>}
                    </div>
                  )}
                  <div className="banner-image-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => fileInputs[i].current?.click()}
                      disabled={saving}
                    >
                      <ImagePlus size={14} /> {src ? 'Replace image' : 'Choose image'}
                    </button>
                    {p && (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => undoFile(i)} disabled={saving}>
                        <Undo2 size={14} /> Keep old
                      </button>
                    )}
                    <input
                      ref={fileInputs[i]}
                      type="file"
                      accept={ACCEPT_IMAGES}
                      hidden
                      data-testid={`banner-${banner.key}-file-${i}`}
                      onChange={(e) => {
                        chooseFile(i, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </div>
                  <input
                    className="input"
                    placeholder={`Caption under image ${i + 1} (optional)`}
                    maxLength={80}
                    value={form.images[i].caption}
                    onChange={(e) => setImage(i, 'caption', e.target.value)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Text */}
        <div>
          <div className="field">
            <label>Small label above the heading</label>
            <input className="input" maxLength={60} value={form.eyebrow} onChange={(e) => set({ eyebrow: e.target.value })} />
          </div>
          <div className="field-row-2">
            <div className="field">
              <label>Heading *</label>
              <input className="input" maxLength={80} value={form.heading} onChange={(e) => set({ heading: e.target.value })} />
            </div>
            <div className="field">
              <label>Word shown in italics (optional)</label>
              <input
                className="input"
                maxLength={40}
                placeholder="e.g. Brighten"
                value={form.headingHighlight}
                onChange={(e) => set({ headingHighlight: e.target.value })}
              />
            </div>
          </div>
          <div className="banner-heading-preview">
            Heading preview: <HeadingPreview heading={form.heading} highlight={form.headingHighlight} />
          </div>
          <div className="field">
            <label>
              Description <span className="char-count">{form.description.length}/300</span>
            </label>
            <textarea
              className="textarea"
              rows={3}
              maxLength={300}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
            />
          </div>
          <div className="field-row-2">
            <div className="field">
              <label>Main button text *</label>
              <input className="input" maxLength={40} value={form.primaryButton.label} onChange={(e) => setButton('primaryButton', 'label', e.target.value)} />
            </div>
            <div className="field">
              <label>Main button link *</label>
              <input className="input" placeholder="/shop?category=Serum" value={form.primaryButton.link} onChange={(e) => setButton('primaryButton', 'link', e.target.value)} />
            </div>
            <div className="field">
              <label>Second button text (optional)</label>
              <input className="input" maxLength={40} value={form.secondaryButton.label} onChange={(e) => setButton('secondaryButton', 'label', e.target.value)} />
            </div>
            <div className="field">
              <label>Second button link</label>
              <input className="input" placeholder="/shop" value={form.secondaryButton.link} onChange={(e) => setButton('secondaryButton', 'link', e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label>Highlight lines (optional, shown with a sparkle)</label>
            <div className="field-row-2">
              {[0, 1].map((i) => (
                <input
                  key={i}
                  className="input"
                  maxLength={60}
                  value={form.specs[i]}
                  onChange={(e) => set({ specs: form.specs.map((s, idx) => (idx === i ? e.target.value : s)) })}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {errors.length > 0 && (
        <div className="admin-alert is-error" role="alert">
          {errors.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </div>
      )}
      {notice && (
        <div className="admin-alert is-ok" role="status">
          {notice}{' '}
          <a href="/" target="_blank" rel="noreferrer" className="text-link">
            View homepage <ExternalLink size={12} />
          </a>
        </div>
      )}

      <div className="banner-editor-actions">
        <button type="button" className="btn btn-wine btn-sm" onClick={save} disabled={saving || !dirty}>
          <Save size={14} /> {saving ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={discard} disabled={saving || !dirty}>
          <Undo2 size={14} /> Discard changes
        </button>
        <button type="button" className="btn btn-outline btn-sm" onClick={restoreOriginal} disabled={saving}>
          <RotateCcw size={14} /> Restore original
        </button>
      </div>
    </section>
  );
}

export default function HomepageBannerManagement() {
  const [banners, setBanners] = useState(null);
  const [defaults, setDefaults] = useState({});
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    api.admin
      .getBanners()
      .then((res) => {
        setBanners(res.banners || []);
        setDefaults(res.defaults || {});
      })
      .catch((err) => setLoadError(err.message || 'Could not load the banners.'));
  }, []);

  const handleSaved = (saved) => setBanners((prev) => prev.map((b) => (b.key === saved.key ? saved : b)));

  return (
    <div>
      <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 6px' }}>Homepage Banner Management</h3>
      <p style={{ color: 'var(--muted)', margin: '0 0 22px', fontSize: 14 }}>
        These are the three promotional slides of the homepage carousel.
        Choose new images, edit the text and buttons, then press <strong>Save changes</strong> on that banner.
        Images: JPG, PNG, WebP or GIF, up to 5 MB, square — 1200×1200 px recommended.
      </p>
      {loadError && <div className="admin-alert is-error">{loadError}</div>}
      {!banners && !loadError && <div style={{ color: 'var(--muted)' }}>Loading banners…</div>}
      <div style={{ display: 'grid', gap: 26 }}>
        {(banners || []).map((b) => (
          <BannerEditor key={b.key} banner={b} defaults={defaults[b.key] || b} onSaved={handleSaved} />
        ))}
      </div>
    </div>
  );
}

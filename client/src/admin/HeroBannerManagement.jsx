import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Monitor, Smartphone, X } from 'lucide-react';
import { api } from '../api/backendApi.js';
import HomepageHeroBanner from '../components/HomepageHeroBanner.jsx';
import SingleImagePicker, { imageState, resolveImage } from './SingleImagePicker.jsx';
import { Messages, SaveBar, buttonProblems } from './adminFormParts.jsx';

/**
 * Admin Dashboard → "Homepage Hero Banner".
 * Edits the ONE banner shown at the top of the homepage. Changes appear in the live preview
 * straight away, but the website only changes when "Save changes" is pressed.
 * New images are uploaded on save (folder /uploads/banners). Old image files are never deleted.
 */

const HEX = /^#[0-9a-f]{6}$/i;
const LIMITS = { eyebrow: 60, heading: 120, headingHighlight: 40, description: 400, buttonLabel: 40, imageAlt: 140 };

const ALIGN_OPTIONS = [['left', 'Left'], ['center', 'Center'], ['right', 'Right']];
const BUTTON_STYLES = [['wine', 'Wine'], ['outline', 'Outline'], ['gold', 'Gold'], ['light', 'Light']];
const HEIGHTS = [['compact', 'Compact'], ['standard', 'Standard'], ['tall', 'Tall'], ['full', 'Full screen']];

const TEXT_SWATCHES = [['#8b2f39', 'Wine'], ['#1d1716', 'Espresso'], ['#ffffff', 'White'], ['#fbf4ee', 'Cream'], ['#c9a25e', 'Gold']];
const BG_SWATCHES = [['#f8ede7', 'Blush'], ['#fffcf9', 'Ivory'], ['#efe4d8', 'Sand'], ['#8b2f39', 'Wine'], ['#1d1716', 'Espresso']];
const OVERLAY_SWATCHES = [['#1d1716', 'Dark'], ['#ffffff', 'Light'], ['#8b2f39', 'Wine']];

const toForm = (b) => ({
  isActive: b.isActive !== false,
  desktop: imageState(b.desktopImage),
  mobile: imageState(b.mobileImage),
  imageAlt: b.imageAlt || '',
  eyebrow: b.eyebrow || '',
  heading: b.heading || '',
  headingHighlight: b.headingHighlight || '',
  description: b.description || '',
  buttonLabel: b.buttonLabel || '',
  buttonLink: b.buttonLink || '',
  textAlign: b.textAlign || 'center',
  textPosition: b.textPosition || 'center',
  textColor: b.textColor || '#8b2f39',
  backgroundColor: b.backgroundColor || '',
  overlayColor: b.overlayColor || '#1d1716',
  overlayOpacity: Number(b.overlayOpacity) || 0,
  buttonStyle: b.buttonStyle || 'wine',
  height: b.height || 'tall'
});
const imgKey = (v) => v.url + (v.file ? `*${v.preview}` : '');
const comparable = (f) => JSON.stringify({ ...f, desktop: imgKey(f.desktop), mobile: imgKey(f.mobile) });
const revokePreviews = (f) => [f.desktop, f.mobile].forEach((v) => v.preview && URL.revokeObjectURL(v.preview));

/** What the banner looks like with the current (unsaved) form. */
const formToBanner = (f) => ({
  ...f,
  desktopImage: f.desktop.preview || f.desktop.url,
  mobileImage: f.mobile.preview || f.mobile.url,
  backgroundColor: HEX.test(f.backgroundColor) ? f.backgroundColor : '',
  textColor: HEX.test(f.textColor) ? f.textColor : '#8b2f39',
  overlayColor: HEX.test(f.overlayColor) ? f.overlayColor : '#1d1716'
});

function Segmented({ label, value, options, onChange, disabled }) {
  return (
    <div className="field">
      <label>{label}</label>
      <div className="hbm-segmented" role="radiogroup" aria-label={label}>
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            className={value === v ? 'is-active' : ''}
            disabled={disabled}
            onClick={() => onChange(v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorField({ label, value, onChange, swatches, allowEmpty = false, hint, disabled }) {
  const valid = HEX.test(value);
  return (
    <div className="field">
      <label>{label}</label>
      <div className="hbm-color">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={valid ? value : '#ffffff'}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          className="input hbm-hex"
          value={value}
          maxLength={7}
          placeholder={allowEmpty ? 'None' : '#000000'}
          aria-label={`${label} code`}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.trim())}
        />
        <div className="hbm-swatches">
          {swatches.map(([hex, name]) => (
            <button
              key={hex}
              type="button"
              title={name}
              aria-label={`${label}: ${name}`}
              className={`hbm-swatch ${value.toLowerCase() === hex ? 'is-active' : ''}`}
              style={{ background: hex }}
              disabled={disabled}
              onClick={() => onChange(hex)}
            />
          ))}
          {allowEmpty && (
            <button
              type="button"
              className={`hbm-swatch is-none ${value === '' ? 'is-active' : ''}`}
              title="No background colour"
              aria-label={`${label}: none`}
              disabled={disabled}
              onClick={() => onChange('')}
            />
          )}
        </div>
      </div>
      {value && !valid && <div className="img-warn">Use a colour code like #8b2f39.</div>}
      {hint && <div className="img-manager-hint">{hint}</div>}
    </div>
  );
}

function TextInput({ label, field, form, set, placeholder, disabled }) {
  return (
    <div className="field">
      <label>
        {label} <span className="char-count">{form[field].length}/{LIMITS[field]}</span>
      </label>
      <input
        className="input"
        maxLength={LIMITS[field]}
        placeholder={placeholder}
        value={form[field]}
        disabled={disabled}
        onChange={(e) => set({ [field]: e.target.value })}
      />
    </div>
  );
}

export default function HeroBannerManagement() {
  const [data, setData] = useState(null); // { banner, defaults, isCustomized, updatedAt }
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState([]);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [device, setDevice] = useState('desktop');
  const [bigPreview, setBigPreview] = useState(false);

  useEffect(() => {
    api.admin
      .getHeroBanner()
      .then((res) => {
        setData(res);
        setForm(toForm(res.banner));
      })
      .catch((err) => setLoadError(err.message || 'Could not load the homepage hero banner.'));
  }, []);

  const dirty = Boolean(form && data && comparable(form) !== comparable(toForm(data.banner)));

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (!bigPreview) return undefined;
    const onKey = (e) => e.key === 'Escape' && setBigPreview(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bigPreview]);

  const previewBanner = useMemo(() => (form ? formToBanner(form) : null), [form]);

  if (loadError) return <div className="admin-alert is-error">{loadError}</div>;
  if (!form) return <div style={{ color: 'var(--muted)' }}>Loading homepage hero banner…</div>;

  const set = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setNotice('');
  };
  const hasImage = Boolean(previewBanner.desktopImage || previewBanner.mobileImage);

  const problems = () => {
    const out = [...buttonProblems({ label: form.buttonLabel, link: form.buttonLink }, 'Button', false)];
    const hl = form.headingHighlight.trim();
    if (hl && !form.heading.includes(hl)) {
      out.push('The word shown in italics must appear exactly as written in the heading (or leave it empty).');
    }
    if (!HEX.test(form.textColor)) out.push('Text colour: use a colour code like #8b2f39.');
    if (form.backgroundColor && !HEX.test(form.backgroundColor)) out.push('Background colour: use a colour code like #f8ede7, or choose "None".');
    if (!HEX.test(form.overlayColor)) out.push('Overlay colour: use a colour code like #1d1716.');
    return out;
  };

  const save = async () => {
    const found = problems();
    if (found.length) return setErrors(found);
    setSaving(true);
    setErrors([]);
    try {
      const desktopImage = await resolveImage(form.desktop, 'banners');
      const mobileImage = await resolveImage(form.mobile, 'banners');
      const { desktop: _d, mobile: _m, ...rest } = form;
      const res = await api.admin.saveHeroBanner({
        ...rest,
        desktopImage,
        mobileImage,
        headingHighlight: form.headingHighlight.trim(),
        overlayOpacity: Math.round(Number(form.overlayOpacity) || 0)
      });
      revokePreviews(form);
      setData((prev) => ({ ...prev, ...res }));
      setForm(toForm(res.banner));
      setNotice(
        res.banner.isActive
          ? 'Saved and published. The homepage now shows this banner (refresh the homepage if it is open).'
          : 'Saved. The banner is hidden — the homepage shows no hero banner until you switch it back on.'
      );
    } catch (err) {
      setErrors(err.errors?.length ? err.errors : [err.message || 'Could not save. Nothing was changed.']);
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    revokePreviews(form);
    setForm(toForm(data.banner));
    setErrors([]);
    setNotice('');
  };

  const restore = () => {
    if (!window.confirm('Fill the form with the original Skinora banner (text, colours, no image)?\n\nNothing changes on the website until you press "Save changes".')) return;
    revokePreviews(form);
    setForm(toForm(data.defaults));
    setErrors([]);
    setNotice('');
  };

  const savedActive = data.banner.isActive !== false;
  const lastSaved = data.updatedAt ? new Date(data.updatedAt).toLocaleString() : '';

  return (
    <div>
      <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 6px' }}>Homepage Hero Banner</h3>
      <p style={{ color: 'var(--muted)', margin: '0 0 16px', fontSize: 14 }}>
        The one large banner at the top of the homepage — use it for a new arrival, an offer, a seasonal campaign or a
        brand message. Changes show in the preview straight away; the website only changes when you press{' '}
        <strong>Save changes</strong>.
      </p>

      <section className="banner-editor" aria-label="Homepage Hero Banner editor">
        <div className="banner-editor-head">
          <div>
            <h4>On the website now</h4>
            <div className="banner-editor-meta">
              <span className={`status-badge ${savedActive ? 'is-delivered' : 'is-cancelled'}`}>
                {savedActive ? 'Shown on homepage' : 'Hidden'}
              </span>
              <span>{data.isCustomized ? `Last saved ${lastSaved}` : 'Showing the original banner — not saved yet.'}</span>
            </div>
          </div>
          <label className="banner-toggle">
            <input
              type="checkbox"
              checked={form.isActive}
              disabled={saving}
              onChange={(e) => set({ isActive: e.target.checked })}
            />
            Show this banner on the homepage
          </label>
        </div>

        {/* ---------- Live preview ---------- */}
        <div className="hbm-preview-bar">
          <div className="banner-editor-label" style={{ margin: 0 }}>
            Preview {dirty ? '— unsaved changes, not published yet' : ''}
          </div>
          <div className="hbm-preview-actions">
            <div className="hbm-segmented is-small" role="radiogroup" aria-label="Preview device">
              <button type="button" role="radio" aria-checked={device === 'desktop'} className={device === 'desktop' ? 'is-active' : ''} onClick={() => setDevice('desktop')}>
                <Monitor size={14} /> Desktop
              </button>
              <button type="button" role="radio" aria-checked={device === 'mobile'} className={device === 'mobile' ? 'is-active' : ''} onClick={() => setDevice('mobile')}>
                <Smartphone size={14} /> Mobile
              </button>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setBigPreview(true)}>
              <Eye size={14} /> Full-size preview
            </button>
          </div>
        </div>
        <div className={`hbm-preview is-${device} ${form.isActive ? '' : 'is-hidden-banner'}`} data-testid="hero-preview">
          {!form.isActive && (
            <div className="hbm-hidden-note">Hidden — the homepage will show no banner (and no empty space).</div>
          )}
          <div className="hbm-preview-screen">
            <HomepageHeroBanner banner={previewBanner} preview device={device} />
          </div>
        </div>

        {/* ---------- Images ---------- */}
        <h5 className="hbm-section-title">Images</h5>
        <div className="hbm-images">
          <SingleImagePicker
            label="Desktop & tablet image"
            value={form.desktop}
            onChange={(desktop) => set({ desktop })}
            onError={(m) => setErrors(m ? [m] : [])}
            aspect="16 / 7"
            hint="Wide image, about 2400 × 1050 px. JPG, PNG, WebP or GIF, max 5 MB. It is cropped (never stretched) to fit."
            allowRemove
            disabled={saving}
            testId="hero-desktop-image"
          />
          <SingleImagePicker
            label="Mobile image (optional)"
            value={form.mobile}
            onChange={(mobile) => set({ mobile })}
            onError={(m) => setErrors(m ? [m] : [])}
            aspect="4 / 5"
            hint="Tall image for phones, about 1080 × 1350 px. If empty, phones use the desktop image."
            allowRemove
            disabled={saving}
            testId="hero-mobile-image"
          />
        </div>
        <TextInput
          label="Image description for screen readers (optional)"
          field="imageAlt"
          form={form}
          set={set}
          placeholder="e.g. Skinora serum bottles on a cream background"
          disabled={saving}
        />

        {/* ---------- Text ---------- */}
        <h5 className="hbm-section-title">Text <span>— every field can be left empty</span></h5>
        <TextInput label="Small label above the heading" field="eyebrow" form={form} set={set} placeholder="e.g. New Arrival" disabled={saving} />
        <div className="field-row-2">
          <TextInput label="Main heading" field="heading" form={form} set={set} placeholder="e.g. Because Real Matters." disabled={saving} />
          <TextInput label="Word shown in italics (optional)" field="headingHighlight" form={form} set={set} placeholder="e.g. Real" disabled={saving} />
        </div>
        <div className="field">
          <label>
            Supporting description <span className="char-count">{form.description.length}/{LIMITS.description}</span>
          </label>
          <textarea
            className="textarea"
            rows={3}
            maxLength={LIMITS.description}
            value={form.description}
            disabled={saving}
            onChange={(e) => set({ description: e.target.value })}
          />
        </div>
        <div className="field-row-2">
          <TextInput label="Button text (optional)" field="buttonLabel" form={form} set={set} placeholder="e.g. Shop the Offer" disabled={saving} />
          <div className="field">
            <label>Button link (optional)</label>
            <input
              className="input"
              maxLength={300}
              placeholder="/shop  or  https://…"
              value={form.buttonLink}
              disabled={saving}
              onChange={(e) => set({ buttonLink: e.target.value })}
            />
          </div>
        </div>
        <div className="img-manager-hint" style={{ marginTop: -6, marginBottom: 14 }}>
          Fill in both button fields to show a button, or leave both empty for no button. Links start with / for a page on
          this site (e.g. /shop, /product/…) or https:// for another website.
        </div>

        {/* ---------- Design ---------- */}
        <h5 className="hbm-section-title">Design</h5>
        <div className="hbm-design-grid">
          <Segmented label="Text alignment" value={form.textAlign} options={ALIGN_OPTIONS} onChange={(textAlign) => set({ textAlign })} disabled={saving} />
          <Segmented label="Text position" value={form.textPosition} options={ALIGN_OPTIONS} onChange={(textPosition) => set({ textPosition })} disabled={saving} />
          <Segmented label="Banner height" value={form.height} options={HEIGHTS} onChange={(height) => set({ height })} disabled={saving} />
          <Segmented label="Button style" value={form.buttonStyle} options={BUTTON_STYLES} onChange={(buttonStyle) => set({ buttonStyle })} disabled={saving} />
          <ColorField label="Text colour" value={form.textColor} onChange={(textColor) => set({ textColor })} swatches={TEXT_SWATCHES} disabled={saving} />
          <ColorField
            label="Background colour (optional)"
            value={form.backgroundColor}
            onChange={(backgroundColor) => set({ backgroundColor })}
            swatches={BG_SWATCHES}
            allowEmpty
            hint="Shown when there is no image (and while the image loads)."
            disabled={saving}
          />
          <ColorField label="Overlay colour" value={form.overlayColor} onChange={(overlayColor) => set({ overlayColor })} swatches={OVERLAY_SWATCHES} disabled={saving} />
          <div className="field">
            <label>
              Overlay strength <span className="char-count">{form.overlayOpacity}%</span>
            </label>
            <input
              type="range"
              className="hbm-range"
              min={0}
              max={80}
              step={5}
              value={form.overlayOpacity}
              disabled={saving}
              aria-label="Overlay strength"
              onChange={(e) => set({ overlayOpacity: Number(e.target.value) })}
            />
            <div className="img-manager-hint">
              {hasImage
                ? 'A soft layer over the image so the text stays easy to read. 0% = no overlay.'
                : 'Only used when the banner has an image.'}
            </div>
          </div>
        </div>

        <Messages errors={errors} notice={notice} />
        <SaveBar onSave={save} onDiscard={discard} onRestore={restore} saving={saving} dirty={dirty} />
      </section>

      {bigPreview && (
        <div className="hbm-fullpreview" role="dialog" aria-modal="true" aria-label="Full-size banner preview">
          <div className="hbm-fullpreview-bar">
            <span>Full-size preview {dirty ? '— not published yet' : ''}</span>
            <button type="button" className="btn btn-light btn-sm" onClick={() => setBigPreview(false)} autoFocus>
              <X size={14} /> Close preview
            </button>
          </div>
          {form.isActive ? (
            <HomepageHeroBanner banner={previewBanner} preview />
          ) : (
            <div className="hbm-fullpreview-empty">The banner is switched off — the homepage shows no banner.</div>
          )}
        </div>
      )}
    </div>
  );
}

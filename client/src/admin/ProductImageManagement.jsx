import React, { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, RefreshCw, Star, X } from 'lucide-react';
import { ACCEPT_IMAGES, checkImageFile, formatBytes, newId, readImageSize, sizeAdvice } from './imageUploadHelpers.js';

const SAFE_IMAGE_PATH = /^\/(images|uploads)\/[A-Za-z0-9._\-/]+\.(jpe?g|png|webp|gif)$/i;

/** Turn a product's saved image paths into editable items. */
export const itemsFromUrls = (urls = []) => urls.filter(Boolean).map((url) => ({ id: newId(), url }));

/** Free the memory used by local previews. */
export const releaseItems = (items = []) => items.forEach((it) => it.preview && URL.revokeObjectURL(it.preview));

/**
 * Upload the new images (into server/uploads/products/) and return the final list of image paths, in order.
 * uploadFn(file) must resolve to { url }.
 */
export async function resolveImageItems(items, uploadFn) {
  const urls = [];
  for (const it of items) {
    if (it.file) {
      const res = await uploadFn(it.file);
      urls.push(res.url);
    } else if (it.url) {
      urls.push(it.url);
    }
  }
  return urls;
}

/**
 * Image list editor for the product form. The first image is the main image used on
 * product cards, the shop, search results, the bag and the product page.
 * Nothing is uploaded or saved until the product form is saved.
 */
export default function ProductImageManagement({ items, onChange, disabled }) {
  const addInput = useRef(null);
  const replaceInput = useRef(null);
  const replaceTarget = useRef(null);
  const [errors, setErrors] = useState([]);
  const [pathDraft, setPathDraft] = useState('');

  const makeItem = async (file) => {
    const preview = URL.createObjectURL(file);
    const size = await readImageSize(preview);
    return { id: newId(), file, preview, size };
  };

  const addFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    const problems = files.map(checkImageFile).filter(Boolean);
    const ok = files.filter((f) => !checkImageFile(f));
    const added = await Promise.all(ok.map(makeItem));
    setErrors(problems);
    if (added.length) onChange([...items, ...added]);
  };

  const replaceAt = async (id, file) => {
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) {
      setErrors([problem]);
      return;
    }
    const fresh = await makeItem(file);
    setErrors([]);
    onChange(
      items.map((it) => {
        if (it.id !== id) return it;
        if (it.preview) URL.revokeObjectURL(it.preview);
        return { ...fresh, id: it.id };
      })
    );
  };

  const remove = (id) => {
    const it = items.find((x) => x.id === id);
    if (it?.preview) URL.revokeObjectURL(it.preview);
    onChange(items.filter((x) => x.id !== id));
  };

  const move = (index, delta) => {
    const next = [...items];
    const [it] = next.splice(index, 1);
    next.splice(index + delta, 0, it);
    onChange(next);
  };

  const addPath = () => {
    const p = pathDraft.trim();
    if (!SAFE_IMAGE_PATH.test(p) || p.includes('..')) {
      setErrors(['Path must look like /images/name.jpg or /uploads/products/name.jpg']);
      return;
    }
    setErrors([]);
    setPathDraft('');
    onChange([...items, { id: newId(), url: p }]);
  };

  return (
    <div className="img-manager">
      {items.length === 0 && (
        <div className="img-manager-empty">No images yet — the shop will show a placeholder. Add at least one image.</div>
      )}
      <div className="img-manager-grid">
        {items.map((it, index) => (
          <div key={it.id} className="img-tile">
            <div className="img-tile-frame">
              <img src={it.preview || it.url} alt={`Product image ${index + 1}`} />
              {index === 0 && <span className="img-badge is-main">Main image</span>}
              {it.file && <span className="img-badge is-new">New — not saved yet</span>}
            </div>
            {it.file && (
              <div className="img-note">
                {formatBytes(it.file.size)}
                {it.size ? ` · ${it.size.width}×${it.size.height}px` : ''}
                {sizeAdvice(it.size) && <div className="img-warn">{sizeAdvice(it.size)}</div>}
              </div>
            )}
            <div className="img-tile-actions">
              {index > 0 && (
                <button type="button" title="Make this the main image" aria-label={`Make image ${index + 1} the main image`} disabled={disabled} onClick={() => move(index, -index)}>
                  <Star size={13} />
                </button>
              )}
              <button type="button" title="Move left" aria-label={`Move image ${index + 1} left`} disabled={disabled || index === 0} onClick={() => move(index, -1)}>
                <ArrowLeft size={13} />
              </button>
              <button type="button" title="Move right" aria-label={`Move image ${index + 1} right`} disabled={disabled || index === items.length - 1} onClick={() => move(index, 1)}>
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                title="Replace this image"
                aria-label={`Replace image ${index + 1}`}
                disabled={disabled}
                onClick={() => {
                  replaceTarget.current = it.id;
                  replaceInput.current?.click();
                }}
              >
                <RefreshCw size={13} />
              </button>
              <button type="button" title="Remove from this product" aria-label={`Remove image ${index + 1}`} disabled={disabled} onClick={() => remove(it.id)}>
                <X size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="img-manager-toolbar">
        <button type="button" className="btn btn-outline btn-sm" disabled={disabled} onClick={() => addInput.current?.click()}>
          <ImagePlus size={14} /> Add images from your computer
        </button>
        <span className="img-manager-hint">JPG, PNG, WebP or GIF · max 5 MB each · square, 1200×1200 px recommended</span>
      </div>
      <details className="img-manager-advanced">
        <summary>Advanced: add an image that is already on the website by its path</summary>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <input className="input" placeholder="/images/prod-serum-vitc.jpg" value={pathDraft} onChange={(e) => setPathDraft(e.target.value)} />
          <button type="button" className="btn btn-outline btn-sm" onClick={addPath} disabled={disabled}>
            Add
          </button>
        </div>
      </details>
      <p className="img-manager-hint" style={{ margin: '6px 0 0' }}>
        The first image is the main image. Removing an image only removes it from this product — the file stays on the server.
      </p>

      {errors.length > 0 && (
        <div className="admin-alert is-error" role="alert">
          {errors.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </div>
      )}

      <input
        ref={addInput}
        type="file"
        accept={ACCEPT_IMAGES}
        multiple
        hidden
        data-testid="product-images-add"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={replaceInput}
        type="file"
        accept={ACCEPT_IMAGES}
        hidden
        data-testid="product-images-replace"
        onChange={(e) => {
          replaceAt(replaceTarget.current, e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

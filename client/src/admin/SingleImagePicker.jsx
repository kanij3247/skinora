import React, { useEffect, useRef } from 'react';
import { ImagePlus, Trash2, Undo2 } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { ACCEPT_IMAGES, checkImageFile, formatBytes, readImageSize, sizeAdvice } from './imageUploadHelpers.js';

/**
 * One image with preview. value = { url, file?, preview?, size? }
 * - url: the saved image path ('' = no image)
 * - file/preview: a newly chosen photo that is NOT uploaded until the section is saved
 */
export const imageState = (url) => ({ url: url || '', file: null, preview: '', size: null });

/** Upload the chosen photo (if any) and return the image path to save. */
export async function resolveImage(value, folder = 'banners') {
  if (value?.file) {
    const res = await api.admin.uploadImage(value.file, folder);
    return res.url;
  }
  return value?.url || '';
}

export default function SingleImagePicker({
  label,
  value,
  onChange,
  onError,
  aspect = '1 / 1',
  hint,
  minSide = 800,
  allowRemove = false,
  disabled = false,
  testId
}) {
  const input = useRef(null);
  const v = value || imageState('');
  const src = v.preview || v.url;

  // free the preview memory when this picker disappears
  const previewRef = useRef(v.preview);
  previewRef.current = v.preview;
  useEffect(() => () => previewRef.current && URL.revokeObjectURL(previewRef.current), []);

  const choose = async (file) => {
    if (!file) return;
    const problem = checkImageFile(file);
    if (problem) {
      onError?.(problem);
      return;
    }
    if (v.preview) URL.revokeObjectURL(v.preview);
    const preview = URL.createObjectURL(file);
    const size = await readImageSize(preview);
    onError?.('');
    onChange({ ...v, file, preview, size });
  };

  const keepOld = () => {
    if (v.preview) URL.revokeObjectURL(v.preview);
    onChange({ ...v, file: null, preview: '', size: null });
  };

  const remove = () => {
    if (v.preview) URL.revokeObjectURL(v.preview);
    onChange(imageState(''));
  };

  const ratio = (() => {
    const [a, b] = aspect.split('/').map((n) => Number(n.trim()));
    return a / b;
  })();
  const advice = v.size ? sizeAdvice(v.size, minSide) : '';
  const shapeNote =
    v.size && ratio !== 1 && Math.abs(v.size.width / v.size.height - ratio) > 0.2
      ? 'Note: this image has a different shape — the edges will be cropped to fit.'
      : '';

  return (
    <div className="single-image-picker">
      {label && <div className="banner-editor-label">{label}</div>}
      <div className="banner-image-frame" style={{ aspectRatio: aspect }}>
        {src ? <img src={src} alt={`${label || 'Image'} preview`} /> : <span>No image</span>}
        {v.file && <span className="img-badge is-new">New — not saved yet</span>}
      </div>
      {v.file && (
        <div className="img-note">
          {v.file.name} · {formatBytes(v.file.size)}
          {v.size ? ` · ${v.size.width}×${v.size.height}px` : ''}
          {(ratio === 1 ? advice : shapeNote) && <div className="img-warn">{ratio === 1 ? advice : shapeNote}</div>}
        </div>
      )}
      {hint && <div className="img-manager-hint">{hint}</div>}
      <div className="banner-image-actions">
        <button type="button" className="btn btn-outline btn-sm" disabled={disabled} onClick={() => input.current?.click()}>
          <ImagePlus size={14} /> {src ? 'Replace image' : 'Choose image'}
        </button>
        {v.file && (
          <button type="button" className="btn btn-outline btn-sm" disabled={disabled} onClick={keepOld}>
            <Undo2 size={14} /> {v.url ? 'Keep old' : 'Cancel'}
          </button>
        )}
        {allowRemove && src && (
          <button type="button" className="btn btn-outline btn-sm" disabled={disabled} onClick={remove}>
            <Trash2 size={14} /> Remove
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT_IMAGES}
        hidden
        data-testid={testId}
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}

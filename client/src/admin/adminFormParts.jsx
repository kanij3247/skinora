import React from 'react';
import { ExternalLink, RotateCcw, Save, Undo2 } from 'lucide-react';

export const SAFE_LINK = /^(\/(?!\/)[^\s<>"']*|https?:\/\/[^\s<>"']+)$/i;

/** Problems with a { label, link } button, in plain words. */
export function buttonProblems(btn, name, required) {
  const label = (btn.label || '').trim();
  const link = (btn.link || '').trim();
  if (!label && !link) return required ? [`${name}: button text and link are required.`] : [];
  const out = [];
  if (!label) out.push(`${name}: add the button text.`);
  if (!link) out.push(`${name}: add the link.`);
  else if (!SAFE_LINK.test(link)) out.push(`${name}: the link must start with / (e.g. /shop) or https://`);
  return out;
}

export function Messages({ errors, notice, link = '/', linkText = 'View homepage' }) {
  return (
    <>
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
          <a href={link} target="_blank" rel="noreferrer" className="text-link">
            {linkText} <ExternalLink size={12} />
          </a>
        </div>
      )}
    </>
  );
}

export function SaveBar({ onSave, onDiscard, onRestore, saving, dirty, saveLabel = 'Save changes' }) {
  return (
    <div className="banner-editor-actions">
      <button type="button" className="btn btn-wine btn-sm" onClick={onSave} disabled={saving || !dirty}>
        <Save size={14} /> {saving ? 'Saving…' : saveLabel}
      </button>
      <button type="button" className="btn btn-outline btn-sm" onClick={onDiscard} disabled={saving || !dirty}>
        <Undo2 size={14} /> Discard changes
      </button>
      {onRestore && (
        <button type="button" className="btn btn-outline btn-sm" onClick={onRestore} disabled={saving}>
          <RotateCcw size={14} /> Restore original
        </button>
      )}
      {dirty && !saving && <span className="banner-unsaved">● Unsaved changes</span>}
    </div>
  );
}

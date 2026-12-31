import { useEffect } from 'react';

/**
 * Closes the given element when clicking outside it.
 * @param {React.RefObject} ref - Ref of the element to watch
 * @param {Function} onClose - Callback to close
 */
export default function useClickOutside(ref, onClose) {
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onClose]);
}

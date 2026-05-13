/**
 * useOutsideClick — Fires callback when a mousedown event occurs
 * outside the provided ref element.
 *
 * Using `mousedown` (not `click`) is intentional: it fires before
 * any React synthetic `onClick` on child elements can be suppressed
 * by a premature `onBlur`/state-collapse, making it the safest
 * pattern for interactive dropdown menus.
 *
 * @param {React.RefObject} ref      - The container ref to watch
 * @param {Function}        callback - Called when a click lands outside
 * @param {boolean}         enabled  - Pass `isOpen` to avoid attaching
 *                                     the listener when the menu is closed
 */
import { useEffect } from "react";

export function useOutsideClick(ref, callback, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    function handleMouseDown(event) {
      // If the click target is inside the ref, do nothing —
      // let the child's onClick fire naturally.
      if (ref.current && ref.current.contains(event.target)) return;
      callback(event);
    }

    // Capture phase ensures we run before any bubbling stopPropagation calls
    document.addEventListener("mousedown", handleMouseDown, true);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown, true);
    };
  }, [ref, callback, enabled]);
}

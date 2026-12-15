/**
 * React's `style` prop cannot set `!important` declarations, but a few legacy inline styles
 * rely on them to win over Bootstrap/legacy rules. `cssText()` returns a stable ref callback
 * that applies the original declaration text unchanged.
 *
 *   <div ref={cssText("display: flex !important; gap: 12px;")} />
 */
const cache = new Map();

export function cssText(text) {
  let ref = cache.get(text);
  if (!ref) {
    ref = (el) => {
      if (el) el.style.cssText = text;
    };
    cache.set(text, ref);
  }
  return ref;
}

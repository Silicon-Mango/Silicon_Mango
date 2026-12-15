/**
 * Mounts a page's stylesheet bundle for as long as the page is on screen.
 *
 * Why not global CSS imports: the legacy pages each loaded a different, conflicting set of
 * stylesheets (the home page uses Bootstrap 4 + style.css, services uses site.css, about has its
 * own resets). In a single-page app global CSS from one page would leak into the next and change
 * how it looks. Rendering the bundle with the page reproduces each page's original cascade exactly
 * and removes it on navigation. The CSS arrives inside the page's lazy chunk, so it is applied in
 * the same commit as the markup (no flash of unstyled content).
 *
 * See src/styles/bundles/ for what each page loads, in the original order.
 */
export default function PageStyles({ css, id }) {
  return <style data-page-styles={id} dangerouslySetInnerHTML={{ __html: css }} />;
}

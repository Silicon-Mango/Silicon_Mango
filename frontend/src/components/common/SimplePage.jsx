/*
 * Layout for the minimal pages (blog, contact, 404): shared header and footer, the about page's
 * visual system, and a hero with breadcrumb + title. Pages pass their own body content.
 */
import { Link } from "react-router";
import PageStyles from "@/components/common/PageStyles";
import IconSprite from "@/components/layout/IconSprite";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import { useDocumentClass } from "@/hooks/useDocumentClass";
import simpleCss from "@/styles/bundles/simple";

export default function SimplePage({ title, crumb, children }) {
  useDocumentClass("ab-page");

  return (
    <>
      <PageStyles id="simple" css={simpleCss} />
      <IconSprite />
      <SiteHeader />
      <main id="main">
        <section className="ab-hero sp-hero" aria-labelledby="sp-title">
          <div className="ab-container">
            {crumb && (
              <nav className="ab-crumbs" aria-label="Breadcrumb">
                <Link to="/">Home</Link> <span aria-hidden="true">&gt;</span>{" "}
                <span aria-current="page">{crumb}</span>
              </nav>
            )}
            <h1 className="ab-hero-title" id="sp-title">
              {title}
            </h1>
          </div>
        </section>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

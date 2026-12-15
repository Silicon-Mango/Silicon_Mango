/* About page stylesheets, in the order about.html loaded them. */
import siteHeader from "../legacy/site-header.css?inline";
import orgLogos from "../legacy/org-logos.css?inline";
import siteFooter from "../legacy/site-footer.css?inline";
import about from "../legacy/about.css?inline";
import siteCta from "../legacy/site-cta.css?inline";

export default [siteHeader, orgLogos, siteFooter, about, siteCta].join("\n");

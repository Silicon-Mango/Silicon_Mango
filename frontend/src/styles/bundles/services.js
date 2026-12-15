/* Services page stylesheets, in the order services.html loaded them. */
import site from "../legacy/site.css?inline";
import siteFooter from "../legacy/site-footer.css?inline";
import orgLogos from "../legacy/org-logos.css?inline";
import services from "../legacy/services.css?inline";
import siteCta from "../legacy/site-cta.css?inline";

export default [site, siteFooter, orgLogos, services, siteCta].join("\n");

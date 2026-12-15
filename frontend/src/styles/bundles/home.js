/* Home page stylesheets, in the order index.html loaded them.
   animate.css was also linked but no animate__ class is used anywhere, so it is not bundled. */
import bootstrap from "bootstrap/dist/css/bootstrap.min.css?inline";
import fontAwesome from "@fortawesome/fontawesome-free/css/all.min.css?inline";
import style from "../legacy/style.css?inline";
import siteHeader from "../legacy/site-header.css?inline";
import siteFooter from "../legacy/site-footer.css?inline";
import siteCta from "../legacy/site-cta.css?inline";
import orgLogos from "../legacy/org-logos.css?inline";

export default [bootstrap, fontAwesome, style, siteHeader, siteFooter, siteCta, orgLogos].join(
  "\n",
);

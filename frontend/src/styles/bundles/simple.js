/* Blog, Contact and 404: shared header/footer plus the about page's base system (tokens, resets,
   hero, breadcrumb, buttons), the enquiry form (contact page) and a few page rules in simple-page.css. */
import siteHeader from "../legacy/site-header.css?inline";
import siteFooter from "../legacy/site-footer.css?inline";
import about from "../legacy/about.css?inline";
import enquiryForm from "../legacy/enquiry-form.css?inline";
import simplePage from "../pages/simple-page.css?inline";

export default [siteHeader, siteFooter, about, enquiryForm, simplePage].join("\n");

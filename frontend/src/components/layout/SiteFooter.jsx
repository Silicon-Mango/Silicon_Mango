import { Link } from "react-router";

export default function SiteFooter() {
  return (
    <footer className="svc-footer svc-footer--night">
      <div className="svc-container">
        <div className="svc-footer-grid">
          {/* Brand & Mission */}
          <div>
            <div className="svc-footer-brand">
              <img
                src="/images/logo 1.png"
                alt="Silicon Mango Logo"
                width="44"
                height="44"
                loading="lazy"
              />{" "}
              <span className="svc-footer-brand-text">
                {" "}
                <span>Silicon Mango</span>{" "}
                <span className="svc-footer-tag">
                  10x Better{" "}
                  <span className="tagline-pipe" aria-hidden="true">
                    |
                  </span>{" "}
                  10x Cheaper
                </span>{" "}
              </span>
            </div>
            <p>
              End-to-end websites, custom software, workflow automation, local AI, and open-source
              infrastructure for non-profits, CSR teams, and purpose-driven businesses.
            </p>
            <p className="svc-footer-loc">
              <svg className="i" aria-hidden="true">
                <use href="#i-map-pin" />
              </svg>{" "}
              <span>
                C2R, Rahul Nagar, Kothrud, Pune, Maharashtra 411038
                <br />
                <a
                  className="svc-footer-map"
                  href="https://maps.app.goo.gl/e7yw1wjRFfL2sFPD9"
                  target="_blank"
                  rel="noopener"
                >
                  View on Google Maps
                </a>
              </span>
            </p>
          </div>
          {/* Services */}
          <div>
            <h2 className="svc-footer-heading">Services</h2>
            <ul className="svc-footer-links">
              <li>
                <a href="/services/website-development.html">Website Development</a>
              </li>
              <li>
                <a href="/services/software-development.html">Software Development</a>
              </li>
              <li>
                <a href="/services/workflow-automation.html">Workflow Automation</a>
              </li>
              <li>
                <a href="/services/ai-solutions.html">AI Solutions</a>
              </li>
              <li>
                <a href="/services/hardware-solutions.html">Hardware Solutions</a>
              </li>
              <li>
                <a href="/services/open-source-deployment.html">Open Source Deployment</a>
              </li>
            </ul>
          </div>
          {/* Company & Initiatives */}
          <div>
            <h2 className="svc-footer-heading">Company &amp; Initiatives</h2>
            <ul className="svc-footer-links">
              <li>
                <Link to="/about">About Silicon Mango</Link>
              </li>
              <li>
                <a href="https://academy.siliconmango.in" target="_blank" rel="noopener">
                  Silicon Mango Academy
                </a>
              </li>
              <li>
                <Link to="/services#why-choose-us">Our Approach (Zero Lock-In)</Link>
              </li>
              <li>
                <Link to="/services#discovery-call">Book a Discovery Call</Link>
              </li>
              <li>
                <Link to="/contact">Contact Us</Link>
              </li>
            </ul>
          </div>
          {/* Direct Contact */}
          <div>
            <h2 className="svc-footer-heading">Direct Contact</h2>
            <div className="svc-footer-contact">
              <svg className="i" aria-hidden="true">
                <use href="#i-mail" />
              </svg>{" "}
              <a href="mailto:mayur@siliconmango.com">mayur@siliconmango.com</a>
            </div>
            <div className="svc-footer-contact">
              <svg className="i" aria-hidden="true">
                <use href="#i-globe" />
              </svg>{" "}
              <a href="https://www.siliconmango.com" target="_blank" rel="noopener">
                www.siliconmango.com
              </a>
            </div>
            <div className="svc-footer-contact">
              <svg className="i" aria-hidden="true">
                <use href="#i-phone" />
              </svg>{" "}
              <a href="tel:+919503633029">+91 9503633029</a>
            </div>
            <div className="svc-socials">
              <a
                href="https://www.linkedin.com/company/silicon-mango"
                target="_blank"
                rel="noopener"
                className="svc-social"
                aria-label="Silicon Mango on LinkedIn"
              >
                {" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-linkedin" />
                </svg>{" "}
              </a>{" "}
              <a
                href="https://github.com/Silicon-Mango"
                target="_blank"
                rel="noopener"
                className="svc-social"
                aria-label="Silicon Mango on GitHub"
              >
                {" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-github" />
                </svg>{" "}
              </a>{" "}
              <a
                href="https://www.youtube.com/@siliconmango"
                target="_blank"
                rel="noopener"
                className="svc-social"
                aria-label="Silicon Mango on YouTube"
              >
                {" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-youtube" />
                </svg>{" "}
              </a>
            </div>
          </div>
        </div>
        <div className="svc-footer-bottom">© 2026 Silicon Mango. All Rights Reserved.</div>
      </div>
    </footer>
  );
}

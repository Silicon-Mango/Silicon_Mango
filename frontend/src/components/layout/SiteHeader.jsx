/*
 * Site header (shared by every page). Behaviour:
 *   - glass once scrolled, hides on scroll down / returns on scroll up, light-on-dark over dark
 *     sections (useHeaderScroll)
 *   - "Services" mega menu: hover opens with a mouse, first tap opens on touch, Arrow Down opens
 *     from the keyboard, Escape / outside click closes
 *   - mobile menu toggle
 *
 * Props
 *   darkTop      home page: treat the top of the page as dark (legacy data-dark-top)
 *   enquireHref  target of the "Enquire Now" buttons; "#enquire-form" on the services page, where
 *                the page scrolls to its enquiry form (legacy data-scroll-enquire)
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useHeaderScroll } from "@/hooks/useHeaderScroll";

const CAN_HOVER =
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

function EnquireLink({ className, href }) {
  if (href.startsWith("#")) {
    return (
      <a href={href} className={className} data-scroll-enquire="">
        Enquire Now
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      Enquire Now
    </Link>
  );
}

export default function SiteHeader({ darkTop = false, enquireHref = "/contact.html" }) {
  const { pathname } = useLocation();
  const headerRef = useRef(null);
  const menuItemRef = useRef(null);
  const triggerRef = useRef(null);
  const menuBtnRef = useRef(null);
  const closeTimer = useRef(0);
  const focusFirstLink = useRef(false);

  const [megaOpen, setMegaOpenState] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrolled, hidden, dark } = useHeaderScroll(headerRef);

  const isCurrent = (to) => pathname === to || (to === "/" && pathname === "/index.html");
  const navLink = (to) => ({ to, "aria-current": isCurrent(to) ? "page" : undefined });

  const setMega = useCallback((open) => {
    window.clearTimeout(closeTimer.current);
    setMegaOpenState(open);
  }, []);

  // "Services" links to the services page. With a mouse, hover opens the menu and a click goes
  // to the page; on touch, the first tap opens the menu and a second tap goes to the page.
  const onTriggerClick = (e) => {
    if (!CAN_HOVER && !megaOpen) {
      e.preventDefault();
      setMega(true);
    }
  };
  // Keyboard: Enter follows the link, Arrow Down opens the menu.
  const onTriggerKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusFirstLink.current = true;
      setMega(true);
    }
  };
  const megaHoverProps = CAN_HOVER
    ? {
        onMouseEnter: () => setMega(true),
        onMouseLeave: () => {
          window.clearTimeout(closeTimer.current);
          closeTimer.current = window.setTimeout(() => setMega(false), 160);
        },
      }
    : {};
  const onMegaBlur = (e) => {
    if (!menuItemRef.current.contains(e.relatedTarget)) setMega(false);
  };
  const onMegaLinkClick = (e) => {
    if (e.target.closest("a")) setMega(false);
  };

  useEffect(() => {
    if (megaOpen && focusFirstLink.current) {
      focusFirstLink.current = false;
      menuItemRef.current.querySelector(".svc-mega a")?.focus();
    }
  }, [megaOpen]);

  // Outside click and Escape close whichever menu is open.
  useEffect(() => {
    const onDocClick = (e) => {
      if (menuItemRef.current && !menuItemRef.current.contains(e.target)) setMega(false);
    };
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (menuItemRef.current?.classList.contains("is-open")) {
        setMega(false);
        triggerRef.current?.focus();
      }
      if (menuBtnRef.current?.getAttribute("aria-expanded") === "true") {
        setMobileOpen(false);
        menuBtnRef.current.focus();
      }
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(closeTimer.current);
    };
  }, [setMega]);

  const headerClass = [
    "svc-header",
    scrolled && "is-scrolled",
    hidden && "is-hidden",
    dark && "is-dark",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <header
      ref={headerRef}
      className={headerClass}
      id="svcHeader"
      data-dark-top={darkTop ? "" : undefined}
    >
      <div className="svc-container">
        <nav className="svc-nav" aria-label="Primary Navigation">
          <Link className="svc-brand" to="/">
            {" "}
            <img src="/images/logo 1.png" alt="" width="40" height="40" />{" "}
            <span className="svc-brand-text">
              {" "}
              <span className="svc-brand-name">Silicon Mango</span>{" "}
              <span className="svc-brand-tag">
                10x Better{" "}
                <span className="tagline-pipe" aria-hidden="true">
                  |
                </span>{" "}
                10x Cheaper
              </span>{" "}
            </span>{" "}
          </Link>{" "}
          <ul className="svc-nav-links">
            <li>
              <Link {...navLink("/")}>Home</Link>
            </li>
            <li
              ref={menuItemRef}
              className={megaOpen ? "svc-nav-item--menu is-open" : "svc-nav-item--menu"}
              {...megaHoverProps}
              onBlur={onMegaBlur}
            >
              <Link
                ref={triggerRef}
                to="/services.html"
                className="svc-nav-trigger"
                aria-haspopup="true"
                aria-expanded={megaOpen ? "true" : "false"}
                aria-controls="svcServicesMenu"
                aria-current={isCurrent("/services.html") ? "page" : undefined}
                onClick={onTriggerClick}
                onKeyDown={onTriggerKeyDown}
              >
                {" "}
                Services{" "}
                <svg className="i" aria-hidden="true">
                  <use href="#i-chevron-down" />
                </svg>{" "}
              </Link>{" "}
              <div className="svc-mega" id="svcServicesMenu" onClick={onMegaLinkClick}>
                <ul className="svc-mega-grid">
                  <li>
                    <a href="/services/website-development.html">
                      {" "}
                      <span className="svc-mega-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <use href="#ic-website" />
                        </svg>
                      </span>{" "}
                      <span>
                        <strong>Website Development</strong>
                        <span>Donor-ready sites with 80G pages and online giving</span>
                      </span>{" "}
                    </a>
                  </li>
                  <li>
                    <a href="/services/software-development.html">
                      {" "}
                      <span className="svc-mega-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <use href="#ic-software" />
                        </svg>
                      </span>{" "}
                      <span>
                        <strong>Software Development</strong>
                        <span>Custom portals and MIS built around your programs</span>
                      </span>{" "}
                    </a>
                  </li>
                  <li>
                    <a href="/services/workflow-automation.html">
                      {" "}
                      <span className="svc-mega-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <use href="#ic-automation" />
                        </svg>
                      </span>{" "}
                      <span>
                        <strong>Workflow Automation</strong>
                        <span>Receipts, reports and admin that run themselves</span>
                      </span>{" "}
                    </a>
                  </li>
                  <li>
                    <a href="/services/ai-solutions.html">
                      {" "}
                      <span className="svc-mega-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <use href="#ic-ai" />
                        </svg>
                      </span>{" "}
                      <span>
                        <strong>AI Solutions</strong>
                        <span>Private AI that works on your own data</span>
                      </span>{" "}
                    </a>
                  </li>
                  <li>
                    <a href="/services/hardware-solutions.html">
                      {" "}
                      <span className="svc-mega-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <use href="#ic-hardware" />
                        </svg>
                      </span>{" "}
                      <span>
                        <strong>Hardware Solutions</strong>
                        <span>On-premise servers and office infrastructure</span>
                      </span>{" "}
                    </a>
                  </li>
                  <li>
                    <a href="/services/open-source-deployment.html">
                      {" "}
                      <span className="svc-mega-ico" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <use href="#ic-opensource" />
                        </svg>
                      </span>{" "}
                      <span>
                        <strong>Open Source Deployment</strong>
                        <span>Enterprise tools without licence fees</span>
                      </span>{" "}
                    </a>
                  </li>
                </ul>{" "}
                <Link className="svc-mega-all" to="/services.html#our-services">
                  See all services{" "}
                  <svg className="i" aria-hidden="true">
                    <use href="#i-arrow-right" />
                  </svg>
                </Link>
              </div>
            </li>
            <li>
              <Link {...navLink("/about.html")}>About Us</Link>
            </li>
            <li>
              <Link {...navLink("/blog.html")}>Resources</Link>
            </li>
            <li>
              <Link {...navLink("/contact.html")}>Contact Us</Link>
            </li>
            <li>
              <a href="https://academy.siliconmango.in" target="_blank" rel="noopener">
                {" "}
                Academy{" "}
                <svg className="i svc-ext" aria-hidden="true">
                  <use href="#i-arrow-up-right" />
                </svg>
                <span className="sr-only"> (opens in a new tab)</span>{" "}
              </a>
            </li>
          </ul>{" "}
          <EnquireLink className="svc-btn svc-nav-cta svc-nav-cta-desktop" href={enquireHref} />{" "}
          <EnquireLink className="svc-btn svc-nav-cta svc-nav-cta-mobile" href={enquireHref} />{" "}
          <button
            ref={menuBtnRef}
            type="button"
            className="svc-menu-btn"
            aria-controls="svcMobileMenu"
            aria-expanded={mobileOpen ? "true" : "false"}
            aria-label="Toggle navigation"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {" "}
            <svg className="i i-menu" aria-hidden="true">
              <use href="#i-menu" />
            </svg>{" "}
            <svg className="i i-close" aria-hidden="true">
              <use href="#i-x" />
            </svg>{" "}
          </button>
        </nav>
        <div
          className={mobileOpen ? "svc-mobile-menu is-open" : "svc-mobile-menu"}
          id="svcMobileMenu"
          onClick={(e) => e.target.closest("a") && setMobileOpen(false)}
        >
          <div>
            <ul>
              <li>
                <Link {...navLink("/")}>Home</Link>
              </li>
              <li>
                <Link {...navLink("/services.html")}>Services</Link>
              </li>
              <li>
                <Link {...navLink("/about.html")}>About Us</Link>
              </li>
              <li>
                <Link {...navLink("/blog.html")}>Resources</Link>
              </li>
              <li>
                <Link {...navLink("/contact.html")}>Contact Us</Link>
              </li>
              <li>
                <a href="https://academy.siliconmango.in" target="_blank" rel="noopener">
                  Academy{" "}
                  <svg className="i svc-ext" aria-hidden="true">
                    <use href="#i-arrow-up-right" />
                  </svg>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}

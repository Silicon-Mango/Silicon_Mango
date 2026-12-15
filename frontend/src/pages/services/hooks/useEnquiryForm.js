/*
 * Project enquiry form (#enquire-form). Ports sections 4 and 6 of the legacy services.js:
 *   - ?service=<slug> (or an option value) pre-selects "Service Interested In"; with #enquire-form
 *     the form also scrolls into view 200 ms after load
 *   - [data-scroll-enquire] links ("Enquire Now" in the header and the hero) scroll to the form,
 *     highlight it and focus "Your Name"
 *   - the service cards' "Enquire Now" buttons ([data-enquire-service]) do the same, pre-select their
 *     service and replace the URL with ?service=<slug>#enquire-form
 *   - submit: shared with the contact page (components/forms/useEnquirySubmit.js), which sends the
 *     enquiry to the backend
 *
 * The selected service, aria-invalid flags and the alert are React state. [data-scroll-enquire]
 * clicks are caught with one delegated document listener because the shared SiteHeader renders its
 * "Enquire Now" links without a click handler (legacy also bound them by attribute).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { SERVICE_OPTIONS, SERVICE_SLUGS } from "@/components/forms/enquiryOptions";
import { useEnquirySubmit } from "@/components/forms/useEnquirySubmit";

/** Service named by ?service= (a slug or an option value, any case), or null. */
function serviceFromQuery(search) {
  const query = new URLSearchParams(search).get("service");
  if (!query) return null;
  const normalized = query.trim().toLowerCase();
  return (
    SERVICE_SLUGS[normalized] ||
    SERVICE_OPTIONS.find((option) => option.toLowerCase() === normalized) ||
    null
  );
}

export function useEnquiryForm() {
  const location = useLocation();
  const navigate = useNavigate();
  const formCardRef = useRef(null);
  const timers = useRef(new Set());

  // Read once, on page load (legacy ran this when the page loaded, not on later URL changes).
  const [fromQuery] = useState(() => ({
    service: serviceFromQuery(location.search),
    scroll:
      !!new URLSearchParams(location.search).get("service") && location.hash === "#enquire-form",
  }));
  const submit = useEnquirySubmit({ source: "services", initialService: fromQuery.service });
  const { setService } = submit;

  const later = useCallback((fn, ms) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
      pending.clear();
    };
  }, []);

  useEffect(() => {
    if (!fromQuery.scroll) return;
    later(() => formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
  }, [fromQuery, later]);

  const scrollToEnquiryForm = useCallback(
    (preselectName, slug) => {
      if (preselectName) setService(preselectName);
      if (slug) {
        navigate(
          { search: "?service=" + encodeURIComponent(slug), hash: "#enquire-form" },
          { replace: true, preventScrollReset: true },
        );
      }
      const formCard = formCardRef.current;
      if (!formCard) return;
      if (window.svcLenis) window.svcLenis.scrollTo(formCard, { offset: -110 });
      else {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        formCard.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
      formCard.classList.remove("is-highlighted");
      void formCard.offsetWidth; // restart the highlight animation
      formCard.classList.add("is-highlighted");
      later(() => formCard.classList.remove("is-highlighted"), 1800);
      const nameField = formCard.querySelector("#enqName");
      if (nameField) later(() => nameField.focus({ preventScroll: true }), 500);
    },
    [navigate, later, setService],
  );

  // "Enquire Now" links (header + hero): scroll to the form instead of jumping to #enquire-form.
  useEffect(() => {
    const onClick = (e) => {
      if (!e.target.closest || !e.target.closest("[data-scroll-enquire]")) return;
      if (!formCardRef.current) return;
      e.preventDefault();
      scrollToEnquiryForm(null, null);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [scrollToEnquiryForm]);

  // Service card "Enquire Now" buttons.
  const onCardEnquire = (e) => {
    const btn = e.currentTarget;
    scrollToEnquiryForm(
      btn.getAttribute("data-enquire-service"),
      btn.getAttribute("data-service-slug"),
    );
  };

  return { ...submit, formCardRef, onCardEnquire };
}

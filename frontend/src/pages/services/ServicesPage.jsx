/*
 * Services page. Section markup lives in ./sections; page behaviour is in ./hooks.
 */
import PageStyles from "@/components/common/PageStyles";
import IconSprite from "@/components/layout/IconSprite";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import OrgLogos from "@/components/sections/OrgLogos";
import { useDocumentClass } from "@/hooks/useDocumentClass";
import servicesCss from "@/styles/bundles/services";
import { useDiscoveryDialog } from "./hooks/useDiscoveryDialog";
import { useEnquiryForm } from "./hooks/useEnquiryForm";
import { useHeroCarousel } from "./hooks/useHeroCarousel";
import { useMotionOptIn } from "./hooks/useMotionOptIn";
import { useMottoDraw } from "./hooks/useMottoDraw";
import { useServicesMotion } from "./hooks/useServicesMotion";
import { useTubeArt } from "./hooks/useTubeArt";
import ConversionZone from "./sections/ConversionZone";
import DiscoveryCallDialog from "./sections/DiscoveryCallDialog";
import Motto from "./sections/Motto";
import OurServices from "./sections/OurServices";
import ServicesHero from "./sections/ServicesHero";
import Statement from "./sections/Statement";
import Ticker from "./sections/Ticker";
import WhyChooseUs from "./sections/WhyChooseUs";

export default function ServicesPage() {
  useDocumentClass("svc-page sm-scope");
  const { motionEnabled, markMotionReady } = useMotionOptIn();
  useServicesMotion({ enabled: motionEnabled, onReady: markMotionReady });
  const carousel = useHeroCarousel();
  const enquiry = useEnquiryForm();
  const discovery = useDiscoveryDialog();
  const motto = useMottoDraw();
  const tubeArtRef = useTubeArt();

  return (
    <>
      <PageStyles id="services" css={servicesCss} />
      {/* Icon sprite (Lucide-style, stroke icons) */}
      <IconSprite />
      <a className="svc-skip" href="#main-content">
        Skip to content
      </a>
      <div className="svc-progress" aria-hidden="true" />
      {/* Header: plain text at the top, frosted glass once scrolled; hides while scrolling down */}
      <SiteHeader enquireHref="#enquire-form" />
      <main id="main-content" tabIndex="-1">
        {/* Section 1: Hero (3 slides, all rendered in DOM for crawlers) */}
        <ServicesHero carousel={carousel} onOpenDiscovery={discovery.openDialog} />
        {/* Organizations we have supported: one fixed, centred row (styles in org-logos.css) */}
        <OrgLogos headingId="svc-logos-heading" />
        {/* Statement (words light up on scroll) + key numbers */}
        <Statement />
        {/* Section 2: Our Services */}
        <OurServices tubeArtRef={tubeArtRef} onEnquire={enquiry.onCardEnquire} />
        {/* Full-screen motto */}
        <Motto mottoRef={motto.mottoRef} drawn={motto.drawn} />
        {/* Platforms & tools ticker (speeds up with scroll velocity) */}
        <Ticker />
        {/* Section 3: Why Choose Silicon Mango? (7 pillars) */}
        <WhyChooseUs />
        {/* Section 4: Dual Conversion Zone (form + discovery call) */}
        <ConversionZone enquiry={enquiry} onOpenDiscovery={discovery.openDialog} />
      </main>
      {/* Footer */}
      <SiteFooter />
      {/* Discovery Call slot picker (native dialog: focus trap + Esc built in) */}
      <DiscoveryCallDialog dialog={discovery} />
    </>
  );
}

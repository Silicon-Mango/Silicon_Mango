/*
 * About page. Section markup lives in ./sections; motion is in ./hooks/useAboutReveal.
 */
import PageStyles from "@/components/common/PageStyles";
import IconSprite from "@/components/layout/IconSprite";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import OrgLogos from "@/components/sections/OrgLogos";
import { useDocumentClass } from "@/hooks/useDocumentClass";
import aboutCss from "@/styles/bundles/about";
import { useAboutReveal } from "./hooks/useAboutReveal";
import AboutCta from "./sections/AboutCta";
import AboutHero from "./sections/AboutHero";
import MissionVision from "./sections/MissionVision";
import Philosophy from "./sections/Philosophy";
import Values from "./sections/Values";

export default function AboutPage() {
  useDocumentClass("ab-page");
  useAboutReveal();

  return (
    <>
      <PageStyles id="about" css={aboutCss} />
      <IconSprite />
      <SiteHeader />
      <main id="main">
        <AboutHero />
        <MissionVision />
        <Philosophy />
        <Values />
        <OrgLogos headingId="home-logos-heading" />
        <AboutCta />
      </main>
      <SiteFooter />
    </>
  );
}

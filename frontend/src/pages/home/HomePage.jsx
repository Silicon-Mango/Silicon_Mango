/*
 * Home page. Section markup lives in ./sections; page behaviour is in ./hooks.
 */
import PageStyles from "@/components/common/PageStyles";
import IconSprite from "@/components/layout/IconSprite";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import OrgLogos from "@/components/sections/OrgLogos";
import homeCss from "@/styles/bundles/home";
import { useHomeSmoothScroll } from "./hooks/useHomeSmoothScroll";
import PuzzleGate from "./puzzle/PuzzleGate";
import HardwareInfrastructure from "./sections/HardwareInfrastructure";
import HomeCta from "./sections/HomeCta";
import HomeHero from "./sections/HomeHero";
import PartnershipCycle from "./sections/PartnershipCycle";
import TechnologyPillars from "./sections/TechnologyPillars";
import WhySiliconMango from "./sections/WhySiliconMango";

export default function HomePage() {
  useHomeSmoothScroll();

  return (
    <>
      <PageStyles id="home" css={homeCss} />
      {/* Interactive NGO Ecosystem Puzzle Gateway Overlay */}
      <PuzzleGate />
      <IconSprite />
      <SiteHeader darkTop />
      <HomeHero />
      <OrgLogos headingId="home-logos-heading" />
      <WhySiliconMango />
      <TechnologyPillars />
      <HardwareInfrastructure />
      <PartnershipCycle />
      <HomeCta />
      <SiteFooter />
    </>
  );
}

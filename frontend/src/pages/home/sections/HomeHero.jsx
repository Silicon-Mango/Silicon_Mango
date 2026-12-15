/* Background video autoplay ref. */
import { Link } from "react-router";
import { cssText } from "@/lib/cssText";
import { mutedAutoplay } from "@/lib/mutedAutoplay";

export default function HomeHero() {
  return (
    <header className="home-hero-wrapper">
      <div className="nav-bg-img home-hero-bg">
        {/* Ambient Cinematic Video Background: The Boy Who Harnessed the Wind (2019) */}
        <video
          ref={mutedAutoplay}
          className="hero-bg-video"
          autoPlay
          loop
          muted
          playsInline
          poster="/images/hero-windmill-bg.jpg"
        >
          <source src="/images/hero-windmill-loop.mp4" type="video/mp4" />
        </video>
        <div className="hero-video-overlay" />
        {/* Hero Content */}
        <div className="head-content hero-home-content">
          <div className="row align-items-center">
            <div className="col-lg-8 col-xl-7 hero-left-col">
              <h1 className="head-white">
                Empowering Social Impact Through <span className="text-nowrap">Purpose-Built</span>{" "}
                Technology
              </h1>
              <div className="py-2">
                <p className="head-para">
                  Creating solutions to build efficient, future-ready Non-Profits. We combine deep
                  social sector understanding with cutting-edge data, open-source platforms, and
                  applied AI.
                </p>
                <ul className="hero-philosophy">
                  <li>
                    <q>More from Less.</q> <span>Gandhian Engineering</span>
                  </li>
                  <li>
                    <q>10x Better. 10x Cheaper.</q> <span>Dr. R.A. Mashelkar</span>
                  </li>
                </ul>
              </div>
              {/* High-converting CTA buttons */}
              <div
                className="hero-cta-actions my-4"
                ref={cssText(
                  "display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center; gap: 12px;",
                )}
              >
                <Link
                  to="/contact.html"
                  className="btn-hero-primary"
                  style={{ whiteSpace: "nowrap" }}
                >
                  {" "}
                  Book a Discovery Call{" "}
                  <svg className="i i-arrow" aria-hidden="true">
                    <use href="#i-arrow-right" />
                  </svg>{" "}
                </Link>{" "}
                <Link
                  to="/services.html"
                  className="btn-hero-outline"
                  style={{ whiteSpace: "nowrap" }}
                >
                  {" "}
                  Explore Our Solutions{" "}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

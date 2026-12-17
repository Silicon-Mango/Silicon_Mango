/* Rows reveal one by one (useStaggeredRowReveal); the sunrise lifts into place once (useInViewOnce). */
import { useRef } from "react";
import { useInViewOnce } from "../hooks/useInViewOnce";
import { useStaggeredRowReveal } from "../hooks/useStaggeredRowReveal";

export default function WhySiliconMango() {
  const sectionRef = useRef(null);
  useStaggeredRowReveal(sectionRef);
  useInViewOnce(sectionRef, {
    targetSelector: ".ps-sun",
    armedClass: "ps-sun-armed",
    inClass: "ps-sun-in",
    threshold: 0.2,
  });

  return (
    <section
      ref={sectionRef}
      className="ps-section"
      id="why-silicon-mango"
      aria-labelledby="ps-heading"
    >
      {/* Sunrise over the village: a half circle rising from the bottom edge */}
      <div className="ps-sun" aria-hidden="true">
        <div className="ps-sun-disc">
          <img
            className="ps-sun-img"
            src="/images/village-sunrise.webp"
            srcSet="/images/village-sunrise-820.webp 820w, /images/village-sunrise.webp 1628w"
            sizes="(min-width: 768px) min(1240px, 92vw), 112vw"
            width="1628"
            height="794"
            alt=""
            loading="lazy"
            decoding="async"
          />
          <span className="ps-sun-rim" />
        </div>
      </div>
      <div className="ps-container">
        <div className="ps-head">
          <h2 className="ps-heading" id="ps-heading">
            Connecting Village Work with Modern Technology
          </h2>
          <p className="ps-lead">
            We understand the real challenges NGOs face in the field and build practical, low-cost
            technology solutions that actually work.
          </p>
        </div>
        <div className="ps-cols" aria-hidden="true">
          <span /> <span>The challenge</span> <span /> <span>How Silicon Mango solves it</span>
        </div>
        <ol className="ps-list">
          <li className="ps-row">
            <span className="ps-num" aria-hidden="true">
              01
            </span>{" "}
            <div className="ps-cell ps-problem">
              <span className="ps-tag">The challenge</span>{" "}
              <h3 className="ps-title">Software Costs Too Much Money</h3>
              <p className="ps-copy">
                Big computer software companies charge huge fees every year. This drains away money
                that NGOs need to help poor families and village children.
              </p>
            </div>{" "}
            <span className="ps-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </span>{" "}
            <div className="ps-cell ps-solution">
              <span className="ps-tag">How we solve it</span>{" "}
              <h3 className="ps-title">Smart Tools at Very Low Cost</h3>
              <p className="ps-copy">
                We use high-quality, free and open-source tools. NGOs get 10 times better software
                at a very low cost, saving your money for real social work.
              </p>
            </div>
          </li>
          <li className="ps-row">
            <span className="ps-num" aria-hidden="true">
              02
            </span>{" "}
            <div className="ps-cell ps-problem">
              <span className="ps-tag">The challenge</span>{" "}
              <h3 className="ps-title">City Tech Companies Don't Understand Villages</h3>
              <p className="ps-copy">
                City developers don't know village reality. They don't understand that mobile
                network is weak in villages, or how field workers and women's Bachat Gat (SHG) work.
              </p>
            </div>{" "}
            <span className="ps-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </span>{" "}
            <div className="ps-cell ps-solution">
              <span className="ps-tag">How we solve it</span>{" "}
              <h3 className="ps-title">We Know Villages &amp; Build Offline Apps</h3>
              <p className="ps-copy">
                80% of our team has directly worked in villages with NGOs. We make mobile apps that
                work smoothly even when there is no internet network.
              </p>
            </div>
          </li>
          <li className="ps-row">
            <span className="ps-num" aria-hidden="true">
              03
            </span>{" "}
            <div className="ps-cell ps-problem">
              <span className="ps-tag">The challenge</span>{" "}
              <h3 className="ps-title">Outside Developers Leave You Alone</h3>
              <p className="ps-copy">
                Freelancers build a quick tool, take money, and disappear. When something stops
                working, nobody is there to help or fix the computer software.
              </p>
            </div>{" "}
            <span className="ps-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </span>{" "}
            <div className="ps-cell ps-solution">
              <span className="ps-tag">How we solve it</span>{" "}
              <h3 className="ps-title">We Stay With You as True Partners</h3>
              <p className="ps-copy">
                We never leave you alone. We train your staff with patience, stay with your
                organization, and keep your software running smoothly year after year.
              </p>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}

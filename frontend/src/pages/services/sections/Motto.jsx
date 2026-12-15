/* Motto band: .is-drawn (useMottoDraw) draws the hand-drawn marks once the band is in view. */

export default function Motto({ mottoRef, drawn }) {
  return (
    <section
      ref={mottoRef}
      className={drawn ? "svc-motto is-drawn" : "svc-motto"}
      aria-label="Build. Grow. Serve."
    >
      <p className="svc-motto-text" data-motto="">
        <span className="svc-motto-word">
          Build.
          <svg
            className="svc-scribble svc-scribble--under"
            viewBox="0 0 300 40"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path pathLength="1" d="M2 22 C 70 17, 170 15, 298 18" />
            <path pathLength="1" d="M10 31 C 90 25, 200 23, 296 27" />
          </svg>
        </span>{" "}
        <span className="svc-motto-word">
          Grow.
          <svg
            className="svc-scribble svc-scribble--circle"
            viewBox="0 0 400 220"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              pathLength="1"
              d="M70 186 C 18 150, 6 70, 120 34 C 230 0, 380 22, 392 96 C 402 168, 270 196, 168 192 C 70 188, 20 150, 30 100 C 40 52, 120 18, 240 16 C 320 14, 370 40, 384 70 M150 196 C 200 210, 250 216, 300 230"
            />
          </svg>
        </span>{" "}
        <span className="svc-motto-word">
          Serve.
          <svg
            className="svc-scribble svc-scribble--wave"
            viewBox="0 0 400 40"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              pathLength="1"
              d="M0 34 C 20 30, 40 8, 62 10 C 84 12, 86 28, 108 26 L 230 22 C 252 21, 258 34, 280 33 L 400 30"
            />
          </svg>
        </span>
      </p>
    </section>
  );
}

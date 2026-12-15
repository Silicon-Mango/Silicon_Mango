export default function Statement() {
  return (
    <section className="svc-statement" aria-label="Why one partner">
      <div className="svc-container">
        <p className="svc-statement-text" data-scroll-words="">
          Websites, software, automation, AI, hardware and open source—one accountable team, built
          on open standards and owned 100% by you.
        </p>
        <ul className="svc-stats" data-reveal-group="">
          <li>
            <strong data-count-to="6" data-count-inview="">
              6
            </strong>{" "}
            <span>Specialized capabilities under one roof</span>
          </li>
          <li>
            <strong data-count-to="80" data-count-suffix="%" data-count-inview="">
              80%
            </strong>{" "}
            <span>Of our team comes from the social sector</span>
          </li>
          <li>
            <strong data-count-to="30" data-count-suffix=" min" data-count-inview="">
              30 min
            </strong>{" "}
            <span>Free discovery call with our tech leadership</span>
          </li>
          <li>
            <strong>Zero</strong> <span>Vendor lock-in—your code, data and servers stay yours</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

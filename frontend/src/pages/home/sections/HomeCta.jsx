import { Link } from "react-router";

export default function HomeCta() {
  return (
    <section className="ct-section" aria-labelledby="ct-heading">
      <div className="ct-container">
        <div className="ct-main">
          <h2 className="ct-heading" id="ct-heading">
            Ready to Build a 10x More Efficient Non-Profit?
          </h2>
          <div className="ct-aside">
            <p className="ct-lead">
              A free 45-minute discovery call. We audit your workflows, find the manual bottlenecks,
              and show where you can stop paying recurring licence costs.
            </p>{" "}
            <Link to="/contact" className="ct-btn">
              {" "}
              Book a Discovery Call{" "}
              <span className="ct-btn-icon" aria-hidden="true">
                {" "}
                <span className="ct-btn-arrow">
                  {" "}
                  <svg viewBox="0 0 16 12" focusable="false">
                    <path d="M1 6h13M9.5 1.5 14 6l-4.5 4.5" />
                  </svg>{" "}
                  <svg viewBox="0 0 16 12" focusable="false">
                    <path d="M1 6h13M9.5 1.5 14 6l-4.5 4.5" />
                  </svg>{" "}
                </span>{" "}
              </span>{" "}
            </Link>
          </div>
        </div>
        <ul className="ct-contacts">
          <li>
            <span className="ct-label">Email</span>{" "}
            <a className="ct-link" href="mailto:mayur@siliconmango.com">
              mayur@siliconmango.com
            </a>
          </li>
          <li>
            <span className="ct-label">Phone / WhatsApp</span>{" "}
            <a className="ct-link" href="tel:+919503633029">
              +91 95036 33029
            </a>
          </li>
          <li>
            <span className="ct-label">Location</span>{" "}
            <a
              className="ct-link"
              href="https://maps.app.goo.gl/e7yw1wjRFfL2sFPD9"
              target="_blank"
              rel="noopener"
            >
              C2R, Rahul Nagar, Kothrud, Pune, Maharashtra 411038
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}

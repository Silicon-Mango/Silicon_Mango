/*
 * 404 for unknown in-app URLs. The legacy site relied on the host's default 404 page; this is the
 * only page without legacy content, so it is kept to the bare minimum.
 */
import { Link } from "react-router";
import SimplePage from "@/components/common/SimplePage";

export default function NotFoundPage() {
  return (
    <SimplePage title="404">
      <section className="sp-section">
        <div className="ab-container">
          <h2 className="sp-heading">Page not found</h2>
          <p className="sp-actions">
            <Link to="/" className="ab-btn ab-btn--amber">
              Home
            </Link>
          </p>
        </div>
      </section>
    </SimplePage>
  );
}

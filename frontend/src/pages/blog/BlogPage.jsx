/*
 * Blog (legacy blog.html), moved onto the shared header and footer. Content kept as it was:
 * title "Blog", breadcrumb "Home > Blog" and the (still empty) "Blog" section.
 */
import SimplePage from "@/components/common/SimplePage";

export default function BlogPage() {
  return (
    <SimplePage title="Blog" crumb="Blog">
      <section className="sp-section" aria-labelledby="sp-blog-heading">
        <div className="ab-container">
          <h2 className="sp-heading" id="sp-blog-heading">
            Blog
          </h2>
        </div>
      </section>
    </SimplePage>
  );
}

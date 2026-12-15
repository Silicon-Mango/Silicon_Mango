/* Enquiries list: status filter with counts, search, CSV export, table, and the detail panel. */
import { useState } from "react";
import { adminApi } from "./adminApi";
import EnquiryDrawer from "./EnquiryDrawer";
import { ENQUIRY_STATUSES, formatDateTime, timeAgo } from "./format";
import { Icon, Pagination, SearchBox, StatusFilter, StatusPill } from "./ui";
import { useAdminList, useDebounced } from "./useAdminList";

const PAGE_SIZE = 25;

export default function EnquiriesView({ onSessionEnded }) {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  // A new search starts again from page 1.
  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) {
    setLastQ(q);
    setPage(1);
  }

  const list = useAdminList(
    adminApi.enquiries,
    { status, q, page, pageSize: PAGE_SIZE },
    onSessionEnded,
  );
  const counts = list.data?.counts;
  const items = list.data?.items || [];

  const onStatus = (value) => {
    setStatus(value);
    setPage(1);
  };

  const filterOptions = [
    { value: "all", label: "All", count: counts?.all },
    ...ENQUIRY_STATUSES.map((s) => ({ ...s, count: counts?.[s.value] })),
  ];

  return (
    <section aria-labelledby="adm-enq-title">
      <header className="adm-hero">
        <div className="adm-view-head">
          <div>
            <h1 className="adm-title" id="adm-enq-title">
              Enquiries
            </h1>
            <p className="adm-subtitle">
              Sent from the “Tell Us About Your Requirement” form on the services and contact pages.
            </p>
          </div>
          <div className="adm-actions">
            <button
              type="button"
              className="adm-btn adm-btn--ghost-dark"
              onClick={list.reload}
              disabled={list.loading}
            >
              <Icon name="refresh" />
              Refresh
            </button>
            <a
              className="adm-btn adm-btn--ghost-dark"
              href={adminApi.exportUrl({ status, q })}
              download
            >
              <Icon name="download" />
              Export CSV
            </a>
          </div>
        </div>

        <div className="adm-toolbar">
          <StatusFilter
            label="Filter by status"
            options={filterOptions}
            value={status}
            onChange={onStatus}
          />
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search name, email, phone, organization…"
          />
        </div>
      </header>

      {list.error && (
        <p className="adm-note adm-note--error" role="alert">
          {list.error}
        </p>
      )}

      <div className={list.loading ? "adm-card is-loading" : "adm-card"} aria-busy={list.loading}>
        {items.length > 0 ? (
          <table className="adm-table">
            <thead>
              <tr>
                <th scope="col">Received</th>
                <th scope="col">Name &amp; organization</th>
                <th scope="col">Contact</th>
                <th scope="col">Service</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr
                  key={e.id}
                  className={e.status === "new" ? "is-new" : undefined}
                  onClick={() => setSelected(e)}
                >
                  <td data-label="Received">
                    <span className="adm-strong">{timeAgo(e.createdAt)}</span>
                    <span className="adm-muted">{formatDateTime(e.createdAt)}</span>
                  </td>
                  <td data-label="Name">
                    <button
                      type="button"
                      className="adm-row-link"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelected(e);
                      }}
                    >
                      {e.name}
                    </button>
                    <span className="adm-muted">{e.organization}</span>
                  </td>
                  <td data-label="Contact">
                    <span className="adm-ellipsis">{e.email}</span>
                    <span className="adm-muted">{e.phone}</span>
                  </td>
                  <td data-label="Service">
                    <span>{e.service}</span>
                    <span className="adm-muted">{e.organizationType}</span>
                  </td>
                  <td data-label="Status">
                    <StatusPill status={e.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          !list.loading && (
            <div className="adm-empty">
              <Icon name="inbox" className="adm-empty-icon" />
              <p className="adm-strong">
                {q || status !== "all" ? "No enquiries match these filters." : "No enquiries yet."}
              </p>
              <p className="adm-muted">
                {q || status !== "all"
                  ? "Try another search or status."
                  : "New enquiries from the website will appear here."}
              </p>
            </div>
          )
        )}
        {list.loading && !list.data && (
          <div className="adm-empty">
            <span className="adm-spinner" aria-hidden="true" />
            <span className="adm-sr">Loading</span>
          </div>
        )}
      </div>

      {list.data && (
        <Pagination
          page={list.data.page}
          pageSize={list.data.pageSize}
          total={list.data.total}
          onPage={setPage}
        />
      )}

      {selected && (
        <EnquiryDrawer
          key={selected.id}
          enquiry={selected}
          onClose={() => setSelected(null)}
          onChanged={(updated) => {
            setSelected(updated);
            list.reload();
          }}
          onDeleted={() => {
            setSelected(null);
            list.reload();
          }}
          onSessionEnded={onSessionEnded}
        />
      )}
    </section>
  );
}

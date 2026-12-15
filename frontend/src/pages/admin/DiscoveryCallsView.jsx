/* Discovery call bookings (read-only): status filter, search, table with the Meet links. */
import { useState } from "react";
import { adminApi } from "./adminApi";
import { formatDate, formatDateTime, formatTime } from "./format";
import { Icon, Pagination, SearchBox, StatusFilter, StatusPill } from "./ui";
import { useAdminList, useDebounced } from "./useAdminList";

const PAGE_SIZE = 25;

const FILTERS = [
  { value: "all", label: "All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

export default function DiscoveryCallsView({ onSessionEnded }) {
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const [page, setPage] = useState(1);

  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) {
    setLastQ(q);
    setPage(1);
  }

  const list = useAdminList(
    adminApi.discoveryCalls,
    { status, q, page, pageSize: PAGE_SIZE },
    onSessionEnded,
  );
  const items = list.data?.items || [];
  // When the view opened: enough to mark calls as upcoming.
  const [now] = useState(() => Date.now());

  return (
    <section aria-labelledby="adm-calls-title">
      <header className="adm-hero">
        <div className="adm-view-head">
          <div>
            <h1 className="adm-title" id="adm-calls-title">
              Discovery calls
            </h1>
            <p className="adm-subtitle">
              Booked from “Book a Discovery Call”. Times are in IST; invites go out from Google
              Calendar.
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
          </div>
        </div>

        <div className="adm-toolbar">
          <StatusFilter
            label="Filter by status"
            options={FILTERS}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search name, email, mobile, organisation…"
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
          <table className="adm-table adm-table--static">
            <thead>
              <tr>
                <th scope="col">Slot (IST)</th>
                <th scope="col">Name &amp; organisation</th>
                <th scope="col">Contact</th>
                <th scope="col">Status</th>
                <th scope="col">Meeting</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => {
                const upcoming = c.status === "confirmed" && new Date(c.start).getTime() > now;
                return (
                  <tr key={c.id} className={upcoming ? "is-new" : undefined}>
                    <td data-label="Slot">
                      <span className="adm-strong">{formatDate(c.start)}</span>
                      <span className="adm-muted">
                        {formatTime(c.start)} – {formatTime(c.end)}
                        {upcoming && <span className="adm-tag">Upcoming</span>}
                      </span>
                    </td>
                    <td data-label="Name">
                      <span className="adm-strong">{c.name}</span>
                      <span className="adm-muted">{c.organisation}</span>
                    </td>
                    <td data-label="Contact">
                      <a className="adm-ellipsis" href={`mailto:${c.email}`}>
                        {c.email}
                      </a>
                      <span className="adm-muted">{c.mobile}</span>
                    </td>
                    <td data-label="Status">
                      <StatusPill status={c.status} />
                      {c.failureReason && (
                        <span className="adm-muted adm-ellipsis" title={c.failureReason}>
                          {c.failureReason}
                        </span>
                      )}
                    </td>
                    <td data-label="Meeting">
                      {c.meetLink ? (
                        <a
                          className="adm-btn adm-btn--secondary adm-btn--sm"
                          href={c.meetLink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Icon name="video" />
                          Join
                        </a>
                      ) : (
                        <span className="adm-muted">—</span>
                      )}
                      <span className="adm-muted">Booked {formatDateTime(c.createdAt)}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          !list.loading && (
            <div className="adm-empty">
              <Icon name="calendar" className="adm-empty-icon" />
              <p className="adm-strong">
                {q || status !== "all" ? "No bookings match these filters." : "No bookings yet."}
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
    </section>
  );
}

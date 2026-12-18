import { useEffect, useState } from "react";
import type { ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, RefreshCw, ArrowUpRight } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import CreateParcelDialog from "../components/CreateParcelDialog";
import ParcelDetailDrawer from "../components/ParcelDetailDrawer";
import { getParcelById, getParcels } from "../services/api";
import type { Parcel, ParcelPage, ParcelStatus } from "../types";
import { getLocalizedError } from "../utils/errors";
import { formatDate } from "../utils/format";

const PAGE_SIZE_OPTIONS = [5, 10, 20, 50, 100] as const;
const STATUS_OPTIONS: ParcelStatus[] = [
  "PENDING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

type SuccessNotice =
  | { type: "created" }
  | { type: "statusUpdated"; status: ParcelStatus };

function ParcelManagementPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { parcelId } = useParams();
  const [result, setResult] = useState<ParcelPage | null>(null);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10 });
  const [statusFilter, setStatusFilter] = useState<ParcelStatus | "">("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedParcel, setSelectedParcel] = useState<Parcel | null>(null);
  const [loadedDetail, setLoadedDetail] = useState<{
    id: string;
    refreshKey: number;
  } | null>(null);
  const [detailErrorState, setDetailErrorState] = useState<{
    id: string;
    error: unknown;
  } | null>(null);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [success, setSuccess] = useState<SuccessNotice | null>(null);
  const detailError =
    parcelId && detailErrorState?.id === parcelId
      ? detailErrorState.error
      : null;
  const detailLoading = Boolean(
    parcelId &&
      detailError === null &&
      (loadedDetail === null ||
        loadedDetail.id !== parcelId ||
        loadedDetail.refreshKey !== detailRefreshKey),
  );
  const selectedRouteParcel =
    parcelId && selectedParcel?.id === parcelId ? selectedParcel : null;

  function refreshParcels() {
    setLoading(true);
    setError(null);
    setRefreshKey((value) => value + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    let correctingPage = false;
    void getParcels(
      pagination.page,
      pagination.pageSize,
      statusFilter || undefined,
      controller.signal,
    )
      .then((pageResult) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(pageResult.total_pages, 1);
        if (pagination.page > lastPage) {
          correctingPage = true;
          setPagination((current) =>
            current.page === pagination.page
              ? { ...current, page: lastPage }
              : current,
          );
          return;
        }
        setResult(pageResult);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) setError(caught);
      })
      .finally(() => {
        if (!controller.signal.aborted && !correctingPage) setLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [pagination.page, pagination.pageSize, refreshKey, statusFilter]);

  useEffect(() => {
    let active = true;
    if (!parcelId) {
      return () => {
        active = false;
      };
    }
    void getParcelById(parcelId)
      .then((parcel) => {
        if (active) {
          setSelectedParcel(parcel);
          setLoadedDetail({ id: parcelId, refreshKey: detailRefreshKey });
        }
      })
      .catch((caught: unknown) => {
        if (active) setDetailErrorState({ id: parcelId, error: caught });
      });
    return () => {
      active = false;
    };
  }, [parcelId, detailRefreshKey]);

  function openDetails(parcel: Parcel) {
    navigate(`/parcels/${parcel.id}`);
  }

  function onStatusFilterChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value;
    setLoading(true);
    setError(null);
    setStatusFilter(STATUS_OPTIONS.find((status) => status === value) ?? "");
    setPagination((current) => ({ ...current, page: 1 }));
  }

  function onPageSizeChange(event: ChangeEvent<HTMLSelectElement>) {
    const pageSize = Number(event.target.value);
    if (!PAGE_SIZE_OPTIONS.some((option) => option === pageSize)) return;
    setLoading(true);
    setPagination({ page: 1, pageSize });
  }

  function handlePageChange(requestedPage: number) {
    if (
      requestedPage === pagination.page ||
      requestedPage < 1 ||
      requestedPage > totalPages ||
      loading
    ) {
      return;
    }
    setLoading(true);
    setPagination((current) => ({ ...current, page: requestedPage }));
  }

  async function handleCreated(): Promise<void> {
    setSuccess({ type: "created" });
    setLoading(true);
    setError(null);
    if (pagination.page === 1) {
      setRefreshKey((value) => value + 1);
    } else {
      setPagination((current) => ({ ...current, page: 1 }));
    }
  }

  function handleParcelUpdated(parcel: Parcel) {
    setSelectedParcel(parcel);
    setLoading(true);
    setError(null);
    setRefreshKey((value) => value + 1);
  }

  const totalPages = result?.total_pages ?? 0;
  const total = result?.total ?? 0;
  const start = total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const end = Math.min(pagination.page * pagination.pageSize, total);
  const firstVisiblePage = Math.max(
    1,
    Math.min(pagination.page - 2, totalPages - 4),
  );
  const visiblePages = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={t("parcels.eyebrow")}
        title={t("parcels.title")}
        description={t("parcels.description")}
        actions={
          <button
            className="button button-primary"
            onClick={() => setShowCreate(true)}
          >
            <Plus size={17} aria-hidden="true" />
            {t("parcels.create")}
          </button>
        }
      />

      {success && (
        <div className="toast-success" role="status">
          <span className="toast-check" aria-hidden="true">
            ✓
          </span>
          <span>
            {success.type === "created"
              ? t("create.success")
              : t("messages.statusUpdated", {
                  status: t(`status.${success.status}`),
                })}
          </span>
          <button
            aria-label={t("common.dismiss")}
            onClick={() => setSuccess(null)}
          >
            ×
          </button>
        </div>
      )}

      <section className="list-toolbar" aria-label={t("parcels.filterStatus")}>
        <label className="filter-field">
          <span>{t("parcels.filterStatus")}</span>
          <select value={statusFilter} onChange={onStatusFilterChange}>
            <option value="">{t("parcels.allStatuses")}</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {t(`status.${status}`)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="button button-secondary refresh-button"
          onClick={refreshParcels}
          disabled={loading}
        >
          <RefreshCw size={16} aria-hidden="true" />
          {t("parcels.refresh")}
        </button>
      </section>

      {error !== null ? (
        <section className="state-panel error-panel" role="alert">
          <h2>{t("parcels.errorTitle")}</h2>
          <p>{getLocalizedError(error, t)}</p>
          <button className="button button-secondary" onClick={refreshParcels}>
            {t("parcels.retry")}
          </button>
        </section>
      ) : (
        <section className="data-panel">
          <div className="table-scroll">
            <table className="parcel-table">
              <thead>
                <tr>
                  <th>{t("parcels.trackingNumber")}</th>
                  <th>{t("parcels.sender")}</th>
                  <th>{t("parcels.receiver")}</th>
                  <th>{t("parcels.destination")}</th>
                  <th>{t("parcels.status")}</th>
                  <th>{t("parcels.createdAt")}</th>
                  <th className="action-heading">{t("parcels.actions")}</th>
                </tr>
              </thead>
              {loading ? (
                <tbody aria-label={t("parcels.loading")}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <tr className="skeleton-row" key={index}>
                      {Array.from({ length: 7 }, (_, cell) => (
                        <td key={cell}>
                          <span className="skeleton skeleton-cell" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              ) : result?.items.length ? (
                <tbody>
                  {result.items.map((parcel) => (
                    <tr key={parcel.id}>
                      <td className="tracking-cell">
                        <button
                          className="tracking-link"
                          onClick={() => void openDetails(parcel)}
                        >
                          {parcel.tracking_number}
                        </button>
                      </td>
                      <td className="person-cell">{parcel.sender_name}</td>
                      <td className="person-cell">{parcel.receiver_name}</td>
                      <td
                        className="destination-cell"
                        title={parcel.destination}
                      >
                        {parcel.destination || t("parcels.noDestination")}
                      </td>
                      <td>
                        <StatusBadge status={parcel.status} />
                      </td>
                      <td className="date-cell">
                        {formatDate(
                          parcel.created_at,
                          i18n.resolvedLanguage ?? "th",
                        )}
                      </td>
                      <td className="action-cell">
                        <button
                          className="icon-button table-action"
                          aria-label={`${t("parcels.viewDetails")}: ${parcel.tracking_number}`}
                          onClick={() => void openDetails(parcel)}
                        >
                          <ArrowUpRight size={17} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              ) : (
                <tbody>
                  <tr>
                    <td className="empty-table-cell" colSpan={7}>
                      <div className="empty-state">
                        <span className="empty-illustration" aria-hidden="true">
                          <PackageEmptyIcon />
                        </span>
                        <strong>{t("parcels.emptyTitle")}</strong>
                        <p>{t("parcels.emptyDescription")}</p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              )}
            </table>
          </div>
          <footer className="table-footer">
            <label className="rows-per-page">
              <span>{t("pagination.rowsPerPage")}</span>
              <select
                value={pagination.pageSize}
                onChange={onPageSizeChange}
                disabled={loading}
              >
                {PAGE_SIZE_OPTIONS.map((pageSize) => (
                  <option key={pageSize} value={pageSize}>
                    {pageSize}
                  </option>
                ))}
              </select>
            </label>
            <div className="pagination-footer-right">
              <span className="record-range">
                {t("pagination.showing")} {start}–{end} {t("pagination.of")}{" "}
                {total} {t("pagination.items")}
              </span>
              <div className="pagination-actions">
                <button
                  className="button button-secondary"
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => handlePageChange(pagination.page - 1)}
                >
                  {t("pagination.previous")}
                </button>
                <span className="current-page-count">
                  {t("pagination.page")} {pagination.page}{" "}
                  {t("pagination.of")} {totalPages}
                </span>
                <nav
                  className="page-number-nav"
                  aria-label={t("pagination.page")}
                >
                  {visiblePages.map((pageNumber) => (
                    <button
                      className="page-number-button"
                      key={pageNumber}
                      aria-label={`${t("pagination.page")} ${pageNumber}`}
                      aria-current={
                        pageNumber === pagination.page ? "page" : undefined
                      }
                      disabled={loading || pageNumber === pagination.page}
                      onClick={() => handlePageChange(pageNumber)}
                    >
                      {pageNumber}
                    </button>
                  ))}
                </nav>
                <button
                  className="button button-secondary"
                  disabled={
                    pagination.page >= totalPages || loading || totalPages === 0
                  }
                  onClick={() => handlePageChange(pagination.page + 1)}
                >
                  {t("pagination.next")}
                </button>
              </div>
            </div>
          </footer>
        </section>
      )}

      {parcelId && !selectedRouteParcel && detailLoading && (
        <div className="detail-loading" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          <span>{t("detail.loading")}</span>
        </div>
      )}
      {parcelId &&
        !selectedRouteParcel &&
        !detailLoading &&
        detailError !== null && (
        <section className="state-panel compact-state" role="alert">
          <h2>{t("detail.errorTitle")}</h2>
          <p>{getLocalizedError(detailError, t)}</p>
          <button
            className="button button-secondary"
            onClick={() => {
              setDetailErrorState(null);
              setDetailRefreshKey((value) => value + 1);
            }}
          >
            {t("detail.retry")}
          </button>
        </section>
      )}

      {showCreate && (
        <CreateParcelDialog
          onClose={() => setShowCreate(false)}
          onCreated={handleCreated}
        />
      )}
      {selectedRouteParcel && (
        <ParcelDetailDrawer
          parcel={selectedRouteParcel}
          loading={detailLoading}
          error={detailError}
          onClose={() => {
            setSelectedParcel(null);
            navigate("/parcels");
          }}
          onRetry={() => {
            setDetailErrorState(null);
            setDetailRefreshKey((value) => value + 1);
          }}
          onParcelUpdated={handleParcelUpdated}
          onStatusUpdated={(status) =>
            setSuccess({ type: "statusUpdated", status })
          }
        />
      )}
    </div>
  );
}

function PackageEmptyIcon() {
  return <span className="package-empty-icon" />;
}

export default ParcelManagementPage;

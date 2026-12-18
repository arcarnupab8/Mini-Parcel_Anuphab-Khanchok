import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Box,
  CircleDot,
  CircleX,
  Package,
  RefreshCw,
  Truck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import { getParcels } from "../services/api";
import type { ParcelStatus } from "../types";
import { getLocalizedError } from "../utils/errors";
import { formatNumber } from "../utils/format";

const STATUS_CARDS: { status: ParcelStatus; icon: LucideIcon }[] = [
  { status: "PENDING", icon: CircleDot },
  { status: "PACKED", icon: Box },
  { status: "SHIPPED", icon: Truck },
  { status: "DELIVERED", icon: BadgeCheck },
  { status: "CANCELLED", icon: CircleX },
];

interface ParcelCounts {
  total: number;
  byStatus: Record<ParcelStatus, number>;
}

function DashboardPage() {
  const { t, i18n } = useTranslation();
  const [counts, setCounts] = useState<ParcelCounts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const fetchCounts = useCallback(async (): Promise<ParcelCounts> => {
    const [allParcels, ...statusPages] = await Promise.all([
      getParcels(1, 1),
      ...STATUS_CARDS.map(({ status }) => getParcels(1, 1, status)),
    ]);
    const byStatus = Object.fromEntries(
      STATUS_CARDS.map(({ status }, index) => [
        status,
        statusPages[index].total,
      ]),
    ) as Record<ParcelStatus, number>;
    return { total: allParcels.total, byStatus };
  }, []);

  const loadCounts = useCallback(async () => {
    try {
      setCounts(await fetchCounts());
      setError(null);
    } catch (caught) {
      setError(caught);
    } finally {
      setLoading(false);
    }
  }, [fetchCounts]);

  function refreshCounts() {
    setLoading(true);
    setError(null);
    void loadCounts();
  }

  useEffect(() => {
    let active = true;
    void fetchCounts()
      .then((result) => {
        if (active) setCounts(result);
      })
      .catch((caught: unknown) => {
        if (active) setError(caught);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchCounts]);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow={t("dashboard.eyebrow")}
        title={t("dashboard.title")}
        description={t("dashboard.description")}
        actions={
          <button
            className="button button-secondary refresh-button"
            onClick={refreshCounts}
            disabled={loading}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {t("parcels.refresh")}
          </button>
        }
      />

      {error !== null ? (
        <section className="state-panel error-panel" role="alert">
          <div className="state-icon">
            <Package size={22} aria-hidden="true" />
          </div>
          <h2>{t("parcels.errorTitle")}</h2>
          <p>{getLocalizedError(error, t)}</p>
          <button className="button button-secondary" onClick={refreshCounts}>
            {t("parcels.retry")}
          </button>
        </section>
      ) : (
        <>
          <section className="total-summary" aria-label={t("dashboard.total")}>
            <div className="summary-icon">
              <Package size={21} aria-hidden="true" />
            </div>
            <div className="summary-copy">
              <span>{t("dashboard.total")}</span>
              {loading ? (
                <span
                  className="skeleton skeleton-number"
                  aria-label={t("common.loading")}
                />
              ) : (
                <strong>
                  {formatNumber(
                    counts?.total ?? 0,
                    i18n.resolvedLanguage ?? "th",
                  )}
                </strong>
              )}
              <small>{t("dashboard.updated")}</small>
            </div>
            <Link className="text-link" to="/parcels">
              {t("dashboard.viewParcels")}
            </Link>
          </section>

          <section
            className="metrics-section"
            aria-labelledby="status-overview-title"
          >
            <div className="section-heading">
              <div>
                <h2 id="status-overview-title">
                  {t("dashboard.statusBreakdown")}
                </h2>
                <p>{t("dashboard.statusDescription")}</p>
              </div>
            </div>
            <div className="metrics-grid">
              {STATUS_CARDS.map(({ status, icon: Icon }) => (
                <article
                  className={`metric-card metric-${status.toLowerCase()}`}
                  key={status}
                >
                  <div className="metric-top">
                    <span className="metric-icon">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="metric-label">
                      {t(`status.${status}`)}
                    </span>
                  </div>
                  {loading ? (
                    <span
                      className="skeleton skeleton-number metric-skeleton"
                      aria-label={t("common.loading")}
                    />
                  ) : (
                    <strong>
                      {formatNumber(
                        counts?.byStatus[status] ?? 0,
                        i18n.resolvedLanguage ?? "th",
                      )}
                    </strong>
                  )}
                  <span className="metric-status">{t(`status.${status}`)}</span>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default DashboardPage;

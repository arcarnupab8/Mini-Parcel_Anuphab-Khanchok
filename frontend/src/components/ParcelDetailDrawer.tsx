import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import { updateParcelStatus } from "../services/api";
import type { Parcel, ParcelStatus } from "../types";
import { getLocalizedError } from "../utils/errors";
import { formatDateTime } from "../utils/format";
import StatusBadge from "./StatusBadge";

const DELIVERY_STEPS: ParcelStatus[] = [
  "PENDING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
];

interface ParcelDetailDrawerProps {
  parcel: Parcel;
  loading: boolean;
  error: unknown | null;
  onClose: () => void;
  onRetry: () => void;
  onParcelUpdated: (parcel: Parcel) => void;
  onStatusUpdated: (status: ParcelStatus) => void;
}

function ParcelDetailDrawer({
  parcel,
  loading,
  error,
  onClose,
  onRetry,
  onParcelUpdated,
  onStatusUpdated,
}: ParcelDetailDrawerProps) {
  const { t, i18n } = useTranslation();
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<unknown>(null);
  const currentStep = DELIVERY_STEPS.indexOf(parcel.status);

  async function changeStatus(status: ParcelStatus) {
    if (updating || !parcel.allowed_transitions.includes(status)) return;
    setUpdating(true);
    setUpdateError(null);
    try {
      const updatedParcel = await updateParcelStatus(parcel.id, status);
      onParcelUpdated(updatedParcel);
      onStatusUpdated(status);
    } catch (caught) {
      setUpdateError(caught);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div
      className="overlay drawer-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        className="detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="parcel-detail-title"
      >
        <header className="drawer-header">
          <div className="drawer-title-wrap">
            <p className="eyebrow">{t("detail.eyebrow")}</p>
            <h2 id="parcel-detail-title">{parcel.tracking_number}</h2>
          </div>
          <button
            className="icon-button"
            aria-label={t("detail.close")}
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </header>

        {loading ? (
          <div className="detail-loading" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            <span>{t("detail.loading")}</span>
          </div>
        ) : error !== null ? (
          <section className="state-panel compact-state" role="alert">
            <h3>{t("detail.errorTitle")}</h3>
            <p>{getLocalizedError(error, t)}</p>
            <button className="button button-secondary" onClick={onRetry}>
              {t("detail.retry")}
            </button>
          </section>
        ) : (
          <>
            <section className="detail-status-strip">
              <span>{t("detail.currentStatus")}</span>
              <StatusBadge status={parcel.status} />
            </section>

            <section className="detail-section">
              <h3>{t("detail.deliveryProgress")}</h3>
              <ol
                className={`delivery-timeline${parcel.status === "CANCELLED" ? " is-cancelled" : ""}`}
              >
                {DELIVERY_STEPS.map((status, index) => {
                  const complete =
                    parcel.status !== "CANCELLED" && index < currentStep;
                  const current =
                    parcel.status !== "CANCELLED" && index === currentStep;
                  const stepName = t(`status.${status}`);
                  return (
                    <li
                      className={`timeline-step${complete ? " complete" : ""}${current ? " current" : ""}`}
                      key={status}
                    >
                      <span className="timeline-marker" aria-hidden="true">
                        {complete ? (
                          <Check size={13} strokeWidth={2.5} />
                        ) : null}
                      </span>
                      <span className="timeline-label">{stepName}</span>
                    </li>
                  );
                })}
              </ol>
              {parcel.status === "CANCELLED" && (
                <div className="cancelled-callout">
                  <StatusBadge status="CANCELLED" />
                  <div>
                    <strong>{t("detail.cancelledTitle")}</strong>
                    <p>{t("detail.cancelledDescription")}</p>
                  </div>
                </div>
              )}
            </section>

            <section className="detail-section parcel-information">
              <h3>{t("detail.title")}</h3>
              <dl className="detail-list">
                <div>
                  <dt>{t("parcels.sender")}</dt>
                  <dd>{parcel.sender_name}</dd>
                </div>
                <div>
                  <dt>{t("parcels.receiver")}</dt>
                  <dd>{parcel.receiver_name}</dd>
                </div>
                <div>
                  <dt>{t("parcels.destination")}</dt>
                  <dd>{parcel.destination}</dd>
                </div>
                <div>
                  <dt>{t("detail.createdAt")}</dt>
                  <dd>
                    {formatDateTime(
                      parcel.created_at,
                      i18n.resolvedLanguage ?? "th",
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{t("detail.updatedAt")}</dt>
                  <dd>
                    {formatDateTime(
                      parcel.updated_at,
                      i18n.resolvedLanguage ?? "th",
                    )}
                  </dd>
                </div>
              </dl>
            </section>

            {updateError !== null && (
              <div className="inline-alert" role="alert">
                {getLocalizedError(updateError, t)}
              </div>
            )}
            {parcel.allowed_transitions.length > 0 ? (
              <section className="detail-section update-section">
                <h3>{t("detail.advanceStatus")}</h3>
                <div className="status-actions">
                  {parcel.allowed_transitions.map((status) => (
                    <button
                      className={`button ${status === "CANCELLED" ? "button-danger" : "button-secondary"}`}
                      disabled={updating}
                      key={status}
                      onClick={() => void changeStatus(status)}
                    >
                      {updating
                        ? t("detail.updating")
                        : t("detail.changeTo", {
                            status: t(`status.${status}`),
                          })}
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <p className="terminal-message">{t("detail.terminal")}</p>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

export default ParcelDetailDrawer;

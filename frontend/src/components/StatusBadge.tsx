import { useTranslation } from "react-i18next";
import type { ParcelStatus } from "../types";

function StatusBadge({ status }: { status: ParcelStatus }) {
  const { t } = useTranslation();
  return (
    <span className={`status-badge status-${status.toLowerCase()}`}>
      <span className="status-dot" aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}

export default StatusBadge;

import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "../components/PageHeader";

function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="404"
        title={t("notFound.title")}
        description={t("notFound.description")}
        actions={
          <Link className="button button-primary" to="/">
            {t("notFound.home")}
          </Link>
        }
      />
    </div>
  );
}

export default NotFoundPage;

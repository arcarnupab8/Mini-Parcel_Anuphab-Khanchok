import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { createParcel } from "../services/api";
import type { ParcelCreateInput } from "../types";
import { getLocalizedError } from "../utils/errors";

const INITIAL_FORM: ParcelCreateInput = {
  tracking_number: "",
  sender_name: "",
  receiver_name: "",
  destination: "",
};

type FieldName = keyof ParcelCreateInput;

function CreateParcelDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<FieldName, boolean>>>({});
  const [requestError, setRequestError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, submitting]);

  function updateField(field: FieldName, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const validationErrors: Partial<Record<FieldName, boolean>> = {};
    (Object.keys(form) as FieldName[]).forEach((field) => {
      if (!form[field].trim()) validationErrors[field] = true;
    });
    setErrors(validationErrors);
    setRequestError(null);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      await createParcel(form);
      setForm(INITIAL_FORM);
      onClose();
      await onCreated();
    } catch (caught) {
      setRequestError(caught);
    } finally {
      setSubmitting(false);
    }
  }

  const fields: {
    name: FieldName;
    label: string;
    placeholder: string;
    multiline?: boolean;
  }[] = [
    {
      name: "tracking_number",
      label: t("create.trackingNumber"),
      placeholder: t("create.trackingPlaceholder"),
    },
    {
      name: "sender_name",
      label: t("create.senderName"),
      placeholder: t("create.senderPlaceholder"),
    },
    {
      name: "receiver_name",
      label: t("create.receiverName"),
      placeholder: t("create.receiverPlaceholder"),
    },
    {
      name: "destination",
      label: t("create.destination"),
      placeholder: t("create.destinationPlaceholder"),
      multiline: true,
    },
  ];

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section
        className="dialog-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-dialog-title"
      >
        <header className="dialog-header">
          <div>
            <p className="eyebrow">{t("create.eyebrow")}</p>
            <h2 id="create-dialog-title">{t("create.title")}</h2>
            <p>{t("create.description")}</p>
          </div>
          <button
            className="icon-button"
            aria-label={t("create.close")}
            onClick={onClose}
            disabled={submitting}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </header>
        <form
          className="parcel-form"
          onSubmit={(event) => void submit(event)}
          noValidate
        >
          {requestError !== null && (
            <div className="inline-alert" role="alert">
              {getLocalizedError(requestError, t)}
            </div>
          )}
          {fields.map(({ name, label, placeholder, multiline }) => {
            const fieldId = `create-${name}`;
            const errorId = `${fieldId}-error`;
            return (
              <div className="form-field" key={name}>
                <label htmlFor={fieldId}>
                  {label}
                  <span aria-hidden="true"> *</span>
                </label>
                {multiline ? (
                  <textarea
                    id={fieldId}
                    value={form[name]}
                    placeholder={placeholder}
                    aria-invalid={Boolean(errors[name])}
                    aria-describedby={errors[name] ? errorId : undefined}
                    onChange={(event) => updateField(name, event.target.value)}
                  />
                ) : (
                  <input
                    id={fieldId}
                    value={form[name]}
                    placeholder={placeholder}
                    aria-invalid={Boolean(errors[name])}
                    aria-describedby={errors[name] ? errorId : undefined}
                    onChange={(event) => updateField(name, event.target.value)}
                  />
                )}
                {errors[name] && (
                  <small id={errorId} className="field-error">
                    {t("create.required")}
                  </small>
                )}
              </div>
            );
          })}
          <footer className="dialog-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              {t("create.cancel")}
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="button-spinner" aria-hidden="true" />
              )}
              {submitting ? t("create.submitting") : t("create.submit")}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default CreateParcelDialog;

import { useEffect, useState } from "react";

const EMPTY = {
  service: "",
  executive_level: "",
  rate: "",
  status: "Active",
  comments: "",
  user: "",
};
// Up to 10 digits before and 2 after the decimal point (max_digits=12, decimal_places=2).
const RATE_RE = /^\d{1,10}(\.\d{1,2})?$/;
const MAX_MB = 5;

/** Add / Edit form. `editing` is the record being edited, or null for a new record. */
export default function RateForm({
  editing,
  onSubmit,
  onCancel,
  saving,
  serverErrors,
}) {
  const [values, setValues] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});

  // Load the record into the form when edit starts; reset when it ends.
  useEffect(() => {
    setErrors({});
    setFile(null);
    setValues(
      editing
        ? {
            service: editing.service,
            executive_level: editing.executive_level,
            rate: editing.rate,
            status: editing.status,
            comments: editing.comments || "",
            user: editing.updated_user || "",
          }
        : EMPTY,
    );
  }, [editing]);

  const userKey = editing ? "updated_user" : "created_user";
  const set = (k) => (e) => setValues({ ...values, [k]: e.target.value });

  function validate() {
    const e = {};
    if (!values.service.trim()) e.service = "Service is required.";
    if (!values.executive_level.trim())
      e.executive_level = "Executive level is required.";
    if (!String(values.rate).trim()) e.rate = "Rate is required.";
    else if (!RATE_RE.test(String(values.rate).trim()))
      e.rate = "Enter a valid number with up to 2 decimals.";
    else if (parseFloat(values.rate) <= 0)
      e.rate = "Rate must be greater than zero.";
    // Key must match the field name used in the form below (updated_user / created_user).
    if (!values.user.trim())
      e[userKey] = editing
        ? "Updated by is required."
        : "Created by is required.";
    if (file && file.size > MAX_MB * 1024 * 1024)
      e.attachment = `File must be under ${MAX_MB} MB.`;
    return e;
  }

  function handleSubmit(ev) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      // Scroll the form back into view so the error messages are visible.
      setTimeout(
        () =>
          document
            .querySelector(".field.invalid")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        0,
      );
      return;
    }

    // multipart/form-data is required because of the optional file.
    const fd = new FormData();
    fd.append("service", values.service.trim());
    fd.append("executive_level", values.executive_level.trim());
    fd.append("rate", String(values.rate).trim());
    fd.append("status", values.status);
    fd.append("comments", values.comments);
    fd.append(userKey, values.user.trim());
    if (file) fd.append("attachment", file);
    onSubmit(fd);
  }

  const err = (k) => errors[k] || serverErrors?.[k];
  const field = (k, label, input) => (
    <div className={"field" + (err(k) ? " invalid" : "")}>
      <label>{label}</label>
      {input}
      {err(k) && <span className="msg">{err(k)}</span>}
    </div>
  );

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>{editing ? `Edit ${editing.sr_id}` : "Add new rate"}</h2>
      <div className="grid">
        {field(
          "service",
          "Service *",
          <input
            value={values.service}
            onChange={set("service")}
            maxLength={150}
          />,
        )}
        {field(
          "executive_level",
          "Executive level *",
          <input
            value={values.executive_level}
            onChange={set("executive_level")}
            maxLength={100}
          />,
        )}
        {field(
          "rate",
          "Rate *",
          <input
            inputMode="decimal"
            placeholder="0.00"
            value={values.rate}
            onChange={set("rate")}
          />,
        )}
        {field(
          "status",
          "Status",
          <select value={values.status} onChange={set("status")}>
            <option>Active</option>
            <option>Inactive</option>
          </select>,
        )}
        {field(
          userKey,
          editing ? "Updated by *" : "Created by *",
          <input value={values.user} onChange={set("user")} maxLength={100} />,
        )}
        {field(
          "attachment",
          "Attachment (optional)",
          <input
            type="file"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />,
        )}
      </div>
      {editing?.attachment_url && !file && (
        <p className="hint">
          Current file:{" "}
          <a href={editing.attachment_url} target="_blank" rel="noreferrer">
            view
          </a>{" "}
          (choose a new file to replace it)
        </p>
      )}
      {field(
        "comments",
        "Comments (optional)",
        <textarea
          rows={2}
          maxLength={500}
          value={values.comments}
          onChange={set("comments")}
        />,
      )}
      <div className="actions">
        <button className="btn primary" disabled={saving}>
          {saving ? "Saving…" : editing ? "Update" : "Add rate"}
        </button>
        {editing && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

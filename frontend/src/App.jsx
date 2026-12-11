import { useCallback, useEffect, useState } from "react";
import { createRate, deleteRate, listRates, updateRate } from "./api.js";
import RateForm from "./RateForm.jsx";

const money = (v) => Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function App() {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);       // record being edited
  const [toDelete, setToDelete] = useState(null);     // record awaiting delete confirmation
  const [toast, setToast] = useState(null);           // {type: "success"|"error", text}
  const [serverErrors, setServerErrors] = useState({});

  const notify = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Reload the table from the server - called after every operation (auto refresh).
  const refresh = useCallback(async () => {
    try {
      setRates(await listRates());
    } catch (e) {
      notify("error", "Could not load records. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  async function handleSubmit(formData) {
    setSaving(true);
    setServerErrors({});
    try {
      if (editing) {
        await updateRate(editing.id, formData);
        notify("success", `${editing.sr_id} updated successfully.`);
      } else {
        const created = await createRate(formData);
        notify("success", `Record ${created.sr_id} created successfully.`);
      }
      setEditing(null);
      await refresh();
    } catch (e) {
      setServerErrors(e.fields || {});
      notify("error", e.message === "Failed to fetch" ? "Cannot reach the server." : "Please fix the highlighted fields.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    try {
      await deleteRate(toDelete.id);
      notify("success", `${toDelete.sr_id} deleted.`);
      if (editing?.id === toDelete.id) setEditing(null);
      await refresh();
    } catch {
      notify("error", "Delete failed.");
    } finally {
      setToDelete(null);
    }
  }

  return (
    <div className="page">
      <header><h1>MI Product Rates</h1><span className="count">{rates.length} records</span></header>

      {toast && <div className={`toast ${toast.type}`} role="alert">{toast.text}</div>}

      <RateForm editing={editing} onSubmit={handleSubmit} onCancel={() => { setEditing(null); setServerErrors({}); }}
                saving={saving} serverErrors={serverErrors} />

      <section className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>SR ID</th><th>Service</th><th>Executive Level</th><th className="num">Rate</th>
                  <th>Status</th><th>Attachment</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="7" className="empty">Loading…</td></tr>}
              {!loading && rates.length === 0 && <tr><td colSpan="7" className="empty">No records yet. Add one above.</td></tr>}
              {rates.map((r) => (
                <tr key={r.id}>
                  <td data-label="SR ID">{r.sr_id}</td>
                  <td data-label="Service">{r.service}</td>
                  <td data-label="Executive Level">{r.executive_level}</td>
                  <td data-label="Rate" className="num">{money(r.rate)}</td>
                  <td data-label="Status"><span className={`badge ${r.status.toLowerCase()}`}>{r.status}</span></td>
                  <td data-label="Attachment">
                    {r.attachment_url
                      ? <a href={r.attachment_url} target="_blank" rel="noreferrer">{decodeURIComponent(r.attachment_url.split("/").pop())}</a>
                      : "—"}
                  </td>
                  <td data-label="Actions" className="row-actions">
                    <button className="btn small" onClick={() => { setEditing(r); setServerErrors({}); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                    <button className="btn small danger" onClick={() => setToDelete(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Delete confirmation popup */}
      {toDelete && (
        <div className="overlay" onClick={() => setToDelete(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Delete record?</h3>
            <p>{toDelete.sr_id} – {toDelete.service} ({toDelete.executive_level}) will be permanently removed.</p>
            <div className="actions">
              <button className="btn danger" onClick={confirmDelete}>Delete</button>
              <button className="btn" onClick={() => setToDelete(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

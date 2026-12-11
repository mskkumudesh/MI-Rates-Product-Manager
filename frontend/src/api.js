// Thin wrapper around fetch for the Django REST API.
const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const URL_ = `${BASE}/mi-product-rates/`;

// Turn a DRF error body ({field: ["msg"]}) into a flat {field: "msg"} object.
async function toError(res) {
  let body = {};
  try { body = await res.json(); } catch { /* non-JSON error */ }
  const fields = {};
  Object.entries(body).forEach(([k, v]) => (fields[k] = Array.isArray(v) ? v.join(" ") : String(v)));
  const err = new Error(body.detail || "Request failed (" + res.status + ")");
  err.fields = fields;
  return err;
}

async function send(url, method, formData) {
  // Do NOT set Content-Type: the browser adds the multipart boundary itself.
  const res = await fetch(url, { method, body: formData });
  if (!res.ok) throw await toError(res);
  return res.status === 204 ? null : res.json();
}

export const listRates = async () => {
  const res = await fetch(URL_);
  if (!res.ok) throw await toError(res);
  return res.json();
};
export const createRate = (fd) => send(URL_, "POST", fd);
export const updateRate = (id, fd) => send(`${URL_}${id}/`, "PUT", fd);
export const deleteRate = (id) => send(`${URL_}${id}/`, "DELETE");

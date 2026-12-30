// Autosave plumbing shared by the whole portal.
//
// Every write the app sends to Supabase (PostgREST insert/update/delete, Storage upload/delete)
// goes through `trackedFetch`, which the browser Supabase client uses as its fetch. It:
//   • drives the save-status indicator (saving / saved at HH:MM / failed – retrying);
//   • retries transient failures (offline, 5xx, 408, 429) after 2s, 5s, 10s, 20s, 40s and then
//     every 40s until it succeeds, so nothing the user typed is lost (the caller simply waits);
//   • makes retried inserts safe: each inserted row gets a client-side id up front, so a retry
//     after a lost response hits "duplicate key" and is treated as already saved;
//   • warns on page close/reload while anything is still unsaved;
//   • reports each successful change (table, record id, field names — never values) so other
//     open sessions can be told that a record changed.
// Reads (GET, RPC calls, signed-URL requests) pass straight through untouched.

const RETRY_DELAYS = [2000, 5000, 10000, 20000, 40000];
const LATER_RETRY = 40000;

const state = {
  inFlight: 0, // writes currently being sent or waiting to retry
  status: "idle", // idle | saving | saved | retrying | failed
  lastSavedAt: null,
  error: null, // message of the last permanent failure
  retryInMs: null,
};
let snapshot = { ...state };
const listeners = new Set();
const changeListeners = new Set();
const wakers = new Set(); // pending retry waits, woken early when the browser comes back online

function emit() {
  snapshot = { ...state };
  listeners.forEach((l) => l());
}

export function subscribeSaveStatus(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function getSaveStatus() {
  return snapshot;
}
const SERVER_SNAPSHOT = { ...state };
export function getServerSaveStatus() {
  return SERVER_SNAPSHOT;
}

// Called with { table, id, fields, op } after each successful write.
export function onSavedChange(listener) {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

export function hasUnsavedChanges() {
  return state.inFlight > 0 || pendingLocal.size > 0;
}

// Fields with a debounce timer still running count as unsaved too (see AutoField).
const pendingLocal = new Set();
export function markLocalPending(token, pending) {
  if (pending) pendingLocal.add(token);
  else pendingLocal.delete(token);
}

function sleep(ms) {
  return new Promise((resolve) => {
    const t = setTimeout(done, ms);
    function done() {
      clearTimeout(t);
      wakers.delete(done);
      resolve();
    }
    wakers.add(done);
  });
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => [...wakers].forEach((w) => w()));
  window.addEventListener("beforeunload", (e) => {
    if (!hasUnsavedChanges()) return;
    e.preventDefault();
    e.returnValue = ""; // legacy browsers need this to show the confirmation
  });
}

function isWrite(url, method) {
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  if (url.includes("/rest/v1/rpc/")) return false; // RPCs here are reads (list_roster…)
  if (url.includes("/rest/v1/")) return true;
  if (url.includes("/storage/v1/object/sign")) return false; // signed URLs = reads
  if (url.includes("/storage/v1/object")) return true; // upload / delete
  return false;
}

function tableAndId(url) {
  const m = url.match(/\/rest\/v1\/([^?/]+)(\?.*)?$/);
  if (!m) return { table: null, id: null };
  const id = (m[2] || "").match(/[?&]id=eq\.([^&]+)/);
  return { table: decodeURIComponent(m[1]), id: id ? decodeURIComponent(id[1]) : null };
}

// Give each inserted row an id before the first attempt so a retry cannot create a duplicate.
function withClientIds(body) {
  try {
    const data = JSON.parse(body);
    const add = (row) => (row && typeof row === "object" && !("id" in row) ? { ...row, id: crypto.randomUUID() } : row);
    return JSON.stringify(Array.isArray(data) ? data.map(add) : add(data));
  } catch {
    return body;
  }
}

function transient(res) {
  return res.status >= 500 || res.status === 408 || res.status === 429;
}

async function looksLikeDuplicate(res) {
  if (res.status !== 409 && res.status !== 400) return false;
  try {
    const text = await res.clone().text();
    return /23505|duplicate key|already exists|Duplicate/i.test(text);
  } catch {
    return false;
  }
}

export async function trackedFetch(input, init = {}) {
  const url = typeof input === "string" ? input : input.url;
  const method = (init.method || (typeof input !== "string" && input.method) || "GET").toUpperCase();
  if (!isWrite(url, method)) return fetch(input, init);

  const headers = new Headers(init.headers || {});
  const isRest = url.includes("/rest/v1/");
  const prefer = headers.get("Prefer") || "";
  // Plain inserts (not upserts) get client ids so retries stay idempotent. Storage uploads
  // use a random path already, and updates/deletes are idempotent by nature.
  let body = init.body;
  if (isRest && method === "POST" && typeof body === "string" && !prefer.includes("resolution=")) {
    body = withClientIds(body);
  }

  state.inFlight++;
  state.status = "saving";
  state.error = null;
  emit();

  let attempt = 0;
  let permanentFailure = false;
  try {
    for (;;) {
      let res = null;
      let networkError = null;
      try {
        res = await fetch(input, { ...init, body });
      } catch (err) {
        networkError = err; // offline, DNS, connection reset…
      }

      if (res && res.ok) {
        // PostgREST answers an update/delete that row-level security filtered out with
        // 204 and "Content-Range: */*" (nothing changed). That is a refused save, not a success.
        // (A delete retried after a lost response also matches nothing — that one is fine.)
        const noRows = isRest && (method === "PATCH" || method === "DELETE") && (res.headers.get("Content-Range") || "").startsWith("*/");
        if (noRows && !(method === "DELETE" && attempt > 0)) {
          permanentFailure = true;
          state.status = "failed";
          state.error = method === "DELETE" ? "لم يتم الحذف — ليس لديك صلاحية، أو السجل محذوف بالفعل" : "لم يتم الحفظ — ليس لديك صلاحية تعديل هذا السجل";
          emit();
          return res;
        }
        reportChange(url, method, body);
        return res;
      }
      if (res && attempt > 0 && (await looksLikeDuplicate(res))) {
        // an earlier attempt did reach the server before the connection dropped
        reportChange(url, method, body);
        if (prefer.includes("return=representation") && typeof body === "string") {
          // the caller asked for the inserted rows back: they are exactly what we sent (ids included)
          const rows = JSON.parse(body);
          return new Response(JSON.stringify(Array.isArray(rows) ? rows : [rows]), { status: 201, headers: { "Content-Type": "application/json" } });
        }
        return new Response(null, { status: 201 });
      }
      if (res && !transient(res)) {
        // permission denied, invalid value… retrying will not help: surface it.
        permanentFailure = true;
        state.status = "failed";
        state.error = await describeError(res);
        emit();
        return res;
      }

      const delay = RETRY_DELAYS[attempt] ?? LATER_RETRY;
      attempt++;
      state.status = "retrying";
      state.retryInMs = delay;
      state.error = networkError ? "لا يوجد اتصال بالإنترنت" : `خطأ في الخادم (${res.status})`;
      emit();
      await sleep(delay);
      state.status = "saving";
      state.retryInMs = null;
      emit();
    }
  } finally {
    state.inFlight--;
    if (!permanentFailure) {
      state.lastSavedAt = new Date();
      if (state.inFlight === 0) {
        state.status = "saved";
        state.error = null;
      }
    }
    emit();
  }
}

async function describeError(res) {
  try {
    const j = await res.clone().json();
    if (res.status === 401 || res.status === 403 || j.code === "42501") return "ليس لديك صلاحية حفظ هذا التعديل";
    return j.message || j.error || `خطأ ${res.status}`;
  } catch {
    return `خطأ ${res.status}`;
  }
}

function reportChange(url, method, body) {
  if (!url.includes("/rest/v1/")) return;
  const { table, id } = tableAndId(url);
  if (!table || table === "audit_log") return;
  let fields = [];
  if (method === "PATCH" && typeof body === "string") {
    try { fields = Object.keys(JSON.parse(body)); } catch { /* ignore */ }
  }
  const op = method === "PATCH" ? "update" : method === "DELETE" ? "delete" : "insert";
  changeListeners.forEach((l) => l({ table, id, fields, op }));
}

import React, { useEffect, useState } from "react";
import { DEFAULT_API_BASE_URL, apiGet, apiGetBlob, apiPostForm, apiPostJson, apiPutJson, triggerBlobDownload } from "../../../services/apiClient";
import css from "./Workspace.module.css";
export { css };

export const title = name => name.replace(/_/g," ").toLowerCase().replace(/^./, l => l.toUpperCase());
// Uploads HR may open: scanned clean, or accepted while the virus scanner is
// not running (RECRUITMENT_SCAN_MODE=fallback), which HR sees marked.
export const READABLE_FILES = ["CLEAN", "UNSCANNED"];
export const fileLabel = (status, staff = true) =>
  status === "UNSCANNED" ? (staff ? "Received · not virus-scanned" : "Received") : status === "CLEAN" ? "Received" : title(status);
export const keyForRequest = () => Array.from(window.crypto.getRandomValues(new Uint32Array(4))).join("-");
export const dateTime = iso => new Date(iso).toLocaleString();
export const options = rows => rows.map(item => [item.id, item.name || item.title]);
export const scope = id => "/recruitment/tenants/" + id;

export function services(base) {
  return {
    get: path => apiGet(base + path),
    post: (path, body) => body instanceof FormData ? apiPostForm(base + path, body) : apiPostJson(base + path, body),
    put: (path, body) => apiPutJson(base + path, body),
    download: async path => {
      const {blob, filename} = await apiGetBlob(base + path);
      triggerBlobDownload(blob, filename);
    }
  };
}

export async function publicApi(path, body, session, method, captcha) {
  const form = body instanceof FormData;
  const response = await fetch(DEFAULT_API_BASE_URL + "/public" + path, {
    method: method || (body ? "POST" : "GET"), cache: "no-store", credentials: "omit",
    headers: { ...(session ? {"X-Prejoin-Session": session} : {}), ...(captcha ? {"X-Captcha-Token": captcha} : {}),
      ...(body && !form ? {"Content-Type":"application/json"} : {}) },
    body: form ? body : JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw Error(typeof result.detail === "string" ? result.detail : "Check the required fields and try again.");
  return result;
}

// The value once it has stopped changing for `delay` ms (search boxes).
export function useDebounced(value, delay = 350) {
  const [settled, set] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => set(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

export function useAction() {
  const [state, set] = useState({});
  const run = async (task, message) => {
    if (state.busy) return;
    set({busy:true});
    try {
      const result = await task();
      set({message: typeof message === "function" ? message(result) : message});
      return result;
    } catch (e) { set({error:e.message}); }
  };
  const feedback = state.error ? <div role="alert" className={css.error}>{state.error}</div> :
    state.busy || state.message ? <div role="status" className={css.notice}>{state.busy ? "Working…" : state.message}</div> : null;
  return {run, feedback, busy:state.busy};
}

export function Load({path, session, children, refresh=0}) {
  const [state, set] = useState({});
  useEffect(() => {
    let active = true;
    set({});
    const task = path.startsWith("/public/") ? publicApi(path.slice(7), undefined, session) : apiGet(path);
    task.then(value => { if(active) set({path, value}); }).catch(e => { if(active) set({path, error:e.message}); });
    return () => { active = false; };
  }, [path, session, refresh]);
  if (state.path !== path) return <p role="status">Loading…</p>;
  return state.error ? <p role="alert" className={css.error}>{state.error}</p> : children(state.value);
}

export function Input({name, label, type="text", choices, ...props}) {
  const attrs = {name, ...props};
  return <label className={type === "checkbox" ? css.check : ""}>
    {type !== "checkbox" && (label || title(name))}
    {choices ? <select {...attrs}>
      {!attrs.multiple && <option value="">Select…</option>}
      {choices.map(c => Array.isArray(c) ? <option key={c[0]} value={c[0]}>{c[1]}</option> :
        <option key={c} value={c}>{title(c)}</option>)}
    </select> : type === "area" ? <textarea rows="3" {...attrs}/> : <input type={type} {...attrs}/>}
    {type === "checkbox" && (label || title(name))}
  </label>;
}

// Enter in a text field submits through the form's first button. With several
// action buttons (accept, decline, approve...) that would run whichever comes
// first, so Enter only submits a form whose single button is a plain save.
const blockImplicitSubmit = event => {
  const field = event.target;
  if (event.key !== "Enter" || field.tagName !== "INPUT"
      || ["submit", "button", "checkbox", "radio", "file", "reset"].includes(field.type)) return;
  const buttons = event.currentTarget.querySelectorAll('button:not([type="button"]):not([type="reset"]), input[type="submit"]');
  if (buttons.length !== 1 || buttons[0].value) event.preventDefault();
};

export function Form({children, submit="Save", onSave, message, className=css.form}) {
  const {busy, run, feedback} = useAction();
  return <form className={className} onKeyDown={blockImplicitSubmit} onSubmit={event => {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    const action = event.nativeEvent.submitter?.value;
    run(() => onSave(Object.fromEntries(fd.entries()), fd, action), message);
  }}>
    {children}
    {feedback}
    {submit && <div className={css.row}><button className={css.primary} disabled={busy}>{submit}</button></div>}
  </form>;
}

export function Facts({values}) {
  return <dl>{Object.entries(values).filter(([,v]) => v != null && v !== "").map(([k,v]) =>
    <React.Fragment key={k}><dt>{title(k)}</dt><dd>{typeof v === "object" ?
      <Facts values={v}/> : String(v)}</dd></React.Fragment>)}</dl>;
}

export function Rows({items, empty="No records yet."}) {
  if (!items.length) return <p className={css.muted}>{empty}</p>;
  const keys = Object.keys(items[0]);
  return <div className={css.scroll}><table className={keys.length > 3 ? css.recordTable : undefined}>
    <thead><tr>{keys.map(k => <th key={k} scope="col">{title(k)}</th>)}</tr></thead>
    <tbody>{items.map((row,i) => <tr key={i}>{keys.map(k => <td key={k} data-label={title(k)}>{row[k]}</td>)}</tr>)}</tbody>
  </table></div>;
}

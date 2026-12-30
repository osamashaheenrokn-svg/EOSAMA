"use client";

import { useEffect, useId, useRef, useState } from "react";
import { markLocalPending } from "@/lib/saveStatus";

// Text / number / date input (or textarea) that saves itself:
//   • 800ms after the user stops typing (debounce), and
//   • immediately when the field loses focus.
// What the user typed stays on screen whatever happens to the save (the save layer keeps
// retrying), and a new value coming from the server (another user's edit, a reload) only
// replaces it while the user is not editing this field.
//
// Props: value (from the record), onSave(cleanValue) → may return a promise,
//        clean(raw) → value to save (e.g. strip non-digits), validate(clean) → true | "message",
//        debounce (ms, default 800; dates/selects use 0), as="textarea", plus normal input props.
export function AutoInput({ value, onSave, clean = (v) => v, validate, debounce = 800, as, className = "", onChange, ...rest }) {
  const token = useId();
  const [draft, setDraft] = useState(value ?? "");
  const [invalid, setInvalid] = useState(null);
  const lastSaved = useRef(value ?? "");
  const timer = useRef(null);
  const editing = useRef(false);
  const saveRef = useRef(null);

  // Take server values only while the user isn't in the middle of editing this field.
  useEffect(() => {
    if (editing.current || timer.current) return;
    setDraft(value ?? "");
    lastSaved.current = value ?? "";
  }, [value]);

  function commit(raw) {
    clearTimeout(timer.current);
    timer.current = null;
    markLocalPending(token, false);
    const next = clean(raw);
    if (String(next ?? "") === String(lastSaved.current ?? "")) return;
    const ok = validate ? validate(next) : true;
    if (ok !== true) {
      setInvalid(typeof ok === "string" ? ok : "قيمة غير صالحة");
      return;
    }
    setInvalid(null);
    lastSaved.current = next;
    onSave(next);
  }
  const draftRef = useRef(draft);
  useEffect(() => {
    saveRef.current = commit;
    draftRef.current = draft;
  });

  // Flush on unmount (e.g. switching project while a debounce is running).
  useEffect(() => () => {
    if (timer.current) saveRef.current?.(draftRef.current);
    markLocalPending(token, false);
  }, [token]);

  function handleChange(e) {
    const raw = e.target.value;
    setDraft(raw);
    onChange?.(e);
    clearTimeout(timer.current);
    markLocalPending(token, true);
    if (debounce <= 0) { commit(raw); return; }
    timer.current = setTimeout(() => commit(raw), debounce);
  }

  const Tag = as === "textarea" ? "textarea" : "input";
  return (
    <Tag
      {...rest}
      value={draft}
      onChange={handleChange}
      onFocus={(e) => { editing.current = true; rest.onFocus?.(e); }}
      onBlur={(e) => { editing.current = false; commit(e.target.value); rest.onBlur?.(e); }}
      aria-invalid={invalid ? "true" : undefined}
      title={invalid || rest.title}
      className={`${className} ${invalid ? "!border-rose-500 !bg-rose-50" : ""}`}
    />
  );
}

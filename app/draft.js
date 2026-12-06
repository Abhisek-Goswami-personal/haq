// Keeps a form's answers for this visit only (sessionStorage), so a reload,
// an app update or a phone that drops the page doesn't lose them. Cleared when
// the browser or tab is closed, or with Start over. Files, passwords and
// anything inside [data-nodraft] are never kept. Nothing leaves the device.
export function keepDraft(root, key) {
  const fields = () => [...root.querySelectorAll("input,select,textarea")]
    .filter((el) => (el.id || el.name) && el.type !== "file" && el.type !== "password" && !el.closest("[data-nodraft]"));
  const idOf = (el) => (el.type === "radio" || el.type === "checkbox") && !el.id ? `${el.name}=${el.value}` : el.id;
  const save = (extra = {}) => {
    const data = {};
    for (const el of fields()) data[idOf(el)] = el.type === "radio" || el.type === "checkbox" ? el.checked : el.value;
    try { sessionStorage.setItem(key, JSON.stringify({ fields: data, ...extra })); } catch { /* private mode: nothing kept */ }
  };
  const read = () => { try { return JSON.parse(sessionStorage.getItem(key) || "null"); } catch { return null; } };
  // Two passes: setting one answer can reveal others (an app's services, a group's members).
  const restore = () => {
    const d = read();
    if (!d?.fields) return null;
    for (let pass = 0; pass < 3; pass++) {
      for (const el of fields()) {
        const k = idOf(el);
        if (!(k in d.fields)) continue;
        const v = d.fields[k];
        const now = el.type === "radio" || el.type === "checkbox" ? el.checked : el.value;
        if (now === v) continue;
        if (el.type === "radio" || el.type === "checkbox") el.checked = v; else el.value = v;
        el.dispatchEvent(new Event("change", { bubbles: true }));
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
    return d;
  };
  const clear = () => { try { sessionStorage.removeItem(key); } catch { /* ignore */ } };
  return { save, restore, clear, read };
}

const $ = (id) => document.getElementById(id);
const send = async (m) => {
  const r = await chrome.runtime.sendMessage(m);
  if (r?.error) throw Error(r.error);
  return r?.value;
};
const theme = (t) =>
  (document.documentElement.dataset.theme =
    t === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t);
const duration = (ms) => {
  const n = Math.floor(ms / 1000);
  return (
    (n >= 3600 ? Math.floor(n / 3600) + "h " : "") +
    Math.floor((n % 3600) / 60) +
    "m " +
    (n % 60) +
    "s"
  );
};
const siteName = (x) => (x === "youtube" ? "YouTube" : x[0].toUpperCase() + x.slice(1));
const options = (el, values) =>
  el.replaceChildren(...values.map((x) => new Option(siteName(x), x)));
const total = (rows, key) => rows.reduce((n, r) => n + (r[key] || 0), 0);

let profile, site, tab;
async function refresh() {
  const c = await send({ type: "read" });
  theme(c.theme);
  const info = await chrome.tabs.sendMessage(tab.id, { type: "status" }).catch(() => null);
  site = info?.site || "youtube";
  profile = c.shared ? "shared" : site;
  const p = c.profiles[profile];
  $("site").textContent = (info ? site : "No supported tab") + " · " + profile + " profile";
  $("mode").disabled = $("undo").disabled = !info && !c.shared;
  $("mode").value = p.mode;
  $("enabled").checked = c.enabled;
  $("summary").textContent = info ? info.hidden + " hidden of " + info.count : "Open a feed";
  $("running").textContent = !c.enabled
    ? "Filtering off"
    : c.pause > Date.now()
      ? "Paused until " + new Date(c.pause).toLocaleTimeString()
      : FF.active(p) + " mode";
  $("pause").textContent = c.pause > Date.now() ? "Resume" : "Pause 15 min";
  $("pause").onclick = () => save({ pause: c.pause > Date.now() ? 0 : Date.now() + 900000 });
  $("undo").disabled ||= !p.events.length;
  await clock();
}
async function clock() {
  const { stats = {} } = await chrome.storage.local.get("stats");
  const today = stats[FF.dateKey(new Date())] || {};
  for (const k of ["screen", "watch"])
    $(k).textContent = duration(Object.values(today).reduce((n, r) => n + (r[k] || 0), 0));
  $("time").textContent = duration(total(Object.values(today), "ms"));
  $("details").textContent = infoLabel(today);
}
function infoLabel(today) {
  return FF.sites
    .map((s, i) => ["YT", "IG", "FB"][i] + " " + duration(today[s]?.ms || 0))
    .join(" · ");
}
const save = (values) => send({ type: "settings", values });
$("open").onclick = () =>
  chrome.tabs.create({ url: chrome.runtime.getURL("dashboard.html#" + site) });
$("mode").onchange = (e) => send({ type: "mode", profile, mode: e.target.value });
$("enabled").onchange = (e) => save({ enabled: e.target.checked });
$("undo").onclick = () => send({ type: "undo", profile });
options($("mode"), Object.keys(FF.modes));
chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => {
  tab = t;
  refresh();
  chrome.storage.onChanged.addListener((ch) => {
    if (ch.config) setTimeout(refresh, 200);
    if (ch.stats) clock();
  });
});

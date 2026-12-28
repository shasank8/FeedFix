let conversation = null,
  after = null;
let c,
  profile,
  rules,
  mode,
  noticeTimer,
  view = "overview";
const modes = Object.keys(FF.modes),
  days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const keys = ["block", "reduce", "weekend", "strict", "shorts", "rank", "semantic"];
const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text || "";
  el.className = cls || "";
  return el;
};
const notice = (s) => {
  clearTimeout(noticeTimer);
  $("notice").textContent = s;
  noticeTimer = setTimeout(() => ($("notice").textContent = ""), 5000);
};
function show(id) {
  view = id;
  document.querySelectorAll("nav button").forEach((b) => {
    $(b.dataset.view).hidden = id !== b.dataset.view;
    b.setAttribute("aria-pressed", String(id === b.dataset.view));
  });
  if (id === "history") historyRows();
  if (id === "discover") renderPicks();
  if (id === "well") wellbeing();
  if (id === "overview") stats();
}
function chart(id, entries, suffix = "") {
  const el = $(id);
  el.replaceChildren();
  const max = suffix ? 100 : Math.max(1, ...entries.map((e) => e[1]));
  for (const [k, n] of entries) {
    const row = node("div", "", "line"),
      track = node("div", "", "track"),
      fill = node("div", "", "fill");
    fill.style.width = (n / max) * 100 + "%";
    track.append(fill);
    row.append(node("span", k), track, node("b", n + suffix));
    el.append(row);
  }
  if (!entries.length) el.textContent = "No data yet. Browse a supported feed to get started.";
}
async function stats() {
  const { stats = {} } = await chrome.storage.local.get("stats");
  const rows = Object.values(stats).flatMap(Object.values);
  const p = c.profiles[profile];
  $("scope").textContent =
    "ALL PROFILES  /  " +
    Object.keys(stats).length +
    (Object.keys(stats).length === 1 ? " RECORDED DAY" : " RECORDED DAYS");
  $("modeLabel").textContent =
    siteName(profile) +
    " profile · " +
    (!c.enabled ? "Disabled" : c.pause > Date.now() ? "Paused" : FF.active(p) + " mode") +
    " · " +
    p.schedule.length +
    " schedules";
  $("metrics").replaceChildren();
  for (const [k, v] of [
    ["Posts analyzed", total(rows, "seen")],
    ["Posts hidden", total(rows, "hidden")],
    ["Scroll time · est.", duration(total(rows, "ms"))],
    ["Matched & visible", total(rows, "aligned")],
  ]) {
    const box = node("div");
    box.append(node("small", k), node("strong", String(v)));
    $("metrics").append(box);
  }
  for (const k of ["topics", "reasons"]) {
    const map = new Map();
    for (const r of rows)
      for (const [name, n] of Object.entries(r[k]))
        map.set(name.replace(/^#/, ""), (map.get(name.replace(/^#/, "")) || 0) + n);
    chart(
      k,
      [...map].sort((a, b) => b[1] - a[1]),
    );
  }
  $("platforms").replaceChildren();
  for (const site of FF.sites) {
    const data = Object.values(stats)
      .map((day) => day[site])
      .filter(Boolean);
    const row = node("div", "", "entry row");
    row.append(
      node("b", siteName(site)),
      node(
        "span",
        total(data, "seen") + " · " + total(data, "hidden") + " · " + duration(total(data, "ms")),
      ),
    );
    $("platforms").append(row);
  }
  chart(
    "trend",
    Object.entries(stats)
      .slice(-7)
      .map(([day, obj]) => {
        const r = Object.values(obj);
        return [day, Math.round((100 * total(r, "aligned")) / (total(r, "seen") || 1))];
      }),
    "%",
  );
}
function historyRows() {
  const el = $("events");
  el.replaceChildren();
  for (const e of [...c.profiles[profile].events].reverse()) {
    const row = node("div", "", "row entry"),
      btn = node("button", "Remove");
    btn.onclick = () => send({ type: "undo", profile, key: e.key });
    row.append(
      node("small", new Date(e.date).toLocaleString()),
      node("span", e.site + " · " + e.action + " · " + (e.value || e.topic) + " — " + e.caption),
      btn,
    );
    el.append(row);
  }
  if (!el.children.length) el.textContent = "No decisions saved in this profile.";
}
function sum() {
  $("sum").textContent =
    [...$("weights").querySelectorAll("input[type=number]")].reduce(
      (n, x) => n + Number(x.value),
      0,
    ) + "% / 100%";
}
function addWeight(topic = "", n = 0) {
  const row = node("div", "", "row entry"),
    key = node("input"),
    value = node("input"),
    remove = node("button", "×");
  key.type = "text";
  key.value = topic;
  key.placeholder = "Topic";
  key.maxLength = 80;
  key.setAttribute("aria-label", "Topic");
  value.type = "number";
  value.min = 1;
  value.max = 100;
  value.value = n;
  value.setAttribute("aria-label", "Priority percent");
  value.oninput = sum;
  remove.setAttribute("aria-label", "Remove topic");
  remove.onclick = () => {
    row.remove();
    sum();
  };
  row.append(key, value, node("b", "%"), remove);
  $("weights").append(row);
  sum();
}
function renderRules() {
  $("rules").replaceChildren();
  rules.forEach((r, i) => {
    const row = node("div", "", "entry row"),
      btn = node("button", "Remove");
    btn.onclick = () => {
      rules.splice(i, 1);
      renderRules();
    };
    row.append(
      node(
        "span",
        r.mode +
          " · " +
          r.days.map((x) => days[x]).join(" ") +
          " · " +
          r.start +
          "–" +
          r.end +
          " · " +
          (r.from || "Any date") +
          " – " +
          (r.until || "ongoing"),
      ),
      btn,
    );
    $("rules").append(row);
  });
}
function loadMode(m, plan = c.profiles[profile].plans[m]) {
  after = plan.after || null;
  $("timed").textContent = after ? "Allow " + after.topic + " after " + after.time : "";
  $("clearTime").hidden = !after;
  mode = m;
  $("mode").value = m;
  $("scheduleMode").value = m;
  $("weights").replaceChildren();
  for (const [k, n] of plan.keep) addWeight(k, n);
  sum();
  for (const k of keys) $(k)[typeof plan[k] === "boolean" ? "checked" : "value"] = plan[k];
  $("draft").textContent = "Editing " + m + " · " + profile + " profile";
}
function load() {
  conversation = null;
  $("chat").replaceChildren();
  candidates = [];
  $("shared").checked = c.shared;
  $("theme").value = c.theme;
  theme(c.theme);
  options($("profile"), c.shared ? ["shared"] : FF.sites);
  if (!FF.sites.includes(profile)) profile = location.hash.slice(1);
  profile = c.shared ? "shared" : FF.sites.includes(profile) ? profile : "youtube";
  $("profile").value = profile;
  const p = c.profiles[profile];
  rules = structuredClone(p.schedule);
  $("base").value = p.mode;
  loadMode(p.mode);
  renderRules();
  historyRows();
  stats();
  if (view === "discover") renderPicks();
  if (view === "well") wellbeing();
}
function validPlan(plan) {
  if (
    plan.after &&
    (!/^([01]\d|2[0-3]):[0-5]\d$/.test(plan.after.time) || typeof plan.after.topic !== "string")
  )
    return false;
  return (
    Array.isArray(plan.keep) &&
    plan.keep.length <= 40 &&
    plan.keep.every(
      ([k, n]) =>
        typeof k === "string" && k.length <= 80 && FF.clean(k) && Number.isInteger(n) && n > 0,
    ) &&
    (!plan.keep.length || plan.keep.reduce((n, x) => n + x[1], 0) === 100) &&
    new Set(plan.keep.map((x) => FF.clean(x[0]))).size === plan.keep.length &&
    keys.every(
      (k) =>
        typeof plan[k] === typeof FF.preset("Custom")[k] &&
        (typeof plan[k] !== "string" || plan[k].length <= 2000),
    )
  );
}
function validRule(r) {
  return (
    modes.includes(r.mode) &&
    r.days.length > 0 &&
    r.days.every((d) => Number.isInteger(d) && d >= 0 && d < 7) &&
    [r.start, r.end].every(
      (t, i) => (i === 1 && t === "24:00") || /^([01]\d|2[0-3]):[0-5]\d$/.test(t),
    ) &&
    r.start < r.end &&
    [r.from, r.until].every(
      (d) => d === "" || (FF.dateKey(new Date(d + "T12:00")) === d && /^\d{4}-\d\d-\d\d$/.test(d)),
    ) &&
    (!r.from || !r.until || r.from <= r.until)
  );
}
$("schedule").onclick = () => {
  const r = Object.fromEntries(["start", "end", "from", "until"].map((k) => [k, $(k).value]));
  r.mode = $("scheduleMode").value;
  r.days = [...$("days").querySelectorAll("input:checked")].map((x) => +x.value);
  if (!validRule(r)) return notice("Check dates, days and start/end times.");
  rules.push(r);
  renderRules();
};
$("restart").onclick = () => {
  load();
  $("ask").value = "";
  $("previewNote").textContent = "";
};
$("clearTime").onclick = () => {
  after = null;
  $("timed").textContent = "";
  $("clearTime").hidden = true;
};
$("preview").onclick = () => {
  if (!$("ask").value.trim()) return notice("Enter a request first.");
  if (conversation?.rule) rules = rules.filter((r) => r !== conversation.rule);
  const text = $("ask").value;
  conversation = Coach.reply(text, conversation);
  const { plan, rule, summary } = conversation,
    notes = [];
  $("chat").append(node("div", text, "request"), node("div", summary, "reply"));
  $("ask").value = "";
  renderRules();
  loadMode("Custom", plan);
  if (rule) {
    if (validRule(rule)) {
      if (!rules.some((x) => JSON.stringify(x) === JSON.stringify(rule))) rules.push(rule);
      renderRules();
      notes.push("Review the added Custom schedule.");
    } else notes.push("Check the time range and add a valid schedule.");
  } else if (!notes.length) $("base").value = "Custom";
  $("previewNote").textContent =
    "Unsaved preview. " + (notes.join(" ") || "Check topics, default mode and percentages below.");
};
$("apply").onclick = async () => {
  const plan = {
    keep: [...$("weights").children].map((row) => [
      FF.clean(row.children[0].value),
      +row.children[1].value,
    ]),
  };
  for (const k of keys) plan[k] = $(k).type === "checkbox" ? $(k).checked : $(k).value;
  if (after) plan.after = after;
  if (!validPlan(plan))
    return notice(
      "Use unique topics with positive whole percentages totaling 100, or remove all topics.",
    );
  await send({ type: "plan", profile, mode, plan, base: $("base").value, schedule: rules });
  conversation = null;
  $("previewNote").textContent = "";
  notice("Saved " + mode + " · Default is " + $("base").value);
};
$("reset").onclick = () => {
  if (confirm("Clear all decisions and migrated scores for " + profile + "?"))
    send({ type: "reset", profile });
};
$("erase").onclick = async () => {
  if (confirm("Erase all FeedFix data on this device?")) {
    await send({ type: "erase" });
    location.reload();
  }
};
$("export").onclick = () => {
  const profiles = Object.fromEntries(
    Object.entries(c.profiles).map(([k, { mode, plans, schedule }]) => [
      k,
      { mode, plans, schedule },
    ]),
  );
  const a = node("a");
  a.download = "FeedFix-preferences.json";
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 2, profiles, shared: c.shared }, null, 2)], {
      type: "application/json",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("import").onchange = async (e) => {
  try {
    const file = e.target.files[0];
    if (!file || file.size > 500000) throw Error();
    const obj = JSON.parse(await file.text()),
      profiles = {};
    if (obj.version !== 2 || typeof obj.shared !== "boolean") throw Error();
    for (const k of ["shared", ...FF.sites]) {
      const { mode, plans, schedule } = obj.profiles[k];
      if (
        !modes.includes(mode) ||
        !modes.every((m) => validPlan(plans[m])) ||
        !Array.isArray(schedule) ||
        !schedule.every(validRule)
      )
        throw Error();
      profiles[k] = { mode, plans, schedule };
    }
    if (confirm("Replace all modes and schedules? Feedback and statistics will stay.")) {
      await send({ type: "replace", profiles, shared: obj.shared });
      location.reload();
    }
  } catch {
    notice("Choose a valid v2 preferences JSON file.");
  }
};
$("theme").onchange = (e) => send({ type: "settings", values: { theme: e.target.value } });
$("shared").onchange = async (e) => {
  await send({ type: "settings", values: { shared: e.target.checked } });
  c = await send({ type: "read" });
  load();
};
$("profile").onchange = (e) => {
  profile = e.target.value;
  load();
};
$("add").onclick = () => addWeight();
$("edit").onclick = () => show("editor");
$("mode").onchange = (e) => loadMode(e.target.value);
for (const id of ["mode", "scheduleMode", "base"]) options($(id), modes);
days.forEach((d, i) => {
  const label = node("label", d),
    box = node("input");
  box.type = "checkbox";
  box.value = i;
  box.checked = true;
  label.prepend(box);
  $("days").append(label);
});
document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => show(b.dataset.view)));
send({ type: "read" }).then((data) => {
  c = data;
  load();
  show(view);
  chrome.storage.onChanged.addListener((ch) => {
    if (ch.config?.newValue) {
      c = ch.config.newValue;
      theme(c.theme);
      historyRows();
    }
    if (view === "well") wellbeing();
    if (view === "overview") stats();
  });
});
$("collect").onclick = gather;
$("minutes").onchange = (e) =>
  send({ type: "settings", values: { breakMinutes: Number(e.target.value) } });
$("period").onchange = () => wellbeing();
async function wellbeing() {
  $("minutes").value = String(c.breakMinutes ?? 10);
  const { stats = {} } = await chrome.storage.local.get("stats");
  const begin = new Date();
  begin.setDate(begin.getDate() + 1 - Number($("period").value));
  const days = Object.entries(stats).filter(([d]) => d >= FF.dateKey(begin));
  const rows = days.flatMap(([, v]) => Object.values(v));
  $("totals").replaceChildren();
  for (const [k, name] of [
    ["screen", "Active"],
    ["watch", "Video playing"],
    ["ms", "Scrolling"],
    ["clips", "Short clips"],
  ]) {
    const box = node("div");
    box.append(
      node("small", name),
      node("strong", k === "clips" ? String(total(rows, k)) : duration(total(rows, k))),
    );
    $("totals").append(box);
  }
  chart(
    "daily",
    days.map(([d, r]) => [d, (total(Object.values(r), "screen") / 60000).toFixed(1)]),
  );
  $("times").replaceChildren();
  for (const site of FF.sites) {
    const r = days.map(([, v]) => v[site]).filter(Boolean);
    const line = node("div", "", "row entry");
    line.append(
      node("b", siteName(site)),
      node(
        "span",
        "Active " +
          duration(total(r, "screen")) +
          " · Video " +
          duration(total(r, "watch")) +
          " · Scroll " +
          duration(total(r, "ms")),
      ),
    );
    $("times").append(line);
  }
  $("breakCount").textContent = total(rows, "breaks") + " reminders shown in this period";
}

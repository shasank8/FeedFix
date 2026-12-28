importScripts("model.js");
const db = chrome.storage.local;
let queue = Promise.resolve();
async function handle(m) {
  const { config } = await db.get("config");
  const c = config || FF.migrate(await db.get(null));
  if (!config) {
    await db.set({ config: c });
    await db.remove(["enabled", "strict", "shorts", "keep", "block", "weights"]);
  }
  const p = c.profiles[m.profile];
  switch (m.type) {
    case "read":
      return c;
    case "settings":
      for (const k of ["shared", "enabled", "pause", "theme", "breakMinutes"])
        if (k in m.values) c[k] = m.values[k];
      break;
    case "plan":
      p.plans[m.mode] = m.plan;
      p.mode = m.base;
      p.schedule = m.schedule;
      break;
    case "mode":
      p.mode = m.mode;
      break;
    case "feedback":
      p.events.push({ ...m.event, key: crypto.randomUUID(), date: Date.now() });
      p.events = p.events.slice(-250);
      break;
    case "undo":
      if (m.key) p.events = p.events.filter((e) => e.key !== m.key);
      else p.events.pop();
      break;
    case "reset":
      p.events = [];
      p.legacy = {};
      break;
    case "replace":
      for (const [k, v] of Object.entries(m.profiles)) Object.assign(c.profiles[k], v);
      c.shared = m.shared;
      break;
    case "erase":
      await db.clear();
      await db.set({
        config: { ...FF.migrate(), enabled: false, generation: crypto.randomUUID() },
      });
      return;
    case "metrics": {
      if (!c.enabled || m.generation !== c.generation) return;
      const { stats = {} } = await db.get("stats");
      const day = FF.dateKey(new Date()),
        days = (stats[day] ??= {});
      const row = (days[m.site] ??= {
        seen: 0,
        hidden: 0,
        ms: 0,
        aligned: 0,
        topics: {},
        reasons: {},
      });
      for (const name of ["screen", "watch", "clips", "breaks"]) {
        row[name] = (row[name] || 0) + Math.max(0, Math.min(60000, m.attention?.[name] || 0));
      }
      row.ms += Math.max(0, Math.min(60000, m.ms || 0));
      for (const { topic, reason, aligned } of m.items || []) {
        row.seen++;
        row.aligned += Number(aligned);
        const k = "#" + topic;
        row.topics[k] = (row.topics[k] || 0) + 1;
        if (reason) {
          row.hidden++;
          row.reasons[reason] = (row.reasons[reason] || 0) + 1;
        }
      }
      await db.set({
        stats: Object.fromEntries(
          Object.entries(stats)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-30),
        ),
      });
      return;
    }
    default:
      throw Error("Unknown command");
  }
  await db.set({ config: c });
}
chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (
    s.tab &&
    !s.url?.startsWith(chrome.runtime.getURL("")) &&
    !["read", "feedback", "metrics", "undo"].includes(m.type)
  )
    return;
  queue = queue
    .then(() => handle(m))
    .then((value) => reply({ value }))
    .catch((e) => reply({ error: String(e) }));
  return true;
});

require("../vectors");
require("../semantic");
const test = require("node:test"),
  assert = require("node:assert/strict"),
  f = require("../model");
const item = (s, id = "x") => ({ id, a: f.analyze(s), site: "youtube", creator: "Jane" });
test("semantic topic, cosine and ambiguous words", () => {
  assert.equal(f.analyze("Debug a function in Python").topic, "coding");
  assert.equal(f.analyze("Python basics").topic, "coding");
  assert.equal(f.analyze("Java basics").topic, "coding");
  assert.equal(f.analyze("Python snake rescue").topic, "wildlife");
  assert.equal(f.analyze("Java coffee beans").topic, "coffee");
  assert.equal(f.analyze("neural networks with pytorch").topic, "ai");
  assert.equal(f.analyze("pytorch", false).topic, "other");
  assert.equal(f.cosine({ x: 1 }, { x: 1 }), 1);
  assert.equal(f.cosine({ x: 1 }, { y: 1 }), 0);
});
test("feedback is gradual and reversible", () => {
  const p = f.migrate().profiles.shared,
    plan = p.plans.Study;
  const x = item("Minecraft gameplay"),
    y = item("Minecraft gameplay guide", "b");
  const decide = () => f.decide(y, p, plan);
  const start = decide().relevance;
  p.events.push({ action: "less", v: x.a.v });
  assert.equal(decide().reason, "");
  assert.ok(decide().relevance < start);
  p.events.push({ action: "less", v: y.a.v });
  assert.equal(decide().reason, "Repeated feedback");
  p.events.splice(0, 1);
  assert.equal(decide().reason, "");
});
test("hide one item, block creator and topic, allow override", () => {
  const p = f.migrate().profiles.shared,
    x = item("Python programming"),
    y = item("Java programming", "y");
  const reason = (i) => f.decide(i, p, p.plans.Study).reason;
  p.events.push({ id: x.id, action: "hide" });
  assert.ok(reason(x));
  assert.equal(reason(y), "");
  p.events.push({ action: "creator", site: "youtube", value: "Jane" });
  assert.equal(reason(y), "Blocked creator");
  p.events.pop();
  p.events.push({ action: "topic", value: "coding" });
  assert.equal(reason(y), "Blocked topic");
  p.events.push({ id: y.id, action: "always" });
  assert.equal(reason(y), "");
});
test("v1 migration, persistence and profile isolation", () => {
  const c = f.migrate({
    keep: "AI, DSA",
    block: "cricket",
    strict: true,
    shorts: false,
    weights: { _game: -4 },
  });
  const { shared, youtube, facebook } = JSON.parse(JSON.stringify(c)).profiles;
  assert.equal(shared.legacy._game, -4);
  assert.deepEqual(shared.plans.Custom.keep, [
    ["ai", 50],
    ["dsa", 50],
  ]);
  assert.equal(shared.plans.Custom.shorts, false);
  youtube.plans.Study.block = "prank";
  assert.notEqual(facebook.plans.Study.block, "prank");
});
test("assistant preview, percentage weights and local schedule", () => {
  const { plan, notes } = f.assistant(
    "Show me 60% coding, 40% AI until exams. Reduce gaming, hide celebrity gossip and allow some entertainment on weekends.",
  );
  assert.deepEqual(plan.keep, [
    ["coding", 60],
    ["ai", 40],
  ]);
  assert.equal(plan.block, "celebrity gossip");
  assert.equal(plan.reduce, "gaming");
  assert.equal(plan.weekend, "entertainment");
  assert.ok(notes.length);
  const p = f.migrate().profiles.shared;
  assert.ok(f.decide(item("coding"), p, plan).relevance > f.decide(item("ai"), p, plan).relevance);
  p.schedule.push({
    mode: "Placement",
    start: "08:00",
    end: "12:00",
    days: [1],
    from: "2026-01-01",
    until: "2026-02-01",
  });
  assert.equal(f.active(p, new Date(2026, 0, 5, 9)), "Placement");
  assert.equal(f.active(p, new Date(2026, 0, 5, 12)), "Study");
});
test("bounded inference time and no external services", () => {
  const t = performance.now(),
    p = f.migrate().profiles.shared;
  for (let i = 0; i < 1000; i++) f.decide(item("Learn coding and DSA " + i), p, p.plans.Study);
  assert.ok(performance.now() - t < 3000);
  const fs = require("node:fs");
  for (const path of [
    "model.js",
    "worker.js",
    "feed.js",
    "dashboard.js",
    "popup.js",
    "ui.js",
    ...fs.readdirSync("adapters").map((k) => "adapters/" + k),
  ])
    assert.doesNotMatch(
      fs.readFileSync(path, "utf8"),
      /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|eval)\s*\(/,
    );
});
test("date and time preview creates weekday schedule", () => {
  const r = f.assistant("Show AI on weekdays from 09:00 to 12:30 until 2027-02-18");
  assert.deepEqual(r.rule, {
    mode: "Custom",
    days: [1, 2, 3, 4, 5],
    from: "",
    until: "2027-02-18",
    start: "09:00",
    end: "12:30",
  });
  assert.deepEqual(r.plan.keep, [["ai", 100]]);
});

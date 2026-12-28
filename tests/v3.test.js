const test = require("node:test"),
  assert = require("node:assert/strict");
require("../vectors");
require("../semantic");
require("../model");
require("../attention");
require("../coach");
test("semantic concepts extend the keyword model and can be disabled", () => {
  for (const [input, topic] of [
    ["wicket innings", "sports"],
    ["startup bootstrapping", "startup"],
    ["సినిమా", "entertainment"],
    ["नौकरी", "internships"],
  ])
    assert.equal(FF.analyze(input).topic, topic);
  assert.equal(FF.analyze("wicket innings", false).topic, "other");
  assert.ok(Semantic.dot(Semantic.embed("hiring"), Semantic.embed("campus recruiter")) > 0.5);
});
test("old feedback decays and explicit blocks persist", () => {
  const p = FF.migrate().profiles.shared,
    a = FF.analyze("minecraft"),
    x = { id: "1", a };
  const d = new Date(2026, 2, 5);
  for (let n = 0; n < 2; n++) p.events.push({ v: a.v, action: "less", date: +d });
  assert.ok(FF.decide(x, p, p.plans.Study, d).reason);
  d.setDate(d.getDate() + 100);
  assert.equal(FF.decide(x, p, p.plans.Study, d).reason, "");
  p.events.push({ action: "topic", value: "gaming" });
  assert.equal(FF.decide(x, p, p.plans.Study, d).reason, "Blocked topic");
});
test("coach preserves a scheduled goal during follow-ups", () => {
  const d = new Date(2026, 0, 1, 18);
  const initial = Coach.reply(
    "I have placements in 30 days. Prioritize DSA, Java, system design and interview experiences. Allow entertainment after 9 PM.",
    null,
    d,
  );
  const { plan, rule } = Coach.reply("also hide gaming", initial, d);
  assert.equal(plan.keep.length, 4);
  assert.equal(plan.block, "gaming");
  assert.equal(rule.until, "2026-01-30");
  const p = FF.migrate().profiles.shared;
  const x = { a: FF.analyze("music concert") };
  assert.equal(FF.decide(x, p, plan, d).reason, "Before allowed time");
  d.setHours(22);
  assert.equal(FF.decide(x, p, plan, d).reason, "");
});
test("watch time excludes stalls, seeking, idle gaps and background playback", () => {
  const t = new Attention(),
    v = { currentTime: 0, readyState: 4, playbackRate: 1 };
  const sample = (n, active = true) => t.sample(n, active, [v], 70000, "/shorts/one", 10);
  sample(0);
  v.currentTime++;
  const x = sample(1000);
  assert.equal(x.watch, 1000);
  assert.equal(x.screen, 1000);
  assert.equal(x.clips, 1);
  assert.equal(sample(2000).watch, 0);
  v.currentTime = 505;
  assert.equal(sample(3000).watch, 0);
  v.currentTime++;
  assert.equal(sample(4000, false).watch, 0);
  assert.equal(sample(8000).screen, 0);
});
test("reminders require accumulated scrolling, reset after a break", () => {
  const t = new Attention();
  for (let i = 1; i <= 59; i++) t.moved(i * 1000, 1000);
  assert.equal(t.sample(59000, true, [], 0, null, 1).prompt, false);
  t.moved(60000, 1000);
  assert.equal(t.sample(60000, true, [], 0, null, 1).prompt, true);
  t.moved(61000, 1000);
  t.moved(120000, 1000);
  assert.equal(t.scroll, 1000);
});

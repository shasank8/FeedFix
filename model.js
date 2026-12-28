// Local nearest-centroid classifier. Each row supplies short training examples.
globalThis.FF = (() => {
  const examples = {
    coding:
      "debug a function in python javascript java rust c++|build web apps with react sql html css|leetcode dsa algorithms software engineering programming|python basics java programming|git github compiler code api development",
    "computer science":
      "operating systems dbms data structures|computer networks cse sorting graphs complexity",
    ai: "train neural networks with pytorch|machine learning deep learning artificial intelligence|chatgpt llm claude gemini generative models embeddings agents transformers",
    internships:
      "internship hiring placements careers resume|interview preparation recruiter jobs fresher",
    study: "exam revision lecture calculus tutorial|homework college notes mathematics study",
    wildlife: "snake reptile zoo|wildlife rescue jungle animals venomous cobra",
    coffee: "coffee beans espresso latte roast",
    gaming: "gameplay gaming minecraft fortnite valorant esports gamer",
    entertainment: "music movies comedy cinema song trailer concert entertainment",
    "celebrity gossip": "celebrity gossip drama paparazzi scandals",
    startup:
      "founder startup venture capital fundraising pitch|entrepreneurship business saas investors",
    fitness: "gym workout bodybuilding strength exercise fitness",
    sports: "cricket ipl football soccer highlights match tournament",
    prank: "pranks prank",
  };
  const clean = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/#(?=\p{L})/gu, " ")
      .replace(/[^\p{L}\p{M}\d+#]+/gu, " ")
      .trim();
  const list = (s) => [...new Set(s.split(/[,\n]/).map(clean).filter(Boolean))].slice(0, 40);
  const words = (s) =>
    [
      ...new Set(
        clean(s)
          .split(" ")
          .filter(
            (x) =>
              x.length > 1 &&
              !/^(this|with|that|from|into|for|and|the|you|how|your|more|like|what|to|is|on|of|an|in|by|are|my|video|views|new|why|ago)$/.test(
                x,
              ),
          ),
      ),
    ].slice(0, 60);
  function cosine(a, b) {
    let d = 0,
      x = 0,
      y = 0;
    for (const k in a) {
      x += a[k] ** 2;
      d += a[k] * (b[k] || 0);
    }
    for (const k in b) y += b[k] ** 2;
    return d / Math.sqrt(x * y) || 0;
  }
  const vector = (tokens) => Object.fromEntries(tokens.map((w) => ["_" + w, 1]));
  const centers = Object.entries(examples).map(([k, v]) => {
    const c = vector(words(k));
    for (const row of v.split("|")) for (const w of words(row)) c["_" + w] = (c["_" + w] || 0) + 1;
    return [k, c];
  });
  function analyze(text, semantic = true) {
    const line = " " + clean(text) + " ",
      tokens = words(text),
      v = vector(tokens);
    if (/\b(snake|reptile|cobra|zoo|wildlife)\b/.test(line)) delete v._python;
    if (/\b(espresso|coffee|latte|beans)\b/.test(line)) delete v._java;
    const latent =
      semantic && globalThis.Semantic
        ? Semantic.classify(
            Object.keys(v)
              .map((k) => k.slice(1))
              .join(" "),
          )
        : {};
    const best = Math.max(0, ...Object.values(latent));
    const scores = centers
      .map(([k, c]) => [
        k,
        line.includes(" " + k + " ")
          ? 1
          : semantic
            ? Math.max(cosine(v, c), latent[k] >= Math.max(0.45, best * 0.9) ? latent[k] * 0.65 : 0)
            : 0,
      ])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
    const topic = scores[0]?.[0] || "other";
    const confidence = Math.round(100 * Math.min(1, (scores[0]?.[1] || 0) * 2.4));
    if (topic !== "other") v["@" + topic] = 2;
    return { line, topic, confidence, v, scores };
  }
  const matches = (a, k) =>
    !!clean(k) &&
    !(clean(k) === "python" && a.topic === "wildlife") &&
    !(clean(k) === "java" && a.topic === "coffee") &&
    (a.line.includes(" " + clean(k) + " ") ||
      a.scores.some(([t, n]) => t === clean(k) && (t === a.topic || n >= 0.18)));
  const modes = {
    Study: "coding, computer science, ai, internships, study",
    Placement: "internships, coding, computer science",
    Startup: "startup, ai, coding",
    Focus: "study, coding",
    Entertainment: "entertainment, gaming, sports",
    Custom: "",
  };
  const sites = ["youtube", "instagram", "facebook"];
  const dateKey = (d) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  function preset(mode) {
    const topics = list(modes[mode]);
    return {
      keep: topics.map((k, i) => [
        k,
        Math.floor(100 / topics.length) + (i < 100 % topics.length ? 1 : 0),
      ]),
      block: mode === "Entertainment" ? "" : "celebrity gossip, prank, brainrot",
      reduce: "",
      weekend: "",
      strict: mode === "Focus",
      shorts: mode !== "Entertainment",
      rank: false,
      semantic: true,
    };
  }
  function profile() {
    return {
      mode: "Study",
      plans: Object.fromEntries(Object.keys(modes).map((m) => [m, preset(m)])),
      schedule: [],
      events: [],
      legacy: {},
    };
  }
  function migrate(old = {}) {
    const profiles = Object.fromEntries(["shared", ...sites].map((s) => [s, profile()]));
    const p = profiles.shared;
    if (typeof old.keep === "string") {
      p.mode = "Custom";
      const topics = list(old.keep);
      p.plans.Custom = {
        ...preset("Custom"),
        keep: topics.map((k, i) => [
          k,
          Math.floor(100 / topics.length) + (i < 100 % topics.length ? 1 : 0),
        ]),
        block: old.block || "",
        strict: !!old.strict,
        shorts: old.shorts !== false,
      };
      p.legacy = old.weights || {};
    }
    return {
      version: 2,
      profiles,
      shared: true,
      enabled: old.enabled !== false,
      pause: 0,
      theme: "auto",
    };
  }
  function active(p, d = new Date()) {
    const day = dateKey(d),
      time = d.toTimeString().slice(0, 5);
    return (
      p.schedule.findLast(
        (r) =>
          (!r.from || day >= r.from) &&
          (!r.until || day <= r.until) &&
          r.days.includes(d.getDay()) &&
          time >= r.start &&
          time < r.end,
      )?.mode || p.mode
    );
  }
  function decide(item, p, plan, d = new Date()) {
    const a = item.a,
      events = p.events;
    let topic = a.topic;
    const target = plan.keep.filter(([k]) => matches(a, k)).sort((a, b) => b[1] - a[1])[0];
    if (target) topic = target[0];
    const timed = plan.after && matches(a, plan.after.topic);
    const late = timed && d.toTimeString().slice(0, 5) >= plan.after.time;
    const weekend =
      late || ([0, 6].includes(d.getDay()) && list(plan.weekend).some((k) => matches(a, k)));
    let score = 0;
    for (const [k, n] of Object.entries(a.v))
      score += Math.max(-0.2, Math.min(0.2, p.legacy[k] || 0)) * n;
    score = Math.max(-0.45, Math.min(0.45, score));
    let neg = 0;
    for (const e of events)
      if (e.v) {
        const sim = cosine(a.v, e.v);
        if (sim >= 0.24) {
          score +=
            sim *
            Math.pow(0.5, Math.max(0, d.getTime() - (e.date || d.getTime())) / 2592000000) *
            (e.action === "more" ? 1 : -1);
          if (e.action === "less") neg++;
        }
      }
    const reduced = list(plan.reduce).some((k) => matches(a, k));
    const relevance = Math.round(
      Math.max(
        0,
        Math.min(
          100,
          35 + (target?.[1] || 0) * 0.6 + score * 16 - (reduced ? 24 : 0) + (weekend ? 20 : 0),
        ),
      ),
    );
    const override = events.findLast(
      (e) => e.id === item.id && ["always", "hide"].includes(e.action),
    );
    const blocked =
      list(plan.block).find((k) => matches(a, k)) ||
      events.find((e) => e.action === "topic" && matches(a, e.value))?.value;
    const creator =
      item.creator &&
      events.some(
        (e) => e.action === "creator" && e.value === item.creator && e.site === item.site,
      );
    let reason = "";
    if (override) reason = override.action === "hide" ? "Hidden individually" : "";
    else if (creator) reason = "Blocked creator";
    else if (plan.shorts && item.short) reason = "Shorts / Reels";
    else if (blocked) reason = "Blocked topic";
    else if (timed && !late) reason = "Before allowed time";
    else if (!target && !weekend && a.line.trim()) {
      if (neg >= 2 && score <= -0.95) reason = "Repeated feedback";
      else if (plan.strict && plan.keep.length && score < 0.55) reason = "Outside preferred topics";
    }
    return {
      topic,
      confidence: a.confidence,
      relevance,
      reason,
      detail:
        reason === "Blocked topic" ? blocked : reason === "Blocked creator" ? item.creator : "",
      aligned: !!target && !reason,
    };
  }
  function assistant(input) {
    const plan = preset("Custom"),
      wanted = [],
      notes = [];
    plan.block = "";
    let op = "show",
      rule = null;
    const date = input.match(/\buntil\s+(\d{4}-\d\d-\d\d)\b/i);
    const times = input.match(
      /\bfrom\s+([01]\d|2[0-3]):([0-5]\d)\s+to\s+([01]\d|2[0-3]):([0-5]\d)\b/i,
    );
    const weekdays = /\bon weekdays\b/i.test(input);
    if (date || times || weekdays) {
      rule = {
        mode: "Custom",
        days: weekdays ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6],
        from: "",
        until: date?.[1] || "",
        start: times ? times[1] + ":" + times[2] : "00:00",
        end: times ? times[3] + ":" + times[4] : "24:00",
      };
      for (const phrase of [date?.[0], times?.[0], /on weekdays/i])
        if (phrase) input = input.replace(phrase, "");
    }
    for (let raw of input
      .toLowerCase()
      .replace(/\b(show|reduce|hide|block|allow|prefer|avoid|less|more)\b/g, ", $1")
      .split(/[,.;\n]|\band\b/)) {
      let s = raw.trim();
      if (!s) continue;
      const verb = s.match(/^(show|prefer|more|reduce|less|hide|avoid|block|allow)\b/);
      if (verb) {
        op = verb[0];
        s = s.slice(op.length);
      }
      const weekend = /weekends?/.test(s);
      if (/\b(until|during|after|before)\b/.test(s))
        notes.push("Set the exact dates below for this time limit.");
      const n = s.match(/(\d+)\s*%/);
      s = clean(
        s
          .replace(/\b(until|during|after|before)\b.*/, "")
          .replace(/\d+\s*%/g, "")
          .replace(/\b(me|some|content|videos?|posts?|on weekends?|only|please|of)\b/g, ""),
      );
      if (!s) continue;
      if (weekend && op === "allow") plan.weekend += s + ", ";
      else if (["hide", "avoid", "block"].includes(op)) plan.block += ", " + s;
      else if (["reduce", "less"].includes(op)) {
        plan.reduce += s + ", ";
        plan.rank = true;
      } else wanted.push([s, n ? +n[1] : null]);
    }
    if (wanted.length) {
      let left = Math.max(0, 100 - wanted.reduce((sum, [, n]) => sum + (n || 0), 0)),
        count = wanted.filter(([, n]) => n === null).length;
      plan.keep = wanted.map(([k, n]) => {
        if (n === null) {
          n = Math.floor(left / count--);
          left -= n;
        }
        return [k, n];
      });
    }
    plan.block = list(plan.block).join(", ");
    for (const k of ["reduce", "weekend"]) plan[k] = list(plan[k]).join(", ");
    return { plan, notes, rule };
  }
  return {
    analyze,
    cosine,
    clean,
    list,
    decide,
    migrate,
    preset,
    modes,
    sites,
    active,
    dateKey,
    assistant,
  };
})();
if (typeof module !== "undefined") module.exports = FF;

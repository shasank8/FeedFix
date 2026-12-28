// Interpret follow-ups against the editable draft, never against browser history.
globalThis.Coach = {
  reply(input, previous, now = new Date()) {
    let s = input.trim();
    const follow =
      /^(also|add|remove|instead|and |make |change |hide |reduce |block |allow )/i.test(s) &&
      previous;
    const days = Number(s.match(/(?:in|for)\s+(\d{1,3})\s+days?/i)?.[1]);
    const after = s.match(/allow\s+(.+?)\s+after\s+(\d{1,2})(?::(\d\d))?\s*(am|pm)\b/i);
    const notes = [];
    let limit = null;
    if (after && +after[2] >= 1 && +after[2] <= 12 && +(after[3] || 0) < 60) {
      const time =
        String((+after[2] % 12) + (after[4].toLowerCase() === "pm" ? 12 : 0)).padStart(2, "0") +
        ":" +
        (after[3] || "00");
      limit = { topic: FF.clean(after[1]), time };
      s = s.replace(after[0], "");
    }
    const goal = s.match(/(?:placements?|interviews?|exams?|startup|study|fitness)/i)?.[0];
    s = s
      .replace(/(?:in|for)\s+\d{1,3}\s+days?/gi, "")
      .replace(/.*?\b(?:prioriti[sz]e|focus on|i want to see|give me|recommend)\b/i, "Show ")
      .replace(/^(also|instead|and|add|make it|change to)\s+/i, "")
      .trim();
    if (!/^show/i.test(s) && goal && /^(i have|help me|prepare me|i am|i'm)/i.test(s)) {
      const topic = FF.analyze(input).topic;
      s =
        "Show " +
        (/placement|interview/i.test(goal)
          ? "DSA, internships, system design, Java"
          : topic === "other"
            ? "study"
            : topic);
    }
    const parsed = FF.assistant(s);
    const plan = follow ? structuredClone(previous.plan) : parsed.plan;
    if (follow) {
      for (const k of ["block", "reduce", "weekend"])
        plan[k] = FF.list(plan[k] + "," + parsed.plan[k]).join(", ");
      if (/^remove /i.test(s)) plan.keep = plan.keep.filter(([k]) => k !== FF.clean(s.slice(7)));
      else if (parsed.plan.keep.length) {
        const merged = new Map([...plan.keep, ...parsed.plan.keep]);
        plan.keep = [...merged];
      }
      if (plan.keep.length && !s.includes("%"))
        plan.keep = plan.keep.map(([k], i, all) => [
          k,
          Math.floor(100 / all.length) + (i < 100 % all.length ? 1 : 0),
        ]);
      if (parsed.plan.reduce) plan.rank = true;
    }
    if (limit) {
      plan.after = limit;
      notes.push(limit.topic + " is held until " + limit.time + " each day.");
    }
    let rule = parsed.rule || (follow ? previous.rule : null);
    if (days) {
      const end = new Date(now);
      end.setDate(end.getDate() + days - 1);
      rule = {
        mode: "Custom",
        days: [0, 1, 2, 3, 4, 5, 6],
        start: "00:00",
        end: "24:00",
        ...rule,
        from: FF.dateKey(now),
        until: FF.dateKey(end),
      };
    }
    if (rule)
      notes.push(
        "Custom schedule " +
          (rule.from || "today") +
          " – " +
          (rule.until || "ongoing") +
          ", " +
          rule.start +
          "–" +
          rule.end +
          ".",
      );
    const summary = [
      plan.keep.map(([k, n]) => k + " " + n + "%").join(", "),
      plan.block && "Hide " + plan.block,
      plan.reduce && "Reduce " + plan.reduce,
      plan.weekend && "Allow weekends " + plan.weekend,
      ...notes,
      ...parsed.notes,
    ]
      .filter(Boolean)
      .join(" · ");
    return { plan, rule, summary: summary || "Try “Show coding and AI”." };
  },
};

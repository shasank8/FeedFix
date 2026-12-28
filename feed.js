(() => {
  const site = location.hostname.split(".")[1],
    adapter = FF.adapters[site];
  const send = (m) =>
    chrome.runtime.sendMessage(m).then((r) => {
      if (r?.error) throw Error(r.error);
      return r?.value;
    });
  const focus = new Attention();
  let activity = performance.now(),
    attention = {},
    reminder;
  for (const name of ["pointerdown", "keydown", "wheel", "touchstart", "pointermove"])
    document.addEventListener(
      name,
      (e) => {
        if (e.isTrusted) activity = performance.now();
      },
      { passive: true, capture: true },
    );
  function remind() {
    reminder?.remove();
    reminder = document.createElement("aside");
    reminder.setAttribute("role", "status");
    reminder.style.cssText =
      "position:fixed;right:20px;bottom:20px;max-width:320px;padding:20px;background:#103e38;color:#fff;font:15px/1.5 system-ui;border-radius:18px;z-index:2147483647";
    reminder.textContent =
      "FeedFix · " + config.breakMinutes + " min of scrolling. Time to look away?";
    const b = document.createElement("button");
    b.textContent = "Dismiss";
    b.style.cssText =
      "display:block;margin-top:10px;padding:8px 14px;border-radius:10px;background:#c9f581;color:#12332d;cursor:pointer";
    b.onclick = () => reminder.remove();
    reminder.append(b);
    document.body.append(reminder);
  }
  function tick() {
    const now = performance.now();
    const active = !paused && document.hasFocus() && !document.hidden;
    const media = active
      ? [...document.querySelectorAll("video")].filter((v) => {
          const r = v.getBoundingClientRect();
          return (
            !v.paused &&
            r.width >= 100 &&
            r.height >= 70 &&
            r.bottom > 0 &&
            r.top < innerHeight &&
            r.left < innerWidth &&
            r.right > 0
          );
        })
      : [];
    const result = focus.sample(
      now,
      active,
      media,
      now - activity,
      /^\/(shorts|reels?)\//.test(location.pathname) ? location.pathname : null,
      config?.breakMinutes ?? 10,
    );
    for (const k of ["screen", "watch", "clips"])
      if (result[k]) attention[k] = (attention[k] || 0) + result[k];
    if (result.prompt) {
      attention.breaks = (attention.breaks || 0) + 1;
      remind();
    }
  }
  const records = new Map(),
    seen = new Set(),
    pending = new Set(),
    cache = new Map();
  let config,
    profile,
    p,
    plan,
    stamp = "",
    timer,
    items = [],
    ms = 0,
    last = 0,
    route = location.pathname,
    paused = true;
  const supported = () =>
    site === "youtube"
      ? /^\/($|watch$|results$|feed\/|shorts\/)/.test(location.pathname)
      : /^\/($|home.php|explore\/|reels?\/|watch\/|search\/)/.test(location.pathname);
  function hash(s) {
    let a = 2166136261,
      b = 5381;
    for (const c of s) {
      a = Math.imul(a ^ c.charCodeAt(0), 16777619);
      b = Math.imul(b, 33) ^ c.charCodeAt(0);
    }
    return site + ":" + a + ":" + b;
  }
  function clear(el) {
    const r = records.get(el);
    if (!r) return;
    r.host.remove();
    for (const [key, value, priority] of r.before) el.style.setProperty(key, value, priority);
    records.delete(el);
  }
  function draw(el, item, result) {
    const { reason, topic, confidence, relevance, detail } = result;
    const host = document.createElement("div");
    host.dataset.feedfix = "2";
    const shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent =
      ":host{display:block;width:100%;flex:0 0 100%;box-sizing:border-box}div{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font:12px/1.45 system-ui;padding:6px;color:#568e83}button{background:#e3f6ef;color:#124a40;border:1px solid #95cbbd;border-radius:12px;font:inherit;padding:3px 8px;cursor:pointer}button:hover{background:#c1efdf}button:focus-visible{outline:3px solid #5284ed}[hidden]{display:none}span{color:#18554d;background:#e3f6ef;padding:4px;border-radius:4px}";
    const bar = document.createElement("div"),
      extra = document.createElement("div");
    extra.hidden = true;
    shadow.append(style, bar, extra);
    const before = ["display", "order", "flex-direction"].map((k) => [
      k,
      el.style.getPropertyValue(k),
      el.style.getPropertyPriority(k),
    ]);
    const r = { host, before, item, result, hidden: !!reason };
    records.set(el, r);
    const message = document.createElement("span");
    message.textContent = reason || topic + " · " + relevance + "/100";
    message.title = "Estimated relevance. Topic confidence " + confidence + "%.";
    bar.append(message);
    const btn = (parent, label, fn) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = async (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!e.isTrusted) return;
        try {
          await fn(b);
        } catch {
          message.textContent = "Reload the page to reconnect";
        }
      };
      parent.append(b);
    };
    const feedback = (action, value = "") => {
      const event = { action, id: item.id, site, value, topic, caption: item.text.slice(0, 70) };
      if (action === "more" || action === "less") event.v = item.a.v;
      return send({ type: "feedback", profile, event }).then(() => {
        const toast = document.createElement("div");
        toast.dataset.feedfix = "2";
        toast.style.cssText =
          "position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#103e38;color:white;padding:12px 20px;border-radius:12px;font:14px system-ui";
        toast.setAttribute("role", "status");
        toast.textContent =
          action === "less"
            ? "Lowered relevance. Related posts can still appear. "
            : "FeedFix saved your decision. ";
        btn(toast, "Undo last", () => {
          toast.remove();
          return send({ type: "undo", profile });
        });
        document.querySelectorAll("[data-feedfix-toast]").forEach((x) => x.remove());
        toast.dataset.feedfixToast = "";
        document.body.append(toast);
        setTimeout(() => toast.remove(), 3500);
      });
    };
    if (reason) {
      el.style.setProperty("display", "none", "important");
      btn(bar, "Show", (b) => {
        r.hidden = !r.hidden;
        el.style.setProperty(
          "display",
          r.hidden ? "none" : before[0][1],
          r.hidden ? "important" : before[0][2],
        );
        b.textContent = r.hidden ? "Show" : "Hide";
      });
      btn(bar, "Why was this hidden?", () => {
        message.textContent =
          reason + " · " + (detail || topic) + " · topic estimate " + confidence + "%";
      });
    } else {
      btn(bar, "Hide this post", () => feedback("hide"));
      btn(bar, "Less like this", () => feedback("less"));
    }
    btn(bar, "FeedFix ⋯", () => {
      extra.hidden = !extra.hidden;
    });
    btn(extra, "More like this", () => feedback("more"));
    btn(extra, "Always show", () => feedback("always"));
    btn(extra, "Block topic", () => {
      const value = FF.clean(
        prompt("Topic to block in this profile", topic === "other" ? "" : topic),
      ).slice(0, 80);
      if (value) return feedback("topic", value);
    });
    if (item.creator) btn(extra, "Block creator", () => feedback("creator", item.creator));
    if (p.events.length)
      btn(reason ? bar : extra, "Undo last", () => send({ type: "undo", profile }));
    if (site === "youtube" && !reason) {
      el.style.setProperty("flex-direction", "column", "important");
      if (plan.rank && el.matches("ytd-rich-item-renderer"))
        el.style.setProperty("order", String(100 - relevance), "important");
      el.append(host);
    } else el.before(host);
  }
  function inspect(el) {
    if (!el.isConnected || paused) return clear(el);
    const data = adapter.read(el);
    const text = data?.text?.trim().slice(0, 900);
    if (!text) return clear(el);
    const creator = data.creator?.trim().slice(0, 90) || "";
    const id = hash(data.shelf ? "shorts-shelf" : data.link || creator + "|" + text);
    const old = records.get(el);
    if (
      old?.host.isConnected &&
      old.item.id === id &&
      old.item.text === text &&
      old.item.creator === creator &&
      old.item.short === data.short
    )
      return;
    clear(el);
    if (!cache.has(text)) {
      cache.set(text, FF.analyze(text, plan.semantic));
      if (cache.size > 600) cache.delete(cache.keys().next().value);
    }
    const item = {
      id,
      link: data.link,
      text,
      site,
      creator,
      a: cache.get(text),
      short: data.short,
    };
    const result = FF.decide(item, p, plan);
    if (data.shelf && !result.reason) return;
    draw(el, item, result);
    if (!seen.has(id)) {
      seen.add(id);
      if (seen.size > 3000) seen.delete(seen.values().next().value);
      items.push({ topic: result.topic, aligned: result.aligned, reason: result.reason });
    }
  }
  function flush() {
    if (!config || (!items.length && !ms && !Object.keys(attention).length)) return;
    const batch = items;
    items = [];
    const elapsed = ms;
    ms = 0;
    send({
      type: "metrics",
      generation: config.generation,
      site,
      attention,
      items: batch,
      ms: elapsed,
    }).catch(() => {});
    attention = {};
  }
  function scroll(e) {
    if (!e.isTrusted || paused || document.hidden || !document.hasFocus()) return;
    const now = performance.now();
    activity = now;
    if (last && now - last < 1500) {
      ms += Math.round(now - last);
      focus.moved(now, now - last);
    }
    last = now;
  }
  document.addEventListener("scroll", scroll, { capture: true, passive: true });
  window.addEventListener("blur", () => {
    last = 0;
    focus.last = null;
    focus.scroll = 0;
    flush();
  });
  window.addEventListener("pagehide", flush);
  function run() {
    timer = 0;
    for (const [el, r] of records)
      if (!el.isConnected) clear(el);
      else if (!r.host.isConnected) pending.add(el);
    let n = 0;
    for (const el of pending) {
      pending.delete(el);
      inspect(el);
      if (++n >= 50) break;
    }
    if (pending.size) schedule();
  }
  function schedule() {
    if (!timer) timer = setTimeout(run, 100);
  }
  function update(force = false) {
    if (!config) return;
    profile = config.shared ? "shared" : site;
    p = config.profiles[profile];
    const mode = FF.active(p);
    paused = !supported() || !config.enabled || config.pause > Date.now();
    const key = location.pathname + mode + paused + new Date().getDay();
    if (!force && stamp === key) return;
    if (paused) {
      focus.reset();
      reminder?.remove();
    }
    stamp = key;
    route = location.pathname;
    last = 0;
    plan = p.plans[mode];
    pending.clear();
    cache.clear();
    for (const el of records.keys()) clear(el);
    if (!paused) {
      document.querySelectorAll(adapter.selector).forEach((el) => pending.add(el));
      schedule();
    }
  }
  const observer = new MutationObserver((changes) => {
    if (route !== location.pathname) update();
    if (paused) return;
    for (const m of changes) {
      const target = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      const parent = target?.closest(adapter.selector);
      if (parent) pending.add(parent);
      for (const node of m.addedNodes)
        if (node.nodeType === 1 && !node.dataset.feedfix) {
          if (node.matches(adapter.selector)) pending.add(node);
          else if (!parent)
            node.querySelectorAll(adapter.selector).forEach((el) => pending.add(el));
        }
    }
    schedule();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["href"],
  });
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.config) {
      if (!changes.config.newValue) {
        items = [];
        ms = 0;
        seen.clear();
        return;
      }
      if (config?.generation !== changes.config.newValue.generation) {
        attention = {};
        focus.reset();
      }
      config = changes.config.newValue;
      update(true);
    }
  });
  chrome.runtime.onMessage.addListener((m, s, reply) => {
    if (m.type === "candidates") {
      if (site !== "youtube" || paused) {
        reply([]);
        return;
      }
      reply(
        [...records.values()]
          .filter((r) => !r.hidden && /^\/watch\?v=[\w-]{11}$/.test(r.item.link))
          .slice(0, 100)
          .map(({ item }) => ({
            id: item.id,
            text: item.text,
            site,
            creator: item.creator,
            url: "https://www.youtube.com" + item.link,
          })),
      );
      return;
    }
    if (m.type === "status") {
      flush();
      reply({
        site,
        hidden: [...records.values()].filter((r) => r.hidden).length,
        count: records.size,
      });
    }
  });
  send({ type: "read" }).then((c) => {
    config = c;
    update(true);
  });
  const interval = setInterval(() => {
    if (!chrome.runtime.id) {
      observer.disconnect();
      clearInterval(interval);
      for (const el of records.keys()) clear(el);
      return;
    }
    update();
    tick();
    flush();
  }, 1000);
})();

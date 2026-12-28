// The starter library is bundled, with no network requests until a link is opened.
const library = [
  ["Python programming tutorial", "https://docs.python.org/3/tutorial/"],
  [
    "Web development · HTML, CSS and JavaScript",
    "https://developer.mozilla.org/en-US/docs/Learn_web_development",
  ],
  ["Java programming fundamentals", "https://dev.java/learn/"],
  ["DSA · Algorithms, graphs and data structures", "https://cp-algorithms.com/"],
  ["System design interview preparation", "https://github.com/donnemartin/system-design-primer"],
  ["Computer science · Operating systems", "https://pages.cs.wisc.edu/~remzi/OSTEP/"],
  ["Coding practice · JavaScript exercises", "https://javascript.info/"],
  [
    "AI · Machine learning crash course",
    "https://developers.google.com/machine-learning/crash-course",
  ],
  ["AI · Deep learning and neural networks", "https://course.fast.ai/"],
  ["Internships · Open source mentorship", "https://summerofcode.withgoogle.com/"],
  ["Study · Mathematics and science", "https://www.khanacademy.org/"],
  ["Startup · Founders and business", "https://www.startupschool.org/"],
  ["Study · College courses and lectures", "https://ocw.mit.edu/"],
  ["Entertainment · Live music sessions", "https://www.npr.org/series/tiny-desk-concerts/"],
].map(([text, url]) => ({ url, text, site: "library", creator: new URL(url).hostname, id: url }));
let candidates = [];
async function gather() {
  const tabs = await chrome.tabs.query({});
  const groups = await Promise.all(
    tabs.map((t) => chrome.tabs.sendMessage(t.id, { type: "candidates" }).catch(() => [])),
  );
  candidates = groups
    .flat()
    .filter((x) => x && /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(x.url))
    .slice(0, 400);
  renderPicks();
}
function renderPicks() {
  const root = $("picks");
  root.replaceChildren();
  const p = c.profiles[profile],
    plan = p.plans[FF.active(p)];
  const rows = [],
    used = new Set();
  for (const x of [...candidates, ...library]) {
    if (used.has(x.url) || used.has(FF.clean(x.text))) continue;
    const a = FF.analyze(x.text, plan.semantic),
      result = FF.decide({ ...x, a }, p, plan);
    if (result.reason) continue;
    used.add(x.url);
    used.add(FF.clean(x.text));
    rows.push({ ...x, ...result });
  }
  const counts = new Map();
  const score = (x) => x.relevance - (counts.get(x.topic) || 0) * 8;
  while (rows.length && root.children.length < 24) {
    rows.sort((a, b) => score(b) - score(a));
    const x = rows.shift();
    counts.set(x.topic, 1 + (counts.get(x.topic) || 0));
    const card = node("section"),
      link = node("a", x.text.slice(0, 150));
    link.href = x.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    card.append(
      node("small", (x.creator || "YouTube") + " · " + x.relevance + "/100"),
      link,
      node("span", x.topic + " · " + (x.aligned ? "Preferred topic" : "Explore"), "tag"),
    );
    root.append(card);
  }
  if (!root.children.length)
    root.textContent = "No matches in this mode. Try adding videos from open YouTube tabs.";
  $("sourceCount").textContent =
    candidates.length + " video candidates · " + library.length + " starter resources";
}

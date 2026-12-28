// Rebuild sparse text data into low-rank LSA word vectors. No dependencies.
const fs = require("node:fs");
const groups = {
  coding:
    "programming coder developer coding सॉफ्टवेयर कोडिंग ప్రోగ్రామింగ్ కోడింగ్|coding software developer build apps frontend backend source code|programming debugging syntax bug compiler functions variables loops python javascript java rust|coding software engineer web development frontend html css react backend node database|developer programming github git repositories open source projects",
  "computer science":
    "computer science dsa algorithms recursion dynamic programming leetcode competitive coding|dsa data structures sorting trees graphs arrays complexity algorithms|computer science operating systems networks architecture distributed databases dbms sql system design|dsa interview coding problems algorithms डीएसए డీఎస్ఏ",
  ai: "ai artificial intelligence machine learning deep neural networks training models|ai large language models llm generative chatbot chatgpt gemini prompts transformers embeddings rag agents|machine learning neural networks pytorch tensors supervised regression classification dataset prediction|ai robotics computer vision artificial intelligence ఏఐ एआई",
  internships:
    "internships placement interview hiring careers recruiter jobs नौकरी ఉద్యోగం|internships application cv resume hiring recruitment fresher campus placements job vacancy|internship interview preparation coding assessment mock interviews experience placement careers",
  study:
    "study exams revision students coursework school homework syllabus textbook lessons చదువు परीक्षा पढ़ाई పరీక్ష|study learning lecture science exam physics chemistry mathematics calculus education notes college",
  gaming:
    "gaming games video games gamer esports gameplay livestream walkthrough गेमिंग గేమింగ్|games gaming valorant minecraft fortnite pubg freefire bgmi multiplayer console speedrun",
  entertainment:
    "entertainment comedy cinema memes jokes funny हास्य मनोरंजन వినోదం|entertainment film movie trailer actor scene cinema movies సినిమా फिल्म बॉलीवुड|entertainment music concert song playlist album lyrics songs పాటలు संगीत गाने",
  sports:
    "sports world cup cricket batting wicket innings ipl match highlights क्रिकेट క్రికెట్|sports football soccer tournament premier league championship match live",
  fitness:
    "fitness health workout exercise yoga weightlifting muscle training gym nutrition व्यायाम ఫిట్నెస్",
  startup:
    "startup entrepreneur venture founder founders company pitch funding bootstrapping investors|startup business marketing entrepreneurship product saas sales revenue customers fundraising",
  wildlife: "wildlife animals reptile snake jungle cobra zoo rescue वन्यजीव పాము",
  coffee: "coffee espresso latte caffeine roast cappuccino beans",
  "celebrity gossip": "celebrity gossip paparazzi rumours drama scandals",
  prank: "prank pranks pranking",
};
const docs = Object.values(groups).flatMap((g) => g.split("|").map((s) => s.split(" ")));
const vocab = [...new Set(docs.flat())];
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

function unit(a) {
  const n = Math.sqrt(dot(a, a)) || 1;
  return a.map((x) => x / n);
}
const matrix = vocab.map((w) => docs.map((d) => Number(d.includes(w)) / Math.sqrt(d.length)));
const gram = docs.map((_, i) => docs.map((_, j) => matrix.reduce((s, r) => s + r[i] * r[j], 0)));
const basis = [];
for (let k = 0; k < 18; k++) {
  let v = docs.map((_, i) => Math.sin((i + 1) * (k + 1)));
  for (let it = 0; it < 80; it++) {
    v = gram.map((row) => dot(row, v));
    for (const b of basis) {
      const d = dot(b, v);
      v = v.map((x, i) => x - d * b[i]);
    }
    v = unit(v);
  }
  basis.push(v);
}
const vectors = Object.fromEntries(
  vocab.map((w, i) => [
    w,
    unit(basis.map((b) => dot(matrix[i], b))).map((x) => Math.round(x * 127)),
  ]),
);
const labels = Object.fromEntries(
  Object.entries(groups).map(([k, g]) => [k, g.replaceAll("|", " ")]),
);
fs.writeFileSync(
  "vectors.js",
  "globalThis.FeedVectors=" + JSON.stringify({ vectors, labels }) + ";\n",
);

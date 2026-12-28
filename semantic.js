globalThis.Semantic = (() => {
  const { vectors, labels } = FeedVectors;
  function embed(text) {
    const v = Array(18).fill(0);
    for (const t of new Set(text.toLowerCase().match(/[\p{L}\p{M}\d+]+/gu) || [])) {
      if (!Object.hasOwn(vectors, t)) continue;
      vectors[t].forEach((x, i) => (v[i] += x));
    }
    const norm = Math.hypot(...v) || 1;
    return v.map((x) => x / norm);
  }
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const labelsV = Object.entries(labels).map(([k, text]) => [k, embed(text)]);
  function classify(text) {
    const v = embed(text);
    return Object.fromEntries(labelsV.map(([k, c]) => [k, dot(v, c)]));
  }
  return { embed, dot, classify };
})();

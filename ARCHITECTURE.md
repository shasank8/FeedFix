# FeedFix 3.0 architecture

## What the v1 review found

The original code mixed site selectors and UI in one loop, scanned the whole feed every three seconds and reloaded all preferences on every storage change. A single negative update could immediately hide similar titles. Shared scores had no supporting history. A text change could invalidate a decision. Inserting controls next to cards could disturb platform grids.

## Processing path

1. Chrome loads the packaged model and adapter registry in an isolated content-script world. Only the selected site's adapter reads matching cards. Unsupported paths are skipped. A mutation observer queues new and changed cards in batches of 50. A one-second clock flushes counters and checks route and schedule changes without repeating the full scan.
2. The adapter reads up to 900 characters of title or post text. A local fingerprint uses a post link when available or a creator/text fallback. Similar or edited posts may collide or change identity. DOM records are discarded when removed. Each tab retains up to 600 text analyses and 3,000 recent fingerprints.
3. The lightweight model builds sparse topic centroids from the small English example corpus in model.js. Cosine similarity maps related terms onto 14 broad concepts. Reptile and coffee context suppress ambiguous Python and Java features. Exact phrases remain available when semantic classification is switched off. This is a narrow example-based classifier, not a general-purpose language model. Confidence is a scaled similarity heuristic and is not calibrated.
4. Word and topic vectors from explicit votes contribute signed cosine similarity above a minimum overlap. At least two matching negatives and a sufficiently negative combined score are needed for learned hiding. Positive votes counteract negative votes. Legacy weights are capped. Removing a vote drops its contribution at the next evaluation. Only the newest 250 feedback events per profile are retained.
5. The latest per-post hide or always-show decision comes first, followed by creator, short-form and topic blocks. Preferred and weekend matches bypass learned and strict exclusions. Relevance uses the highest matching target, feedback and reduced-priority penalties. Optional CSS ordering applies only to compatible YouTube grids. It does not move DOM nodes, so keyboard order can differ from visible order.
6. The local assistant parses supported English commands, percentage targets, weekend exceptions, weekday periods, ISO end dates and 24-hour ranges. Unspecified exam dates require manual entry. Drafts do not alter saved modes until approved. Each profile has six plans, one default and ordered schedule overrides in device time.
7. A Manifest V3 service worker serializes changes in chrome.storage.local. On first use it maps v1 preferences into Shared / Custom and removes old top-level keys after saving. A separately installed extension has a different storage area. History cannot be reconstructed from old word weights.
8. The popup queries the active tab for current counts. Daily counters track first classifications per fingerprint per page, including offscreen cards. Scroll time sums gaps shorter than 1.5 seconds between scroll events in a visible focused tab while active. Automatic scroll and nested scroll can count. Reading time and idle time are excluded. Short visits, closing a tab and midnight rollover may lose or misattribute small intervals.

## V3 components

- Run `node tools/train.cjs` to regenerate vectors.js. The training script applies a truncated singular value decomposition to a small hand-authored corpus using power iteration on its document Gram matrix. It normalizes and quantizes 18-dimensional term vectors. semantic.js averages known words and compares them with class vectors. Only strong relative matches augment v2 centroid scores. Unknown words fall back to existing phrase handling. This vocabulary is experimental and has no external accuracy benchmark.
- coach.js uses deterministic English patterns and local topic inference. It keeps an unsaved plan across follow-ups. It has no cloud model. Free-form requests can be misread.
- attention.js samples at one-second intervals. It drops intervals over three seconds, background playback, large seeks and stalls. Scroll sessions reset after a 30-second gap or losing focus. Active clips are deduplicated by media source or route within the page. The counters are estimates.
- discover.js asks open content scripts for at most 100 ordinary video links per active YouTube page after an explicit request. It considers up to 400 candidates and the bundled library. A greedy reranker subtracts eight points for each previous selection in a topic. The displayed relevance score is before that adjustment.

## Tests

Run from the repository root using Node 20+ and Python with Playwright.

```sh
node --test tests/model.test.js tests/v3.test.js
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Browser fixtures use a temporary profile and intercept website requests with local HTML. No sign-in is needed. Live pages vary by language, sign-in and experiments. See README for the current test scope.

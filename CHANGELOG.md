# Changelog

## 3.0.0 · development branch

- Added an offline word embedding model, limited multilingual terms and a 30-day half-life for similarity feedback.
- Added a multi-turn English preference editor with relative date ranges and a daily time gate.
- Added today, week and month views for focused-screen, scroll and playback estimates, short-clip counts and dismissible reminders.
- Added a local Discover view with optional open-tab video collection, duplicate removal and topic diversity.
- No additional Chrome permissions. Existing v2 settings remain usable under the same extension ID.

## 2.0.0

- Replaced v1 shared, one-click word scoring with a local topic classifier, cosine similarity, weighted targets, confidence indicators and reversible history. One negative vote lowers relevance without hiding related posts on its own.
- Added individual hides, creator and topic blocks, persistent post exceptions, explanations, undo and per-profile reset.
- Added separate or shared profiles, six editable modes, local schedules, timed pause and an English rule preview.
- Added scroll duration to the popup, a responsive dashboard, topic and reason breakdowns, preference import/export, theme selection and local deletion.
- Split site adapters, added partial search and related-card support, batched mutations and bounded caches. Optional visual ordering is limited to supported YouTube home grids.
- Moved v1 settings into Shared / Custom on an in-place upgrade. Old aggregate scores have weaker influence and cannot be undone individually.
- The editor moved from the popup to the dashboard. See README for open limitations.

## 1.0.0

Initial Chrome extension with shared preferences, phrase matching, online word weights, optional strict mode, Shorts/Reels hiding and temporary reveal. [Original release](https://github.com/shasank8/FeedFix/releases/tag/v1.0.0).

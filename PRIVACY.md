# FeedFix privacy notice · v2

FeedFix runs locally. There is no FeedFix account, backend, analytics endpoint, advertising SDK or API key. The extension does not send feed text or decisions to any server. The websites you open still handle their own network traffic.

## Access

The content scripts are limited to www.youtube.com, www.instagram.com and www.facebook.com over HTTPS. Filtering is limited to supported paths and card types. The scripts read visible-page structures, including loaded cards outside the viewport, to find text, creator labels and item links. They do not request passwords, cookies, authentication tokens, browser history or account access. Storage holds local settings and counters. Active-tab access connects the popup to the current feed.

## Stored locally

- Preferences include topics, modes, schedules, appearance and any migrated v1 scores.
- Each profile retains the latest 250 feedback decisions. These may include a 70-character excerpt, topic, time, site, item fingerprint, blocked creator name and word features. Fingerprints and word features are not anonymization. Anyone with access to this browser profile may see sensitive topics.
- Daily per-site counters include topics, filtering reasons, matches and estimated scroll intervals for up to 30 recorded days. Pausing stops new scans and scroll counting. Historical totals do not change when feedback is undone.

## Your controls

In Feedback, remove one decision or reset the selected profile's decisions and legacy scores. Data & privacy lets you export preferences or erase all profiles, decisions and statistics. After erasure, filtering and counting stay off until you turn Active back on. Disable or remove the extension to stop it. Export files contain your topic choices and schedules. Delete downloaded copies separately. Use separate Chrome profiles on shared devices.

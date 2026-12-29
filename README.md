# FeedFix · Your Feed, Your Algorithm

**Desktop Chrome** · [Latest release](https://github.com/shasank8/FeedFix/releases/latest) · [Compare versions](#compare-feedfix-versions) · [Changes](CHANGELOG.md) · [Privacy](PRIVACY.md) · [Architecture and tests](ARCHITECTURE.md)

You open YouTube for a data structures lecture. Your home page still reflects last weekend's cricket matches and music. How can you focus on today's goal without spending the next hour training three different recommendation systems?

FeedFix filters posts already loaded in your browser. You can set priorities, give feedback, schedule study sessions and check your scrolling time. The websites still choose what to recommend. FeedFix never likes, follows, comments or plays videos for you.

## Compare FeedFix versions

**Choose v3** for playback estimates, scroll reminders and personalized discovery. **V2** introduced schedules and reversible feedback. **V1** is the original lightweight filter.

| Feature | [v1.0.0](https://github.com/shasank8/FeedFix/releases/tag/v1.0.0) | [v2.0.0](https://github.com/shasank8/FeedFix/releases/tag/v2.0.0) | [v3.0.0](https://github.com/shasank8/FeedFix/releases/tag/v3.0.0) |
| --- | --- | --- | --- |
| Topic matching | Keywords and synonyms | Context clues and topic similarity | Adds local word embeddings and selected Hindi and Telugu terms |
| “Less like this” | One click can hide related posts | One click lowers relevance. Repeated feedback can hide similar posts | Same gradual behavior. Votes lose half their influence every 30 days |
| Post controls | Show hidden posts or reset learning | Hide one post, block a creator or topic, always show, undo | Same controls as v2. Explicit blocks stay in effect |
| Profiles and priorities | One shared topic list | Shared or per-site profiles, percentage targets and six scheduled modes | Same profiles and modes, plus relative date ranges and topic time limits |
| Preference assistant | Manual topic entry | Preview an English instruction before saving | Refine the draft with follow-up instructions |
| Time tracking | No timer | Estimated scroll time by site | Adds active time, video playback, short-clip counts and scroll reminders |
| Discovery | Filters existing posts | Can also reorder supported YouTube home cards | Adds a ranked resource library and optional video picks from open YouTube tabs |

All three versions run locally in desktop Chrome. The current `main` branch contains v2 extension code. [Download the v3 ZIP](https://github.com/shasank8/FeedFix/releases/download/v3.0.0/FeedFix-v3.0.0.zip) for the latest release.

## Contributors

| Contributor | Work |
| --- | --- |
| [@shasank8](https://github.com/shasank8) | Project owner, product direction, testing and feedback |
| ChatGPT via OpenAI Codex | AI coding assistant for implementation, automated tests and documentation |

ChatGPT is credited here and in Git commit metadata. It has no linked GitHub contributor account in this project.

## Install FeedFix

1. [Download the v3 release ZIP](https://github.com/shasank8/FeedFix/releases/download/v3.0.0/FeedFix-v3.0.0.zip) and extract it.
2. Use a separate Chrome profile or disable older copies before loading v3. Two copies can place duplicate controls on a page.
3. Visit `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the extracted folder containing `manifest.json`. Leave this folder in place.
4. Pin FeedFix from the Extensions menu and refresh open feed tabs. Start with [YouTube](https://www.youtube.com/).
5. Scroll for a few seconds and click the extension icon. **Scroll time today** appears at the bottom, including a site breakdown. Counters can take a few seconds to update.

A separate installation starts with fresh preferences. In-place upgrades retaining the same extension ID migrate v1 preferences to **Shared → Custom**. This changes stored data, so use a separate profile for testing before an upgrade.

## Set your priorities

Open **Dashboard & preferences → My algorithm**. Type an instruction such as

> Show me 60% coding, 40% AI on weekdays from 09:00 to 17:00 until 2027-05-31. Reduce gaming, hide celebrity gossip and allow some entertainment on weekends.

Choose **Preview Custom mode**, review the parsed fields and schedule, then **Approve & save**. Weekend allowances only apply when that mode runs on weekends. Use an exact end date for exams. The parser supports a limited English vocabulary and can misread free-form commands.

Pick Study, Placement, Startup, Focus, Entertainment or Custom. All are editable. The default applies outside scheduled hours. When schedules overlap, the last matching rule wins. Uncheck **Shared profile** for independent modes and feedback. The popup can pause filtering for 15 minutes.

## Control an individual post

- **Hide this post** hides just the matched item. **Show** temporarily reveals it. **Why was this hidden?** explains the rule.
- **Less like this** gently reduces relevance. One negative vote alone cannot hide similar posts. Explicit topic preferences take priority over learned exclusions.
- Open **FeedFix ⋯** for **More like this**, **Always show**, **Block topic** or **Block creator** when the creator is detectable.
- **Undo last** removes the newest decision in the active profile. Use **Feedback** to remove a specific decision or reset learning.

## What the numbers mean

- A card's score out of 100 estimates relevance. Topic confidence is a similarity heuristic. Percentages are priorities, never quotas. Reordering is optional and only works on compatible YouTube home grids.
- Analyzed and hidden counts measure initial decisions per detected item per page. Offscreen posts can count. Reloading can count an item again.
- Scroll time estimates active scrolling in focused, visible feeds while filtering is enabled. It excludes long pauses and reading time. Automatic scrolling may count. The dashboard shows the last 30 recorded days across profiles.
- All computation stays on the device. No API key, separate account or subscription is required. Use **Data & privacy** to transfer settings or erase stored data.

## Current limitations

The small English topic model can misread slang or ambiguous titles. It cannot inspect audio, images or video. The per-post fallback identity uses text when no stable link is available. Creator detection depends on available markup. Layout changes, private feeds, infinite scrolling and missing text can cause missed posts. Support targets desktop web cards, including some search results, recommendations and short-form shelves. Full-screen Shorts/Reels players and native apps are outside scope.

## Verification

Version 2 was tested as an unpacked extension in isolated Chromium. Simulated YouTube, Instagram and Facebook feeds covered dynamic cards, scroll counting and idle periods. A signed-out live YouTube search displayed controls on 12 detected video cards. Signed-in feeds, live Instagram and Facebook, and full cross-site ranking were not verified. See [test instructions](ARCHITECTURE.md#tests).

Report unexpected behavior in [Issues](https://github.com/shasank8/FeedFix/issues) with the site, action and expected result. Remove private details from screenshots.

# FeedFix

**Version 1.0.0 · Experimental Chrome extension for desktop**

## The problem

You open YouTube to study data structures, but the home feed still reflects the music, sports and comedy you watched last week. How do you focus on what you want to learn today without starting over with a new account?

FeedFix lets you choose which recommendations stay visible on your home feed. It filters the page in your browser. The platform still decides which posts to recommend, so FeedFix cannot bring in missing videos or guarantee a particular mix of topics.

## Download and install

1. [Download FeedFix v1.0.0 as a ZIP](https://github.com/shasank8/FeedFix/releases/download/v1.0.0/FeedFix.zip). You can also use **Code → Download ZIP** on the repository page for the latest source.
2. Extract the ZIP into a permanent folder. Find the folder containing `manifest.json`.
3. Open `chrome://extensions` in desktop Chrome and turn on **Developer mode**.
4. Click **Load unpacked** and select the folder containing `manifest.json`. Keep that folder in place while the extension is installed.
5. Refresh [YouTube Home](https://www.youtube.com/). Look for **More like this** and **Less like this** under video titles. Open Chrome's Extensions menu and pin **FeedFix** for easy access.

## Try a study session

Open FeedFix and enter `coding, data structures, system design` under **Topics I want**. Add `match highlights, celebrity gossip` under **Topics to hide**. To narrow the feed further, enable **Only show my topics or learned likes**. Click **Apply to all three sites**.

| Control | What happens |
| --- | --- |
| More like this | Teaches the local filter to favor similar wording. |
| Less like this | Can hide several posts that share words with this one. |
| Show / Hide | Reveals or collapses a filtered item without retraining the filter. |
| Reset learning | Clears all learned feedback across the three sites and keeps your topic lists. |
| Active | Turn it off and apply to restore the unfiltered feed. |

Blocked phrases take priority over preferred phrases. Both override learned word scores. The Shorts and Reels switch works separately.

## What runs on your device

FeedFix reads titles or available post text on supported home feeds. A small linear classifier adjusts word scores when you give feedback. Preferences and learned words are stored locally in your Chrome profile and shared across the three supported sites. FeedFix has no backend, analytics or API key requirement. It does not click platform feedback buttons for you.

## Known limitations in v1

This first release is imperfect. YouTube Home was tested live in Chrome. Instagram and Facebook were tested with simulated posts only. Changes to site layouts may break detection. The extension does not run inside native mobile apps.

The filter cannot see inside a video or understand every use of a word. Rejecting a video about a Python snake could affect a Python programming video. If too much disappears, try **Show**, disable strict filtering or use **Reset learning**.

## Where we want to go next

We hope to build a bigger second version with separate controls for hiding one post and reducing a topic, an undo button, better context recognition and more live testing across platforms. These are goals for future releases.

[Report a bug or suggest an improvement](https://github.com/shasank8/FeedFix/issues). Include the site, what you expected and what happened. Remove personal information from screenshots.

## Credits

Project by [@shasank8](https://github.com/shasank8). Version 1 was built by ChatGPT using OpenAI Codex.

// Time is sampled from real elapsed foreground intervals, never video duration.
globalThis.Attention = class {
  constructor() {
    this.reset();
  }
  reset() {
    this.last = null;
    this.scroll = 0;
    this.since = 0;
    this.deadline = 0;
    this.media = new WeakMap();
    this.sessions = new Set();
  }
  moved(now, delta) {
    if (now - this.since > 30000) this.scroll = 0;
    this.since = now;
    this.scroll += delta;
  }
  sample(now, active, media, idle, short, minutes) {
    const gap = this.last === null ? 0 : Math.max(0, now - this.last);
    this.last = active ? now : null;
    const result = { screen: 0, watch: 0, clips: 0, prompt: false };
    if (!active) {
      this.media = new WeakMap();
      return result;
    }
    for (const video of media) {
      const previous = this.media.get(video);
      this.media.set(video, video.currentTime);
      if (
        (!previous && previous !== 0) ||
        video.paused ||
        video.ended ||
        video.seeking ||
        video.readyState < 2
      )
        continue;
      const diff = video.currentTime - previous;
      if (
        diff > 0 &&
        diff <= (gap / 1000) * Math.max(1, video.playbackRate) * 2 + 0.4 &&
        gap <= 3000
      ) {
        result.watch = Math.round(gap);
        const key = short && (video.currentSrc || short);
        if (key && !this.sessions.has(key)) {
          this.sessions.add(key);
          result.clips++;
          if (this.sessions.size > 300) this.sessions.delete(this.sessions.values().next().value);
        }
      }
    }
    if (gap <= 3000 && (result.watch || idle < 60000)) result.screen = Math.round(gap);
    if (
      minutes > 0 &&
      this.scroll >= minutes * 60000 &&
      now >= this.deadline &&
      now - this.since < 3000
    ) {
      result.prompt = true;
      this.scroll = 0;
      this.deadline = now + 60000;
    }
    return result;
  }
};

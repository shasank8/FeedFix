FF.adapters.facebook = {
  selector: '[role="feed"] > div,[role="main"] [role="article"]',
  read(el) {
    if (el.parentElement?.closest('[role="article"],[role="feed"] > div')) return;
    const link = el
      .querySelector('a[href*="/posts/"],a[href*="/reel/"],a[href*="/videos/"]')
      ?.getAttribute("href")
      ?.split("?")[0];
    return {
      text: el.querySelector('[data-ad-preview="message"]')?.textContent || el.textContent,
      link,
      short: !!link?.includes("/reel/"),
      creator: el.querySelector("h2 a,h3 a,strong a")?.textContent,
    };
  },
};

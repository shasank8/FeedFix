FF.adapters.instagram = {
  selector: "main article,main [role=article]",
  read(el) {
    const link = el.querySelector('a[href*="/p/"],a[href*="/reel/"]')?.getAttribute("href");
    return {
      text: el.textContent,
      link,
      short: !!link?.includes("/reel/"),
      creator: el.querySelector("header a,h2 a")?.textContent,
    };
  },
};

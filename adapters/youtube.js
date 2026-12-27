FF.adapters = {};
FF.adapters.youtube = {
  selector:
    "ytd-rich-item-renderer,ytd-rich-section-renderer,ytd-video-renderer,ytd-compact-video-renderer,#related yt-lockup-view-model",
  read(el) {
    const shelf = el.matches("ytd-rich-section-renderer");
    if (
      !shelf &&
      el.parentElement?.closest(
        "ytd-rich-section-renderer,ytd-rich-item-renderer,ytd-compact-video-renderer",
      )
    )
      return;
    const short = !!el.querySelector('a[href^="/shorts/"],ytd-rich-shelf-renderer[is-shorts]');
    if (shelf && !short) return;
    return {
      shelf,
      short,
      text: shelf
        ? "Shorts"
        : el.querySelector("#video-title,.yt-lockup-metadata-view-model__title,h3")?.textContent,
      creator:
        el.querySelector('a[href^="/@"]')?.getAttribute("href")?.split("/")[1] ||
        el.querySelector("ytd-channel-name")?.textContent,
      link: el
        .querySelector('a[href^="/watch?"],a[href^="/shorts/"]')
        ?.getAttribute("href")
        ?.split("&")[0],
    };
  },
};

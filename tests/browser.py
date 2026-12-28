"""Integration smoke test. Run from the repository root with Playwright Chromium."""
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright

root = str(Path.cwd())
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    ctx = pw.chromium.launch_persistent_context(tmp, channel="chromium", headless=True,
        args=[f"--disable-extensions-except={root}", f"--load-extension={root}"])
    ctx.set_default_timeout(15000)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event("serviceworker")
    base = sw.url.rsplit("/",1)[0]+"/"
    errors = []
    ctx.on("page", lambda t: t.on("pageerror", lambda e: errors.append(str(e))))
    page = ctx.new_page()
    def read(expr):
        return sw.evaluate(expr)
    for site,html in [
        ("youtube","<ytd-browse><ytd-rich-item-renderer><h3>TEXT</h3></ytd-rich-item-renderer></ytd-browse>"),
        ("instagram","<main><article>TEXT</article></main>"),
        ("facebook",'<section role="feed"><div>TEXT</div></section>')]:
        page.route("**/*", lambda r: r.fulfill(content_type="text/html",
            body='<style>body{height:6000px}ytd-rich-item-renderer{display:flex}</style>'+html.replace("TEXT","Python basics")+html.replace("TEXT","Prank compilation")))
        page.goto("https://www."+site+".com/")
        page.locator("[data-feedfix]").first.wait_for()
        assert page.get_by_text("Prank compilation").is_hidden()
        page.evaluate("html=>document.body.insertAdjacentHTML('beforeend',html)",html.replace("TEXT","Prank video"))
        page.wait_for_function("document.querySelectorAll('[data-feedfix]').length===3")
        assert page.get_by_text("Prank video").is_hidden()
        page.wait_for_timeout(300)
        assert page.locator("[data-feedfix]").count()==3
        for _ in range(6):
            page.mouse.wheel(0,180)
            page.wait_for_timeout(110)
        page.wait_for_timeout(2200)
        print(site,"dynamic filtering passed")
        page.unroute("**/*")
    stats=read("async()=> (await chrome.storage.local.get('stats')).stats")
    print(stats)
    page.wait_for_timeout(2200)
    after=read("async()=> (await chrome.storage.local.get('stats')).stats")
    for day in stats:
        for site,row in stats[day].items():
            assert row["ms"]==after[day][site]["ms"],"idle time incorrectly counted"
            assert row["screen"]>0 and row["watch"]==0
    for row in list(stats.values())[-1].values():
        assert row["aligned"]==1 and row["seen"]==3 and row["hidden"]==2 and row["ms"]>0
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(250)
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    page.get_by_text("Python basics").wait_for(state="hidden")
    dashboard=ctx.new_page()
    dashboard.goto(base+"dashboard.html")
    dashboard.click('[data-view="history"]')
    dashboard.click("#events button")
    page.get_by_text("Python basics").wait_for(state="visible")
    dashboard.click('[data-view="overview"]')
    dashboard.click("#edit")
    dashboard.fill("#ask","Show 60% coding, 40% AI. Hide celebrity gossip.")
    dashboard.click("#preview")
    assert read("async()=> (await chrome.storage.local.get('config')).config.profiles.shared.mode")=="Study"
    dashboard.click("#apply")
    dashboard.wait_for_selector("#notice")
    dashboard.reload()
    dashboard.click("#edit")
    assert dashboard.input_value("#mode")=="Custom"
    assert dashboard.input_value("#block")=="celebrity gossip"
    dashboard.click("#shared")
    dashboard.wait_for_function("document.querySelector('#profile').value==='youtube'")
    assert dashboard.input_value("#mode")=="Study"
    dashboard.click('[data-view="overview"]')
    assert dashboard.evaluate("document.body.scrollWidth<=innerWidth")

    dashboard.set_viewport_size({"width":380,"height":740})
    assert dashboard.evaluate("document.body.scrollWidth<=innerWidth")
    dashboard.click('[data-view="well"]')
    dashboard.select_option("#minutes","5")
    dashboard.wait_for_function("async()=> (await chrome.storage.local.get('config')).config.breakMinutes===5")
    assert dashboard.locator("#totals strong").count()==4
    video=ctx.new_page()
    video.route("**/*",lambda r:r.fulfill(content_type="text/html",body="""
      <ytd-video-renderer><a href="/watch?v=samplevideo"><h3>Python programming demo</h3></a></ytd-video-renderer>
      <video width="320" height="180" muted autoplay playsinline></video>
      <script>
      const canvas=document.createElement('canvas'),pen=canvas.getContext('2d')
      setInterval(()=>pen.fillRect(0,0,100,100),80)
      document.querySelector('video').srcObject=canvas.captureStream(10)
      </script>"""))
    video.goto("https://www.youtube.com/results?search_query=demo")
    video.wait_for_selector("[data-feedfix]")
    video.wait_for_function("document.querySelector('video').currentTime>3")
    video.wait_for_timeout(1300)
    assert read("async()=>Object.values((await chrome.storage.local.get('stats')).stats).at(-1).youtube.watch")>0
    dashboard.bring_to_front()
    dashboard.click('[data-view="discover"]')
    dashboard.click("#collect")
    dashboard.wait_for_selector("a[href$='samplevideo']")
    print("Playback and discovery passed")
    video.close()
    dashboard.wait_for_selector("#picks a")
    assert dashboard.evaluate("document.body.scrollWidth<=innerWidth")
    dashboard.click('[data-view="editor"]')
    dashboard.fill("#ask","I have placements in 30 days. Prioritize DSA and Java. Allow entertainment after 9 PM.")
    dashboard.click("#preview")
    dashboard.fill("#ask","also hide gaming")
    dashboard.click("#preview")
    assert dashboard.input_value("#block")=="gaming"
    assert "21:00" in dashboard.inner_text("#timed")
    assert read("async()=> (await chrome.storage.local.get('config')).config.profiles.youtube.mode")=="Study"
    popup=ctx.new_page()
    popup.goto(base+"popup.html")
    popup.wait_for_function("document.querySelector('#details').textContent.includes('YT')")
    print("Popup, preview, persistence, profile switching, layout passed")
    dashboard.click('[data-view="privacy"]')
    dashboard.once("dialog",lambda d:d.accept())
    dashboard.click("#erase")
    dashboard.wait_for_timeout(2700)
    assert read("async()=> (await chrome.storage.local.get('config')).config.enabled") is False
    assert not read("async()=> (await chrome.storage.local.get('stats')).stats")
    assert not errors,errors
    ctx.close()

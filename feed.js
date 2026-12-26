const yt=location.hostname.includes("youtube"),ig=location.hostname.includes("instagram")
const selector=yt?"ytd-browse ytd-rich-item-renderer,ytd-browse ytd-rich-section-renderer":ig?"main article":'[role="feed"] > div'
let cfg, timer, count=0
const records=new Map()
function reset(el,r){
 r.bar.remove()
 if(r.stack)el.style.setProperty("flex-direction",r.direction,r.directionPriority)
 if(r.hidden)el.style.setProperty("display",r.display,r.priority)
 records.delete(el)
}
function scan(){
 if(!cfg)return
 const home=location.pathname==="/"||(!yt&&!ig&&location.pathname==="/home.php")
 const cards=new Set(cfg.enabled&&home?document.querySelectorAll(selector):[])
 if(yt)for(const el of cards)if(el.parentElement?.closest("ytd-rich-section-renderer"))cards.delete(el)
 for(const [el,r] of records)if(!cards.has(el))reset(el,r)
 count=0
 for(const el of cards){
 const title=yt?el.querySelector("#video-title, .yt-lockup-metadata-view-model__title, h3"):el
 const s=(title?.textContent||"").trim().slice(0,900)
 const short=yt?!!el.querySelector('a[href^="/shorts/"],ytd-rich-shelf-renderer[is-shorts]'):!!el.querySelector('a[href*="/reel/"],a[href*="/reels/"]')
 const shelf=el.matches("ytd-rich-section-renderer")
 const reason=cfg.shorts&&short?(yt?"Shorts":"Reel"):s&&!shelf?classify(s,cfg):""
 const old=records.get(el)
 if(old&&old.s===s&&old.reason===reason&&old.bar.isConnected){
 if(old.hidden)count++
 continue
 }
 if(old)reset(el,old)
 if(!reason&&(!s||shelf))continue
 const bar=document.createElement("div")
 bar.style.cssText="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font:12px system-ui;color:#758392;padding:5px 8px;box-sizing:border-box;max-width:100%"
 if(shelf)bar.style.flex="0 0 100%"
 const r={bar,s,reason,hidden:!!reason,display:el.style.display,priority:el.style.getPropertyPriority("display")}
 records.set(el,r)
 function button(name,fn){
 const b=document.createElement("button")
 b.textContent=name
 b.style.cssText="border:1px solid #96a9ac66;background:#edf8f4;color:#185747;border-radius:14px;padding:4px 9px;cursor:pointer;font:12px system-ui"
 b.onclick=e=>{e.stopPropagation();fn(b)}
 bar.append(b)
 }
 bar.append(reason?"FeedFix · "+reason:"FeedFix")
 if(reason){
 count++
 el.style.setProperty("display","none","important")
 button("Show",b=>{
 r.hidden=!r.hidden
 el.style.setProperty("display",r.hidden?"none":r.display,r.hidden?"important":r.priority)
 b.textContent=r.hidden?"Show":"Hide"
 scan()
 })
 }
 if(s&&!shelf)for(const [name,label] of [["More like this",1],["Less like this",-1]])button(name,b=>{
 chrome.storage.local.set({weights:train({...cfg.weights},s,label)})
 b.textContent="Learned ✓"
 })
 if(yt&&!reason){
 r.stack=true
 r.direction=el.style.flexDirection
 r.directionPriority=el.style.getPropertyPriority("flex-direction")
 el.style.setProperty("flex-direction","column","important")
 bar.style.width="100%"
 el.append(bar)
 }else el.before(bar)
 }
}
function schedule(){if(!timer)timer=setTimeout(()=>{timer=null;scan()},250)}
chrome.storage.local.get(defaults,v=>{cfg=v;scan()})
chrome.storage.onChanged.addListener(()=>chrome.storage.local.get(defaults,v=>{cfg=v;scan()}))
chrome.runtime.onMessage.addListener((m,s,reply)=>reply({count,home:location.pathname==="/",cards:records.size}))
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true})
setInterval(scan,3000)




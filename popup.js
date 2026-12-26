const $=id=>document.getElementById(id)
const fields=["enabled","strict","shorts","keep","block"]
const prop=k=>typeof defaults[k]==="boolean"?"checked":"value"
chrome.storage.local.get(defaults,c=>{
 for(const k of fields)$(k)[prop(k)]=c[k]
})
async function update(){
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
 try{
 const info=await chrome.tabs.sendMessage(tab.id,{stats:true})
 $("summary").textContent=info.count+" hidden on this page"
 $("hint").textContent=info.home?"Use the buttons beside posts to teach your filter.":"Visit the home feed to filter posts."
 }catch{$("hint").textContent="Open a supported home feed. Reload existing tabs after installation."}
}
$("save").onclick=async()=>{
 await chrome.storage.local.set(Object.fromEntries(fields.map(k=>[k,$(k)[prop(k)]])))
 $("status").textContent="Preferences saved ✓"
 setTimeout(update,500)
}
$("forget").onclick=async()=>{
 await chrome.storage.local.set({weights:{}})
 $("status").textContent="Learning cleared"
 setTimeout(update,500)
}
update()

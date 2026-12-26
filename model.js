const defaults={enabled:true,strict:false,shorts:true,keep:"coding, computer science, AI, internships, study",block:"celebrity gossip, prank, brainrot",weights:{}}
const topics={
 coding:"programming|python|javascript|leetcode|dsa|java|algorithms|web development|react js|sql|c++|software engineering",
 ai:"machine learning|deep learning|chatgpt|llm|neural networks|artificial intelligence",
 "computer science":"operating systems|dbms|data structures|computer networks|cse",
 internships:"internship|placements|interview preparation|hiring",
 study:"tutorial|lecture|exam|revision|calculus",
 fitness:"gym|workout|bodybuilding",
 "celebrity gossip":"celebrity drama|celebrity news",
 prank:"pranks"
}
const clean=s=>s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]+/gu," ").trim()
function terms(s){
 return s.split(/[,\n]/).map(clean).filter(Boolean).flatMap(x=>[x,...(Object.hasOwn(topics,x)?topics[x].split("|"):[])])
}
function features(s){
 return [...new Set(clean(s).split(" ").filter(x=>x.length>2&&!/^(the|and|for|with|from|this|that|you|your|views|ago|more|like|comment|share|follow|hours|days|video)$/.test(x)))].slice(0,60)
}
// Online linear classifier. Explicit preferences take priority.
function train(weights,s,label){
 const keys=features(s)
 const score=keys.reduce((a,x)=>a+(weights["_"+x]||0),0)
 const step=(label*3-score)/Math.max(1,keys.length)
 for(const x of keys) weights["_"+x]=(weights["_"+x]||0)+step
 return Object.fromEntries(Object.entries(weights).slice(-5000))
}
function classify(s,c){
 const line=" "+clean(s.replace(/#(?=\p{L})/gu," "))+" "
 const hit=list=>terms(list).find(x=>line.includes(" "+x+" "))
 const blocked=hit(c.block)
 if(blocked)return "Blocked · "+blocked
 if(hit(c.keep))return ""
 const score=features(s).reduce((a,x)=>a+(c.weights["_"+x]||0),0)
 if(score<=-1)return "Learned from feedback"
 return c.strict&&score<1&&terms(c.keep).length?"Outside your topics":""
}

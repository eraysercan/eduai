function day(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
function shiftDay(s,n){const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return day(d)}
function streak(log,now=day()){
 let d=now,n=0
 if(!log[d])d=shiftDay(d,-1)
 while(log[d]){if(!log[d].freeze)n++;d=shiftDay(d,-1)}
 return n
}
function freeze(log,now=day()){
 const gap=shiftDay(now,-1)
 if(log[gap]||!log[shiftDay(now,-2)])return false
 for(let i=2;i<=7;i++)if(log[shiftDay(now,-i)]?.freeze)return false
 log[gap]={freeze:true};return true
}
function stats(log,from,to){
 let mins=0,cards=0,sessions=0,days=0
 for(const [d,v] of Object.entries(log)){
 if(d<from||d>to||v.freeze)continue
 mins+=v.minutes||0;cards+=v.cards||0;sessions+=v.sessions||0;days++
 }
 return {mins,cards,sessions,days,xp:cards*2+sessions*10}
}
function recordError(list,q,a,guess,topic,sid=''){
 let e=list.find(r=>r.q===q&&r.a===a&&r.sid===sid)
 if(!e){e={q,a,topic,sid,count:0};list.unshift(e)}
 Object.assign(e,{guess,count:e.count+1,solved:false,date:day()})
}
function normalize(s){return s.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ')}
function parseQuestions(text){
 return text.split(/\r?\n/).map(line=>line.split('|').map(s=>s.trim())).filter(r=>r.length===3&&r.every(Boolean)).map(([topic,q,a])=>({topic,q,a}))
}
async function cryptBackup(data,pass,unlock=false){
 const bytes=n=>crypto.getRandomValues(new Uint8Array(n))
 const salt=unlock?Uint8Array.from(data.salt):bytes(16),iv=unlock?Uint8Array.from(data.iv):bytes(12)
 const enc=new TextEncoder()
 const material=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 if(unlock)return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},k,Uint8Array.from(atob(data.payload),c=>c.charCodeAt(0)))))
 const buffer=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(data))))
 let s=''
 for(let i=0;i<buffer.length;i+=16384)s+=String.fromCharCode(...buffer.subarray(i,i+16384))
 return {eduai:5,salt:[...salt],iv:[...iv],payload:btoa(s)}
}
if(typeof module!=='undefined')module.exports={day,shiftDay,freeze,stats,streak,recordError,normalize,parseQuestions,cryptBackup}

(()=>{
const q=s=>document.querySelector(s),T=(a,b)=>typeof tr==='function'?tr(a,b):b
const pill=document.createElement('span');pill.className='pill';q('header').insertBefore(pill,q('#cmd'))
const net=()=>{pill.hidden=navigator.onLine;pill.textContent='● '+T('Çevrimdışı','Offline')}
addEventListener('online',()=>{net();toast(T('Tekrar çevrimiçisin','Back online'))})
addEventListener('offline',()=>{net();toast(T('Çevrimdışısın, uygulama çalışmaya devam eder','You are offline, the app keeps working'))});net()
if('serviceWorker' in navigator){const had=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)toast(T('Yeni sürüm hazır. Sayfayı yenile ↻','New version ready. Refresh the page ↻'))})}
window.shareLink=async(url,title,text)=>{try{if(navigator.share){await navigator.share({title,text,url});return}await navigator.clipboard.writeText(url);toast(T('Bağlantı kopyalandı','Link copied'))}catch{}}
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))))
window.shareDeck=pack=>{
 const cards=pack.cards.slice(0,40).map(c=>({q:c.q,a:c.a}))
 const url=location.origin+location.pathname+'#deck='+enc({t:pack.title,c:cards})
 if(url.length>6000){toast(T('Deste çok büyük, dosya olarak indir','Deck too large, download it as a file'));return}
 shareLink(url,pack.title,T('EduAI çalışma kartları','EduAI study cards'))
}
function importDeck(){
 const m=location.hash.match(/^#deck=([\w-]+)$/);if(!m)return
 let d;try{d=dec(m[1])}catch{location.hash='home';return}
 const str=x=>typeof x==='string'&&x.trim()
 if(!str(d?.t)||!Array.isArray(d.c)||!d.c.length||d.c.length>40||!d.c.every(c=>c&&str(c.q)&&str(c.a))){location.hash='home';return}
 const cards=d.c.map(c=>({q:c.q.slice(0,500),a:c.a.slice(0,500)})),title=d.t.slice(0,120)
 if(!confirm(T('Paylaşılan desteyi ekle: ','Add shared deck: ')+title+' ('+cards.length+')?')){location.hash='home';return}
 const s=addSubject(T('Paylaşılan desteler','Shared decks'))
 state.notes.unshift({title,sid:s.id,id:crypto.randomUUID(),body:cards.map(c=>c.q+' → '+c.a).join('\n'),cards})
 save();location.hash='subject/'+s.id
}
addEventListener('hashchange',importDeck);importDeck()
})()

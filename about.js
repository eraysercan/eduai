(()=>{
const q=s=>document.querySelector(s),T=typeof tr==='function'?tr:(a,b)=>b
let ev
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;q('#install').hidden=false})
addEventListener('appinstalled',()=>{q('#install').hidden=true})
q('#install').onclick=async()=>{if(!ev)return;ev.prompt();await ev.userChoice.catch(()=>{});ev=null;q('#install').hidden=true}
q('#about').onclick=()=>{
 const d=document.createElement('dialog')
 d.innerHTML='<h1>EduAI</h1><p>'+T('Notlarını, PDF’lerini ve ders programını tek yerde topla. Özet ve çalışma kartları otomatik hazırlanır. Hesap yok, verilerin cihazında kalır, internet olmadan da açılır.','Keep your notes, PDFs and class schedule in one place. Summaries and study cards are made for you. No account, your data stays on your device, and it opens offline.')+'</p><h2>'+T('Ana ekrana ekle','Add to home screen')+'</h2><ul><li><b>iPhone / iPad (Safari)</b>: '+T('Paylaş → Ana Ekrana Ekle','Share → Add to Home Screen')+'</li><li><b>Android (Chrome)</b>: '+T('⋮ menüsü → Uygulamayı yükle','⋮ menu → Install app')+'</li><li><b>'+T('Bilgisayar','Computer')+' (Chrome / Edge)</b>: '+T('adres çubuğundaki yükle simgesi','install icon in the address bar')+'</li></ul><p><small>© eraysercan</small></p>'
 const b=document.createElement('button');b.textContent=T('Kapat','Close');b.className='main';b.onclick=()=>d.close()
 const s=document.createElement('button');s.textContent='🔗 '+T('Uygulamayı paylaş','Share the app');s.onclick=()=>shareLink(location.origin+location.pathname,'EduAI',T('Notlarından özet ve çalışma kartları','Summaries and study cards from your notes'));d.append(s,' ',b);d.onclose=()=>d.remove();document.body.append(d);d.showModal()
}
})()

const tr=(a,b)=>lang==='tr'?a:b
function upgrade(s){
 for(const k of ['errors','bin','journal','jobs','projects','certs','words','questions','books','reflections','campus','links'])if(!Array.isArray(s[k]))s[k]=[]
 s.log??={};s.started??=day();s.goal??=120
 return s
}
function runStudy(text){
 if(!window.Worker||location.protocol==='file:')return Promise.resolve(study(text,lang))
 return new Promise((resolve,reject)=>{
 const w=new Worker('learn-worker.js')
 w.onmessage=e=>{w.terminate();e.data?resolve(e.data):reject()}
 w.onerror=()=>{w.terminate();reject()}
 w.postMessage({text,lang})
 })
}
function activity(type,n=1){
 const entry=state.log[day()]??={}
 entry[type]=(entry[type]||0)+n
 save()
}
function wrong(c,guess,pack){
 recordError(state.errors,c.q,c.a,guess,pack.title,pack.sid)
 save()
}
function dialog(name,...items){
 const d=node('dialog',row(node('h2',name),button('×',()=>d.close())),...items)
 document.body.append(d);d.onclose=()=>d.remove();d.showModal();return d
}
function details(label,...items){return node('details',node('summary',label),...items)}
function textField(label,v='',type='text'){const f=input(label,v,type);f.maxLength=500;return f}
function multi(label,value=''){const x=node('textarea');x.placeholder=label;x.value=value;return x}
function line(label,f){return node('label',label,f)}
function saveField(obj,k,label,type='text'){
 const f=type==='area'?multi(label,obj[k]):textField(label,obj[k]??'',type)
 f.oninput=()=>{obj[k]=f.value;save()}
 return line(label,f)
}
function routeNames(){return {home:t(0),subjects:t(1),planner:t(2),profile:t(3),focus:tr('Odak modu','Focus'),exam:tr('Deneme sınavı','Mock exam'),errors:tr('Hata defteri','Mistakes'),words:tr('Sözlük ve çeviri','Dictionary & translation'),year:tr('Yıl özeti ve seri','Year & streak'),archive:tr('Arşiv ve çöp kutusu','Archive & trash'),career:tr('Kariyer ve CV','Career & CV'),balance:tr('Günlük ve denge','Journal & balance'),updates:tr('Yenilikler','What’s new'),community:tr('Kampüs ve paylaşım','Campus & sharing')}}
function palace(){
 const f=input(tr('Ders, not, kart, sınav veya araç ara','Find a course, note, card, exam or tool')),results=box('results')
 const d=dialog('Ctrl + K',f,button('🎙 '+tr('Sesle ara','Voice search'),()=>{
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R||!('processLocally' in R.prototype)){results.replaceChildren(tr('Yerel ses algılama yok','No local speech support'));return}
 const r=new R();r.lang=lang;r.processLocally=true;r.onresult=e=>{f.value=e.results[0][0].transcript;draw()};r.onerror=()=>results.replaceChildren('🎙 ✕');r.start()
 }),results)
 const items=Object.entries(routeNames()).map(([r,n])=>[n,r])
 for(const s of state.subjects)items.push([s.name,'subject/'+s.id])
 for(const n of state.notes)items.push([n.title+' · '+nameOf(n),'subject/'+n.sid,[n.body,n.topic,n.week,...n.cards.map(c=>c.q+' '+c.a)].join(' '),n])
 for(const e of state.events)items.push([e.title+' · '+nameOf(e)+' · '+format(times(e)),'planner/'+e.sid])
 for(const [key,target] of Object.entries({errors:'errors',words:'words',questions:'exam',jobs:'career',certs:'career',projects:'career',campus:'community',books:'subjects'}))
 for(const x of state[key])items.push([x.title||x.q||x.word,target,Object.values(x).join(' ')])
 function draw(){
 const query=normalize(f.value)
 results.replaceChildren()
 for(const [name,r,body='',n] of items.filter(([name,r,b])=>normalize([name,r,b].join(' ')).includes(query)).slice(0,60)){
 results.append(button(name,()=>{d.close();location.hash=r
 if(n)setTimeout(()=>{const a=document.getElementById('n'+n.id);if(a){a.closest('details').open=true;a.scrollIntoView()}},80)}))
 }
 if(!results.children.length)results.append(t(29))
 }
 f.oninput=draw;f.onkeydown=e=>{if(e.key==='Enter')results.firstElementChild?.click()};draw();f.focus()
}
function toolbox(){
 const links=Object.entries(routeNames()).slice(4).map(([r,n])=>link(n,'#'+r))
 return details(tr('Tüm araçlar','All tools'),row(...links))
}
function backupReminder(){
 if(day()<shiftDay(state.backup||state.started,7)||state.snooze>day())return
 main.append(row(link(tr('Haftalık yedeğini indir','Download a weekly backup'),'#profile','main'),button(tr('Yarın','Tomorrow'),()=>{state.snooze=shiftDay(day(),1);save();render()})))
}
function backups(){
 const pass=input(tr('Parola · en az 12 karakter','Password · 12+ characters'),'','password')
 const file=input('JSON','','file');file.accept='.json'
 const backup=async secure=>{
 try{
 if(secure&&pass.value.length<12)return toast(pass.placeholder)
 const data=secure?await cryptBackup(state,pass.value):state
 download('EduAI-'+day()+(secure?'-locked':'')+'.json',JSON.stringify(data),'application/json')
 state.backup=day();save();pass.value=''
 }catch{toast('HTTPS · '+t(36)+' ✕')}
 }
 file.onchange=async()=>{
 try{
 let d=JSON.parse(await file.files[0].text())
 if(d.eduai===5)d=await cryptBackup(d,pass.value,true)
 if(!valid(d)||!validExtras(d))throw Error()
 if(confirm(t(37)+' · '+t(46)+' → JSON?')){localStorage.setItem(key,JSON.stringify(upgrade(d)));location.reload()}
 }catch{toast(tr('Parola veya yedek geçersiz','Invalid file or password'))}finally{file.value=''}
 }
 return section('EduAI 5 · '+t(36),node('p',tr('Şifreli yedeği açarken önce parolayı gir. Kaybolan parola kurtarılamaz. Cihaz kayıtları şifrelenmez.','Enter your password before selecting a locked backup. Lost passwords cannot be recovered. Device data remains unencrypted.')),pass,row(button('AES-GCM · '+t(36),()=>backup(true),'main'),button('JSON · '+t(36),()=>backup(false))),field(37,file),button(t(46)+' · v4/v5',()=>{if(confirm(t(46)+'?')){localStorage.removeItem(key);location.reload()}}))
}
function validExtras(d){
 for(const k of ['errors','bin','journal','jobs','projects','certs','words','questions','books','reflections','campus','links'])
 if(d[k]&&(!Array.isArray(d[k])||d[k].some(x=>!x||typeof x!=='object')))return false
 if(d.notes.some(n=>n.history&&!Array.isArray(n.history)))return false
 if(d.log&&Object.values(d.log).some(v=>!v||typeof v!=='object'))return false
 const required={errors:['q','a'],words:['word','meaning'],questions:['topic','q','a'],bin:['body','title']}
 for(const [k,fields] of Object.entries(required))if(d[k]&&(!Array.isArray(d[k])||d[k].some(x=>!x||fields.some(f=>typeof x[f]!=='string'))))return false
 return !d.bin||valid({...d,notes:d.bin})
}
const lexicon=`türev|derivative|წარმოებული|törəmə|derivada|Ableitung|dérivée|производная
değişken|variable|ცვლადი|dəyişən|variable|Variable|variable|переменная
olasılık|probability|ალბათობა|ehtimal|probabilidad|Wahrscheinlichkeit|probabilité|вероятность
kanıt|evidence|მტკიცებულება|sübut|evidencia|Beleg|preuve|доказательство
araştırma|research|კვლევა|tədqiqat|investigación|Forschung|recherche|исследование
yöntem|method|მეთოდი|metod|método|Methode|méthode|метод
sonuç|result|შედეგი|nəticə|resultado|Ergebnis|résultat|результат
hipotez|hypothesis|ჰიპოთეზა|fərziyyə|hipótesis|Hypothese|hypothèse|гипотеза
sınav|exam|გამოცდა|imtahan|examen|Prüfung|examen|экзамен
ders|lesson|გაკვეთილი|dərs|lección|Lektion|leçon|урок
veri|data|მონაცემები|məlumat|datos|Daten|données|данные
algoritma|algorithm|ალგორითმი|alqoritm|algoritmo|Algorithmus|algorithme|алгоритм
hücre|cell|უჯრედი|hüceyrə|célula|Zelle|cellule|клетка
bellek|memory|მეხსიერება|yaddaş|memoria|Gedächtnis|mémoire|память
öğrenme|learning|სწავლა|öyrənmə|aprendizaje|Lernen|apprentissage|обучение
örnek|example|მაგალითი|nümunə|ejemplo|Beispiel|exemple|пример
ortalama|average|საშუალო|orta|promedio|Durchschnitt|moyenne|среднее
grafik|graph|გრაფიკი|qrafik|gráfico|Diagramm|graphique|график
denklem|equation|განტოლება|tənlik|ecuación|Gleichung|équation|уравнение
özet|summary|შეჯამება|xülasə|resumen|Zusammenfassung|résumé|резюме`.split('\n').map(x=>x.split('|'))
function translatePanel(text=''){
 const codes=Object.keys(languages),src=select(languages,lang==='en'?'tr':'en'),dst=select(languages,lang),from=multi('ABC',text),to=multi('…'),msg=node('small')
 function lookup(){
 const a=normalize(from.value.replace(/^[^\p{L}]+|[^\p{L}]+$/gu,''))
 const match=lexicon.find(r=>r.some(w=>normalize(w)===a))
 to.value=match?.[codes.indexOf(dst.value)]||state.words.find(x=>normalize(x.word)===a&&x.dst===dst.value)?.meaning||''
 msg.textContent=to.value?'✓ '+tr('Yerel sözlük','Local glossary'):''
 }
 async function translate(){
 lookup();if(to.value||!from.value.trim())return
 try{
 if(src.value===dst.value){to.value=from.value;return}
 msg.textContent='…'
 const tx=await window.Translator.create({sourceLanguage:src.value,targetLanguage:dst.value})
 try{to.value=await tx.translate(from.value);msg.textContent='✓'}finally{tx.destroy?.()}
 }catch{msg.textContent=tr('Cihazda bu dil çifti yok. Anlamı elle ekleyebilir veya harici çeviriyi seçebilirsin.','Device language pair unavailable. Enter a meaning or choose external translation.')}
 }
 from.oninput=lookup;dst.onchange=lookup;lookup()
 const outside=button('Google Translate ↗',()=>{
 if(from.value.trim()&&confirm(tr('Seçilen metin Google’a gönderilecek. Kişisel veri içermediğinden emin misin?','Send this text to Google? Avoid personal data.')))window.open('https://translate.google.com/?'+new URLSearchParams({sl:src.value,tl:dst.value,text:from.value,op:'translate'}),'_blank','noopener,noreferrer')
 })
 return section(routeNames().words,row(src,'→',dst),from,row(button(tr('Çevir','Translate'),translate,'main'),outside),msg,to,button('+ '+t(9),()=>{
 if(!from.value.trim()||!to.value.trim())return
 state.words.unshift({word:from.value,meaning:to.value,dst:dst.value});save();toast('✓');if(location.hash==='#words')render()
 }))
}
function speak(text,locale,podcast=false){
 if(!window.speechSynthesis)return toast('TTS ✕')
 const synth=window.speechSynthesis;synth.cancel()
 const voices=synth.getVoices().filter(v=>v.lang.toLowerCase().startsWith(locale)&&v.localService)
 if(!voices.length)return toast(tr('Bu dil için yerel ses yükleyip tekrar dene.','Install a local voice for this language and retry.'))
 const parts=text.match(/[^.!?\n]{1,180}[.!?]?/gu)||[]
 parts.slice(0,150).forEach((s,i)=>{
 const u=new SpeechSynthesisUtterance(s);u.voice=voices[podcast?i%voices.length:0];u.lang=u.voice.lang;u.rate=podcast?.91:1;synth.speak(u)
 })
}
function languageTools(f,p){
 const l=select(languages,lang),selected=()=>f.value.slice(f.selectionStart,f.selectionEnd)
 function lookup(){dialog(t(16),translatePanel(selected()||f.value.slice(0,500)))}
 f.ondblclick=()=>{if(selected())lookup()}
 return row(button('Aa · '+tr('Çevir','Translate'),lookup),l,button('▶ '+tr('Dinle','Listen'),()=>speak(selected()||f.value,l.value)),button('■',()=>window.speechSynthesis?.cancel()),...(p?[button('Podcast',()=>speak([f.value,...p.cards.map(c=>c.q+' … '+c.a)].join('\n'),l.value,true))]:[]),button('🎙',()=>{
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R||!('processLocally' in R.prototype))return toast(tr('Yerel dikte desteklenmiyor','Local dictation unavailable'))
 const r=new R();r.lang=l.value;r.processLocally=true;r.onresult=e=>{f.value+=' '+e.results[0][0].transcript;f.oninput?.()};r.onerror=()=>toast('🎙 ✕');r.start()
 }))
}
function yearPanel(){
 const y=select(Object.fromEntries([...new Set([day(),...Object.keys(state.log)].map(x=>x.slice(0,4)))].map(y=>[y,y])),day().slice(0,4))
 const out=box('deck')
 function draw(){
 const a=stats(state.log,y.value+'-01-01',y.value+'-12-31')
 const lines=[state.user+' · '+y.value,a.days+' '+tr('gün','days'),a.mins+' min',a.cards+' '+t(17),a.xp+' XP']
 out.replaceChildren(node('h2',lines[0]),node('p',lines.slice(1).join(' · ')),button('PNG ↓',()=>{
 const c=node('canvas');c.width=1080;c.height=1080;const ctx=c.getContext('2d')
 ctx.fillStyle='#211951';ctx.fillRect(0,0,1080,1080);ctx.fillStyle='#d9cdff';ctx.font='bold 60px system-ui'
 ;['EduAI',...lines,'by eraysercan'].forEach((x,i)=>ctx.fillText(x,80,130+i*135,910))
 const a=link('',c.toDataURL());a.download='EduAI-'+y.value+'.png';a.click()
 }))
 }
 y.onchange=draw;draw()
 const week=stats(state.log,shiftDay(day(),-6),day()),d=stats(state.log,day(),day())
 const tracks=['#5140c8','#067362','#b12f58'].map((color,i)=>{
 const b=button('● '+i*30+' XP',()=>{state.accent=color;save();render()});b.style.color=color;b.disabled=stats(state.log,'',day()).xp<i*30;return b
 })
 return section(routeNames().year,y,out,node('h2',streak(state.log)+' '+tr('günlük seri','day streak')),node('p',tr('Son 7 günde bir kez, yalnızca kaçırdığın dünü koruyabilirsin.','Protect yesterday once per seven days.')),button(tr('Seriyi dondur','Freeze streak'),()=>{if(freeze(state.log)){save();render()}else toast('—')}),node('p',t(0)+' · '+d.cards+'/3 '+t(17)+' · '+d.sessions+'/1 Pomodoro'),node('p','7d · '+week.sessions+'/5 Pomodoro · '+week.xp+' XP'),row(...tracks))
}
function errors(){
 const list=section(routeNames().errors)
 for(const e of state.errors){
 const f=input(t(18)),status=node('p')
 const reason=select({0:'—',1:tr('Bilgi eksiği','Knowledge'),2:tr('Dikkatsizlik','Careless'),3:tr('Süre','Time')},e.reason||0)
 reason.onchange=()=>{e.reason=reason.value;save()}
 const attempt=()=>{
 if(!f.value.trim())return
 e.solved=normalize(f.value)===normalize(e.a)
 if(!e.solved){e.count++;e.guess=f.value}
 save();status.textContent=e.solved?'✓':'✕ '+e.a
 }
 list.append(details((e.solved?'✓ ':'↻ ')+e.topic+' · '+e.q,node('small',e.date+' · ×'+e.count+' · '+e.guess),row(f,button('✓',attempt),reason),status,button(t(24),()=>remove(state.errors,e))))
 }
 if(!state.errors.length)list.append(t(29));return list
}
let examTimer
function exams(){
 const bank=[...state.questions,...state.notes.flatMap(n=>n.cards.map(c=>({...c,topic:n.topic||n.title,sid:n.sid})))]
 const topic=select({'*':t(1),...Object.fromEntries(bank.map(c=>[c.topic,c.topic]))},'*')
 const file=input('TXT','','file'),area=multi(tr('Konu | Soru | Cevap','Topic | Question | Answer'))
 file.accept='.txt,.md,.pdf,.docx'
 file.onchange=async()=>{try{area.value=await extract(file.files[0])}catch{toast(t(33))}}
 const mins=input('min',30,'number');mins.min=1;mins.max=300
 function start(){
 const rows=bank.filter(c=>topic.value==='*'||c.topic===topic.value)
 if(!rows.length)return toast(t(29))
 const start=Date.now(),end=start+Math.max(1,Math.min(300,+mins.value||30))*60000
 const timer=node('h2'),panel=section(routeNames().exam,timer)
 const answers=rows.map((c,i)=>{const a=input('…');panel.append(line((i+1)+'. '+c.q,a));return a})
 let finished=false
 function finish(){
 if(finished)return
 finished=true;examRunning=false;clearInterval(examTimer)
 let score=0;const results=box('')
 rows.forEach((c,i)=>{
 const a=answers[i].value,ok=normalize(c.a)===normalize(a)
 if(ok)score++
 else recordError(state.errors,c.q,c.a,a||'—',c.topic,c.sid)
 results.append(node('p',(ok?'✓ ':'✕ ')+c.q+' → '+c.a))
 })
 activity('cards',rows.length)
 main.replaceChildren(section(score+' / '+rows.length,link(routeNames().errors,'#errors','main'),results))
 }
 function tick(){
 const left=Math.ceil((end-Date.now())/1000);timer.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
 if(left<=0)finish()
 }
 examRunning=finish;panel.prepend(node('small',tr('Bu ekrandan ayrılmak sınavı bitirir.','Leaving this view ends the exam.')))
 panel.append(button(tr('Sınavı bitir','Finish'),finish,'main'));main.replaceChildren(panel);examTimer=setInterval(tick,500);tick()
 }
 return section(routeNames().exam,row(topic,mins,'min',button('▶ '+bank.length,start,'main')),link(routeNames().errors,'#errors'),details(tr('Eski sınavları içe aktar','Import past papers'),node('p',area.placeholder+' · 1 / '+tr('satır','line')),file,area,button(t(13),()=>{
 const qs=parseQuestions(area.value)
 if(!qs.length||qs.length!==area.value.split(/\r?\n/).filter(x=>x.trim()).length)return toast(area.placeholder)
 state.questions.push(...qs);save();render()
 })),...state.questions.map(c=>details(c.topic+' · '+c.q,c.a,button(t(24),()=>remove(state.questions,c)))))
}
function printPage(title,contents){
 const wrap=box('paper',node('h1',title),contents);document.body.append(wrap)
 try{window.print()}finally{wrap.remove()}
}
function drawing(p){
 const c=node('canvas');c.width=900;c.height=420;c.className='board'
 const ctx=c.getContext('2d');ctx.strokeStyle='#4230ad';ctx.lineWidth=4;ctx.lineCap='round'
 if(p.image?.startsWith('data:image/png;base64,')){const img=new Image();img.onload=()=>ctx.drawImage(img,0,0);img.src=p.image}
 function move(e){const r=c.getBoundingClientRect();return [(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*420/r.height]}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(...move(e))}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){ctx.lineTo(...move(e));ctx.stroke()}}
 c.onpointerup=()=>{p.image=c.toDataURL();save()}
 return details('✎ '+tr('Çizim','Sketch'),c,button(t(24),()=>{ctx.clearRect(0,0,900,420);delete p.image;save()}))
}
function noteTools(p,f){
 const history=p.history??=[],redo=[],preview=box('preview')
 function snapshot(){if(history.at(-1)!==p.body)history.push(p.body);if(history.length>12)history.shift()}
 function replace(value){p.body=f.value=value;save();draw()}
 f.onfocus=()=>{snapshot();redo.length=0}
 f.oninput=()=>{p.body=f.value;save()}
 f.onblur=draw
 function draw(){
 preview.replaceChildren()
 const refs=[...state.subjects.map(s=>({name:s.name,sid:s.id})),...state.notes.map(n=>({name:n.title,sid:n.sid}))]
 for(const match of p.body.matchAll(/\[\[([^\]]+)\]\]/g)){
 const dest=refs.find(r=>r.name===match[1]);if(dest)preview.append(link(' ↗ '+dest.name,'#subject/'+dest.sid))
 }
 for(const n of state.notes)if(n!==p&&(n.body.includes('[['+p.title+']]')||n.body.includes('[['+nameOf(p)+']]')))preview.append(link(' ↩ '+n.title,'#subject/'+n.sid))
 for(const block of p.body.split(String.fromCharCode(96).repeat(3)).filter((_,i)=>i%2)){
 const code=node('pre')
 for(const tok of block.split(/(\b(?:if|else|def|class|for|while|function|const|let|return|import|print|SELECT|FROM|WHERE)\b)/g).entries())code.append(tok[0]%2?node('mark',tok[1]):tok[1])
 preview.append(code)
 }
 }
 draw()
 const order=box('order')
 function reorder(){
 order.replaceChildren()
 p.cards.forEach((c,i)=>{
 const b=button((i+1)+' · '+c.a,()=>{if(i){p.cards.splice(i,1);p.cards.unshift(c);save();render()}})
 b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i))
 b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();const j=Number(e.dataTransfer.getData('text/plain'));if(p.cards[j]){p.cards.splice(i,0,p.cards.splice(j,1)[0]);save();render()}}
 order.append(b)
 })
 }
 reorder()
 const rules=multi('E = mc²',p.rules||'')
 rules.oninput=()=>{p.rules=rules.value;save()}
 return box('',languageTools(f,p),preview,details(tr('Not araçları','Note tools'),row(saveField(p,'week',tr('Hafta','Week')),saveField(p,'topic',tr('Konu','Topic'))),
 row(button('↶',()=>{while(history.length&&history.at(-1)===p.body)history.pop();if(history.length){redo.push(p.body);replace(history.pop())}}),button('↷',()=>{if(redo.length){snapshot();replace(redo.pop())}}),button('Cornell',()=>{snapshot();replace(tr('İpuçları','Cues')+'\n\n'+t(16)+'\n'+p.body+'\n\n'+tr('Özet','Summary')+'\n')}),button(tr('Geçmiş','History'),()=>dialog(t(16),...history.map(x=>node('pre',x))))),
 details(tr('Kart sırası','Card order'),order),drawing(p),visualNote(p),rules,button(tr('Kural kartlarını yazdır','Print rule cards'),()=>printPage(p.title,node('div',node('pre',rules.value),...p.cards.map(c=>node('p',c.q+' → '+c.a)))))))
}
function folders(s){
 const list=box(''),groups=new Map()
 for(const n of state.notes.filter(n=>n.sid===s.id)){
 const k=[n.week,n.topic].filter(Boolean).join(' · ')||t(16)
 if(!groups.has(k))groups.set(k,box(''))
 const a=note(n);a.id='n'+n.id;groups.get(k).append(a)
 }
 for(const [k,v] of groups){const d=details(k,v);d.open=true;list.append(d)}
 return list
}
function archive(){
 const out=section(routeNames().archive)
 for(const s of state.subjects.filter(s=>s.archived))out.append(row(link(s.name,'#subject/'+s.id),button(t(37),()=>{s.archived=false;save();render()})))
 for(const n of state.bin)out.append(row(n.title,button(t(37),()=>{state.notes.unshift(n);state.bin.splice(state.bin.indexOf(n),1);save();render()}),button(t(24),()=>remove(state.bin,n))))
 return out
}
function listEditor(key,fields,sid){
 const inputs=fields.map(([k,label,type])=>textField(label,'',type))
 const out=box('')
 function add(){
 if(!inputs[0].value.trim())return
 if(inputs.some(f=>!f.reportValidity()))return
 const x={sid}
 fields.forEach(([k],i)=>x[k]=inputs[i].value.trim());state[key].unshift(x);save();render()
 }
 out.append(row(...inputs,button('+',add)))
 for(const x of state[key].filter(x=>x.sid===sid)){
 out.append(box('item',...fields.map(([k,label,type])=>type==='url'&&/^https?:\/\//i.test(x[k])?link(x[k],x[k]):saveField(x,k,label,type)),button('×',()=>remove(state[key],x))))
 }
 return out
}
function courseTools(s){
 const n=state.notes.filter(x=>x.sid===s.id).reduce((a,x)=>a+x.cards.length,0)
 const fields=[['teacher',tr('Hoca','Instructor')],['email','Email','email'],['office',tr('Ofis saati','Office hours')],['credits',tr('Kredi','Credits'),'number'],['prereq',tr('Ön koşul','Prerequisite')],['target',tr('Hedef not','Target grade')],['format',tr('Sınav formatı','Exam format')]]
 return details(s.name+' · '+(s.minutes||0)+' min · '+n+' '+t(17),box('grid',...fields.map(a=>saveField(s,...a))),
 listEditor('links',[['title','Moodle / Zoom / Teams'],['url','URL','url']],s.id),
 listEditor('books',[['title',tr('Kitap','Book')],['read',tr('Okunan sayfa','Page'),'number'],['total',tr('Toplam sayfa','Total pages'),'number']],s.id),
 row(button(s.archived?t(37):routeNames().archive,()=>{s.archived=!s.archived;save();location.hash='subjects'}),button((s.passed?'✓ ':'')+tr('Geçtim','Passed'),()=>{s.passed=!s.passed;save();render()})))
}
function visualNote(p){
 const formula=multi('x^{2} + \\frac{a}{b}',p.math||''),source=multi('flowchart TD\nA[Input] --> B[Output]',p.chart||''),out=box('diagram')
 function display(){
 if(formula.value!==p.math||source.value!==p.chart){p.math=formula.value;p.chart=source.value;save()}
 const math=(tag,...children)=>{const n=document.createElementNS('http://www.w3.org/1998/Math/MathML',tag);n.append(...children);return n}
 const root=math('math')
 const re=/\\frac\{([^{}]+)\}\{([^{}]+)\}|\\sqrt\{([^{}]+)\}|([\p{L}\d]+)([\^_])\{([^{}]+)\}|\\(pi|alpha|beta|theta|sum|int)|\d+|\S/gu
 for(const [token,a,b,c,base,kind,exp,greek] of p.math.slice(0,800).matchAll(re)){
 root.append(a?math('mfrac',math('mtext',a),math('mtext',b)):c?math('msqrt',math('mtext',c)):base?math(kind==='^'?'msup':'msub',math('mi',base),math('mtext',exp)):math('mo',({pi:'π',alpha:'α',beta:'β',theta:'θ',sum:'∑',int:'∫'})[greek]||token))
 }
 out.replaceChildren(root)
 const edges=[],labels=new Map()
 for(const line of p.chart.split('\n').slice(0,100)){
 const ids=line.split('-->').map(x=>x.trim())
 if(ids.length<2)continue
 const list=ids.map(x=>{const m=x.match(/^([\w]+)\[([^\]]+)\]$/);if(m)labels.set(m[1],m[2]);return m?m[1]:x})
 for(let i=1;i<list.length;i++)edges.push([list[i-1],list[i]])
 }
 for(const from of new Set(edges.map(e=>e[0]))){
 const branches=box('branches',...edges.filter(e=>e[0]===from).map(e=>box('tag',labels.get(e[1])||e[1])))
 out.append(row(box('tag',labels.get(from)||from),'→',branches))
 }
 }
 if(p.math||p.chart)display()
 return details('MathML · '+tr('Zihin haritası','Mind map'),formula,source,button('▶ '+t(9),display),out)
}

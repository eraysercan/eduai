const $=s=>document.querySelector(s), main=$('main'), key='eduai:studio4'
function read(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
const old=read('eduai:profile',{})
let state=read(key,{user:old.username||'',uni:old.school||'',faculty:'',program:'',year:1,subjects:[],events:[],notes:[],daily:''})
upgrade(state)
let lang=read('eduai:lang',navigator.language.slice(0,2))
if(!Object.hasOwn(languages,lang))lang='en'
const t=i=>dictionary[Object.keys(languages).indexOf(lang)][i],id=()=>crypto.randomUUID()
function toast(message){$('aside').replaceChildren(message,button('×',()=>$('aside').replaceChildren()))}
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{toast('Storage full · '+t(36));return false}}
function node(tag,...items){const e=document.createElement(tag);e.append(...items);return e}
function box(cls,...items){const d=node('div',...items);d.className=cls;return d}
const row=(...items)=>box('row',...items),section=(title,...items)=>node('section',node('h2',title),...items)
function button(label,fn,cls=''){const b=node('button',label);b.type='button';b.onclick=fn;b.className=cls;return b}
function link(text,url,cls=''){const a=node('a',text);a.href=url;a.className=cls;return a}
function input(label,value='',type='text'){const n=node('input');n.type=type;n.placeholder=label;n.value=value;n.setAttribute('aria-label',label);n.maxLength=120;return n}
function select(values,value){const s=node('select');for(const [k,v] of Object.entries(values))s.add(new Option(v,k));s.value=value;return s}
function field(i,n){return node('label',t(i),n)}
function download(name,data,type='text/plain'){const a=link('',URL.createObjectURL(new Blob([data],{type})));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function remove(arr,x){if(confirm(t(24)+' · '+(x.title||x.name)+'?')){arr.splice(arr.indexOf(x),1);save();render()}}
function openSubject(s){location.hash='subject/'+s.id}
function addSubject(name){
 name=name.trim()
 if(!name)return
 let s=state.subjects.find(x=>x.name.toLowerCase()===name.toLowerCase())
 if(!s){s={id:id(),name};state.subjects.push(s);save()}
 return s
}
function profile(){
 const user=input(t(8),state.user),uni=input(t(4),state.uni),program=input(t(6),state.program)
 const faculty=select({'':'—',...Object.fromEntries(Object.keys(catalog).map(k=>[k,k]))},state.faculty)
 const year=select({1:1,2:2,3:3,4:4,5:5,6:'6+'},state.year)
 const form=node('form',box('grid',field(8,user),field(4,uni),field(5,faculty),field(6,program),field(7,year)),node('button',t(9)+' →'))
 for(const f of [user,faculty,uni,program]){f.required=true;if(f.tagName==='INPUT')f.pattern='.*\\S.*'}
 form.lastChild.className='main'
 form.onsubmit=e=>{e.preventDefault();Object.assign(state,{user:user.value.trim(),uni:uni.value.trim(),program:program.value.trim(),faculty:faculty.value,year:+year.value});save();location.hash='subjects';render()}
 main.append(node('article',node('h1',state.faculty?state.user:tr('Notlarını yükle. Özet ve kartlar hazır.','Drop in your notes. Get summaries and cards.')),node('div',state.faculty?t(5)+' → '+t(10)+' → '+t(31):tr('Ücretsiz · hesap yok · verilerin cihazında kalır','Free · no account · your data stays on your device'))),section(t(3),form))
 if(state.faculty)main.append(toolbox())
 main.append(settings())
}
function subjects(){
 const name=input(t(12)),code=input('Code · ABC101')
 const manual=row(name,code,button('+ '+t(13),()=>{if(name.value.trim()){addSubject(name.value+(code.value.trim()?' · '+code.value.trim():''));render()}},'main'))
 main.append(node('h1',t(1)),planGoals(),section(t(11),manual))
 if(window.indexedDB)inbox('get').then(f=>{if(f&&location.hash==='#subjects')main.prepend(row(f.name,t(44),button(t(24),()=>inbox('delete').then(render))))}).catch(()=>{})
 if(state.subjects.length)main.append(subjectList())
 const cu=/^(caucasus university|cu)$/i.test(state.uni)&&state.faculty==='Computer Science & AI'&&/\bai\b|artificial intelligence|yapay zek/i.test(state.program)&&state.year<=3
 let names=(cu?cuYears[state.year-1]:catalog[state.faculty]).split(',').filter(Boolean)
 if(!cu){const offset=Math.min(names.length-3,(state.year-1)*2);names=names.slice(offset).concat(names.slice(0,offset))}
 if(names.length)main.append(section(t(10),node('small',cu?'Caucasus University · CS & AI · 2026 · '+t(7)+' '+state.year:t(30)+' · '+state.faculty),row(...names.map(n=>{
 const exists=state.subjects.some(x=>x.name.toLowerCase()===n.toLowerCase())
 const b=button((exists?'✓ ':'+ ')+n,()=>{addSubject(n);render()});b.disabled=exists;return b
 }))))
}
function subjectList(){
 return section(t(1),...state.subjects.filter(s=>!s.archived).map((s,i)=>box('item',box('tag',String(i+1).padStart(2,'0')),node('strong',link(s.name,'#subject/'+s.id)),node('small',t(16)+' · '+state.notes.filter(x=>x.sid===s.id).length),link('→','#subject/'+s.id,'main'))))
}
function subject(s){
 const title=input(t(39)),file=input('PDF, DOCX, TXT, MD','','file'),area=node('textarea'),status=node('small')
 file.accept='.pdf,.docx,.txt,.md';area.placeholder=t(15);area.maxLength=500000
 const generate=button(t(14)+' →',async()=>{
 generate.disabled=true;status.textContent='…'
 try{
 const pack=await runStudy(area.value)
 if(!generate.isConnected||!state.subjects.includes(s))return
 state.notes.unshift({...pack,title:title.value.trim()||s.name,sid:s.id,id:id()})
 if(save())render()
 }catch{status.textContent=t(33)}finally{generate.disabled=false}
 },'main')
 area.ondragover=e=>e.preventDefault()
 area.ondrop=e=>{if(e.dataTransfer.files.length){e.preventDefault();loadFile(e.dataTransfer.files[0])}}
 file.onchange=()=>loadFile(file.files[0])
 async function loadFile(f){if(!f||file.disabled)return
 area.value='';status.textContent='…';generate.disabled=true;file.disabled=true
 try{const text=await extract(f);if(!text.trim()||text.length>500000)throw Error()
 area.value=text;title.value=f.name;status.textContent=t(32)
 }catch{status.textContent=t(33)}finally{generate.disabled=false;file.disabled=false}
 }
 const edit=button(t(25),()=>{const n=prompt(t(12),s.name)?.trim();if(n&&!state.subjects.some(x=>x.name.toLowerCase()===n.toLowerCase())){s.name=n;save();render()}})
 const del=button(t(24),()=>{
 if(!confirm(s.name+' + '+t(16)+' + '+t(2)+' · '+t(46)+'?'))return
 for(const k of ['notes','events','bin','books','links','errors'])state[k]=state[k].filter(x=>x.sid!==s.id)
 state.subjects=state.subjects.filter(x=>x!==s);save();location.hash='subjects'
 })
 main.append(link('← '+t(1),'#subjects'),row(node('h1',s.name),edit,del),
 box('grid',section(t(31),node('small','PDF · DOCX · TXT · MD / 15 MB / 150 PDF pages'),row(file),title,area,languageTools(area),status,row(generate,button('+ '+t(16),()=>{
 if(!area.value.trim())return
 const q=prompt(tr('Kart sorusu','Card question'),title.value||s.name)
 if(!q?.trim())return
 const a=prompt(tr('Kısa cevap','Short answer'))
 if(!a?.trim())return
 state.notes.unshift({title:title.value||s.name,sid:s.id,id:id(),body:area.value,cards:[{q,a}]})
 if(save())render()
 }))),section(t(27),...upcoming(s.id),link('+ '+t(2),'#planner/'+s.id,'main'))))
 main.append(courseTools(s),folders(s))
 if(window.indexedDB)inbox('get').then(shared=>{if(shared&&area.isConnected)area.before(row(shared.name,button(t(13),async()=>{await loadFile(shared);if(area.value)await inbox('delete');if(area.value)area.previousElementSibling?.remove()}),button(t(24),()=>inbox('delete').then(render))))}).catch(()=>{})
}
function note(pack){
 const body=node('textarea');body.value=pack.body;body.oninput=()=>{pack.body=body.value;save()}
 const deck=box('deck');let i=0
 function show(){
 const c=pack.cards[i]
 const answer=node('strong',c.a);answer.hidden=true
 const actions=row(button(t(18),()=>{answer.hidden=false;actions.replaceChildren(...[40,41].map(j=>button(t(j),()=>{c.ok=j===40;if(!c.ok)wrong(c,"↻",pack);activity("cards");i=(i+1)%pack.cards.length;show()})))}),button(t(19),()=>{i=(i+1)%pack.cards.length;show()}))
 deck.replaceChildren(node('small',t(17)+' · '+(i+1)+' / '+pack.cards.length+'   ✓ '+pack.cards.filter(x=>x.ok).length),node('p',c.q),answer,actions)
 }
 show()
 return section(pack.title,node('small',t(45)+' · '+t(32)),body,noteTools(pack,body),deck,row(button('🔗 '+tr('Bağlantıyla paylaş','Share link'),()=>shareDeck(pack)),button(t(26),()=>download('EduAI.txt',pack.title+'\n'+pack.body+'\n\n'+pack.cards.map(c=>c.q+' → '+c.a).join('\n'))),button(t(24),()=>{state.bin.unshift(pack);state.notes.splice(state.notes.indexOf(pack),1);save();render()})))
}
const nameOf=e=>state.subjects.find(x=>x.id===e.sid)?.name||''
function times(e){
 const d=new Date(e.when)
 if(e.weekly)while(+d<Date.now()-3600000)d.setDate(d.getDate()+7)
 return d
}
const format=d=>d.toLocaleString(lang,{weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'2-digit',minute:'2-digit'})
function eventRow(e,edit){
 const d=times(e)
 const risk=box('risk')
 if(e.type===21){
 const cs=state.notes.filter(x=>x.sid===e.sid).flatMap(x=>x.cards)
 const percent=cs.length?Math.round(100*cs.filter(c=>c.ok).length/cs.length):0
 const days=Math.ceil((d-Date.now())/86400000)
 if(days>=0)risk.append((days<=3&&percent<70?'⚠ ':'')+days+tr(' gün',' days')+' · '+(cs.length?percent+'% '+t(17):'—'))
 }
 return box('item',risk,box('tag',t(e.type)),node('strong',nameOf(e)+' · '+e.title,node('br'),node('small',format(d)+(e.weekly?' ↻':''))),...(edit?[button(t(25),()=>edit(e)),button(t(24),()=>remove(state.events,e))]:[]))
}
function upcoming(sid){
 const list=state.events.filter(e=>(!sid||e.sid===sid)&&times(e)>=Date.now()-3600000).sort((a,b)=>times(a)-times(b)).slice(0,6)
 return list.length?list.map(e=>eventRow(e)): [node('p',t(29))]
}
function home(){
 backupReminder()
 main.append(row(link(routeNames().focus,'#focus','main'),link(routeNames().exam,'#exam'),link(routeNames().errors+' · '+state.errors.filter(x=>!x.solved).length,'#errors'),toolbox()))
 const today=state.log[day()]?.minutes||0
 const bar=node('progress');bar.max=state.goal;bar.value=today
 main.append(node('article',node('div',format(new Date())),node('h1',tr('Merhaba, ','Hi, ')+state.user+' 👋'),node('p',state.program+' · '+state.uni),row(bar,today+' / '+state.goal+' min · 🔥 '+streak(state.log)+tr(' gün',' days')),link(t(1)+' →','#subjects','main')))
 const notes=state.notes.slice(0,5).map(n=>box('item',link(n.title,'#subject/'+n.sid),node('small',t(17)+' · '+n.cards.length)))
 main.append(box('grid',section(t(27),...upcoming(),link('+ '+t(2),'#planner')),section(t(16),...(notes.length?notes:[node('p',t(29))]),link(t(14)+' →','#subjects'))))
 if(window.indexedDB)inbox('get').then(f=>{if(f&&location.hash==='#subjects')main.prepend(row(f.name,t(44),button(t(24),()=>inbox('delete').then(render))))}).catch(()=>{})
 if(state.subjects.length)main.append(subjectList())
}
function planner(sid){
 if(!state.subjects.length){main.append(link('+ '+t(11),'#subjects','main'));return}
 const course=select(Object.fromEntries(state.subjects.map(s=>[s.id,s.name])),sid||state.subjects[0].id)
 const kind=select({20:t(20),21:t(21),35:t(35)},20),date=input(t(2),'','datetime-local'),title=input(t(39)),weekly=input('','','checkbox')
 weekly.checked=true;kind.onchange=()=>weekly.checked=kind.value==='20'
 let editing
 const submit=button(t(13),()=>{
 if(!date.value||!date.reportValidity()||!course.value)return
 const e={id:editing?.id||id(),sid:course.value,title:title.value.trim()||t(+kind.value),when:date.value,weekly:weekly.checked,type:+kind.value}
 if(editing)state.events[state.events.indexOf(editing)]=e;else state.events.push(e)
 save();render()
 },'main')
 function edit(e){editing=e;course.value=e.sid;kind.value=e.type;date.value=e.when;title.value=e.title;weekly.checked=e.weekly;submit.textContent=t(9);title.focus()}
 main.append(node('h1',t(2)),section(t(13),box('grid',field(44,course),field(2,kind),field(39,title),field(2,date)),row(node('label',weekly,' '+t(22)),submit)),alerts())
 if(state.events.length)main.append(section(t(2),button(t(42)+' · ICS',calendar),...[...state.events].sort((a,b)=>times(a)-times(b)).map(e=>eventRow(e,edit))))
}
function calendar(){
 const stamp=s=>s.replace(/[-:]/g,'').slice(0,13)+'00'
 const clean=s=>s.replace(/\\/g,'\\\\').replace(/[\r\n]/g,' ').replace(/[,;]/g,'\\$&')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//EduAI//Study//EN']
 for(const e of state.events){
 lines.push('BEGIN:VEVENT','UID:'+clean(e.id)+'@eduai.local','DTSTAMP:'+stamp(new Date().toISOString())+'Z','DTSTART:'+stamp(e.when),'DURATION:PT1H','SUMMARY:'+clean(nameOf(e)+' - '+e.title))
 if(e.weekly)lines.push('RRULE:FREQ=WEEKLY')
 lines.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT15M','DESCRIPTION:EduAI','END:VALARM','END:VEVENT')
 }
 download('EduAI.ics',[...lines,'END:VCALENDAR',''].join('\r\n'),'text/calendar')
}
function alerts(){
 const hour=input('','','time');hour.value=state.daily
 hour.onchange=()=>{state.daily=hour.value;save()}
 const enable=button(t(23),async()=>{
 try{toast(await Notification.requestPermission())}catch{toast(t(43))}
 })
 return section(t(34),row(hour,button(t(38),()=>{hour.value=state.daily='';save()}),enable),node('small',t(43)+' · '+t(20)+' / '+t(21)+' / '+t(35)+' −15 min'))
}
function check(){
 if(!state.faculty)return
 const d=new Date(),day=d.toDateString(),now=d.toTimeString().slice(0,5),messages=[]
 if(state.daily&&now>=state.daily&&state.last!==day&&state.notes.length){
 const n=state.notes.find(n=>n.cards.some(c=>!c.ok))||state.notes[0]
 messages.push(t(34)+' '+nameOf(n));state.last=day
 }
 for(const e of state.events){
 const start=+times(e)
 if(start-Date.now()<=900000&&start>=Date.now()-60000&&e.sent!==start){
 messages.push(t(e.type)+' · '+nameOf(e)+' · '+format(new Date(start)));e.sent=start
 }}
 if(!messages.length)return
 save();const body=messages.join(' / ');toast(body)
 if(window.Notification?.permission==='granted')navigator.serviceWorker?.getRegistration().then(r=>r?.showNotification('EduAI',{body,icon:'./icon-192.png'})).catch(()=>{})
}
function valid(d){
 const str=x=>typeof x==='string',arr=(a,f)=>Array.isArray(a)&&a.every(x=>x&&f(x))
 if(!d||![d.user,d.uni,d.program,d.daily].every(str)||!Object.hasOwn(catalog,d.faculty)||![1,2,3,4,5,6].includes(d.year))return false
 if(!arr(d.subjects,x=>str(x.id)&&/^[a-z0-9-]{36}$/i.test(x.id)&&str(x.name)))return false
 const common=x=>d.subjects.some(s=>s.id===x.sid)&&str(x.title)&&str(x.id)
 return arr(d.notes,x=>common(x)&&str(x.body)&&x.cards?.length&&arr(x.cards,c=>str(c.q)&&str(c.a)))&&arr(d.events,x=>common(x)&&[20,21,35].includes(x.type)&&str(x.when)&&/^\d{4}-/.test(x.when)&&Number.isFinite(Date.parse(x.when))&&typeof x.weekly==='boolean')
}
function settings(){return backups()}
function render(){
 if(examRunning){examRunning();return}
 clearInterval(focusTick);clearInterval(examTimer);silence();closePeer()
 if(state.accent&&/^#[0-9a-f]{6}$/i.test(state.accent)){const h=state.accent,l=(parseInt(h.slice(1,3),16)*.3+parseInt(h.slice(3,5),16)*.59+parseInt(h.slice(5,7),16)*.11)/255;document.documentElement.style.setProperty('--brand',h);document.documentElement.style.setProperty('--on-brand',l>.6?'#141a3d':'#fff')}
 
 const [page,sid]=location.hash.slice(1).split('/')
 document.documentElement.lang=lang;$('#soon').textContent=t(28)
 $('nav').replaceChildren(...['home','subjects','planner','profile'].map((p,i)=>link(t(i),'#'+p,(!state.faculty?'profile':page==='subject'?'subjects':page||'home')===p?'active':'')))
 main.replaceChildren()
 if(!state.faculty||page==='profile')profile()
 else if(extras(page))return
 else if(page==='subjects')subjects()
 else if(page==='planner')planner(sid)
 else if(page==='subject'&&state.subjects.some(x=>x.id===sid))subject(state.subjects.find(x=>x.id===sid))
 else home()
}
for(const [k,v] of Object.entries(languages))$('#lang').add(new Option(v,k))
$('#lang').value=lang;$('#lang').onchange=e=>{lang=e.target.value;localStorage.setItem('eduai:lang',JSON.stringify(lang));render()}
document.documentElement.classList.toggle('dark',read('eduai:theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')==='dark')
$('#theme').onclick=()=>localStorage.setItem('eduai:theme',JSON.stringify(document.documentElement.classList.toggle('dark')?'dark':'light'))
window.onhashchange=()=>{render();scrollTo(0,0)}
$('#cmd').onclick=palace
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!$('dialog[open]'))palace()}})
window.addEventListener('error',e=>{state.logs=[day()+' '+(e.error?.name||'Error')+' #'+e.lineno,...(state.logs||[])].slice(0,10);save()})
render();check();clockCheck();setInterval(check,15000);setInterval(clockCheck,1000)
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js')

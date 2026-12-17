let sound,focusTick,examRunning=false
function silence(){if(sound){sound.close();sound=null}}
function ambience(mode){
 silence()
 if(!mode)return
 const ctx=sound=new AudioContext(),vol=ctx.createGain()
 vol.gain.value=.035;vol.connect(ctx.destination)
 const buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*(mode==='rain'?1+.3*Math.sin(i*70/ctx.sampleRate):1)
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 filter.type=mode==='rain'?'lowpass':'allpass';filter.frequency.value=2200
 src.buffer=buffer;src.loop=true;src.connect(filter);filter.connect(vol);src.start()
 if(mode==='cafe'){
 filter.type='bandpass';filter.frequency.value=530;filter.Q.value=.8
 for(let j=0;j<16;j++){
 const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+j*1.5+Math.random()
 o.frequency.value=900+Math.random()*600;g.gain.setValueAtTime(.002,at);g.gain.exponentialRampToValueAtTime(.00001,at+.25)
 o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.3)
 if(j===15)o.onended=()=>{if(sound===ctx)ambience(mode)}
 }
 }
 if(mode==='lofi'){
 vol.gain.value=.008
 for(let j=0;j<48;j++){
 const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+j*.75
 o.frequency.value=[196,246.94,293.66,369.99,329.63,293.66,220,246.94][j%8]
 g.gain.setValueAtTime(.015,at);g.gain.exponentialRampToValueAtTime(.0001,at+1.45)
 o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+1.5)
 if(j===47)o.onended=()=>{if(sound===ctx)ambience(mode)}
 }
 }
}
function focusPanel(){
 const course=select({'':t(44),...Object.fromEntries(state.subjects.map(s=>[s.id,s.name]))},state.timer?.sid||'')
 const minutes=input('min',state.timer?.minutes||25,'number');minutes.min=1;minutes.max=180
 const clock=box('clock'),progress=node('progress'),goal=input('min',state.goal,'number')
 const sounds=select({'':'♫ —',cafe:tr('Kafe','Café'),rain:tr('Yağmur','Rain'),white:tr('Beyaz gürültü','White noise'),lofi:'Lo-fi'},'')
 sounds.onchange=()=>ambience(sounds.value)
 const audio=node('audio'),file=input('Music','','file');file.accept='audio/*';audio.controls=true
 file.onchange=()=>{if(file.files[0]){silence();if(audio.src)URL.revokeObjectURL(audio.src);audio.src=URL.createObjectURL(file.files[0]);audio.play()}}
 const panel=section(routeNames().focus)
 const control=button('▶',()=>{
 const n=Math.max(1,Math.min(180,Math.round(+minutes.value||25)))
 const a=state.timer??={sid:course.value,minutes:n,left:n*60000}
 if(a.until){a.left=Math.max(0,a.until-Date.now());delete a.until}else a.until=Date.now()+a.left
 save();tick()
 },'main')
 goal.onchange=()=>{state.goal=Math.min(1440,Math.max(1,+goal.value||120));save();tick()}
 const caption=node('small')
 function tick(){
 const a=state.timer,sec=Math.max(0,Math.ceil((a?.until?a.until-Date.now():a?.left??(+minutes.value||25)*60000)/1000))
 minutes.disabled=course.disabled=!!a
 clock.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
 control.textContent=a?.until?'Ⅱ':'▶'
 const n=state.log[day()]?.minutes||0
 progress.max=state.goal;progress.value=n
 caption.textContent=n+' / '+state.goal+' min'+(n>=300?' · '+tr('Bugün 5 saati geçtin. Mola ver.','5 hours today. Take a break.'):'')
 }
 minutes.oninput=tick;tick();focusTick=setInterval(tick,500)
 const full=button('⛶',async()=>{if(document.fullscreenElement)await document.exitFullscreen();else try{await panel.requestFullscreen()}catch{panel.classList.toggle('immersive')}})
 panel.className='focus'
 panel.append(row(course,minutes,'min',full),clock,row(control,button('↺',()=>{delete state.timer;save();tick()})),row(sounds,audio),file,details(tr('Günlük hedef','Daily goal'),goal),progress,caption)
 return panel
}
function finishFocus(){
 const a=state.timer
 if(!a?.until||a.until>Date.now())return
 delete state.timer
 const s=state.subjects.find(x=>x.id===a.sid)
 if(s)s.minutes=(s.minutes||0)+a.minutes
 activity('minutes',a.minutes);activity('sessions')
 silence();document.querySelector('audio')?.pause()
 const f=multi(tr('Ne öğrendim?','What did I learn?')),count=node('strong','60')
 const panel=document.fullscreenElement||document.querySelector('.immersive')||document.body
 const d=node('dialog',node('h2',tr('Mola zamanı','Break time')),node('p',tr('Su iç, esne ya da gözlerini dinlendir.','Drink water, stretch or rest your eyes.')),count,f,button(t(9),()=>{if(f.value.trim())state.reflections.unshift({date:day(),body:f.value});save();d.close()}),button(t(38),()=>d.close()))
 panel.append(d);d.showModal()
 const until=Date.now()+60000,interval=setInterval(()=>{count.textContent=String(Math.max(0,Math.ceil((until-Date.now())/1000)))},500)
 d.onclose=()=>{clearInterval(interval);d.remove()}
}
function career(){
 const title=[['title',t(39)]],url=['url','URL','url']
 const cv=saveField(state,'cv','CV · '+tr('Eğitim, deneyim ve beceriler','Education, experience & skills'),'area')
 return section(routeNames().career,details('CV · Portfolio',cv,button('PDF',()=>printPage(state.user,node('div',node('pre',state.cv||''),...state.projects.map(x=>node('p',x.title+' '+x.url)))))),
 details(tr('Projeler','Projects'),listEditor('projects',[...title,url])),
 details(tr('Staj ve iş başvuruları','Applications'),listEditor('jobs',[['title',tr('Şirket','Company')],['status',tr('Durum','Status')],['date',t(2),'date']])),
 details(tr('Sertifika ve kurslar','Certificates & courses'),listEditor('certs',[...title,url,['date',t(2),'date']])),
 details(tr('Mülakat provası','Interview practice'),...['Describe a difficult debugging session.','Explain a project to a nontechnical audience.','Why this role?','What did you learn from a failed experiment?'].map((q,i)=>saveField(state,'interview'+i,q,'area'))),
 details(tr('Kod pratiği','Coding practice'),...['Find the first duplicate in a list in O(n) expected time.','Reverse a singly linked list in place.','Use a stack to validate balanced brackets.'].map((q,i)=>saveField(state,'code'+i,q,'area'))))
}
function balance(){
 const mood=select({1:'1',2:'2',3:'3',4:'4',5:'5'},3),energy=mood.cloneNode(true)
 return section(routeNames().balance,row(line(tr('Ruh hali','Mood'),mood),line(tr('Enerji','Energy'),energy),button(t(9),()=>{
 state.journal.unshift({date:day(),mood:mood.value,energy:energy.value});save();render()
 })),...state.journal.slice(0,7).map(x=>row(x.date,' · '+x.mood+' / '+x.energy+' · '+(state.log[x.date]?.minutes||0)+' min',button('×',()=>remove(state.journal,x)))),
 details(tr('Nefes molası','Breathing break'),box('breath','↕'),tr('Halkayla rahatça nefes al ve ver.','Breathe comfortably with the circle.')),
 row(saveField(state,'water',tr('Su','Water'),'time'),saveField(state,'sleep',tr('Uyku','Sleep'),'time')),
 saveField(state,'week'+shiftDay(day(),-((new Date().getDay()+6)%7)),tr('Bu hafta ne iyi gitti? Neyi değiştireceğim?','What went well? What will I change?'),'area'),...state.reflections.map(x=>details(x.date,x.body,button('×',()=>remove(state.reflections,x)))))
}
function community(){
 const events=state.events.map(e=>nameOf(e)+' · '+e.title+' · '+format(times(e))).join('\n')
 return section(routeNames().community,room(),listEditor('campus',[['title',t(39)],['date',t(2),'datetime-local']]),
 details(tr('Takvim paylaşım önizlemesi','Calendar sharing preview'),node('pre',events),button(t(42),()=>{if(confirm(t(42)+'?'))calendar()})),
 ...state.notes.map(n=>details(n.title,node('pre',n.body),button('TXT ↓',()=>{if(confirm(t(26)+'?'))download('note.txt',n.body)}),details(t(17),node('pre',n.cards.map(c=>c.q+' → '+c.a).join('\n')),button('TXT ↓',()=>{
 if(confirm(t(26)+'?'))download('quiz.txt',n.cards.map(c=>[n.title,c.q,c.a].map(x=>x.replace(/[|\r\n]/g,' ')).join(' | ')).join('\n'))
 })))))
}
function clockCheck(){
 finishFocus()
 for(const k of ['water','sleep'])if(state[k]===new Date().toTimeString().slice(0,5)&&state[k+'Day']!==day()){
 state[k+'Day']=day();save();toast(k==='water'?tr('Su molası','Water break'):tr('Uyku zamanı','Bedtime'))
 }
}
function extras(page){
 const screens={focus:focusPanel,career,balance,community,errors,exam:exams,archive,year:yearPanel,
 words:()=>box('',translatePanel(),...state.words.map(x=>row(x.word+' → '+x.meaning,button('×',()=>remove(state.words,x)))),details('20 · '+routeNames().words,...lexicon.map(x=>node('p',x.join(' · '))))),
 updates:()=>section('5.0 · '+routeNames().updates,node('p',tr('Ctrl+K ile ara. Kartları tekrarla, hatalarını incele ve çalışma süreni takip et.','Search with Ctrl+K, review mistakes and track study time.')),toolbox(),node('p',state.logs?.join(' · ')||''))}
 if(Object.hasOwn(screens,page)){main.append(screens[page]());return true}
 return false
}
function planGoals(){
 const passed=state.subjects.filter(s=>s.passed)
 return details('GPA · ECTS',row(saveField(state,'gpa','GPA','number'),saveField(state,'required',tr('Toplam ders','Required subjects'),'number')),node('p',passed.reduce((n,s)=>n+(+s.credits||0),0)+' ECTS · '+passed.length+' ✓ · '+(state.required?Math.max(0,state.required-passed.length):'—')+' '+tr('kalan','remaining')))
}

// Optional two-person session. No discovery or external relay.
let closePeer=()=>{}
function room(){
 const local=node('video'),remote=node('video')
 local.muted=remote.muted=true;local.autoplay=remote.autoplay=true;local.playsInline=remote.playsInline=true
 const status=node('p','—'),incoming=multi(tr('Arkadaşının kodu','Peer code')),outgoing=multi(tr('Senin kodun','Your code')),chat=box(''),entry=input(tr('Mesaj','Message'))
 outgoing.readOnly=true
 let pc,dc,stream,challenge,score=0
 const callId=crypto.randomUUID()
 function close(){
 dc?.close();pc?.close();stream?.getTracks().forEach(t=>t.stop());stream=dc=pc=null
 local.srcObject=remote.srcObject=null;outgoing.value=incoming.value='';status.textContent='—';challenge=null;score=0;chat.replaceChildren()
 }
 closePeer=close
 function send(msg){
 if(dc?.readyState!=='open'){status.textContent='Offline';return false}
 const raw=JSON.stringify(msg)
 if(raw.length>12000){status.textContent='12 KB';return false}
 dc.send(raw);return true
 }
 function attach(c){
 dc=c;c.onopen=()=>{status.textContent='● Online'}
 c.onclose=()=>{if(dc===c)close()}
 c.onmessage=e=>{
 if(typeof e.data!=='string'||e.data.length>12000||chat.children.length>=60)return
 try{
 const m=JSON.parse(e.data)
 if(m.type==='question'&&typeof m.q==='string'){
 const answer=input(t(18)),card=box('deck',m.q)
 card.append(row(answer,button('→',()=>{if(send({type:'answer',value:answer.value,id:m.id}))card.replaceChildren(m.q,' · ',answer.value)})))
 chat.prepend(card)
 }else if(m.type==='answer'&&challenge&&m.id===challenge.id&&typeof m.value==='string'){
 const correct=normalize(m.value)===normalize(challenge.a)
 if(correct)score++
 const result=(correct?'✓ ':'✕ ')+challenge.a+' · '+score
 send({type:'msg',value:result});chat.prepend(node('p',m.value+' → '+result));challenge=null
 }else if(m.type==='msg'&&typeof m.value==='string')chat.prepend(node('pre',m.value))
 }catch{}
 }
 }
 async function setup(answering){
 if(pc)return
 try{
 const desc=answering?JSON.parse(incoming.value):null
 if(answering&&desc.type!=='offer')throw Error()
 const conn=pc=new RTCPeerConnection({iceServers:[]})
 conn.onconnectionstatechange=()=>{if(conn!==pc)return;status.textContent=conn.connectionState;if(['failed','disconnected'].includes(conn.connectionState))close()}
 conn.onicecandidate=e=>{if(pc===conn&&!e.candidate)outgoing.value=JSON.stringify(conn.localDescription)}
 conn.ontrack=e=>{remote.srcObject=e.streams[0]}
 conn.ondatachannel=e=>attach(e.channel)
 if(!answering)attach(conn.createDataChannel('study'))
 const media=await navigator.mediaDevices.getUserMedia({video:true,audio:false})
 if(pc!==conn){media.getTracks().forEach(t=>t.stop());return}
 stream=media;local.srcObject=stream;stream.getTracks().forEach(t=>conn.addTrack(t,stream))
 if(answering)await conn.setRemoteDescription(desc)
 await conn.setLocalDescription(answering?await conn.createAnswer():await conn.createOffer())
 if(conn.iceGatheringState==='complete')outgoing.value=JSON.stringify(conn.localDescription)
 }catch{close();status.textContent='HTTPS / Camera / Code ✕'}
 }
 const finish=async()=>{try{const d=JSON.parse(incoming.value);if(d.type!=='answer')throw Error();await pc.setRemoteDescription(d)}catch{status.textContent='Code ✕'}}
 const area=details(tr('İki kişilik oda · deneysel','Pair room · experimental'),
 node('p',tr('Aynı ağda, yalnızca tanıdığın biriyle kullan. Kamera görüntüsü ve bağlantı bilgileri paylaşılır. Mikrofon kapalıdır. Kodları özel kanaldan ilet.','Use with a trusted friend on the same network. Video and network information are shared. No microphone. Exchange codes privately.')),
 node('p',tr('A davet oluşturur. B gelen kodu yapıştırıp yanıt oluşturur. A yanıtı yapıştırıp bağlanır.','A creates an invite. B pastes it and creates a response. A pastes the response and connects.')),
 row(button('A · '+tr('Kameralı davet','Video invite'),()=>setup(false)),button('B · '+tr('Kameralı yanıt','Video response'),()=>setup(true)),button('A · '+tr('Bağlan','Connect'),finish),button(t(38),close)),status,box('grid',local,remote),incoming,outgoing,
 row(entry,button('→',()=>{if(entry.value.trim()&&send({type:'msg',value:entry.value})){chat.prepend(node('p',entry.value));entry.value=''}})),
 button(tr('Kart sor','Challenge'),()=>{
 const cards=state.notes.flatMap(n=>n.cards)
 if(!cards.length)return toast(t(29))
 const c=cards[Math.floor(Math.random()*cards.length)]
 if(!confirm(c.q+' → '+c.a+' ?'))return
 const quiz={...c,id:callId+Date.now()}
 if(send({type:'question',q:c.q,id:quiz.id}))challenge=quiz
 }),button(t(2)+' →',()=>{
 const value=state.events.map(e=>nameOf(e)+' · '+e.title+' · '+format(times(e))).join('\n')
 if(value&&confirm(value+' ?'))send({type:'msg',value})
 }),chat)
 area.ontoggle=()=>{if(!area.open)close()}
 return area
}
window.addEventListener('pagehide',()=>closePeer())

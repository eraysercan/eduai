// Node 22+ · node --test tests.cjs
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const {shiftDay,freeze,streak,stats,recordError,parseQuestions,cryptBackup}=require('./core.js')
test('leap year & freeze never adds a study day',()=>{
 assert.equal(shiftDay('2024-03-01',-1),'2024-02-29')
 const log={'2026-01-01':{cards:2},'2026-01-03':{minutes:25,sessions:1}}
 assert.equal(freeze(log,'2026-01-03'),true)
 assert.equal(streak(log,'2026-01-03'),2)
 assert.equal(freeze(log,'2026-01-05'),false)
 assert.deepEqual(stats(log,'2026','2027'),{days:2,mins:25,cards:2,sessions:1,xp:14})
})
test('same wrong answer reopens one record',()=>{
 const list=[];recordError(list,'q','a','wrong','English');list[0].solved=true;recordError(list,'q','a','wrong2','English')
 assert.equal(list.length,1);assert.equal(list[0].count,2);assert.equal(list[0].solved,false)
})
test('question import',()=>assert.deepEqual(parseQuestions('SQL | sort | ORDER BY\ninvalid'),[{topic:'SQL',q:'sort',a:'ORDER BY'}]))
test('encrypted export, wrong password & tampering',async()=>{
 const text={body:'çığ · სწავლის · Azərbaycan'}
 const a=await cryptBackup(text,'samplepass12345')
 assert.deepEqual(await cryptBackup(a,'samplepass12345',true),text)
 await assert.rejects(cryptBackup(a,'other password',true))
 a.iv[0]^=1;await assert.rejects(cryptBackup(a,'samplepass12345',true))
})
test('UTF-8 and cloze text',()=>{
 const api=vm.runInNewContext(fs.readFileSync('reader.js','utf8')+';study')
 for(const [l,x] of Object.entries({ka:'საქართველოში სტუდენტები სწავლობენ მათემატიკას.',tr:'Öğrenciler ışığın hızını ölçüyor.',az:'Tələbələr riyaziyyatı öyrənirlər.'})){
 const p=api(new TextDecoder().decode(new TextEncoder().encode(x)),l)
 assert.ok(p.body.includes(x));assert.ok(p.cards[0].q.includes('_____'))
 }
})
test('offline files and manifest',()=>{
 const arr=fs.readFileSync('sw.js','utf8').match(/const files='([^']+)'/)[1].split(' ')
 for(const name of arr)assert.ok(fs.existsSync(name),name)
 assert.equal(JSON.parse(fs.readFileSync('manifest.webmanifest')).shortcuts.length,4)
})

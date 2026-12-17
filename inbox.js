function inbox(mode,file){
 return new Promise((resolve,reject)=>{
 const open=indexedDB.open('eduai-share',1)
 open.onupgradeneeded=()=>open.result.createObjectStore('incoming')
 open.onerror=()=>reject(open.error)
 open.onsuccess=()=>{
 const db=open.result,tx=db.transaction('incoming','readwrite'),s=tx.objectStore('incoming')
 const op=mode==='put'?s.put(file,'pdf'):mode==='get'?s.get('pdf'):s.delete('pdf')
 tx.oncomplete=()=>{db.close();resolve(op.result)}
 tx.onabort=()=>{db.close();reject(tx.error)}
 }
 })
}

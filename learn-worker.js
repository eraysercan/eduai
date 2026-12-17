importScripts('reader.js')
self.onmessage=({data})=>{
 try{postMessage(study(data.text,data.lang))}catch{postMessage(null)}
}

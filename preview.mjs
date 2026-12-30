// Check the local attachment without displaying its contents or storing the file.
export async function validateAttachment(file){
 const data=new Uint8Array(await file.arrayBuffer())
 let task
 try{
   const head=String.fromCharCode(...data.subarray(0,12))
   if(head.startsWith('%PDF-')){
     const lib=await import('./assets/pdf.min.mjs')
     lib.GlobalWorkerOptions.workerSrc=new URL('./assets/pdf.worker.min.mjs',import.meta.url).href
     task=lib.getDocument({data,verbosity:0,useSystemFonts:true,isEvalSupported:false})
     const doc=await task.promise
     await doc.getPage(1)
   }else if(head.startsWith('\xff\xd8\xff')||head.startsWith('\x89PNG\r\n\x1a\n')||
      (head.startsWith('RIFF')&&head.endsWith('WEBP'))){
     const bitmap=await createImageBitmap(file)
     bitmap.close()
   }else{
     if(!/\.txt$/i.test(file.name))throw Error()
     let text
     try{text=new TextDecoder('utf-8',{fatal:true}).decode(data)}
     catch{text=new TextDecoder('euc-kr',{fatal:true}).decode(data)}
     if(!text.trim()||text.includes('\0'))throw Error()
   }
 }finally{
   if(data.byteLength)data.fill(0)
   await task?.destroy().catch(()=>{})
 }
}

// Prepare the report on device after the shake. Send a PDF only if text is missing.
export async function prepareReport(file){
 if(!file.size||file.size>10*1024*1024)throw Error('size')
 const bytes=new Uint8Array(await file.arrayBuffer())
 const head=String.fromCharCode(...bytes.subarray(0,12))
 function media(type){
   return new Promise((resolve,reject)=>{
     const reader=new FileReader()
     reader.onload=()=>resolve({media:reader.result})
     reader.onerror=()=>reject(reader.error)
     reader.readAsDataURL(file.slice(0,file.size,type))
   })
 }
 if(head.startsWith('%PDF-')){
   const pdf=await import('./assets/pdf.min.mjs')
   pdf.GlobalWorkerOptions.workerSrc=new URL('./assets/pdf.worker.min.mjs',import.meta.url).href
   const task=pdf.getDocument({data:bytes,verbosity:0,useSystemFonts:true,isEvalSupported:false})
   try{
     const doc=await task.promise
     let reportText=''
     for(let page=1;page<=doc.numPages;page++){
       const p=await doc.getPage(page)
       const {items}=await p.getTextContent()
       const text=items.map(t=>t.str+(t.hasEOL?'\n':'')).join('').trim()
       p.cleanup()
       if(text.length<50||text.includes('�')||reportText.length+text.length+2>30000)return media('application/pdf')
       reportText+=(page===1?'':'\n\n')+text
     }
     return {reportText}
   }finally{await task.destroy()}
 }
 if(head.startsWith('\xff\xd8\xff'))return media('image/jpeg')
 if(head.startsWith('\x89PNG\r\n\x1a\n'))return media('image/png')
 if(head.startsWith('RIFF')&&head.endsWith('WEBP'))return media('image/webp')
 if(!/\.txt$/i.test(file.name))throw Error('format')
 let reportText
 try{reportText=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
 catch{reportText=new TextDecoder('euc-kr',{fatal:true}).decode(bytes)}
 if(!reportText.trim()||reportText.includes('\0')||reportText.length>30000)throw Error('text')
 return {reportText}
}

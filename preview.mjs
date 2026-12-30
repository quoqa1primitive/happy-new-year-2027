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

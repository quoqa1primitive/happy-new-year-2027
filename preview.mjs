// Public demo only. Keep file contents outside the recorded roll subtree.
export async function preview(file){
 const data=new Uint8Array(await file.arrayBuffer())
 const dialog=document.createElement('dialog')
 dialog.className='privacy preview'
 const append=(tag,text='')=>{
   const el=document.createElement(tag)
   el.textContent=text
   dialog.append(el)
   return el
 }
 const status=append('p','파일을 확인하고 있어요…')
 status.setAttribute('role','status')
 let task,bitmap,canvas
 const controls=append('footer')
 function button(label,action){
   const el=document.createElement('button')
   el.className='link'
   el.textContent=label
   el.onclick=action
   controls.append(el)
   return el
 }
 button('Back',()=>dialog.close('back'))
 document.body.append(dialog)
 const done=new Promise(resolve=>dialog.onclose=()=>{
   task?.destroy().catch(()=>{})
   bitmap?.close()
   if(canvas)canvas.width=0
   dialog.remove()
   resolve(dialog.returnValue==='ok')
 })
 dialog.showModal()
 try{
   const head=String.fromCharCode(...data.subarray(0,12))
   const pdf=head.startsWith('%PDF-')
   if(pdf||head.startsWith('\xff\xd8\xff')||head.startsWith('\x89PNG\r\n\x1a\n')||
      (head.startsWith('RIFF')&&head.endsWith('WEBP'))){
     canvas=append('canvas')
     const ctx=canvas.getContext('2d')
     if(pdf){
       const lib=await import('./assets/pdf.min.mjs')
       if(!dialog.open)return done
       lib.GlobalWorkerOptions.workerSrc=new URL('./assets/pdf.worker.min.mjs',import.meta.url).href
       task=lib.getDocument({data,verbosity:0,useSystemFonts:true,isEvalSupported:false})
       const doc=await task.promise
       const page=await doc.getPage(1)
       const size=page.getViewport({scale:1})
       const viewport=page.getViewport({scale:1400/Math.max(size.width,size.height)})
       canvas.width=Math.ceil(viewport.width)
       canvas.height=Math.ceil(viewport.height)
       await page.render({canvasContext:ctx,viewport}).promise
       status.textContent='PDF 첫 페이지 · 총 '+doc.numPages+'쪽'
     }else{
       bitmap=await createImageBitmap(file)
       if(!dialog.open){bitmap.close();return done}
       const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height))
       canvas.width=Math.max(1,Math.round(bitmap.width*scale))
       canvas.height=Math.max(1,Math.round(bitmap.height*scale))
       ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
       status.textContent='이미지 미리보기'
     }
   }else{
     if(!/\.txt$/i.test(file.name))throw Error()
     let text
     try{text=new TextDecoder('utf-8',{fatal:true}).decode(data)}
     catch{text=new TextDecoder('euc-kr',{fatal:true}).decode(data)}
     if(!text.trim()||text.includes('\0'))throw Error()
     status.textContent='텍스트 미리보기'
     append('pre',text)
   }
   append('small','기기에서만 확인해요. 예시 풀이에는 반영되지 않아요.')
   button('Continue',()=>dialog.close('ok'))
 }catch{
   canvas?.remove()
   status.textContent='파일을 열 수 없어요. 잠금이 없는 PDF, PNG, JPG, WebP 또는 TXT를 선택해 주세요.'
 }finally{
   if(data.byteLength)data.fill(0)
   dialog.append(controls)
 }
 return done
}

// Everything is rendered locally. Only the illustration goes to the share sheet.
function downloadCard(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob)
 link.download=name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function storyFile(hero){
 const page=document.createElement('canvas')
 page.width=1080
 page.height=1920
 const ctx=page.getContext('2d')
 ctx.fillStyle='#c60102'
 ctx.fillRect(0,0,1080,1920)
 ctx.drawImage(hero,0,154,1080,1612)
 const data=atob(page.toDataURL().split(',')[1])
 return new File([Uint8Array.from(data,c=>c.charCodeAt(0))],'2027-story.png',{type:'image/png'})
}

// Reuse the rendered line breaks, without including the footer or scroll position.
async function readingImage(hero,article){
 await document.fonts.ready
 const width=402
 const top=hero?hero.offsetHeight+parseFloat(hero.style.marginTop)+parseFloat(hero.style.marginBottom):56
 const height=Math.ceil(top+article.offsetHeight+64)
 // Leave headroom on mobile browsers with a limited canvas area.
 for(const scale of [Math.min(1080/width,15000/height,Math.sqrt(14000000/(width*height))),Math.min(1.5,8000/height)]){
   const page=document.createElement('canvas')
   page.width=Math.floor(width*scale)
   page.height=Math.ceil(height*scale)
   try{
     const ctx=page.getContext('2d')
     ctx.scale(page.width/width,page.height/height)
     ctx.fillStyle='#c60102'
     ctx.fillRect(0,0,width,height)
     if(hero)ctx.drawImage(hero,0,parseFloat(hero.style.marginTop),width,600)
     ctx.fillStyle='#f6edae'
     const bounds=article.getBoundingClientRect()
     const fit=bounds.width/article.offsetWidth
     const range=document.createRange()
     for(const el of article.querySelectorAll('h2,p,blockquote')){
       const node=el.firstChild
       if(!node?.length)continue
       const style=getComputedStyle(el)
       const size=parseFloat(style.fontSize),step=parseFloat(style.lineHeight)
       ctx.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily
       const rect=el.getBoundingClientRect()
       let y=top+(rect.top-bounds.top)/fit+(step-size)/2+size*.85
       const x=(width-article.offsetWidth)/2+(rect.left-bounds.left)/fit
       let start=0,center=null
       function draw(end){
         ctx.fillText(node.data.slice(start,end).trim(),x,y,rect.width/fit)
         y+=step
         start=end
       }
       for(let i=0;i<node.length;i++){
         if(/\s/.test(node.data[i]))continue
         range.setStart(node,i)
         range.setEnd(node,i+1)
         const box=range.getBoundingClientRect()
         const mid=(box.top+box.bottom)/2
         if(center===null||mid-center>step*fit*.6){
           if(center!==null)draw(i)
           center=mid
         }
       }
       draw(node.length)
     }
     const blob=await new Promise(resolve=>page.toBlob(resolve,'image/png'))
     if(blob)return blob
   }finally{page.width=page.height=0}
 }
 throw Error('Image export failed')
}

const footerLabels=[
 ['Save Image','이미지 저장하기'],
 ['Post to Stories','스토리 올리기'],
 ['Swap Fortunes with Me','제작자와 사주 풀이 교환하기'],
 ['Drop Me a Line','제작자에게 한마디']
]
function storyGuide(hero,song){
 return openSheet('story-guide',(dialog,content,dismiss)=>{
 dialog.setAttribute('aria-label','인스타그램 스토리 공유')
 const copies=[]
 function line(title,value,label){
   add('h2','',title,null,content).lang='en'
   const row=add('div','story-value','',null,content)
   const text=add('span','',value,null,row)
   const copy=add('button','copy-icon','',null,row)
   copy.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 2"/></g><path class="check" d="m4 12 5 5 11-11"/></svg>'
   copy.setAttribute('aria-label',label+' 복사')
   copies.push(copy)
   copy.onclick=async()=>{
     try{
       await navigator.clipboard.writeText(value)
       for(const button of copies)button.classList.toggle('copied',button===copy)
       feedback.textContent=label+' 복사 완료'
     }catch{
       const range=document.createRange()
       range.selectNodeContents(text)
       const selection=window.getSelection()
       selection.removeAllRanges()
       selection.addRange(range)
       feedback.textContent='텍스트를 길게 눌러 복사해 주세요.'
     }
   }
 }
 line("Don’t forget to tag me.",'@tiktaek_','계정')
 line('Your soundtrack.',song.title+' — '+song.artist,'추천곡')
 add('p','','스토리에서 @tiktaek_을 언급하고 음악 스티커로 추천곡을 찾아보세요.',null,content)
 const feedback=add('div','story-feedback','',null,content)
 feedback.setAttribute('role','status')
 const actions=add('div','story-actions','',null,content)
 const file=storyFile(hero)
 const share=!!navigator.share&&navigator.canShare?.({files:[file]})
 const proceed=add('button','send-pebble',share?'Share to Instagram ↗':'스토리 이미지 저장',null,actions)
 proceed.onclick=async()=>{
   if(share){
     try{
       proceed.disabled=true
       await navigator.share({files:[file]})
       dismiss()
       return
     }catch(error){
       proceed.disabled=false
       if(error.name==='AbortError')return
     }
   }
   downloadCard(file,file.name)
   dismiss()
 }
 })
}

function readingFooter(card,hero,details,song){
 const footer=add('footer','trade','')
 const grid=add('div','footer-grid','',null,footer)
 // Keep vertical scrolling native, including swipes that start on a pebble.
 let press
 grid.onpointerdown=e=>{press={id:e.pointerId,y:e.clientY,dragged:false}}
 grid.onpointermove=grid.onpointerup=grid.onpointercancel=e=>{
   if(press?.id===e.pointerId&&(e.type==='pointercancel'||Math.abs(e.clientY-press.y)>9))press.dragged=true
 }
 grid.addEventListener('click',e=>{
   if(press?.dragged&&e.detail>0){e.preventDefault();e.stopPropagation()}
   press=null
 },true)
 const [save,story,exchange,note]=footerLabels.map(([en,ko])=>{
   const button=add('button','footer-pebble','',null,grid)
   add('span','',en,null,button).lang='en'
   add('span','',ko,null,button).lang='ko'
   return button
 })
 const status=add('div','footer-status','',null,footer)
 status.setAttribute('role','status')
 const reply=add('div','','',null,footer)
 add('small','','© 2027 Yutaek Song',null,footer)
 save.onclick=async()=>{
   if(save.getAttribute('aria-busy')==='true')return
   save.setAttribute('aria-busy','true')
   status.textContent=''
   try{downloadCard(await readingImage(hero,details),'2027-saju.png')}
   catch{status.textContent='이미지를 저장하지 못했어요. 다시 시도해 주세요.'}
   finally{save.removeAttribute('aria-busy')}
 }
 story.disabled=!hero
 story.onclick=()=>storyGuide(hero,song)
 exchange.disabled=!card||!service?.trade
 if(!exchange.disabled)exchange.onclick=()=>service.trade(card,reply)
 note.onclick=()=>openSheet('note-dialog',(dialog,content,dismiss)=>{
   status.textContent=''
   dialog.setAttribute('aria-label',footerLabels[3][1])
   const title=add('h2','','',null,content)
   add('span','',footerLabels[3][0],null,title).lang='en'
   add('span','',footerLabels[3][1],null,title).lang='ko'
   const form=add('form','','',null,content)
   const field=(tag,label,max)=>{
     const row=add('label','',label,null,form)
     const input=add(tag,'','',null,row)
     input.maxLength=max
     input.required=true
     return input
   }
   const name=field('input','보내는 사람',40)
   const message=field('textarea','한마디',500)
   const hint=add('p','',service?.sendNote?'유택이 볼 수 있도록 이름과 메시지, 보낸 시각을 Cloudflare에 저장해요.':'미리보기에서는 메시지를 보내거나 저장하지 않아요.',null,form)
   hint.setAttribute('role','status')
   const send=add('button','send-pebble','보내기',null,form)
   send.disabled=true
   let id
   form.oninput=()=>{
     id=null
     send.disabled=!service?.sendNote||!name.value.trim()||!message.value.trim()
   }
   form.onsubmit=async event=>{
     event.preventDefault()
     if(send.disabled)return
     id??=crypto.randomUUID()
     send.disabled=name.disabled=message.disabled=true
     dialog.setAttribute('aria-busy','true')
     try{
       await service.sendNote({id,name:name.value.trim(),message:message.value.trim()})
       dialog.removeAttribute('aria-busy')
       dismiss()
       status.textContent='메시지가 전송되었습니다.'
     }catch{
       dialog.removeAttribute('aria-busy')
       hint.textContent='전송을 확인하지 못했어요. 다시 시도해 주세요.'
       send.disabled=name.disabled=message.disabled=false
     }
   }
 })
 return footer
}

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
       ctx.globalAlpha=Number(style.opacity)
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
 'Save Image',
 'Post to Stories',
 'Swap Fortunes with Me',
 'Drop Me a Line'
]
// Keep the label and its hit area stationary while the background freezes.
function actionIce(button,active){
 if(!active){
   button.classList.remove('freezing','frozen')
   return
 }
 if(button.matches('.freezing,.frozen'))return
 if(reduced())button.classList.add('frozen')
 else solidify(button)
}
function storyGuide(hero,song){
 return openSheet('story-guide',(dialog,content,dismiss)=>{
 dialog.setAttribute('aria-label','Share to Instagram Stories')
 const copies=[]
 function line(title,value,label){
   add('h2','',title,null,content).lang='en'
   const row=add('div','story-value','',null,content)
   const text=add('span','',value,null,row)
   const copy=add('button','copy-icon','',null,row)
   copy.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3h7a3 3 0 0 1 3 2"/></g><path class="check" d="m4 12 5 5 11-11"/></svg>'
   copy.setAttribute('aria-label','Copy '+label.toLowerCase())
   copies.push(copy)
   copy.onclick=async()=>{
     try{
       await navigator.clipboard.writeText(value)
       for(const button of copies)button.classList.toggle('copied',button===copy)
       feedback.textContent=label+' copied.'
     }catch{
       const range=document.createRange()
       range.selectNodeContents(text)
       const selection=window.getSelection()
       selection.removeAllRanges()
       selection.addRange(range)
       feedback.textContent='Press and hold the text to copy it.'
     }
   }
 }
 line("Don’t forget to tag me.",'@tiktaek_','Username')
 line('Your soundtrack.',song.title+' — '+song.artist,'Song')
 add('p','','Mention @tiktaek_ in your story and use the music sticker to find your song.',null,content)
 const feedback=add('div','story-feedback','',null,content)
 feedback.setAttribute('role','status')
 const actions=add('div','story-actions','',null,content)
 const file=storyFile(hero)
 const share=!!navigator.share&&navigator.canShare?.({files:[file]})
 const proceed=add('button','send-pebble',share?'Share to Instagram':'Save Story Image',null,actions)
 // Wait for the sheet to arrive. A dismissed sheet must not play audio.
 requestAnimationFrame(async()=>{
   const slide=content.getAnimations().find(a=>a.transitionProperty==='transform')
   if(slide)await slide.finished.catch(()=>{})
   if(dialog.open&&dialog.classList.contains('open'))actionIce(proceed,true)
 })
 proceed.onclick=async()=>{
   pebbleAudio.click?.()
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

function freezeFooterOnView(grid){
 if(reduced()||typeof IntersectionObserver==='undefined')return
 const active=Array.from(grid.querySelectorAll('button:enabled'))
 if(!active.length)return
 grid.classList.add('waiting')
 const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.01))return
   observer.disconnect()
   grid.classList.remove('waiting')
   if(reduced())return
   // Start every background in one frame. Only the first drives the sound.
   for(const button of active.slice(1))button.classList.add('freezing')
   solidify(active[0])
 },{root:panel,threshold:.01})
 observer.observe(grid)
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
 const [save,story,exchange,note]=footerLabels.map(en=>{
   const button=add('button','footer-pebble','',null,grid)
   add('span','',en,null,button).lang='en'

   return button
 })
 const status=add('div','footer-status','',null,footer)
 status.setAttribute('role','status')
 const reply=add('div','','',null,footer)
 add('small','','© 2027 Yutaek Song',null,footer)
 save.onclick=async()=>{
   if(save.getAttribute('aria-busy')==='true')return
   pebbleAudio.click?.()
   const choices=panel.querySelectorAll('.language-switch button')
   choices.forEach(b=>b.disabled=true)
   save.setAttribute('aria-busy','true')
   status.textContent=''
   try{downloadCard(await readingImage(hero,details),'2027-saju.png')}
   catch{status.textContent='Could not save the image. Please try again.'}
   finally{choices.forEach(b=>b.disabled=false);save.removeAttribute('aria-busy')}
 }
 story.disabled=!hero
 story.onclick=()=>{pebbleAudio.click?.();storyGuide(hero,song)}
 exchange.disabled=!card||!service?.trade
 freezeFooterOnView(grid)
 if(!exchange.disabled)exchange.onclick=()=>{pebbleAudio.click?.();service.trade(card,reply)}
 note.onclick=()=>openSheet('note-dialog',(dialog,content,dismiss)=>{
   pebbleAudio.click?.()
   status.textContent=''
   dialog.setAttribute('aria-label',footerLabels[3])
   const title=add('h2','','',null,content)
   add('span','',footerLabels[3],null,title).lang='en'

   const form=add('form','','',null,content)
   const field=(tag,label,max)=>{
     const row=add('label','',label,null,form)
     const input=add(tag,'','',null,row)
     input.maxLength=max
     input.required=true
     return input
   }
   const name=field('input','Your name',40)
   const message=field('textarea','Message',500)
   const hint=add('p','',service?.sendNote?'Your name, message and the time you send it are saved on Cloudflare for Yutaek to read.':'Messages are not sent or saved in this preview.',null,form)
   hint.setAttribute('role','status')
   const send=add('button','send-pebble','Send',null,form)
   send.disabled=true
   let id
   form.oninput=()=>{
     id=null
     const complete=Boolean(name.value.trim()&&message.value.trim())
     send.disabled=!service?.sendNote||!complete
     actionIce(send,complete)
   }
   form.onsubmit=async event=>{
     event.preventDefault()
     if(send.disabled)return
     pebbleAudio.click?.()
     id??=crypto.randomUUID()
     send.disabled=name.disabled=message.disabled=true
     dialog.setAttribute('aria-busy','true')
     try{
       await service.sendNote({id,name:name.value.trim(),message:message.value.trim()})
     }catch{
       dialog.removeAttribute('aria-busy')
       hint.textContent='Could not confirm delivery. Please try again.'
       send.disabled=name.disabled=message.disabled=false
       return
     }
     if(!dialog.open)return
     content.replaceChildren()
     content.classList.add('note-complete')
     dialog.setAttribute('aria-label','Message sent!')
     const confirmation=add('h2','','Message sent!',null,content)
     dialog.focus({preventScroll:true})
     if(!reduced())confirmation.animate([{opacity:0},{opacity:1}],{duration:150})
     setTimeout(()=>{
       dialog.removeAttribute('aria-busy')
       if(dialog.open)dismiss()
     },1000)
   }
 })
 return footer
}

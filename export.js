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

// One JPEG per page keeps the locally rendered Korean and Hanja fonts intact.
function readingPdf(hero,article){
 const page=document.createElement('canvas')
 page.width=1240
 page.height=1754
 const ctx=page.getContext('2d'),pages=[]
 let y
 function start(){
  ctx.fillStyle='#c60102'
  ctx.fillRect(0,0,page.width,page.height)
  ctx.fillStyle='#ffedac'
  y=110
 }
 function save(){
  const data=atob(page.toDataURL('image/jpeg',.94).split(',')[1])
  pages.push(Uint8Array.from(data,c=>c.charCodeAt(0)))
 }
 start()
 if(hero){ctx.drawImage(hero,320,0,600,896);y=930}
 for(const row of article.children){
  const lines=[]
  for(const el of row.children.length?row.children:[row]){
   const title=el.tagName==='H2'
   const font=(title?'600 44px':'400 33px')+' ReadingHan,Orbitron,Pretendard,sans-serif'
   ctx.font=font
   let line=''
   function flush(){lines.push({line,font,h:title?72:52});line=''}
   for(const word of el.textContent.split(/(\s+)/u)){
    if(word.includes('\n')){flush();continue}
    if(ctx.measureText(line+word).width>1040&&line)flush()
    if(!line&&!word.trim())continue
    for(const c of word){
     if(ctx.measureText(line+c).width>1040)flush()
     line+=c
    }
   }
   if(line)flush()
   if(lines.length)lines.at(-1).h+=14
  }
  const height=lines.reduce((sum,l)=>sum+l.h,0)
  if(y+height>1690&&y>110){save();start()}
  for(const item of lines){
   if(y>1650){save();start()}
   ctx.font=item.font
   ctx.fillText(item.line,100,y)
   y+=item.h
  }
  y+=65
 }
 save()
 const parts=[],offsets=[0]
 let length=0
 function put(data){parts.push(data);length+=data.length}
 function object(id,body,bytes){
  offsets[id]=length
  put(id+' 0 obj\n'+body)
  if(bytes){put('\nstream\n');put(bytes);put('\nendstream')}
  put('\nendobj\n')
 }
 put('%PDF-1.4\n')
 object(1,'<< /Type /Catalog /Pages 2 0 R >>')
 object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>')
 pages.forEach((bytes,i)=>{
  const id=3+i*3
  object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>')
  object(id+1,'<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>',bytes)
  const ops='q 595 0 0 842 0 0 cm /I Do Q'
  object(id+2,'<< /Length '+ops.length+' >>',ops)
 })
 const xref=length
 put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const offset of offsets.slice(1))put(String(offset).padStart(10,'0')+' 00000 n \n')
 put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF')
 return new Blob(parts,{type:'application/pdf'})
}

const footerLabels=['PDF로 저장','인스타 스토리로 공유','유택과 사주 교환','유택에게 따뜻한 한마디']
function storyGuide(hero,song){
 const dialog=add('dialog','story-guide','',null,document.body)
 dialog.setAttribute('aria-label','인스타그램 스토리 공유')
 const content=add('div','','',null,dialog)
 const copies=[]
 function line(title,value,label){
   add('h2','',title,null,content).lang='en'
   const row=add('div','story-value','',null,content)
   const text=add('span','',value,null,row)
   const copy=add('button','link','복사',null,row)
   copy.setAttribute('aria-label',label+' 복사')
   copies.push(copy)
   copy.onclick=async()=>{
     try{
       await navigator.clipboard.writeText(value)
       for(const button of copies)button.textContent='복사'
       copy.textContent='복사됨'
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
 add('p','','스토리에서 @tiktaek_을 언급하고 음악 스티커로 추천곡을 찾아보세요. 마지막으로 복사한 항목만 붙여넣을 수 있어요.',null,content)
 const feedback=add('div','story-feedback','',null,content)
 feedback.setAttribute('role','status')
 const actions=add('div','story-actions','',null,content)
 add('button','link','취소',null,actions).onclick=()=>dialog.close()
 const file=storyFile(hero)
 const share=!!navigator.share&&navigator.canShare?.({files:[file]})
 const proceed=add('button','link',share?'Share to Instagram ↗':'스토리 이미지 저장',null,actions)
 proceed.onclick=async()=>{
   if(share){
     try{
       proceed.disabled=true
       await navigator.share({files:[file]})
       dialog.close()
       return
     }catch(error){
       proceed.disabled=false
       if(error.name==='AbortError')return
     }
   }
   downloadCard(file,file.name)
   dialog.close()
 }
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
}

function readingFooter(card,hero,details,song){
 const footer=add('footer','trade','')
 const [pdf,story,exchange,note]=footerLabels.map(label=>add('button','',label,null,footer))
 const status=add('div','footer-status','',null,footer)
 status.setAttribute('role','status')
 const reply=add('div','','',null,footer)
 add('small','','© 2027 Yutaek Song',null,footer)
 pdf.onclick=()=>downloadCard(readingPdf(hero,details),'2027-saju.pdf')
 story.disabled=!hero
 story.onclick=()=>storyGuide(hero,song)
 exchange.disabled=!card||!service?.trade
 if(!exchange.disabled)exchange.onclick=()=>service.trade(card,reply)
 note.onclick=()=>{
   const dialog=add('dialog','note-dialog','',null,document.body)
   add('h2','',footerLabels[3],null,dialog)
   const form=add('form','','',null,dialog)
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
   const cancel=add('button','link','취소',null,form)
   cancel.type='button'
   cancel.onclick=()=>dialog.close()
   const send=add('button','link','보내기',null,form)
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
     send.disabled=name.disabled=message.disabled=cancel.disabled=true
     dialog.oncancel=e=>e.preventDefault()
     try{
       await service.sendNote({id,name:name.value.trim(),message:message.value.trim()})
       dialog.close()
       status.textContent='유택에게 한마디를 보냈어요. 고마워요!'
       note.disabled=true
     }catch{
       dialog.oncancel=null
       hint.textContent='전송을 확인하지 못했어요. 다시 시도해 주세요.'
       send.disabled=name.disabled=message.disabled=cancel.disabled=false
     }
   }
   dialog.onclose=()=>dialog.remove()
   dialog.showModal()
 }
 return footer
}

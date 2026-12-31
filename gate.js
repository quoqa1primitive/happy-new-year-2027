;(()=>{const enabled=false;window.cardService={
   noticeEn:[
   'Our server calculates your saju chart from your birth date and the time you provide. To generate your reading, we send OpenAI the chart, how precise your birth time is, your gender response and your MBTI.',
   'If you attach a file, we may also send extracted text, a photo or the original PDF. Please hide your name and contact details first.',
   'Once your reading is ready, our service doesn’t keep your answers or attachments. OpenAI may retain some content for purposes such as preventing abuse, typically for up to 30 days, with exceptions.',
   enabled?'If you choose to exchange readings, we keep only the parts you approve for up to seven days so Yutaek can read them.':'Reading exchange isn’t available yet.'],
   notice:['생년월일과 선택한 시간으로 서버에서 명식을 계산해요. 명식, 시각의 정밀도, 성별 응답과 MBTI를 OpenAI에 보내 풀이를 만들어요.',
   '첨부하면 추출한 글, 사진이나 PDF 원본이 함께 전달될 수 있어요. 이름이나 연락처 등은 먼저 가려 주세요.',
   '생성이 끝나면 서비스는 입력값과 자료를 따로 저장하지 않아요. OpenAI는 서비스 악용 방지 등을 위해 일부 내용을 통상 최대 30일간 보관할 수 있으며 예외가 있어요.',
   enabled?'교환을 선택하면 확인한 부분만 유택이 읽을 수 있도록 최대 7일간 보관해요.':'교환은 준비 중이에요.'],
   beforeSend:'OpenAI를 통해 맞춤 풀이를 만들어요.\n입력 정보와 첨부 자료는 풀이가 끝나면\n서비스 서버에 따로 보관하지 않아요.',
 trade:null}})()
;(()=>{
 const api='https://happy-new-year-2027-api.happy-new-year-2027.workers.dev'
 const gate=document.querySelector('#gate')
 const field=gate.querySelector('input')
 const button=gate.querySelector('button')
 const message=gate.querySelector('output')
 let password
 async function post(path,data){
   const response=await fetch(api+path,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',
     headers:{'X-Card':'2027',Authorization:'Bearer '+password,'Content-Type':'application/json'},
     body:JSON.stringify(data),signal:AbortSignal.timeout(path==='/generate'?180000:120000)})
   if(!response.ok)throw Error(String(response.status))
   return response.json()
 }
 gate.onsubmit=async e=>{
   e.preventDefault()
   if(button.disabled)return
   roulette.unlock()
   button.disabled=true
   message.textContent=''
   password=field.value.trim()
   try{
     const status=await post('/auth',{})
     if(status.used)throw Error('409')
     field.value=''
     gate.remove()
     window.cardService.sendNote=note=>post('/notes',note)
     window.cardService.generate=async(profile,file)=>{
       let request=profile
       try{
         if(file){
           const {prepareReport}=await import('./preview.mjs?v=42')
           request={...profile,...await prepareReport(file)}
         }
         return await post('/generate',request)
       }finally{request=null}
     }
     const app=document.createElement('script')
     app.src='demo.js?v=80'
     document.body.append(app)
   }catch(error){
     password=null
     message.textContent=error.message==='403'?'Incorrect password.':error.message==='409'?'Test already used.':'Unable to connect. Try again.'
     button.disabled=false
   }
 }
})()

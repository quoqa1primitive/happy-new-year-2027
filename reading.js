const designs=[
  ['So what?',1034,304,'我行我素','아행아소','내 방식대로 걸어간다','누가 뭐래도','올해는 작업을 보여줄 자리가 늘면서 조언도 많이 따라와요. 새 의견을 들을 때마다 방향을 바꾸고 싶다면, 초안을 열기 전에 처음 지키려던 한 가지부터 적어보세요.','WANNABE','ITZY'],
  ['How dare you?',2322,234,'過猶不及','과유불급','지나치면 모자란 것과 같다','내 몫은 내가 정해','잘 해낸 일에 다음 부탁이 줄줄이 붙는 해예요. 부탁을 들으면 일단 시간을 내주는 편이라면 이번엔 순서를 바꿔요. 달력을 펴고 비워둘 저녁부터 표시해 두세요.','NO','Meghan Trainor'],
  ["Fuck it, let's go",1036,394,'勇往邁進','용왕매진','겁내지 않고 힘차게 나아간다','일단 한 번 해봐','올해는 배워둔 걸 써볼 기회가 열려요. 준비 목록이 자꾸 길어진다면 이번 주에 딱 한 사람에게 먼저 써보게 해요. 그 사람이 멈칫한 곳이 다음에 고칠 부분이에요.','시작','가호'],
  ['Look at me',963,340,'囊中之錐','낭중지추','주머니 속 송곳처럼 재능이 드러난다','이번엔 내 이름으로','함께 만든 성과에서 내 역할이 눈에 띄기 좋은 해예요. 칭찬받으면 동료 이야기부터 꺼내는 편이라면 이번 발표에선 내가 해결한 문제를 먼저 한 문장으로 소개해요.','퀸카 (Queencard)','(여자)아이들']
]
const areas=[
 ['자산 관리','친구가 좋다고 한 물건은 쓸 장면보다 할인 종료일이 먼저 눈에 띄어요.','결제 전에 이번 달에 그걸 쓸 날짜 두 개를 달력에서 찾아봐요.'],
 ['업무·커리어','새 피드백이 들어올 때마다 초안이 원래 목표에서 멀어져요.','다음 회의에선 “이걸 바꾸면 처음 온 사람이 어디서 덜 헤맬까요?”라고 물어봐요.'],
 ['지인관계','단체 대화방에 약속이 뜨면 모두의 일정을 맞추는 역할까지 맡곤 해요.','다음엔 내가 되는 시간 두 개만 올리고 장소는 다른 친구에게 부탁해요.'],
 ['가족관계','가족이 진로를 물으면 아직 정리 중인 생각까지 해명하게 돼요.','“이번 달엔 두 곳을 만나 보고 있어. 둘 다 다녀와서 얘기할게.” 여기까지만 말해봐요.'],
 ['결혼·연애관계','상대가 좋아할 곳을 먼저 고르다 보면 내 취향은 전할 기회가 없어요.','다음 약속은 “난 강가에서 걷고 싶어. 저녁은 네가 골라줄래?”로 시작해요.'],
 ['건강·외모 관리','함께 운동하는 사람의 속도에 맞추다가 다음 약속이 부담스러워져요.','다음 산책은 시작할 때부터 내가 돌아올 지점을 정해 알려줘요.'],
 ['자기 성향 이해','여러 가능성을 오래 열어두는 동안 가장 최근에 들은 의견이 유독 커져요.','의견을 묻기 전에 내 첫 선택과 이유 한 줄을 메모해요. 다음 날 다시 읽어봐요.'],
 ['자기 취향 이해','저장한 사진은 늘어나는데 정작 내가 뭘 좋아하는지 설명하기 어려워요.','최근 저장한 사진 세 장에서 브랜드를 가리고 반복되는 색과 질감을 찾아봐요.'],
 ['세상의 변화 이해','새 도구가 뜰 때마다 지금 하는 방식이 뒤처진 것처럼 느껴져요.','지난주에 끝낸 일 하나를 새 도구로 다시 해보고 수정 횟수가 줄었는지 세어봐요.']
]

const examples=[
 ['초안을 고칠 때도 데이트 장소를 정할 때도, 처음에 내가 원했던 걸 떠올리면 남의 한마디에 덜 흔들릴 수 있어요.',
  '남의 기대에 맞추느라 내 취향이 흐려지는 날, 이 곡의 당당한 후렴이 내 방식대로 가자는 마음을 되살려 줄 거예요.'],
 ['동료의 부탁을 받아줄 때도 친구들 약속을 잡을 때도, 내 저녁까지 내주는 순간엔 배려도 지나칠 수 있어요.',
  '거절한 뒤에 자꾸 설명을 덧붙이고 싶을 때, 짧고 단호하게 끊어지는 후렴을 떠올려 봐요.'],
 ['초안을 보여주든 새 도구를 써 보든, 걱정이 다 사라질 때까지 기다리지 않고 첫발을 뗄 때 어울리는 말이에요.',
  '준비 목록만 길어지는 날엔 힘차게 밀고 나가는 리듬에 맞춰 미뤄 둔 첫 시도를 해보세요.'],
 ['회의에서 내가 낸 아이디어도 친구들 사이에서 발휘한 솜씨도, 숨겨 두기엔 이미 너무 잘 보이거든요.',
  '칭찬을 받자마자 손사래부터 치고 싶을 때, 이 곡의 장난기 넘치는 자신감을 조금 빌려 봐요.']
]
const attitudes=['SO_WHAT','HOW_DARE_YOU','FUCK_IT_LETS_GO','LOOK_AT_ME']
const fields=['assets','career','acquaintances','family','romance','health_appearance','self_understanding','taste','changing_world']
// Editorial samples for the offline preview only. Real cards supply all headlines.
function sampleCard(i){
 const [, , ,hanja,reading,meaning,,yearly_flow,title,artist]=designs[i]
 const mottos=['남의 지도에 없는 내 길','다정함에도 적당한 온도가 있어요','발을 떼면 길이 보일 거예요','주머니가 자꾸 좁아지는 이유']
 const songs=['남의 시선이 신경 쓰이는 아침에','긴 설명 없이도 거절하고 싶은 날','첫 장을 펼칠 때 어울리는 리듬','오늘은 내가 무대 한가운데']
 const headlines=['장바구니에 하루를 선물해요','내 이름을 걸고 먼저 보여줄 일','초대에 답하기 전 내 저녁부터','가족 안에서 내 몫은 어디까지일까','우리에게 편안한 연락의 간격','어깨가 먼저 알아차린 쉬는 시간','다른 선택을 한 날의 공통점','다시 듣는 두 곡에 숨은 내 취향','새 도구가 내 하루를 바꿀까']
 return {en:sampleEnglish(i),attitude_type:attitudes[i],
  pillars:[['기묘','정축','갑자','경오'],['기묘','정축','정묘','병오'],['기묘','병자','임술','병오'],['기묘','정축','병인','갑오']][i],
  mbti:['INFP','ISFJ','ENTP','ENFJ'][i],
  idiom:{headline:mottos[i],hanja,reading,meaning,reason:examples[i][0]},
  reading:{
   preface:[
    ['내 속도를 믿어도 좋은 해','사주의 갑목은 곧게 자라는 나무에 빗대곤 해요. MBTI가 INFP라면 그 길이 내 마음에 맞는지도 중요하겠죠. 올해 사주에 어떤 흐름이 보이는지, 그 안에서 내 방식대로 뭘 시작해 보면 좋을지 들려드릴게요.'],
    ['내 시간을 지키는 다정함','사주에서 정화는 곁을 밝히는 등불에 비유해요. MBTI가 ISFJ라면 가까운 사람의 필요를 먼저 알아차릴 때가 있을 거예요. 올해의 흐름을 사주로 읽고, 나를 챙기면서도 다정할 수 있는 방법을 함께 찾아볼게요.'],
    ['생각을 세상에 꺼내는 한 걸음','사주의 임수는 넓게 흐르는 물에 빗대요. MBTI가 ENTP라면 한 가지 생각이 여러 가능성으로 번지는 순간이 즐거울 수 있어요. 올해 사주의 흐름을 따라 어떤 생각부터 직접 펼쳐 보면 좋을지 이야기해 볼게요.'],
    ['내가 잘한 일을 알아보는 해','사주에서 병화는 주위를 환하게 비추는 햇빛에 비유해요. MBTI가 ENFJ라면 다 같이 잘해낸 순간이 특히 기쁠 수 있죠. 올해의 흐름을 사주로 읽고, 그 안에서 내 몫도 빛낼 수 있는 새로운 시도를 소개할게요.']
   ].map(([headline,body])=>({headline,body}))[i],
   headline:['그래서요? 제 속도로 갈 건데요.','올해는 사양 좀 하겠습니다.','망하면 어때요. 일단 갑시다.','겸손은 작년에 충분히 했어요.'][i],
   yearly_flow,music:{headline:songs[i],title,artist,reason:examples[i][1]},
   domains:Object.fromEntries(areas.map(([,observation,suggestion],j)=>[fields[j],{headline:headlines[j],observation,suggestion}]))
  }}
}
function pillarName(v){
 const stem=['Gap','Eul','Byeong','Jeong','Mu','Gi','Gyeong','Sin','Im','Gye']['갑을병정무기경신임계'.indexOf(v[0])]
 const branch=['ja','chuk','in','myo','jin','sa','o','mi','sin','yu','sul','hae']['자축인묘진사오미신유술해'.indexOf(v[1])]
 return stem&&branch?stem+'-'+branch:v
}
function result(card,hero,offset){
 begin(9)
 panel.classList.add('result')
 panel.scrollTop=0
 const pose=new URLSearchParams(location.search).get('pose')
 const i=card?attitudes.indexOf(card.attitude_type):({'0':1,'1':3,'2':0,'3':2}[pose]??0)
 const [,id,w]=designs[i]
 const source=card??sampleCard(i)
 const {pillars,mbti}=source
 let lang='ko'
 if(hero){
   // Keep about 72px between the bottom caption and the opening title.
   // Align the top of each sculpture 60px below the viewport edge.
   hero.style.marginTop=(60-[174,131,154,146][i])+'px'
   const baseline=[832,890,718,808][i]
   hero.style.marginBottom=((baseline+50)/2+72-600)+'px'
   panel.append(hero)
 }
 else{
   const img=add('img','sheep','')
   img.src='assets/'+id+'.png'
   img.width=w
   img.alt=''
 }
 const details=add('article','reading','')
 const body=add('div','reading-body','',null,details)
 function section(cls,title,paragraphs,quote){
   const row=add('section',cls,'',null,body)
   if(title)add('h2','',title,null,row)
   if(cls==='preface'&&pillars&&mbti){
     const chart=pillars.map((v,j)=>{
       if(lang==='ko'){
         const unit=['년','월','일','시'][j]
         return v?v+unit:unit+'주 미상'
       }
       const unit=['Year','Month','Day','Hour'][j]
       return unit+' '+(v?pillarName(v):'unknown')
     }).join(' · ')
     add('p','profile-line',(lang==='ko'?'사주: ':'Saju: ')+chart,null,row)
     add('p','profile-line','MBTI: '+mbti,null,row)
   }
   if(quote)add('blockquote','',quote,null,row)
   for(const text of paragraphs)add('p','',text,null,row)
 }
 function display(language){
   lang=language
   body.lang=lang
   details.lang=lang
   body.replaceChildren()
   const {idiom,reading}=lang==='en'?source.en:source
   if(reading.preface)section('preface',reading.preface.headline,[reading.preface.body])
   section('opening',reading.headline,[reading.yearly_flow])
   section('motto',idiom.headline,[source.idiom.hanja+' · '+idiom.reading+' · '+idiom.meaning,idiom.reason])
   const {title,artist}=source.reading.music
   section('music',reading.music.headline,[title+' — '+artist,reading.music.reason])
   for(const key of fields){
     const entry=reading.domains[key]
     section('domain',entry.headline,[entry.observation,entry.suggestion],source.reading.domains[key].quote)
   }
   if(reading.blessing)add('p','blessing',reading.blessing,null,body)
   if(hero&&hero.lang!==lang)hero.setLanguage?.(lang)
 }
 if(source.en)details.prepend(languageSwitch(details,display))
 else display('ko')
 const trade=readingFooter(card,hero,body,source.reading.music)
 if(!offset)return
 // Match the spinning canvas center before the first reveal frame.
 const distance=panel.clientHeight/2-300+12+offset.dy-parseFloat(hero.style.marginTop)
 const start='translateY('+distance+'px)'
 const heroStart='translate('+offset.dx+'px,'+distance+'px)'
 hero.style.transform=heroStart
 details.style.transform=start
 trade.style.transform=start
 details.style.opacity=0
 const unfold=[
   {clipPath:'inset(0 0 100% 0)',opacity:0},
   {clipPath:'inset(0 0 '+Math.max(0,details.offsetHeight-panel.clientHeight)+'px 0)',opacity:1}
 ]
 let interrupted=false
 function finish(){
   interrupted=true
   details.style.opacity=''
   for(const el of [hero,details,trade])el.style.transform=''
   panel.removeEventListener('scroll',finish)
 }
 panel.addEventListener('scroll',finish)
 return ()=>{
   if(interrupted)return
   // Hold the completed lettering in the center before both motions start.
   const hold={delay:500,fill:'backwards'}
   finish()
   details.animate(unfold,{...hold,duration:500,easing:'ease-out'})
   for(const el of [hero,details,trade]){
     el.animate([{transform:el===hero?heroStart:start},{transform:'none'}],
       {...hold,duration:900,easing:'cubic-bezier(.42,0,.18,1)'})
   }
 }
}
function sampleEnglish(i){
 const intro=[
  ['Trust your own pace','In Saju, Gap wood evokes a tree growing straight up. As an INFP, you may also want your path to feel right. Let’s explore what this year holds and what you could try on your own terms.','So what? I’m going at my own pace.','Sharing more work this year may invite more advice. If every suggestion sends you in a new direction, write down one thing you want to keep before opening your draft.','A path on no one else’s map','Ahaengaso','Go your own way','Whether you’re editing a draft or choosing a date spot, remembering what you wanted can make other opinions less distracting.','When you feel watched','When expectations drown out your taste, the confident chorus can bring you back to your own way.'],
  ['Kindness with room for yourself','In Saju, Jeong fire is like a lamp. As an ISFJ, you may notice what people need before they ask. Let’s find ways to care for yourself as well as others this year.','I’ll pass this year, thanks.','A job well done may earn you another favor to handle. Before offering your time, mark the evenings you want to keep free.','Even kindness needs limits','Gwayubulgeup','Too much is as bad as too little','Giving up every evening for a colleague or a group of friends can take kindness too far.','No explanation needed','Think of the crisp, decisive chorus when you start explaining why you said no.'],
  ['Bring an idea to life','In Saju, Im water suggests a broad river. As an ENTP, you might enjoy seeing one idea branch into possibilities. Let’s see which you could try first this year.','What if it flops? Let’s go.','This year brings chances to use what you’ve learned. If your checklist keeps growing, let one person try your idea this week. Start improving it where they hesitate.','The path appears as you step','Yongwangmaejin','Move forward boldly','Share a draft or try a new tool before every last worry disappears.','A rhythm for page one','When the checklist grows, let the beat carry you into the first step you’ve put off.'],
  ['Give yourself credit','In Saju, Byeong fire represents sunlight. As an ENFJ, a shared win might feel especially good. Let’s explore how your own contribution can shine this year.','I was modest enough last year.','Your role in a team effort could stand out this year. If you tend to credit colleagues first, start your next presentation with one sentence about the problem you solved.','Outgrowing the pocket','Nangjungjichu','Talent shows like an awl poking through a pocket','Your ideas in meetings and your skills with friends are already too visible to hide.','Center stage today','Borrow some of this song’s playful confidence the next time you want to wave away a compliment.']
 ][i]
 const rows=[
  ['Give your cart a day','The sale deadline catches your eye before you picture using the item.','Find two dates this month when you would use it before paying.'],
  ['Put your name on it','Each round of feedback takes your draft further from its goal.','Ask which change would help a first-time visitor find their way.'],
  ['Check your evening first','You end up coordinating everyone’s schedules in the group chat.','Offer two times and let a friend pick the place.'],
  ['Your role at home','Career questions from family can leave you explaining unfinished thoughts.','Try “I’m talking to two places this month. Let’s talk afterward.”'],
  ['A comfortable rhythm','Guessing what your date would like leaves little room for your tastes.','Try “I’d love a walk by the river. Will you pick dinner?”'],
  ['Listen to your shoulders','Keeping up with a workout partner can make the next session feel daunting.','On your next walk, say where you plan to turn back before you start.'],
  ['The days you chose differently','With several options open, the last opinion you hear can carry extra weight.','Note your first choice and one reason before asking. Read it again tomorrow.'],
  ['What two favorites reveal','Your photo collection grows, yet your taste feels harder to describe.','Hide the brands in three recent saves and look for recurring colors and textures.'],
  ['Will a new tool change your day?','Each new tool can leave your usual approach feeling outdated.','Repeat a task from last week with it and count how many revisions you need.']
 ]
 const [title,body,headline,yearly_flow,motto,reading,meaning,reason,song,why]=intro
 return {idiom:{headline:motto,reading,meaning,reason},reading:{preface:{headline:title,body},headline,yearly_flow,music:{headline:song,reason:why},domains:Object.fromEntries(rows.map(([headline,observation,suggestion],j)=>[fields[j],{headline,observation,suggestion}]))}}
}

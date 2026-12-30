const designs=[
  ['So what?',1034,[52,258,304],[[52,258],[286,188],[58,507],[280,490]],'我行我素','아행아소','내 방식대로 걸어간다','누가 뭐래도','올해는 작업을 보여줄 자리가 늘면서 조언도 많이 따라와요. 새 의견을 들을 때마다 방향을 바꾸고 싶다면, 초안을 열기 전에 처음 지키려던 한 가지부터 적어보세요.','WANNABE','ITZY'],
  ['Absolutely not',2322,[98,259,234],[[77,216],[278,172],[48,444],[278,427]],'過猶不及','과유불급','지나치면 모자란 것과 같다','내 몫은 내가 정해','잘 해낸 일에 다음 부탁이 줄줄이 붙는 해예요. 부탁을 들으면 일단 시간을 내주는 편이라면 이번엔 순서를 바꿔요. 달력을 펴고 비워둘 저녁부터 표시해 두세요.','NO','Meghan Trainor'],
  ["Fuck it, let's go",1036,[8,262,394],[[53,244],[273,166],[98,473],[284,403]],'勇往邁進','용왕매진','겁내지 않고 힘차게 나아간다','일단 한 번 해봐','올해는 배워둔 걸 써볼 기회가 열려요. 준비 목록이 자꾸 길어진다면 이번 주에 딱 한 사람에게 먼저 써보게 해요. 그 사람이 멈칫한 곳이 다음에 고칠 부분이에요.','시작','가호'],
  ['Look at me',963,[34,237,340],[[47,211],[272,157],[23,503],[302,509]],'囊中之錐','낭중지추','주머니 속 송곳처럼 재능이 드러난다','이번엔 내 이름으로','함께 만든 성과에서 내 역할이 눈에 띄기 좋은 해예요. 칭찬받으면 동료 이야기부터 꺼내는 편이라면 이번 발표에선 내가 해결한 문제를 먼저 한 문장으로 소개해요.','퀸카 (Queencard)','(여자)아이들']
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

const attitudes=['SO_WHAT','ABSOLUTELY_NOT','FUCK_IT_LETS_GO','LOOK_AT_ME']
const fields=['assets','career','acquaintances','family','romance','health_appearance','self_understanding','taste','changing_world']
function result(card){
 begin(9)
 panel.classList.add('result')
 panel.scrollTop=0
 const pose=new URLSearchParams(location.search).get('pose')
 const i=card?attitudes.indexOf(card.attitude_type):({'0':1,'1':3,'2':0,'3':2}[pose]??0)
 const [name,id,[x,y,w],points,word,sound,meaning,,flow,song,artist]=designs[i]
 const idiom=card?.idiom??{hanja:word,reading:sound,meaning}
 const reading=card?.reading??{
   headline:['그래서요? 제 속도로 갈 건데요.','올해는 사양 좀 하겠습니다.','망하면 어때요. 일단 갑시다.','겸손은 작년에 충분히 했어요.'][i],
   yearly_flow:flow,music:{title:song,artist},
   domains:Object.fromEntries(areas.map(([,observation,suggestion],j)=>[fields[j],{observation,suggestion}]))
 }
 const face=add('button','face','')
 face.setAttribute('aria-label',name+' · '+idiom.reading+' · Flip for more')
 const img=add('img','',null,y,face)
 img.src='assets/'+id+'.png';img.width=w;img.style.left=x+'px';img.alt=name
 points.forEach(([l,t],j)=>add('span','hanja',idiom.hanja[j],t,face).style.left=l+'px')
 const details=add('article','reverse','')
 details.hidden=true
 const front=add('section','card','')
 add('b','',name,null,front)
 add('strong','',reading.headline,null,front)
 add('p','',reading.yearly_flow,null,front)
 const flip=add('button','link flip','Flip for more',null,front)
 const back=add('button','link flip',name+' ↩',null,details)
 add('h2','',idiom.hanja+' · '+idiom.reading,null,details)
 add('p','',idiom.meaning,null,details)
 add('h3','','Your song',null,details)
 add('p','',reading.music.title+' — '+reading.music.artist,null,details)
 add('h3','','올해 바꿔볼 아홉 가지',null,details)
 for(const [j,key] of fields.entries()){
   const entry=reading.domains[key]
   const row=add('details','','',null,details)
   add('summary','',areas[j][0],null,row)
   if(entry.quote)add('blockquote','',entry.quote,null,row)
   add('p','',entry.observation,null,row)
   add('p','',entry.suggestion,null,row)
 }
 if(!card)add('small','example','예시 부적',null,panel)
 const trade=add('section','trade','')
 add('h2','','Show me yours,\nI’ll show you mine.',null,trade)
 add('p','','서로의 2027년을 살짝 들여다볼까요?',null,trade)
 const exchange=add('button','','Trade readings with Yutaek ↗',null,trade)
 exchange.disabled=!card||!service?.trade
 if(exchange.disabled)add('small','','풀이 교환은 준비 중이에요.',null,trade)
 else exchange.onclick=()=>service.trade(card,trade)
 let turning=false
 async function turn(){
   if(turning)return
   turning=true
   const open=details.hidden
   const duration=reduced()?0:210
   await panel.animate([{rotate:'y 0deg'},{rotate:'y 90deg'}],{duration,easing:'ease-in'}).finished
   face.hidden=front.hidden=open
   details.hidden=!open
   panel.scrollTop=0
   await panel.animate([{rotate:'y -90deg'},{rotate:'y 0deg'}],{duration,easing:'ease-out'}).finished
   ;(open?back:face).focus({preventScroll:true})
   turning=false
 }
 face.onclick=flip.onclick=back.onclick=turn
}

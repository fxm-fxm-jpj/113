// ===== Utils =====
const $=id=>document.getElementById(id);
const LS={g:k=>{try{return JSON.parse(localStorage.getItem(k))||null}catch(e){return null}},s:(k,v)=>localStorage.setItem(k,JSON.stringify(v))};
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2000)}
function today(){return new Date().toISOString().slice(0,10)}
function fmtTime(ts){const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}

// ===== Navigation =====
const titles={daily:'每日计划',exercise:'运动锻炼',english:'英语学习',reading:'读书记录',treehole:'树洞'};
function go(p,el){
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('on'));
  $('p-'+p).classList.add('on');
  document.querySelectorAll('.nav li').forEach(x=>x.classList.remove('on'));
  if(el)el.classList.add('on');
  $('topT').textContent=titles[p]||p;
  if(p==='exercise'){renderWeightChart();renderCalendar()}
  if(p==='english')renderEnglish();
  if(p==='reading')renderBooks();
  if(p==='treehole')renderTreehole();
}

// ===== Stock Data =====
async function loadStock(){
  const codes={sSH:'sh000001',sSZ:'sz399001',sCY:'sz399006'};
  for(const[id,code]of Object.entries(codes)){
    try{
      const r=await fetch('https://qt.gtimg.cn/q='+code);
      const t=await r.text();
      const m=t.match(/"([^"]+)"/);
      if(m){
        const p=m[1].split('~');
        if(p.length>5){
          $(id).textContent=parseFloat(p[3]).toFixed(2);
          const chg=parseFloat(p[31]||0);
          const cid=id+'c';
          $(cid).textContent=(chg>=0?'+':'')+chg.toFixed(2);
          $(cid).className='schg '+(chg>=0?'su':'sd');
          $(id).className='sval '+(chg>=0?'su':'sd');
        }
      }
    }catch(e){}
  }
}

// ===== Tasks =====
let tasks=LS.g('tasks')||[
  {id:1,text:'查看A股大盘指数',done:false},
  {id:2,text:'完成今日待办事项',done:false},
  {id:3,text:'每日锻炼30分钟',done:false},
  {id:4,text:'学习英语10句口语',done:false}
];
function renderTasks(){
  const ul=$('tList');
  if(!tasks.length){ul.innerHTML='<div class="empty"><div class="em2">📝</div><p>暂无任务，添加一个吧</p></div>';return}
  ul.innerHTML=tasks.map(t=>'<li class="titem"><div class="tchk '+(t.done?'ok':'')+'" onclick="togT('+t.id+')">'+(t.done?'✓':'')+'</div><span class="ttxt '+(t.done?'done':'')+'">'+t.text+'</span><button class="tdel" onclick="delT('+t.id+')"></button></li>').join('');
}
function addT(){const v=$('newT').value.trim();if(!v)return;tasks.push({id:Date.now(),text:v,done:false});LS.s('tasks',tasks);$('newT').value='';renderTasks();toast('已添加')}
function togT(id){const t=tasks.find(x=>x.id===id);if(t){t.done=!t.done;LS.s('tasks',tasks);renderTasks()}}
function delT(id){tasks=tasks.filter(x=>x.id!==id);LS.s('tasks',tasks);renderTasks();toast('已删除')}

// ===== Calendar =====
let calYear=new Date().getFullYear(),calMonth=new Date().getMonth();
function calNav(d){calMonth+=d;if(calMonth>11){calMonth=0;calYear++}if(calMonth<0){calMonth=11;calYear--}renderCalendar()}
function renderCalendar(){
  $('calTitle').textContent=calYear+'年'+(calMonth+1)+'月';
  const grid=$('calGrid');
  const firstDay=new Date(calYear,calMonth,1).getDay();
  const daysInMonth=new Date(calYear,calMonth+1,0).getDate();
  const todayStr=today();
  // Build weight/exercise lookup for this month
  const wMap={},eMap={};
  weights.forEach(w=>{const d=w.date;if(d.startsWith(calYear+'-'+String(calMonth+1).padStart(2,'0')))wMap[d]=w.weight});
  exercises.forEach(e=>{const d=e.date;if(d.startsWith(calYear+'-'+String(calMonth+1).padStart(2,'0')))eMap[d]=(eMap[d]||0)+1});
  let html='';
  for(let i=0;i<firstDay;i++)html+='<div class="cal-day empty"></div>';
  for(let d=1;d<=daysInMonth;d++){
    const ds=calYear+'-'+String(calMonth+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
    const isToday=ds===todayStr;
    const hasW=wMap[ds]!==undefined;
    const hasE=eMap[ds]!==undefined;
    let cls='cal-day';
    if(isToday)cls+=' today';
    if(hasW)cls+=' has-weight';
    if(hasE)cls+=' has-ex';
    const info=[];
    if(hasW)info.push(wMap[ds]+'kg');
    if(hasE)info.push(eMap[ds]+'项运动');
    html+='<div class="'+cls+'" onclick="calClick(\''+ds+'\')"><span class="day-num">'+d+'</span>'+(info.length?'<span class="day-info">'+info.join(' ')+'</span>':'')+'</div>';
  }
  grid.innerHTML=html;
}
function calClick(ds){
  $('wModalDate').textContent=ds;
  $('wModalInp').value='';
  $('wModal').classList.add('show');
  $('wModalInp').focus();
  $('wModalInp').dataset.date=ds;
}
function closeWModal(e){
  if(e&&e.target!==$('wModal')&&!e.target.classList.contains('modal-cancel'))return;
  $('wModal').classList.remove('show');
}
function confirmWModal(){
  const v=parseFloat($('wModalInp').value);
  const ds=$('wModalInp').dataset.date;
  if(!v||v<30||v>200){toast('请输入有效体重');return}
  // Remove existing weight for same date, then add new
  weights=weights.filter(w=>w.date!==ds);
  weights.push({date:ds,weight:v});
  LS.s('weights',weights);
  $('wModal').classList.remove('show');
  renderCalendar();renderWeightChart();
  toast(ds+' 体重已记录');
}

// ===== Weight =====
let weights=LS.g('weights')||[];
let wChart=null;
function addW(){
  const v=parseFloat($('wInp').value);
  const ds=$('wDate').value||today();
  if(!v||v<30||v>200){toast('请输入有效体重');return}
  weights=weights.filter(w=>w.date!==ds);
  weights.push({date:ds,weight:v});
  LS.s('weights',weights);$('wInp').value='';renderWeightChart();renderCalendar();toast(ds+' 体重已记录');
}
function renderWeightChart(){
  if(!weights.length){const c=$('wChart');if(c&&c.getContext){const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#aaa';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText('暂无体重数据，开始记录吧',c.width/2,c.height/2)}return}
  const ctx=$('wChart').getContext('2d');
  if(wChart)wChart.destroy();
  const sorted=[...weights].sort((a,b)=>a.date.localeCompare(b.date));
  const labels=sorted.map(w=>w.date.slice(5));
  const data=sorted.map(w=>w.weight);
  wChart=new Chart(ctx,{type:'line',data:{labels,datasets:[{label:'体重(kg)',data,borderColor:'#5cb85c',backgroundColor:'rgba(92,184,92,0.1)',fill:true,tension:0.4,pointRadius:4,pointBackgroundColor:'#5cb85c'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:false,grid:{color:'#f0f0f0'}},x:{grid:{display:false}}}}});
}

// ===== Exercise =====
let exercises=LS.g('exercises')||[];
function addEx(){const d=$('exDate').value,t=$('exType').value,dur=parseInt($('exDur').value);if(!d||!dur){toast('请填写完整');return}exercises.push({id:Date.now(),date:d,type:t,duration:dur});LS.s('exercises',exercises);$('exDur').value='';renderExList();renderCalendar();toast('运动已记录')}
function renderExList(){
  const ul=$('exList');
  const sorted=[...exercises].sort((a,b)=>b.date.localeCompare(a.date));
  if(!sorted.length){ul.innerHTML='<div class="empty"><div class="em2">🏃</div><p>暂无运动记录</p></div>';return}
  ul.innerHTML=sorted.map(e=>'<li class="elitem"><div class="elinfo"><div class="eldate">'+e.date+'</div><div class="eldetail">'+e.type+' · '+e.duration+'分钟</div></div><button class="eldel" onclick="delEx('+e.id+')">✕</button></li>').join('');
}
function delEx(id){exercises=exercises.filter(x=>x.id!==id);LS.s('exercises',exercises);renderExList();renderCalendar();toast('已删除')}

// ===== English =====
const allSentences=[
  {en:"How's it going?",cn:"最近怎么样？"},
  {en:"I'm doing great, thanks!",cn:"我很好，谢谢！"},
  {en:"What are you up to today?",cn:"今天打算做什么？"},
  {en:"I'm just chilling at home.",cn:"我就在家休息。"},
  {en:"Do you want to grab lunch?",cn:"要不要一起吃午饭？"},
  {en:"That sounds like a plan!",cn:"听起来不错！"},
  {en:"I'm running a bit late.",cn:"我有点迟到了。"},
  {en:"No worries, take your time.",cn:"没关系，慢慢来。"},
  {en:"Could you help me with this?",cn:"你能帮我一下吗？"},
  {en:"Sure, no problem at all.",cn:"当然，没问题。"},
  {en:"I'm so tired today.",cn:"我今天好累。"},
  {en:"You should get some rest.",cn:"你应该休息一下。"},
  {en:"What do you think about it?",cn:"你觉得怎么样？"},
  {en:"I'm not sure yet.",cn:"我还不确定。"},
  {en:"Let me think about it.",cn:"让我想想。"},
  {en:"That's a good point.",cn:"说得有道理。"},
  {en:"I totally agree with you.",cn:"我完全同意。"},
  {en:"Can I ask you a favor?",cn:"能请你帮个忙吗？"},
  {en:"Of course, what do you need?",cn:"当然，你需要什么？"},
  {en:"I really appreciate it.",cn:"我真的很感激。"},
  {en:"It's been a long day.",cn:"今天是漫长的一天。"},
  {en:"I need a coffee break.",cn:"我需要喝杯咖啡休息一下。"},
  {en:"How was your weekend?",cn:"你周末过得怎么样？"},
  {en:"I had a great time!",cn:"我玩得很开心！"},
  {en:"What's your favorite food?",cn:"你最喜欢的食物是什么？"},
  {en:"I love Chinese cuisine.",cn:"我喜欢中国菜。"},
  {en:"Could you recommend a restaurant?",cn:"你能推荐一家餐厅吗？"},
  {en:"The weather is nice today.",cn:"今天天气真好。"},
  {en:"Don't forget to bring an umbrella.",cn:"别忘了带伞。"},
  {en:"I'm looking forward to it.",cn:"我很期待。"},
  {en:"Take care of yourself.",cn:"照顾好自己。"},
  {en:"It's nice to meet you.",cn:"很高兴认识你。"},
  {en:"Where are you from?",cn:"你来自哪里？"},
  {en:"I'm from China.",cn:"我来自中国。"},
  {en:"What do you do for work?",cn:"你是做什么工作的？"},
  {en:"I work in tech.",cn:"我在科技行业工作。"},
  {en:"That's interesting!",cn:"真有趣！"},
  {en:"I'm learning English.",cn:"我在学英语。"},
  {en:"Practice makes perfect.",cn:"熟能生巧。"},
  {en:"Keep up the good work!",cn:"继续加油！"},
  {en:"I'm hungry, let's eat.",cn:"我饿了，我们吃饭吧。"},
  {en:"This is delicious!",cn:"这个太好吃了！"},
  {en:"I'll have the same.",cn:"我要一样的。"},
  {en:"Could I have the bill?",cn:"能买单吗？"},
  {en:"Have a nice day!",cn:"祝你有美好的一天！"},
  {en:"See you later!",cn:"回头见！"},
  {en:"Good night, sweet dreams.",cn:"晚安，好梦。"},
  {en:"I'm so happy for you!",cn:"我为你感到高兴！"},
  {en:"Congratulations!",cn:"恭喜！"},
  {en:"Better luck next time.",cn:"下次好运。"}
];
let todaySentences=[];
function getDailySentences(){
  const day=new Date().getDate();
  const start=(day*7)%allSentences.length;
  todaySentences=[];
  for(let i=0;i<10;i++){todaySentences.push(allSentences[(start+i)%allSentences.length])}
}
function renderEnglish(){
  if(!todaySentences.length)getDailySentences();
  $('enList').innerHTML=todaySentences.map((s,i)=>'<li class="eitem"><div class="ehdr"><span class="enum">'+(i+1)+'</span><span class="een">'+s.en+'</span></div><div class="ecn">'+s.cn+'</div></li>').join('');
}
function refEn(){
  const shuffled=[...allSentences].sort(()=>Math.random()-0.5);
  todaySentences=shuffled.slice(0,10);
  renderEnglish();toast('已换一批');
}

// ===== Reading =====
// 内置常见书籍数据库，输入书名自动填充作者/主题/内容
const bookDB={
  '活着':{author:'余华',theme:'人生/苦难',content:'讲述了农村人福贵悲惨的人生遭遇。通过福贵一生的苦难经历，展现了生命的韧性和活着的意义。'},
  '百年孤独':{author:'加西亚·马尔克斯',theme:'魔幻现实主义/家族',content:'描写了布恩迪亚家族七代人的传奇故事，以及加勒比海沿岸小镇马孔多的百年兴衰，反映了拉丁美洲一个世纪以来风云变幻的历史。'},
  '小王子':{author:'圣-埃克苏佩里',theme:'童话/哲理',content:'通过小王子从自己星球出发前往地球的过程，以儿童的眼光揭示了成人的空虚和盲目，用简单纯真的语言表达了对真善美的追求。'},
  '三体':{author:'刘慈欣',theme:'科幻/宇宙',content:'讲述了地球人类文明和三体文明之间的交流、攻防和两个文明在宇宙中的兴衰历程，探讨了宇宙社会学和黑暗森林法则。'},
  '红楼梦':{author:'曹雪芹',theme:'古典文学/家族兴衰',content:'以贾、史、王、薛四大家族的兴衰为背景，以贾宝玉和林黛玉的爱情悲剧为主线，展现了封建社会的方方面面。'},
  '围城':{author:'钱钟书',theme:'讽刺/婚姻',content:'通过方鸿渐的人生经历，讽刺了当时知识分子的虚伪和无奈，揭示了婚姻如同围城——城外的人想进去，城里的人想出来。'},
  '人类简史':{author:'尤瓦尔·赫拉利',theme:'历史/人类发展',content:'从认知革命、农业革命、科学革命三个维度，梳理了人类从石器时代到21世纪的演化历史，探讨了人类成功的秘密。'},
  '思考快与慢':{author:'丹尼尔·卡尼曼',theme:'心理学/决策',content:'介绍了大脑的两个系统——快速直觉的系统1和缓慢理性的系统2，揭示了人类思维中的各种偏见和认知误区。'},
  '平凡的世界':{author:'路遥',theme:'现实主义/奋斗',content:'以孙少安、孙少平兄弟为中心，刻画了社会各阶层普通人在大时代历史进程中所走过的艰难曲折道路，展现了普通人的奋斗与追求。'},
  '追风筝的人':{author:'卡勒德·胡赛尼',theme:'友情/救赎',content:'讲述了阿富汗富家少爷阿米尔与仆人哈桑之间的友情故事，以及阿米尔成年后踏上救赎之路的感人历程。'}
};
let books=LS.g('books')||[];
let readMonth=new Date();
function chMo(d){readMonth.setMonth(readMonth.getMonth()+d);renderBooks()}
function onBookInput(){
  const title=$('bkTitle').value.trim();
  if(bookDB[title]){
    $('bkAuthor').value=bookDB[title].author;
    $('bkTheme').value=bookDB[title].theme;
    $('bkContent').value=bookDB[title].content;
  }
}
function renderBooks(){
  const y=readMonth.getFullYear(),m=readMonth.getMonth()+1;
  $('rMoLbl').textContent=y+'年'+m+'月';
  const filtered=books.filter(b=>{const d=new Date(b.date);return d.getFullYear()===y&&d.getMonth()+1===m});
  const ul=$('bkList');
  if(!filtered.length){ul.innerHTML='<div class="empty"><div class="em2"></div><p>本月暂无读书记录</p></div>';return}
  ul.innerHTML=filtered.map(b=>'<li class="bitem"><div class="bcard"><div class="bcard-title"><span>'+b.title+'</span><span class="bdel" onclick="delBk('+b.id+')" style="float:none">✕</span></div><div class="bcard-row"><span class="bcard-label">作者</span><span class="bcard-val">'+b.author+'</span></div><div class="bcard-row"><span class="bcard-label">主题</span><span class="bcard-val">'+b.theme+'</span></div><div class="bcard-content">'+b.content+'</div></div></li>').join('');
}
function addBk(){
  const title=$('bkTitle').value.trim(),author=$('bkAuthor').value.trim(),theme=$('bkTheme').value.trim(),content=$('bkContent').value.trim();
  if(!title){toast('请输入书名');return}
  books.push({id:Date.now(),title,author:author||(bookDB[title]?bookDB[title].author:'未知'),theme:theme||(bookDB[title]?bookDB[title].theme:'未分类'),content:content||(bookDB[title]?bookDB[title].content:''),date:new Date().toISOString()});
  LS.s('books',books);$('bkTitle').value='';$('bkAuthor').value='';$('bkTheme').value='';$('bkContent').value='';renderBooks();toast('已添加');
}
function delBk(id){books=books.filter(x=>x.id!==id);LS.s('books',books);renderBooks();toast('已删除')}

// ===== Tree Hole =====
let treeholes=LS.g('treeholes')||[];
let thImages=[];
function onThImg(e){
  const files=e.target.files;
  for(const f of files){
    const reader=new FileReader();
    reader.onload=function(ev){
      thImages.push(ev.target.result);
      renderThImgs();
    };
    reader.readAsDataURL(f);
  }
  e.target.value='';
}
function renderThImgs(){
  $('thImgs').innerHTML=thImages.map((img,i)=>'<div class="thrm"><img class="thprev" src="'+img+'"><span class="rmb" onclick="rmThImg('+i+')">✕</span></div>').join('');
}
function rmThImg(i){thImages.splice(i,1);renderThImgs()}
function saveTh(){
  const txt=$('thText').value.trim();
  if(!txt&&!thImages.length){toast('请输入内容或添加图片');return}
  treeholes.unshift({id:Date.now(),text:txt,images:[...thImages],date:new Date().toISOString()});
  LS.s('treeholes',treeholes);$('thText').value='';thImages=[];renderThImgs();renderTreehole();toast('已发布');
}
function renderTreehole(){
  const ul=$('thList');
  if(!treeholes.length){ul.innerHTML='<div class="empty"><div class="em2">🌳</div><p>树洞还是空的，说点什么吧</p></div>';return}
  ul.innerHTML=treeholes.map(t=>{
    let imgs='';
    if(t.images&&t.images.length){imgs='<div class="thimgg">'+t.images.map(img=>'<img src="'+img+'">').join('')+'</div>'}
    return '<li class="thitem"><div class="thdate">'+fmtTime(t.date)+'</div>'+(t.text?'<div class="thtext">'+t.text+'</div>':'')+imgs+'<button class="thdel" onclick="delTh('+t.id+')">删除</button></li>';
  }).join('');
}
function delTh(id){treeholes=treeholes.filter(x=>x.id!==id);LS.s('treeholes',treeholes);renderTreehole();toast('已删除')}

// ===== Init =====
function init(){
  renderTasks();
  renderExList();
  loadStock();
  $('exDate').value=today();
  $('wDate').value=today();
  getDailySentences();
  if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(()=>{})}
}
document.addEventListener('DOMContentLoaded',init);

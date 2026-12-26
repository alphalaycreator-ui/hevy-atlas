'use strict';
const MUSCLE = {
  'Bench Press':'Chest','Incline Bench Press':'Chest','Chest Fly':'Chest',
  'Squat':'Legs','Leg Press':'Legs','Romanian Deadlift':'Legs','Leg Curl':'Legs','Calf Raise':'Legs',
  'Deadlift':'Back','Barbell Row':'Back','Lat Pulldown':'Back','Pull Up':'Back','Seated Row':'Back',
  'Overhead Press':'Shoulders','Lateral Raise':'Shoulders','Face Pull':'Shoulders',
  'Barbell Curl':'Arms','Hammer Curl':'Arms','Triceps Pushdown':'Arms','Skull Crusher':'Arms',
  'Hip Thrust':'Glutes','Glute Bridge':'Glutes','Plank':'Core','Crunch':'Core'
};
const COLORS = {Chest:'#2f97f6',Back:'#5eeaa0',Legs:'#ffb86b',Shoulders:'#c792ff',Arms:'#ff7a90',Glutes:'#ffd166',Core:'#7cc4ff',Other:'#8fa5c2'};
const fmt = n => Math.round(n).toLocaleString('en-US');
const dayMs = 86400000;
const startOfDay = d => { const x=new Date(d); x.setHours(0,0,0,0); return x; };

function mulberry(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function demoWorkouts(){
  const rnd = mulberry(20261226), out=[], today=startOfDay(new Date());
  const plan=[
    {title:'Push Day',ex:[['Bench Press',82.5],['Overhead Press',47.5],['Incline Bench Press',60],['Lateral Raise',12],['Triceps Pushdown',32.5]]},
    {title:'Pull Day',ex:[['Deadlift',150],['Barbell Row',77.5],['Lat Pulldown',65],['Face Pull',22.5],['Barbell Curl',32.5]]},
    {title:'Leg Day',ex:[['Squat',115],['Romanian Deadlift',100],['Leg Press',180],['Hip Thrust',90],['Calf Raise',60]]},
    {title:'Upper Pump',ex:[['Bench Press',82.5],['Seated Row',65],['Chest Fly',20],['Hammer Curl',16],['Crunch',15]]}
  ];
  let idx=0;
  for(let w=25;w>=0;w--){
    const sessions = (w===9||w===8)?2:4; // a two-week travel dip the map should reveal
    for(let s=0;s<sessions;s++){
      const p=plan[idx%4]; idx++;
      const date=new Date(today-(w*7+(6-s*2))*dayMs); date.setHours(18,30,0,0);
      const progress=(25-w)*0.55;
      const exercises=p.ex.map(([name,base])=>{
        const top=base+progress*(base>80?1.6:base>30?0.55:0.18)+(rnd()*2-1)*1.25;
        const sets=[];
        for(let i=0;i<4;i++) sets.push({type:i===0?'warmup':'normal',weight_kg:Math.round((top*(i===0?0.6:1-i*0.04))*2)/2,reps:i===0?8:Math.max(5,10-i+(rnd()>.6?1:0))});
        return {title:name,exercise_template_id:name,sets};
      });
      out.push({id:'demo-'+idx,title:p.title,start_time:date.toISOString(),end_time:new Date(date.getTime()+(62+rnd()*22)*60000).toISOString(),exercises});
    }
  }
  return out.sort((a,b)=>new Date(b.start_time)-new Date(a.start_time));
}

async function fetchHevy(apiKey){
  const workouts=[]; let page=1, pageCount=1;
  while(page<=pageCount && page<=30){
    const r=await fetch(`https://api.hevyapp.com/v1/workouts?page=${page}&pageSize=10`,{headers:{'api-key':apiKey}});
    if(!r.ok) throw new Error('Hevy API returned '+r.status+' — check the key (personal API keys need Hevy Pro).');
    const j=await r.json(); pageCount=j.page_count||1; workouts.push(...(j.workouts||[])); page++;
  }
  return workouts;
}

function muscleOf(title){
  if(MUSCLE[title]) return MUSCLE[title];
  const t=(title||'').toLowerCase();
  if(/bench|chest|fly|dip/.test(t))return'Chest';
  if(/row|pull|deadlift|lat/.test(t))return'Back';
  if(/squat|leg|lunge|calf/.test(t))return'Legs';
  if(/press|raise|shoulder/.test(t))return'Shoulders';
  if(/curl|triceps|skull/.test(t))return'Arms';
  if(/hip|glute/.test(t))return'Glutes';
  if(/plank|crunch|ab/.test(t))return'Core';
  return'Other';
}
const exercisesOf=w=>(w&&Array.isArray(w.exercises))?w.exercises:[];
const setsOf=e=>(e&&Array.isArray(e.sets))?e.sets:[];
const tonnage=w=>exercisesOf(w).reduce((a,e)=>a+setsOf(e).reduce((x,s)=>x+(s.weight_kg||0)*(s.reps||0),0),0);
const hardSets=e=>setsOf(e).filter(s=>s.type!=='warmup').length;

function render(workouts){
  workouts=Array.isArray(workouts)?workouts:[];
  const sorted=[...workouts].sort((a,b)=>new Date(a.start_time)-new Date(b.start_time));
  const today=startOfDay(new Date()), since26=new Date(today-181*dayMs);
  const recent=sorted.filter(w=>new Date(w.start_time)>=since26);
  const totalTon=recent.reduce((a,w)=>a+tonnage(w),0);
  // streaks & gaps
  const days=[...new Set(recent.map(w=>startOfDay(w.start_time).getTime()))].sort((a,b)=>a-b);
  let longestGap=0,gapEnd=null;
  for(let i=1;i<days.length;i++){const g=(days[i]-days[i-1])/dayMs-1;if(g>longestGap){longestGap=g;gapEnd=days[i];}}
  let streak=0; const daySet=new Set(days);
  for(let t=today.getTime();daySet.has(t)||daySet.has(t-dayMs);t-=dayMs){if(daySet.has(t))streak++;else if(t!==today.getTime())break;}
  const weeks=26, perWeek=recent.length/weeks;
  document.getElementById('kpis').innerHTML=[
    [recent.length,'sessions · 26 weeks'],[perWeek.toFixed(1),'sessions / week'],
    [fmt(totalTon/1000)+' t','total tonnage'],[streak+' d','current streak'],
    [longestGap+' d','longest gap']
  ].map(([v,l])=>`<div class="kpi"><b>${v}</b><span>${l}</span></div>`).join('');
  // heatmap: columns = weeks, rows = Mon..Sun
  const byDay={}; recent.forEach(w=>{const k=startOfDay(w.start_time).getTime();byDay[k]=(byDay[k]||0)+tonnage(w);});
  const maxT=Math.max(...Object.values(byDay),1);
  const monday=new Date(today); monday.setDate(monday.getDate()-((monday.getDay()+6)%7)-25*7);
  let cells='';
  for(let c=0;c<26;c++)for(let r=0;r<7;r++){
    const d=new Date(monday.getTime()+(c*7+r)*dayMs), v=byDay[d.getTime()]||0;
    const lvl=v===0?0:v<maxT*.35?1:v<maxT*.6?2:v<maxT*.85?3:4;
    cells+=`<div class="cell l${lvl}" title="${d.toDateString()}${v?' · '+fmt(v)+' kg':''}"></div>`;
  }
  document.getElementById('heatmap').innerHTML=cells;
  document.getElementById('gapNote').textContent=days.length<2?'Your consistency map fills in as you log — one session is enough to start.':longestGap>2?`Longest break: ${longestGap} days, ending ${new Date(gapEnd).toLocaleDateString('en-GB',{day:'numeric',month:'short'})} — the map makes travel weeks impossible to hide.`:'No break longer than 2 days in 26 weeks.';
  // muscle balance last 4 weeks
  const since4=new Date(today-27*dayMs), bal={};
  sorted.filter(w=>new Date(w.start_time)>=since4).forEach(w=>exercisesOf(w).forEach(e=>{const m=muscleOf(e.title);bal[m]=(bal[m]||0)+hardSets(e);}));
  const muscles=Object.keys(COLORS).filter(m=>m!=='Other');
  document.getElementById('balance').innerHTML=muscles.map(m=>{
    const per=(bal[m]||0)/4, pct=Math.min(per/24*100,100), cls=per<10?'low':per>20?'high':'';
    return `<div class="brow"><label>${m}</label><div class="track"><div class="band" style="left:${10/24*100}%;width:${10/24*100}%"></div><div class="bar ${cls}" style="width:${pct}%"></div></div><output>${per.toFixed(1)}/wk</output></div>`;
  }).join('');
  const low=muscles.filter(m=>(bal[m]||0)/4<10), high=muscles.filter(m=>(bal[m]||0)/4>20);
  const balTotal=Object.values(bal).reduce((a,v)=>a+v,0);
  document.getElementById('balanceInsight').textContent=balTotal===0
    ?'No hard sets in the last 4 weeks yet — log a workout in Hevy and this ledger starts tracking balance against the 10–20 set landmark.'
    :(sorted.length<4?'Early days — with only '+sorted.length+' session'+(sorted.length===1?'':'s')+' logged, read this as a starting point, not a verdict. ':'')+
    (low.length?`Under the 10-set landmark: ${low.join(', ')}. `:'Every muscle group clears the 10-set landmark. ')+
    (high.length?`Over 20 sets/week: ${high.join(', ')} — check recovery before adding more.`:'Nothing is over the 20-set ceiling.');
  // tonnage share 12 weeks
  const since12=new Date(today-83*dayMs), share={}; let shareTot=0;
  sorted.filter(w=>new Date(w.start_time)>=since12).forEach(w=>exercisesOf(w).forEach(e=>{
    const m=muscleOf(e.title), t=setsOf(e).reduce((x,s)=>x+(s.weight_kg||0)*(s.reps||0),0);
    share[m]=(share[m]||0)+t; shareTot+=t;
  }));
  const shareRows=Object.entries(share).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  if(shareTot>0&&shareRows.length){
    document.getElementById('share').innerHTML='<div class="sharebar">'+shareRows.map(([m,v])=>
      `<div style="background:${COLORS[m]};width:${v/shareTot*100}%" title="${m} ${fmt(v)} kg">${v/shareTot>.07?m+' '+Math.round(v/shareTot*100)+'%':''}</div>`).join('')+'</div>'+
      shareRows.map(([m,v])=>`<div class="brow"><label>${m}</label><div class="track"><div class="bar" style="width:${v/shareTot*100}%;background:${COLORS[m]}"></div></div><output>${fmt(v/1000)} t</output></div>`).join('');
    const top=shareRows[0], bottom=shareRows[shareRows.length-1];
    document.getElementById('shareInsight').textContent=shareRows.length===1
      ?`All of your logged tonnage so far is ${top[0]}. As you add other lifts, this shows where your volume really goes.`
      :`${top[0]} carries ${Math.round(top[1]/shareTot*100)}% of your tonnage; ${bottom[0]} only ${Math.round(bottom[1]/shareTot*100)}%. Tonnage favors big compound lifts — read it next to the set ledger, not instead of it.`;
  }else{
    document.getElementById('share').innerHTML='<p class="insight">No weighted volume logged yet.</p>';
    document.getElementById('shareInsight').textContent='Once you log weighted sets, this breaks down which muscle groups carry your tonnage.';
  }
  // progression small multiples
  const byLift={};
  sorted.forEach(w=>exercisesOf(w).forEach(e=>{
    const best=Math.max(0,...setsOf(e).filter(s=>s.weight_kg&&s.reps).map(s=>s.weight_kg*(1+s.reps/30)));
    if(best>0)(byLift[e.title]=byLift[e.title]||[]).push({d:new Date(w.start_time),v:best});
  }));
  const lifts=Object.entries(byLift).filter(([,a])=>a.length>=1).sort((a,b)=>b[1].length-a[1].length).slice(0,6);
  document.getElementById('lifts').innerHTML=lifts.length?lifts.map(([name,pts])=>{
    const W=340,H=110,P=8, vs=pts.map(p=>p.v), mn=Math.min(...vs)*.97, mx=Math.max(...vs)*1.02;
    const X=i=>pts.length===1?W/2:P+i/(pts.length-1)*(W-2*P), Y=v=>H-P-(v-mn)/((mx-mn)||1)*(H-2*P);
    const line=pts.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
    const nFirst=Math.min(3,pts.length), first=pts.slice(0,nFirst).reduce((a,p)=>a+p.v,0)/nFirst, last=pts.slice(-nFirst).reduce((a,p)=>a+p.v,0)/nFirst;
    const delta=first?(last-first)/first*100:0;
    const deltaHtml=pts.length===1?'<span class="delta flat">first data point</span>':`<span class="delta ${delta>=1?'up':'flat'}">${delta>=0?'+':''}${delta.toFixed(1)}%</span>`;
    const chart=pts.length===1
      ?`<svg viewBox="0 0 ${W} ${H}" width="100%"><circle cx="${X(0)}" cy="${Y(pts[0].v)}" r="5" fill="#2f97f6"/></svg>`
      :`<svg viewBox="0 0 ${W} ${H}" width="100%"><path d="${line} L${X(pts.length-1)},${H-P} L${P},${H-P} Z" fill="rgba(47,151,246,.18)"/><path d="${line}" fill="none" stroke="#2f97f6" stroke-width="2.5"/></svg>`;
    return `<div class="lift"><h3>${name}</h3><div class="sub">${pts.length} session${pts.length===1?'':'s'} · est. 1RM ${fmt(last)} kg · ${deltaHtml}</div>${chart}</div>`;
  }).join(''):'<p class="insight">No weighted lifts logged yet — your progression charts appear after your first workout with weights.</p>';
  // sessions table
  const last=[...sorted].reverse().slice(0,8);
  document.querySelector('#sessions tbody').innerHTML=last.map(w=>{
    const dur=w.end_time?Math.round((new Date(w.end_time)-new Date(w.start_time))/60000)+' min':'—';
    return `<tr><td>${new Date(w.start_time).toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</td><td>${w.title||'Workout'}</td><td>${exercisesOf(w).length}</td><td>${exercisesOf(w).reduce((a,e)=>a+hardSets(e),0)}</td><td>${fmt(tonnage(w))} kg</td><td>${dur}</td></tr>`;
  }).join('')||'<tr><td colspan="6">No sessions yet — log your first workout in Hevy, then come back and your atlas starts here.</td></tr>';
  document.getElementById('sessionMeta').textContent=`Showing ${last.length} of ${workouts.length} loaded workouts`;
}

const status=document.getElementById('status'), badge=document.getElementById('modeBadge');
function loadDemo(){badge.textContent='Demo data';status.textContent='';render(demoWorkouts());}
document.getElementById('demoBtn').onclick=loadDemo;
async function loadLive(){
  status.textContent='Loading your Hevy history…';
  const r=await fetch('/api/hevy/workouts');
  if(!r.ok) throw new Error('Could not load Hevy data ('+r.status+').');
  const j=await r.json();
  const workouts=Array.isArray(j.workouts)?j.workouts:[];
  badge.textContent='Live Hevy data';
  render(workouts);
  status.textContent=workouts.length===0
    ?'Connected to Hevy — 0 workouts on this account so far. Log your first workout in Hevy, then come back and your atlas will fill in. Meanwhile, tap Demo to explore with sample data.'
    :'Connected to Hevy — showing your live data.';
}
const q=new URLSearchParams(location.search);
if(q.get('error')){status.textContent=q.get('error');render(demoWorkouts());}
else if(q.get('connected')){loadLive().catch(e=>{status.textContent=e.message+' Showing demo data instead.';render(demoWorkouts());});}
else loadDemo();

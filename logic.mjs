// Aura Monster - original Antler & Paw Labs logic. No copied assets.
export function seeded(seed){let s=seed>>>0||1;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
export function makeStairs(count=200,seed=67){
  const rnd=seeded(seed), stairs=[];
  let lane=1;
  for(let i=0;i<count;i++){
    if(i>4 && rnd()<0.62) lane=Math.max(0,Math.min(2,lane+(rnd()<0.5?-1:1)));
    const roll=rnd();
    stairs.push({step:i,lane,
      kind:i<5?'plain':roll<0.10?'cracked':roll<0.19?'aura':roll<0.26?'banana':roll<0.32?'spike':'plain',
      rivalLane:Math.max(0,Math.min(2,lane+(rnd()<0.5?-1:1)))});
  }
  return stairs;
}
export function newGame(seed=67){
  return {seed,step:0,lane:1,aura:50,score:0,combo:0,bestCombo:0,alive:true,paused:false,lastChance:0,
    rivalStep:0,time:0,lastMoveAt:0,shield:0,bankUsed:false,milestones:[],challengeProgress:[0,0,0],challengeClaimed:[false,false,false],
    upgradeChoices:[],upgrades:[],wave:0,bossDefeated:0,expeditionLog:[],message:'Wspinaj się i chroń aurę.'};
}
export const EXPEDITION_LOG_LIMIT=12;
export function addExpeditionEvent(log,event){
  return [event,...log].slice(0,EXPEDITION_LOG_LIMIT);
}
export function clearExpeditionLog(){return []}
export function serializeExpeditionLog(log){return JSON.stringify(log.slice(0,EXPEDITION_LOG_LIMIT))}
export function deserializeExpeditionLog(raw){
  try{
    const entries=JSON.parse(raw);
    if(!Array.isArray(entries))return [];
    return entries.filter(entry=>entry&&Number.isInteger(entry.step)&&entry.step>=0&&
      ['boss','milestone','orb','death','finish'].includes(entry.type)&&typeof entry.text==='string')
      .slice(0,EXPEDITION_LOG_LIMIT).map(({step,type,text})=>({step,type,text}));
  }catch{return []}
}
function logEvent(state,type,text){
  state.expeditionLog=addExpeditionEvent(state.expeditionLog||[],{step:state.step,type,text});
}
export const BOSS_EVERY=25;
export function bossAt(step){return step>0&&step%BOSS_EVERY===0?step/BOSS_EVERY:0}
export const UPGRADES=[
  {id:'spark',name:'Iskra aury',description:'+8 aury za każdą kulę',milestone:30},
  {id:'steady',name:'Pewny krok',description:'Mniejsze straty na przeszkodach',milestone:60},
  {id:'rhythm',name:'Rytm wspinaczki',description:'+5 pkt za każdy poprawny krok',milestone:100},
];
export function chooseUpgrade(state,id){
  if(!state.upgradeChoices?.includes(id))return false;
  const upgrade=UPGRADES.find(item=>item.id===id);
  if(!upgrade)return false;
  state.upgradeChoices=state.upgradeChoices.filter(choice=>choice!==id);
  state.upgrades.push(id);
  state.message=`Ulepszenie: ${upgrade.name}. ${upgrade.description}.`;
  return true;
}
// pex and senis: spend a long combo to bank a measured aura refill once per run.
export function bankAura(state){
  if(!state.alive||state.paused||state.bankUsed||state.combo<15||state.aura>=100)return false;
  state.combo-=15;
  state.aura=Math.min(100,state.aura+25);
  state.score+=40;
  state.bankUsed=true;
  state.message='Aura banked. +25 aura, combo spent.';
  return true;
}
export const CHALLENGES=[
  {id:'climb',label:'Wspinacz',target:30,unit:'kroków',reward:120},
  {id:'combo',label:'Rytm aury',target:15,unit:'combo',reward:100},
  {id:'orbs',label:'Łowca kul',target:3,unit:'kul aury',reward:150},
];
export function updateChallenges(state,kind){
  if(!state.challengeProgress)state.challengeProgress=[0,0,0];
  if(!state.challengeClaimed)state.challengeClaimed=[false,false,false];
  const oldScore=state.score;
  CHALLENGES.forEach((challenge,i)=>{
    if(state.challengeClaimed[i])return;
    if(i===0)state.challengeProgress[i]=state.step;
    if(i===1)state.challengeProgress[i]=Math.max(state.challengeProgress[i],state.bestCombo);
    if(i===2&&kind==='aura')state.challengeProgress[i]++;
    if(state.challengeProgress[i]>=challenge.target){
      state.challengeClaimed[i]=true;state.score+=challenge.reward;
      state.message=`Wyzwanie ukończone: ${challenge.label}! +${challenge.reward} pkt`;
    }
  });
  return state.score-oldScore;
}
export function setPaused(state,paused){
  if(!state.alive||state.paused===paused)return state;
  state.paused=paused;
  state.message=paused?'Paused. Press P or tap Resume to continue.':'Climb. Do not lose the aura.';
  return state;
}
// dir -1 left, +1 right, 0 straight up. Correct lane = next stair lane.
export function move(state,stairs,dir,now=0){
  if(!state.alive||state.paused) return state;
  const next=stairs[state.step+1];
  if(!next){state.alive=false;state.message='Top of the stairs. Aura maxed.';logEvent(state,'finish','Szczyt schodów');return state}
  const target=Math.max(0,Math.min(2,state.lane+dir));
  const dt=now-state.lastMoveAt;
  state.lastMoveAt=now; state.time=now;
  if(target!==next.lane){
    state.alive=false;state.lane=target;
    state.message='Wrong step. The aura left the chat.';
    logEvent(state,'death','Upadek po błędnym kroku');
    return state;
  }
  state.lane=target; state.step++;
  state.combo++; state.bestCombo=Math.max(state.bestCombo,state.combo);
  const boss=bossAt(state.step);
  const bossTriggered=Boolean(boss&&boss>(state.bossDefeated||0));
  if(bossTriggered){
    state.wave=boss;state.bossDefeated=boss;state.shield=1;state.score+=100;
    logEvent(state,'boss',`Pokonany boss: fala ${boss}`);
    state.message=`Boss defeated! Wave ${boss} · +100 points · shield ready.`;
  }
  const milestone=milestoneAt(state.step);
  if(milestone){logEvent(state,'milestone',`Nowa ranga: ${milestone.label}`);state.milestones.push(milestone);state.message=`Milestone: ${milestone.label}!`;
    const upgrade=UPGRADES.find(item=>item.milestone===state.step);
    if(upgrade&&!state.upgrades?.includes(upgrade.id)&&!state.upgradeChoices?.includes(upgrade.id)){
      state.upgradeChoices??=[];state.upgradeChoices.push(upgrade.id);
    }
    if(milestone.step>=30&&state.lastChance<1){state.lastChance=1;state.message='Milestone reward: last chance ready.';}}
  if(state.combo%20===0&&state.shield<1){state.shield=1;state.message='Combo shield up. One hazard is free.'}
  let gain=10+Math.min(40,state.combo);
  if(dt>0&&dt<420) gain+=8; // fast rhythm bonus
  const hazard={cracked:9,banana:13,spike:16}[next.kind];
  if(next.kind==='aura'){logEvent(state,'orb','Zebrano kulę aury');state.aura=Math.min(100,state.aura+18+(state.upgrades?.includes('spark')?8:0));gain+=25;state.message='Aura orb. +26 aura.'}
  else if(hazard&&state.shield>0){state.shield--;state.message='Shield ate the '+next.kind+'. Aura untouched.'}
  else if(next.kind==='cracked'){state.aura-=state.upgrades?.includes('steady')?5:9;state.message='Cracked step. Aura leaking.'}
  else if(next.kind==='banana'){state.aura-=state.upgrades?.includes('steady')?8:13;state.combo=0;state.message='Banana. Daniel is laughing.'}
  else if(next.kind==='spike'){state.aura-=state.upgrades?.includes('steady')?10:16;state.message='Spikes. Aura dented.'}
  else {state.aura=Math.min(100,state.aura+1);state.message=state.combo%20===0?'Aura farming.':state.message}
  if(bossTriggered&&state.message!==`Boss defeated! Wave ${boss} · +100 points · shield ready.`)
    state.message=`Boss defeated! Wave ${boss} · +100 points. ${state.message}`;
  state.score+=gain+(state.upgrades?.includes('rhythm')?5:0);
  updateChallenges(state,next.kind);
  // Rival Daniel climbs at a steady, slightly wobbly pace.
  state.rivalStep=Math.max(0,Math.floor(state.step*0.92+Math.sin(state.step/7)*2));
  if(state.aura<=0&&state.lastChance>0){state.aura=25;state.lastChance--;state.combo=0;state.message='Last chance! Aura restored to 25.'}
  else if(state.aura<=0){state.aura=0;state.alive=false;state.message='Aura zero. Daniel wins this one.';logEvent(state,'death','Aura wyczerpana')}
  else if(state.step===stairs.length-1){state.alive=false;state.message='Top of the stairs. Aura maxed.';logEvent(state,'finish','Szczyt schodów')}
  return state;
}
export function auraRank(score,step){
  if(step>=150) return 'AURA MONSTER';
  if(step>=100) return 'Aura Legend';
  if(step>=60) return 'Aura Farmer';
  if(step>=30) return 'Aura Rising';
  if(step>=10) return 'Warm Aura';
  return 'No Aura Yet';
}
export function aheadOfRival(state){return state.step-state.rivalStep}

export const MILESTONES=[
  {step:10,label:'Warm Aura'},
  {step:30,label:'Aura Rising'},
  {step:60,label:'Aura Farmer'},
  {step:100,label:'Aura Legend'},
  {step:150,label:'AURA MONSTER'},
];
export function milestoneAt(step){return MILESTONES.find(item=>item.step===step)||null}
export function runSummary(state,record={}){
  return {step:state.step,score:state.score,bestCombo:state.bestCombo,
    rank:auraRank(state.score,state.step),newBestStep:state.step>(record.bestStep||0),
    newBestScore:state.score>(record.bestScore||0),newBestCombo:state.bestCombo>(record.bestCombo||0)};
}
export function updateRecord(record={},state){
  const summary=runSummary(state,record);
  return {bestStep:Math.max(record.bestStep||0,state.step),
    bestScore:Math.max(record.bestScore||0,state.score),
    bestCombo:Math.max(record.bestCombo||0,state.bestCombo),runs:(record.runs||0)+1,
    rank:auraRank(Math.max(record.bestScore||0,state.score),Math.max(record.bestStep||0,state.step))};
}
// pex i senis: compare the finished run with the record before saving it.
export function finishRun(state,record={}){
  return {summary:runSummary(state,record),record:updateRecord(record,state)};
}
export function loadRecord(storage){
  try{const raw=storage?.getItem('aura-monster-record');const value=raw?JSON.parse(raw):{};
    return {bestStep:Math.max(0,Number(value.bestStep)||0),bestScore:Math.max(0,Number(value.bestScore)||0),
      bestCombo:Math.max(0,Number(value.bestCombo)||0),runs:Math.max(0,Number(value.runs)||0),
      rank:auraRank(Number(value.bestScore)||0,Number(value.bestStep)||0)};
  }catch{return {bestStep:0,bestScore:0,bestCombo:0,runs:0,rank:'No Aura Yet'}}
}
export function saveRecord(storage,record){
  try{storage?.setItem('aura-monster-record',JSON.stringify(record));return true}catch{return false}
}

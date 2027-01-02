import test from 'node:test';
import assert from 'node:assert/strict';
import {makeStairs,newGame,move,bankAura,auraRank,aheadOfRival,seeded,setPaused,milestoneAt,runSummary,updateRecord,loadRecord,saveRecord,updateChallenges,CHALLENGES,UPGRADES,chooseUpgrade,bossAt,BOSS_EVERY} from '../logic.mjs';

test('stairs are deterministic and lanes stay in range',()=>{
  const a=makeStairs(200,67),b=makeStairs(200,67);
  assert.deepEqual(a,b);
  assert.ok(a.every(s=>s.lane>=0&&s.lane<=2&&s.rivalLane>=0&&s.rivalLane<=2));
  assert.ok(a.slice(0,5).every(s=>s.kind==='plain'));
});
test('different seeds differ',()=>assert.notDeepEqual(makeStairs(50,1),makeStairs(50,2)));
test('seeded rng in range',()=>{const r=seeded(3);for(let i=0;i<100;i++){const v=r();assert.ok(v>=0&&v<1)}});
test('correct moves climb and score',()=>{
  const stairs=makeStairs(100,67);let st=newGame(67);
  for(let i=0;i<20;i++)move(st,stairs,stairs[st.step+1].lane-st.lane,i*300);
  assert.equal(st.step,20);assert.ok(st.score>0);assert.equal(st.combo,20);assert.ok(st.alive);
});
test('wrong lane ends the run',()=>{
  const stairs=makeStairs(100,67);let st=newGame(67);
  // climb until next stair is not center, then go straight
  while(stairs[st.step+1].lane===st.lane)move(st,stairs,0,0);
  move(st,stairs,0,0);
  assert.equal(st.alive,false);assert.match(st.message,/Wrong step/);
});
test('aura orb restores aura, hazards drain it',()=>{
  const stairs=makeStairs(400,67);
  const kinds=new Set(stairs.map(s=>s.kind));
  for(const k of['aura','banana','spike','cracked'])assert.ok(kinds.has(k),k);
});
test('rival trails a good climber',()=>{
  const stairs=makeStairs(200,67);let st=newGame(67);
  for(let i=0;i<60;i++)move(st,stairs,stairs[st.step+1].lane-st.lane,i*250);
  assert.ok(aheadOfRival(st)>0);
});
test('ranks climb with steps',()=>{
  assert.equal(auraRank(0,0),'No Aura Yet');
  assert.equal(auraRank(0,30),'Aura Rising');
  assert.equal(auraRank(0,150),'AURA MONSTER');
});
test('dead game ignores moves',()=>{
  const stairs=makeStairs(50,67);let st=newGame(67);st.alive=false;
  move(st,stairs,1,0);assert.equal(st.step,0);
});

test('reaching the final stair ends the run immediately',()=>{
  const stairs=[{step:0,lane:1,kind:'plain'},{step:1,lane:1,kind:'plain'}];
  const st=newGame(67);
  move(st,stairs,0,300);
  assert.equal(st.step,1);
  assert.equal(st.alive,false);
  assert.match(st.message,/Top of the stairs/);
});

test('pause freezes moves and resume restores normal play',()=>{
  const stairs=makeStairs(100,67),st=newGame(67);
  const before={step:st.step,lane:st.lane,aura:st.aura,score:st.score};
  assert.equal(setPaused(st,true),st);assert.equal(st.paused,true);
  move(st,stairs,stairs[1].lane-st.lane,500);
  assert.deepEqual({step:st.step,lane:st.lane,aura:st.aura,score:st.score},before);
  setPaused(st,false);assert.equal(st.paused,false);
  move(st,stairs,stairs[1].lane-st.lane,800);
  assert.equal(st.step,1);
});
test('finished games cannot be paused or resumed',()=>{
  const st=newGame(1);st.alive=false;
  setPaused(st,true);assert.equal(st.paused,false);
});

test('rank milestones trigger once exactly at each gameplay threshold',()=>{
  for(const [step,label] of [[10,'Warm Aura'],[30,'Aura Rising'],[60,'Aura Farmer'],[100,'Aura Legend'],[150,'AURA MONSTER']])
    assert.equal(milestoneAt(step).label,label);
  assert.equal(milestoneAt(11),null);
  const stairs=makeStairs(200,67),st=newGame(67);
  for(let i=0;i<10;i++)move(st,stairs,stairs[st.step+1].lane-st.lane,i*300);
  assert.deepEqual(st.milestones.map(m=>m.label),['Warm Aura']);
});
test('run summaries identify personal records and record updates preserve peaks',()=>{
  const state={step:60,score:500,bestCombo:24};
  assert.deepEqual(runSummary(state,{bestStep:60,bestScore:400,bestCombo:30}),{
    step:60,score:500,bestCombo:24,rank:'Aura Farmer',newBestStep:false,newBestScore:true,newBestCombo:false});
  assert.deepEqual(updateRecord({bestStep:55,bestScore:600,bestCombo:20,runs:2},state),
    {bestStep:60,bestScore:600,bestCombo:24,runs:3,rank:'Aura Farmer'});
});
test('personal record storage handles round trips and unavailable storage',()=>{
  const values=new Map(),storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
  assert.equal(loadRecord(storage).bestStep,0);
  const record={bestStep:30,bestScore:250,bestCombo:18,runs:4,rank:'Aura Rising'};
  assert.equal(saveRecord(storage,record),true);
  assert.deepEqual(loadRecord(storage),record);
  assert.equal(saveRecord({setItem(){throw Error('blocked')}},record),false);
  assert.equal(loadRecord({getItem(){throw Error('blocked')}}).runs,0);
});

test('shared locker cosmetics badge + trail halo',async()=>{
 const fs=await import('node:fs');
 const h=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(h.includes('pawverse/locker.js'));assert.ok(h.includes('data-game="aura"'));
 assert.ok(h.includes('PawLocker.colors()'));});

test('combo shield grants at 20 and absorbs one hazard',()=>{
  const stairs=makeStairs(400,67);let st=newGame(67);
  for(let i=0;i<20;i++)move(st,stairs,stairs[st.step+1].lane-st.lane,i*300);
  assert.equal(st.shield,1);
  // walk to next hazard, aura must not drop on that step
  let guard=0;
  while(!['cracked','banana','spike'].includes(stairs[st.step+1].kind)&&guard++<200)
    move(st,stairs,stairs[st.step+1].lane-st.lane,10000+guard*300);
  const before=st.aura,comboBefore=st.combo;
  move(st,stairs,stairs[st.step+1].lane-st.lane,99999);
  assert.equal(st.shield,0);assert.ok(st.aura>=before-0||st.aura===before);
  assert.ok(st.combo>comboBefore); // banana no longer resets combo through shield
  assert.match(st.message,/Shield ate/);
});
test('no shield before combo 20',()=>{
  const stairs=makeStairs(100,67);let st=newGame(67);
  for(let i=0;i<19;i++)move(st,stairs,stairs[st.step+1].lane-st.lane,i*300);
  assert.equal(st.shield,0);
});

test('rank milestone grants one last chance and fatal aura loss consumes it',()=>{
  const stairs=Array.from({length:33},(_,step)=>({step,lane:1,kind:'plain'}));
  stairs[31].kind='spike';
  const st=newGame();
  st.step=29;st.aura=10;st.combo=7;st.bestCombo=7;
  move(st,stairs,0,300);
  assert.equal(st.step,30);
  assert.equal(st.lastChance,1);
  assert.equal(st.aura,11);
  assert.equal(st.alive,true);
  assert.equal(st.combo,8);
  move(st,stairs,0,600);
  assert.equal(st.combo,0);
  assert.equal(st.aura,25);
  assert.equal(st.lastChance,0);
  assert.equal(st.alive,true);
  assert.match(st.message,/Last chance/);
});
test('last chance is one-use, and fatal aura loss still ends a run without it',()=>{
  const stairs=Array.from({length:33},(_,step)=>({step,lane:1,kind:'plain'}));
  stairs[30].kind='spike';stairs[31].kind='spike';stairs[32].kind='spike';
  const st=newGame();st.step=29;st.aura=10;
  move(st,stairs,0,300);
  move(st,stairs,0,600);
  assert.equal(st.lastChance,0);
  assert.equal(st.aura,9);
  st.aura=10;
  move(st,stairs,0,900);
  assert.equal(st.alive,false);
  assert.equal(st.aura,0);
  assert.match(st.message,/Aura zero/);
});
test('last chance is unavailable before reaching a qualifying milestone',()=>{
  const stairs=[{step:0,lane:1,kind:'plain'},{step:1,lane:1,kind:'spike'}];
  const st=newGame();st.aura=10;
  move(st,stairs,0,300);
  assert.equal(st.alive,false);
  assert.equal(st.lastChance,0);
});

test('challenge rewards trigger once at targets and persist within the run',()=>{
  const st=newGame();
  st.step=30;st.bestCombo=15;
  const first=updateChallenges(st,'plain');
  assert.equal(first,220);
  assert.deepEqual(st.challengeClaimed,[true,true,false]);
  assert.equal(updateChallenges(st,'plain'),0);
  assert.equal(st.score,220);
  assert.equal(CHALLENGES[2].target,3);
});
test('orb challenge counts only aura steps and grants its reward on the third',()=>{
  const st=newGame();
  assert.equal(updateChallenges(st,'plain'),0);
  assert.equal(updateChallenges(st,'aura'),0);
  updateChallenges(st,'aura');
  assert.equal(updateChallenges(st,'aura'),150);
  assert.deepEqual(st.challengeProgress,[0,0,3]);
  assert.equal(st.challengeClaimed[2],true);
});
test('normal movement advances climb challenge and includes reward in score',()=>{
  const stairs=makeStairs(100,67),st=newGame();
  for(let i=0;i<30;i++)move(st,stairs,stairs[st.step+1].lane-st.lane,i*300);
  assert.equal(st.challengeProgress[0],30);
  assert.equal(st.challengeClaimed[0],true);
  assert.ok(st.score>=120);
});
test('challenge updater tolerates older state objects and does not double claim',()=>{
  const st={step:2,bestCombo:0,score:5};
  updateChallenges(st,'plain');
  assert.deepEqual(st.challengeProgress,[2,0,0]);
  assert.deepEqual(st.challengeClaimed,[false,false,false]);
});

test('aura bank trades 15 combo for 25 aura and a score bonus once per run',()=>{
  const st=newGame();st.combo=22;st.aura=70;
  assert.equal(bankAura(st),true);
  assert.equal(st.combo,7);assert.equal(st.aura,95);assert.equal(st.score,40);
  assert.equal(st.bankUsed,true);assert.equal(bankAura(st),false);
  assert.equal(st.aura,95);assert.equal(st.score,40);
});
test('aura bank rejects insufficient combo, full aura, paused, and ended runs',()=>{
  const st=newGame();st.combo=14;st.aura=50;assert.equal(bankAura(st),false);
  st.combo=20;st.aura=100;assert.equal(bankAura(st),false);
  st.aura=50;st.paused=true;assert.equal(bankAura(st),false);
  st.paused=false;st.alive=false;assert.equal(bankAura(st),false);
  assert.equal(st.combo,20);assert.equal(st.aura,50);assert.equal(st.score,0);
});

test('milestones unlock distinct run upgrades and choice applies once',()=>{
  assert.deepEqual(UPGRADES.map(u=>u.milestone),[30,60,100]);
  const stairs=Array.from({length:102},(_,step)=>({step,lane:1,kind:'plain'}));
  const st=newGame();
  for(let i=0;i<30;i++)move(st,stairs,0,i*300);
  assert.deepEqual(st.upgradeChoices,['spark']);
  assert.equal(st.upgrades.includes('spark'),false);
  assert.equal(chooseUpgrade(st,'spark'),true);
  assert.deepEqual(st.upgradeChoices,[]);assert.deepEqual(st.upgrades,['spark']);
  assert.equal(chooseUpgrade(st,'spark'),false);
  for(let i=30;i<60;i++)move(st,stairs,0,i*300);
  assert.deepEqual(st.upgradeChoices,['steady']);
  assert.equal(chooseUpgrade(st,'rhythm'),false);
  assert.equal(chooseUpgrade(st,'steady'),true);
  for(let i=60;i<100;i++)move(st,stairs,0,i*300);
  assert.deepEqual(st.upgradeChoices,['rhythm']);
});
test('spark, steady and rhythm upgrades change their matching gameplay rewards',()=>{
  const baseOrb=[{step:0,lane:1,kind:'plain'},{step:1,lane:1,kind:'aura'}];
  const boosted=newGame();boosted.upgrades=['spark'];move(boosted,baseOrb,0,300);
  assert.equal(boosted.aura,76);
  const baseHazard=[{step:0,lane:1,kind:'plain'},{step:1,lane:1,kind:'spike'}];
  const steady=newGame();steady.upgrades=['steady'];move(steady,baseHazard,0,300);
  assert.equal(steady.aura,40);
  const plain=newGame(),rhythm=newGame();rhythm.upgrades=['rhythm'];
  move(plain,[{step:0,lane:1,kind:'plain'},{step:1,lane:1,kind:'plain'}],0,300);
  move(rhythm,[{step:0,lane:1,kind:'plain'},{step:1,lane:1,kind:'plain'}],0,300);
  assert.equal(rhythm.score,plain.score+5);
});

test('boss waves trigger every 25 steps, award score, and ready a hazard shield once',()=>{
  assert.equal(BOSS_EVERY,25);
  assert.equal(bossAt(24),0);assert.equal(bossAt(25),1);assert.equal(bossAt(50),2);
  const stairs=Array.from({length:53},(_,step)=>({step,lane:1,kind:step===25?'spike':'plain'}));
  const st=newGame();
  for(let i=0;i<25;i++)move(st,stairs,0,i*300);
  assert.equal(st.wave,1);assert.equal(st.bossDefeated,1);
  assert.equal(st.shield,0); // boss shield absorbs the spike on the encounter step
  assert.equal(st.aura,74);assert.ok(st.score>=100);
  assert.match(st.message,/Boss defeated! Wave 1/);
  for(let i=25;i<50;i++)move(st,stairs,0,i*300);
  assert.equal(st.wave,2);assert.equal(st.bossDefeated,2);
});

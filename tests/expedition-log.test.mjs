import test from 'node:test';
import assert from 'node:assert/strict';
import {addExpeditionEvent,clearExpeditionLog,serializeExpeditionLog,deserializeExpeditionLog,newGame,move} from '../logic.mjs';

test('log keeps the newest 12 events without changing the input',()=>{
  let log=[];
  for(let step=1;step<=15;step++){
    const previous=log;
    log=addExpeditionEvent(log,{step,type:'orb',text:`Kula ${step}`});
    assert.notEqual(log,previous);
  }
  assert.deepEqual(log.map(event=>event.step),[15,14,13,12,11,10,9,8,7,6,5,4]);
  assert.deepEqual(clearExpeditionLog(log),[]);
  assert.equal(log.length,12);
});

test('log survives serialization and rejects invalid saved data',()=>{
  const log=[{step:25,type:'boss',text:'Boss'},{step:10,type:'milestone',text:'Ranga'}];
  assert.deepEqual(deserializeExpeditionLog(serializeExpeditionLog(log)),log);
  assert.deepEqual(deserializeExpeditionLog('{'),[]);
  assert.deepEqual(deserializeExpeditionLog('null'),[]);
  assert.deepEqual(deserializeExpeditionLog(JSON.stringify([null,{step:-1,type:'orb',text:'x'},...log])),log);
  assert.equal(deserializeExpeditionLog(JSON.stringify(Array(20).fill(log[0]))).length,12);
});

test('moves record milestones, bosses, orbs, deaths and finishing in event order',()=>{
  const stairs=Array.from({length:27},(_,step)=>({step,lane:1,kind:step===25?'aura':'plain'}));
  const state=newGame();
  for(let i=0;i<25;i++)move(state,stairs,0,i*300);
  assert.deepEqual(state.expeditionLog.slice(0,3).map(({type,step})=>[type,step]),[['orb',25],['boss',25],['milestone',10]]);
  move(state,stairs,-1,8000);
  assert.deepEqual([state.expeditionLog[0].type,state.expeditionLog[0].step],['death',25]);
  const finish=newGame();
  move(finish,[{step:0,lane:1},{step:1,lane:1,kind:'plain'}],0,300);
  assert.equal(finish.expeditionLog[0].type,'finish');
  const depleted=newGame();depleted.aura=1;
  move(depleted,[{step:0,lane:1},{step:1,lane:1,kind:'spike'}],0,300);
  assert.deepEqual([depleted.expeditionLog[0].type,depleted.expeditionLog[0].step],['death',1]);
});

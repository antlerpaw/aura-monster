import test from 'node:test';
import assert from 'node:assert/strict';
import {finishRun, loadRecord, saveRecord} from '../logic.mjs';

test('finished run compares against previous records before updating them',()=>{
  const previous={bestStep:30,bestScore:700,bestCombo:15,runs:4};
  const state={step:60,score:700,bestCombo:20};
  const result=finishRun(state,previous);
  assert.deepEqual(result.summary,{step:60,score:700,bestCombo:20,rank:'Aura Farmer',newBestStep:true,newBestScore:false,newBestCombo:true});
  assert.deepEqual(result.record,{bestStep:60,bestScore:700,bestCombo:20,runs:5,rank:'Aura Farmer'});
  assert.equal(previous.runs,4);
  const values=new Map();
  const storage={setItem:(key,value)=>values.set(key,value),getItem:key=>values.get(key)};
  assert.equal(saveRecord(storage,result.record),true);
  assert.deepEqual(loadRecord(storage),result.record);
  assert.equal(result.summary.newBestStep,true);
});

test('a run without records preserves earlier bests and counts the run',()=>{
  const result=finishRun({step:4,score:40,bestCombo:3},{bestStep:10,bestScore:200,bestCombo:8,runs:2});
  assert.deepEqual([result.summary.newBestStep,result.summary.newBestScore,result.summary.newBestCombo],[false,false,false]);
  assert.deepEqual(result.record,{bestStep:10,bestScore:200,bestCombo:8,runs:3,rank:'Warm Aura'});
});

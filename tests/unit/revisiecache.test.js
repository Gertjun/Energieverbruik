import test from 'node:test';
import assert from 'node:assert/strict';
import {initialData, upsert, dagId, afgeleidVoorRevisie, wisAfgeleid, totaal} from '../../js/energie/model.js';

test('WP5.17: revisiecache voorkomt defensieve kopieën en herberekening, zonder stale gegevens',()=>{
  try {
    let reads=0;
    const d=initialData(),datum='2026-01-01';
    upsert(d.dagen,dagId(datum),{datum,afname:4,terug:0});
    const read=()=>{reads++;return structuredClone(d)};
    const first=afgeleidVoorRevisie(10,read);
    for(let i=0;i<20;i++)assert.equal(afgeleidVoorRevisie(10,read),first);
    assert.equal(reads,1);
    assert.equal(totaal(first,datum,datum).afname,4);
    upsert(d.dagen,dagId(datum),{afname:9});
    const next=afgeleidVoorRevisie(11,read);
    assert.notEqual(next,first);
    assert.equal(reads,2);
    assert.equal(totaal(next,datum,datum).afname,9);
    assert.equal(totaal(first,datum,datum).afname,4);
    wisAfgeleid();
    assert.notEqual(afgeleidVoorRevisie(11,read),next);
    assert.equal(reads,3);
  }finally{wisAfgeleid()}
});

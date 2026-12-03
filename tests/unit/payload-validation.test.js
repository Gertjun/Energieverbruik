import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePayload } from '../../js/energie/payload-validation.js';
import { initialData, migrate, merge, upsert, dagId, afgeleid, totaal } from '../../js/energie/model.js';
import { createVault, PayloadValidationError } from '../../js/core/vault-factory.js';
import { createSync } from '../../js/core/sync-factory.js';
import { encryptJSON } from '../../js/core/crypto.js';
import { addDays } from '../../js/energie/tijd.js';

const pw='synthetic energy password';
function memory(){
  const m=new Map();
  return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,
    setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),snapshot:()=>JSON.stringify([...m])};
}
const make=(storage,prefix,validator)=>createVault({storagePrefix:prefix,kdfIterations:100000,storage,validatePayload:validator});
const legacy=()=>({schema:1,dagen:[{id:dagId('2024-01-01'),datum:'2024-01-01',createdAt:1,updatedAt:2,afname:4,terug:0}],weer:[],maanden:[],contracten:[],instellingen:{plaats:'Test',lat:52,lon:5,updatedAt:0}});
const bad=()=>({schema:5,items:[{id:'foreign',title:'synthetic'}]});

test('WP5.2 EA06: schema 1–5, minimale tombstones, ontbrekende optionele velden en verdachte waarden blijven leesbaar',()=>{
  for(let schema=1;schema<=5;schema++){
    const d={...legacy(),schema};d.dagen.push({id:'d:2024-01-02',deleted:true,updatedAt:3});
    d.dagen[0].afname=-1;d.dagen[0].uurAfname=Array(24).fill(0);
    const before=structuredClone(d);
    assert.equal(validatePayload(d),true);assert.deepEqual(d,before);
    assert.equal(validatePayload(migrate(structuredClone(d))),true);
  }
  assert.equal(validatePayload(initialData()),true);
});
test('WP5.2 EA06: vreemde kluis, dubbele IDs, structurele datum- en uurfouten afgewezen',()=>{
  for(const d of [null,[],{},bad(),{...legacy(),schema:'1'},{...legacy(),weer:{}},
    {...legacy(),dagen:[...legacy().dagen,...legacy().dagen]},
    {...legacy(),dagen:[{...legacy().dagen[0],datum:'2026-02-29'}]},
    {...legacy(),dagen:[{...legacy().dagen[0],uurAfname:[1]}]},
    {...legacy(),dagen:[{...legacy().dagen[0],afname:'4'}]},
    {...legacy(),dagen:[{id:'bad',deleted:true,updatedAt:-1}]}]){
    assert.equal(validatePayload(d),false);
  }
});
test('WP5.2 EA06: bestaande versleutelde schema1-kluis opent en migreert zonder verlies; foutieve schrijf/restore wijzigt niets',async()=>{
  const storage=memory(),old=make(storage,'energy-legacy');
  const data=legacy();
  await old.create(pw,data);await old.flush();const original=storage.getItem(old.KEYS.vault);
  await old.dispose();
  const v=make(storage,'energy-legacy',validatePayload);
  const wrong=make(memory(),'energy-wrong');
  try{
    await assert.rejects(v.unlockWithPassword('wrong password'));
    assert.equal(storage.getItem(v.KEYS.vault),original);
    await v.unlockWithPassword(pw);
    assert.deepEqual(v.getData(),data);
    const upgraded=migrate(v.getData());
    await v.setData(upgraded);await v.flush();
    assert.equal(v.getData().schema,5);
    assert.equal(totaal(afgeleid(v.getData()),'2024-01-01','2024-01-01').afname,4);
    const before=storage.snapshot(),rev=v.getRevision();
    await assert.rejects(v.setData(bad()),PayloadValidationError);
    await wrong.create(pw,bad());await wrong.flush();
    await assert.rejects(v.restoreBackup(wrong.getEnvelope(),pw),PayloadValidationError);
    assert.equal(storage.snapshot(),before);assert.equal(v.getRevision(),rev);
    v.lock();await v.unlockWithPassword(pw);assert.equal(v.getData().dagen[0].afname,4);
  }finally{await wrong.dispose();await v.dispose()}
});
test('WP5.2 EA06: vreemde bestaande kluis blijft vergrendeld, alleen versleutelde herstelkopie na geldig wachtwoord',async()=>{
  const storage=memory(),old=make(storage,'energy-recovery');
  await old.create(pw,bad());await old.flush();const envelope=old.getEnvelope();await old.dispose();
  const v=make(storage,'energy-recovery',validatePayload);
  try{
    const before=storage.snapshot(),rev=v.getRevision();
    await assert.rejects(v.unlockWithPassword(pw),PayloadValidationError);
    assert.equal(v.isUnlocked(),false);
    await assert.rejects(v.exportInvalidLocalEnvelope('wrong'));
    assert.deepEqual(await v.exportInvalidLocalEnvelope(pw),envelope);
    assert.equal(storage.snapshot(),before);assert.equal(v.getRevision(),rev);
    assert.equal(v.isUnlocked(),false);
  }finally{await v.dispose()}
});
test('WP5.2 EA06: gemockte remote vreemde payload weigert vóór PUT; geldig herstel van verbinding convergeert',async()=>{
  const storage=memory(),v=make(storage,'energy-sync',validatePayload),originalFetch=globalThis.fetch;
  try{
    const d=migrate(legacy());await v.create(pw,d);await v.flush();
    const env=v.getEnvelope();let remote={...env,payload:await encryptJSON(bad(),v.getDataKey())};
    let puts=0;let offline=true;
    globalThis.fetch=async (_url,opts)=>{
      if(offline)throw new TypeError('synthetic offline');
      if(opts.method==='PUT'){puts++;return Response.json({content:{sha:'new-sha'}})}
      return Response.json({sha:'remote-sha',encoding:'base64',content:Buffer.from(JSON.stringify(remote)).toString('base64')});
    };
    const sync=createSync({vault:v,appName:'Synthetic energy'});
    const opts={settings:{owner:'fixture',repo:'fixture',branch:'main',path:'energy.json',token:'synthetic'},merge,migrate,schemaVersion:5};
    const before=storage.snapshot(),rev=v.getRevision();
    await assert.rejects(sync.syncNow(opts),/Geen verbinding/);
    offline=false;await assert.rejects(sync.syncNow(opts),PayloadValidationError);
    assert.equal(puts,0);assert.equal(storage.snapshot(),before);assert.equal(v.getRevision(),rev);
    remote=env;assert.equal(await sync.syncNow(opts),'merged');assert.equal(puts,1);
    assert.equal(v.getData().dagen[0].afname,4);assert.equal(validatePayload(v.getData()),true);
  }finally{globalThis.fetch=originalFetch;await v.dispose()}
});


test('WP5.17: snelle kalendercontrole behoudt exact de oude UTC-roundtrip',()=>{
  const data=legacy(), record=data.dagen[0];
  const reference=value=>{
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    try{return addDays(value,0)===value}catch{return false}
  };
  // Eén volledige gregoriaanse 400-jaarscyclus plus de eerdere UTC-jaargrens.
  for(const y of [...Array.from({length:400},(_,i)=>2000+i),0,1,99,100,1900,9999])
    for(let m=0;m<=13;m++)for(let d=0;d<=32;d++){
      const value=String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0');
      record.datum=value; assert.equal(validatePayload(data),reference(value),value);
    }
  for(const value of [null,{},'2026-01-01\n','2026-01-01\r','2026-01-01\r\n','2026-01-01x','2026-1-01','２０２６-01-01']){
    record.datum=value;assert.equal(validatePayload(data),reference(value),String(value));
  }
  record.datum='2024-02-29';record.uurAfname=Array(24).fill(1);
  assert.equal(validatePayload(data),true);
  record.uurAfname[2]=Infinity;assert.equal(validatePayload(data),false);
});

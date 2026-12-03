import test from 'node:test';
import assert from 'node:assert/strict';
import { getMutationTimestamp } from '../../js/energie/model.js';
test('WP5.2: uitsluitend bekende mutaties in alle energiecollecties en instellingen',()=>{
  const keys=['dagen','weer','maanden','contracten','importen','analyses','uitgesloten','zon'];
  for(const key of keys){
    assert.equal(getMutationTimestamp({[key]:[{id:'test',updatedAt:123}]}),123);
    assert.equal(getMutationTimestamp({[key]:[{id:'test',deleted:true,updatedAt:456}]}),456);
  }
  assert.equal(getMutationTimestamp({dagen:[{updatedAt:123}],instellingen:{updatedAt:456},__pwaSync:{updatedAt:999}}),456);
});
test('WP5.2: ontbrekende of ongeldige tijdstippen blijven onbekend',()=>{
  assert.equal(getMutationTimestamp({dagen:[{createdAt:987},{updatedAt:'123'},{updatedAt:-1},{updatedAt:NaN}],instellingen:{updatedAt:0},__pwaSync:{updatedAt:999}}),null);
  assert.equal(getMutationTimestamp({}),null);
});

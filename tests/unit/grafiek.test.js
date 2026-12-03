import test from 'node:test';
import assert from 'node:assert/strict';
import { grafiekStap } from '../../js/energie/grafiek.js';

test('grafiekstap respecteert grenzen en Home/End', () => {
  assert.equal(grafiekStap(0, 'ArrowLeft', 3), 0);
  assert.equal(grafiekStap(2, 'ArrowRight', 3), 2);
  assert.equal(grafiekStap(1, 'Home', 3), 0);
  assert.equal(grafiekStap(1, 'End', 3), 2);
});
test('heatmap navigeert per uur en rij', () => {
  assert.equal(grafiekStap(5, 'ArrowDown', 72, 24), 29);
  assert.equal(grafiekStap(29, 'ArrowUp', 72, 24), 5);
  assert.equal(grafiekStap(29, 'ArrowRight', 72, 24), 30);
  assert.equal(grafiekStap(71, 'ArrowDown', 72, 24), 71);
  assert.equal(grafiekStap(53, 'ArrowDown', 72, 24), 53);
  assert.equal(grafiekStap(5, 'ArrowUp', 72, 24), 5);
});
test('Tab, onbekende toets en lege grafiek worden niet onderschept', () => {
  assert.equal(grafiekStap(1, 'Tab', 3), null);
  assert.equal(grafiekStap(1, 'Escape', 3), null);
  assert.equal(grafiekStap(0, 'End', 0), null);
});

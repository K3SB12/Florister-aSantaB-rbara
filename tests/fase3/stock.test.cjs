const test=require('node:test');const assert=require('node:assert/strict');const l=require('../../js/logica.js');
test('limita cantidades al stock disponible',()=>{assert.equal(l.limitarCantidadSolicitada(5,3),3);assert.equal(l.limitarCantidadSolicitada(2,3),2);assert.equal(l.limitarCantidadSolicitada(1,0),0);});
test('no permite cantidades ni stock negativos',()=>{assert.equal(l.limitarCantidadSolicitada(-2,4),0);assert.equal(l.limitarCantidadSolicitada(2,-4),0);});

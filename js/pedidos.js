(function(global){
  'use strict';
  function existeId(pedidos=[],id=''){return pedidos.some(p=>String(p.id)===String(id));}
  function ordenarPorEntrega(pedidos=[]){return [...pedidos].sort((a,b)=>String(a.fechaEntrega||'9999').localeCompare(String(b.fechaEntrega||'9999')));}
  function buscar(pedidos=[],texto=''){const q=String(texto).trim().toLowerCase();return !q?[...pedidos]:pedidos.filter(p=>[p.id,p.cliente,p.telefonoCliente,p.receptor].some(v=>String(v||'').toLowerCase().includes(q)));}
  global.SBPedidos=Object.freeze({existeId,ordenarPorEntrega,buscar});
  if(typeof module!=='undefined'&&module.exports)module.exports={existeId,ordenarPorEntrega,buscar};
})(typeof window!=='undefined'?window:globalThis);

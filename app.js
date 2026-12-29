const api = location.hostname === '127.0.0.1' ? location.origin : 'https://cgl-atlas-search.public-edition.workers.dev';
const $ = id => document.getElementById(id);
const el = (tag,text) => Object.assign(document.createElement(tag),{textContent:text});
function button(label,action,disabled=false){
  return Object.assign(el('button',label),{type:'button',onclick:action,disabled});
}
let version=0;
const number = n => n==null ? '—' : Number(n.toPrecision(6));
async function show(kind,params,page=0){
  const current=++version;
  const box=$(['cellRows','geneRows','compareRows'][kind]);
  if(kind<2)$('comparison').hidden=true;
  if(kind===0)$('candidate').hidden=true;
  box.replaceChildren(el('p','Loading…'));
  try{
    const url=api+['/cells','/genes','/compare'][kind]+'?'+new URLSearchParams({...params,page});
    const response=await fetch(url);
    if(!response.ok)throw Error();
    const data=await response.json();
    if(version!==current)return;
    if(!kind && $('tissue').options.length===1)
      for(const t of data.tissues)$('tissue').add(new Option(t,t));
    box.replaceChildren();
    if(!data.total){box.append(el('p','No matching results.'));return;}
    const table=document.createElement('table');
    const head=table.createTHead().insertRow();
    const columns=[['Cluster','Tissue','Cell type','Detail','Cells'],['Gene','Ensembl ID','Target nCPM','Off-target median','Δ','Membrane evidence'],['Cluster','Tissue','Cell type','Detail','nCPM','Comparison']][kind];
    columns.forEach(x=>head.append(el('th',x)));
    const body=table.createTBody();
    for(const r of data.rows){
      const row=body.insertRow();
      const add=x=>row.insertCell().textContent=x;
      if(kind===0){
        row.insertCell().append(button(r.cluster,()=>{
          $('target').textContent=[r.tissue,r.cluster,r.detail].join(' / ');
          $('candidate').hidden=false;
          $('genes').reset();
          $('genes').onsubmit=e=>{e.preventDefault();show(1,{target:r.i,...Object.fromEntries(new FormData(e.target))});};
          show(1,{target:r.i});
        }));
        [r.tissue,r.label,r.detail,r.count].forEach(add);
      }else if(kind===1){
        row.insertCell().append(button(r.symbol||r.id,()=>{
          $('selected').textContent=r.symbol+' · '+$('target').textContent;
          $('comparison').hidden=false;
          show(2,{target:params.target,gene:r.id});
        }));
        [r.id,r.value,number(r.median),number(r.delta),r.evidence.join(', ')||'No annotation'].forEach(add);
      }else [r.cluster,r.tissue,r.label,r.detail,r.value??'Missing',r.relation].forEach(add);
    }
    const nav=document.createElement('nav');
    nav.append(button('Previous',()=>show(kind,params,page-1),!page),
      el('span',data.total+' results · Page '+(page+1)+' of '+Math.ceil(data.total/25)),
      button('Next',()=>show(kind,params,page+1),(page+1)*25>=data.total));
    box.append(nav,table);
    if(kind||page)box.parentElement.scrollIntoView();
  }catch{
    if(version===current)box.replaceChildren(el('p','Data not loaded. Check your connection.'),button('Retry',()=>show(kind,params,page)));
  }
}
$('cells').onsubmit=e=>{e.preventDefault();show(0,Object.fromEntries(new FormData(e.target)));};
show(0,{});

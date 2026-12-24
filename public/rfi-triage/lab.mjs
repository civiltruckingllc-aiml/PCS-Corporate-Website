import {triage} from './triage.mjs';
const element = id => document.getElementById(id);
const read = async file => {const r=await fetch(new URL(file,import.meta.url));if(!r.ok)throw Error();return r.json();};
const form=element('intake');
form.addEventListener('submit', event => event.preventDefault());
try{
 const [catalog,fixtures]=await Promise.all([read('catalog.json'),read('fixtures.json')]);
 const select=element('sample');
 fixtures.forEach(([title],i)=>select.add(new Option(title,String(i))));
 const custom=new Option('Custom request','custom');select.add(custom);
 const fields=[element('rid'),element('location'),element('question')];
 function reset(){element('outcome').textContent='Ready to evaluate';element('reason').textContent='Run the request to see the suggested next step.';element('discipline').textContent='Pending';element('evidence').textContent='Pending';}
 function populate(){const row=fixtures[Number(select.value)];fields.forEach((field,i)=>field.value=row?row[i+1]:'');reset();}
 select.addEventListener('change',populate);
 fields.forEach(field=>field.addEventListener('input',()=>{select.value='custom';reset();}));
 select.value='2';populate();element('run').disabled=false;
 form.addEventListener('submit',()=>{
 const result=triage({id:fields[0].value,location:fields[1].value,question:fields[2].value},catalog);
 element('outcome').textContent=result.status;element('reason').textContent=result.reason;
 element('discipline').textContent=result.discipline||'Coordinator review';if(result.status==='Request details')element('discipline').textContent='Pending details';
 element('evidence').textContent=result.evidence.join(', ')||'None';
 });
}catch{element('outcome').textContent='Examples unavailable';element('reason').textContent='Reload the page to load the sample catalog.';}

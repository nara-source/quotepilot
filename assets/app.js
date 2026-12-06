"use strict";
const SERVICES={painting:{label:"Painting",rate:2.15,material:.44,hours:.033},cleaning:{label:"Cleaning",rate:.32,material:.05,hours:.006},plumbing:{label:"Plumbing",rate:145,material:62,hours:1.6},handyman:{label:"Handyman",rate:58,material:24,hours:1.1}};
const PACKAGES=[{id:"good",name:"Good",mult:.86,text:"Essential scope, standard finish."},{id:"better",name:"Better",mult:1,text:"Recommended scope and finish."},{id:"best",name:"Best",mult:1.24,text:"Premium materials and priority scheduling."}];
let state=JSON.parse(localStorage.getItem("quotepilot-v2")||"null")||{service:"painting",pack:"better",quotes:[
{id:1,customer:"Sarah Mitchell",title:"Kitchen repaint",service:"Painting",total:1030,status:"draft"},
{id:2,customer:"James Carter",title:"Deep clean — 3 bed home",service:"Cleaning",total:286,status:"sent"},
{id:3,customer:"Priya Shah",title:"Bathroom leak repair",service:"Plumbing",total:412,status:"accepted"},
{id:4,customer:"Daniel Brooks",title:"Deck repair and staining",service:"Handyman",total:764,status:"sent"}]};
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:($("currency")?.value||"USD"),maximumFractionDigits:0}).format(n);
function save(){localStorage.setItem("quotepilot-v2",JSON.stringify(state))}
function toast(m){const t=$("toast");if(!t)return;t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function calculate(){
 const s=SERVICES[state.service],size=Math.max(1,+$("size").value||1),rooms=Math.max(1,+$("rooms").value||1),condition=+$("condition").value,travel=Math.max(0,+$("travel").value||0),discount=Math.min(50,Math.max(0,+$("discount").value||0));
 const cm=[.88,.94,1,1.14,1.32][condition-1],units=(state.service==="painting"||state.service==="cleaning")?size:rooms;
 const labor=units*s.rate*cm,materials=units*s.material*(state.service==="painting"?cm:1),travelCost=25+travel*1.65;
 const subtotal=labor+materials+travelCost,margin=subtotal*.18,tax=(subtotal+margin)*.07,gross=subtotal+margin+tax,discountValue=gross*discount/100;
 return{labor,materials,travelCost,margin,tax,discountValue,total:gross-discountValue,hours:units*s.hours*cm};
}
function initBuilder(){
 if(!$("services"))return;
 const render=()=>{
  $("services").innerHTML=Object.entries(SERVICES).map(([id,s])=>`<button type="button" class="service ${state.service===id?"active":""}" data-service="${id}">${s.label}</button>`).join("");
  document.querySelectorAll("[data-service]").forEach(b=>b.onclick=()=>{state.service=b.dataset.service;save();render()});
  $("conditionOut").textContent=["Light","Easy","Standard","Heavy","Difficult"][+$("condition").value-1];
  $("resultTitle").textContent=$("jobTitle").value||"Untitled job";
  $("resultCustomer").textContent="Prepared for "+($("customer").value||"Customer");
  const c=calculate(),selected=PACKAGES.find(p=>p.id===state.pack);
  $("packages").innerHTML=PACKAGES.map(p=>`<div class="pack ${state.pack===p.id?"active":""}" data-pack="${p.id}"><small>${p.name}</small><strong>${money(c.total*p.mult)}</strong><p>${p.text}</p></div>`).join("");
  document.querySelectorAll("[data-pack]").forEach(el=>el.onclick=()=>{state.pack=el.dataset.pack;save();render()});
  const m=selected.mult;
  $("breakdown").innerHTML=[["Labor · "+c.hours.toFixed(1)+" hours",c.labor*m],["Materials",c.materials*m],["Travel & setup",c.travelCost],["Margin",c.margin*m],["Tax",c.tax*m],["Discount",-c.discountValue*m]]
   .map(([k,v])=>`<div class="line"><span>${k}</span><b>${v<0?"−":""}${money(Math.abs(v))}</b></div>`).join("")+
   `<div class="total"><span>${selected.name} total</span><strong>${money(c.total*m)}</strong></div>`;
 };
 ["customer","jobTitle","size","rooms","condition","travel","discount","currency"].forEach(id=>$(id).addEventListener("input",render));
 $("saveBtn").onclick=()=>{const c=calculate(),p=PACKAGES.find(x=>x.id===state.pack);state.quotes.unshift({id:Date.now(),customer:$("customer").value,title:$("jobTitle").value,service:SERVICES[state.service].label,total:Math.round(c.total*p.mult),status:"draft"});save();toast("Quote saved to pipeline")};
 $("printBtn").onclick=()=>window.print();
 render();
}
function initDashboard(){
 if(!$("quoteTable"))return;
 const accepted=state.quotes.filter(q=>q.status==="accepted"),sent=state.quotes.filter(q=>q.status==="sent");
 $("kpiQuotes").textContent=state.quotes.length;$("kpiAccepted").textContent=money(accepted.reduce((a,q)=>a+q.total,0));
 $("kpiPipeline").textContent=money(sent.reduce((a,q)=>a+q.total,0));$("kpiWin").textContent=state.quotes.length?Math.round(accepted.length/state.quotes.length*100)+"%":"0%";
 $("quoteTable").innerHTML=state.quotes.map(q=>`<tr><td><strong>${q.title}</strong></td><td>${q.customer}</td><td>${q.service}</td><td><strong>${money(q.total)}</strong></td><td><span class="status ${q.status}">${q.status}</span></td></tr>`).join("");
}
function initPipeline(){
 if(!$("kanban"))return;
 $("kanban").innerHTML=["draft","sent","accepted"].map(status=>`<div class="col"><strong style="text-transform:capitalize">${status}</strong>${state.quotes.filter(q=>q.status===status).map(q=>`<div class="quoteCard"><strong>${q.title}</strong><div style="color:var(--muted);margin:6px 0">${q.customer} · ${q.service}</div><strong>${money(q.total)}</strong><div style="margin-top:12px"><button class="btn secondary" data-next="${q.id}">${status==="accepted"?"Accepted":"Move next"}</button></div></div>`).join("")||'<p style="color:var(--muted)">No quotes here.</p>'}</div>`).join("");
 document.querySelectorAll("[data-next]").forEach(b=>b.onclick=()=>{const q=state.quotes.find(x=>x.id==b.dataset.next);if(q.status==="draft")q.status="sent";else if(q.status==="sent")q.status="accepted";save();initPipeline()});
}
function initClients(){
 if(!$("clientTable"))return;
 const map={};state.quotes.forEach(q=>{map[q.customer]=map[q.customer]||{quotes:0,value:0,last:q.title};map[q.customer].quotes++;map[q.customer].value+=q.total});
 $("clientTable").innerHTML=Object.entries(map).map(([name,c])=>`<tr><td><strong>${name}</strong></td><td>${c.quotes}</td><td>${money(c.value)}</td><td>${c.last}</td></tr>`).join("");
}
initBuilder();initDashboard();initPipeline();initClients();

function initReports(){
 const chart=$("chart");if(!chart)return;
 const totals=["draft","sent","accepted"].map(status=>({status,value:state.quotes.filter(q=>q.status===status).reduce((a,q)=>a+q.total,0)}));
 const max=Math.max(1,...totals.map(x=>x.value));
 chart.innerHTML=totals.map(x=>`<div class="barWrap"><strong>${money(x.value)}</strong><div class="bar" style="height:${Math.max(18,x.value/max*150)}px"></div><div style="text-transform:capitalize">${x.status}</div></div>`).join("");
}
function initSettings(){
 const btn=$("saveSettings");if(!btn)return;
 const saved=JSON.parse(localStorage.getItem("quotepilot-settings")||"null");
 if(saved){$("setBusiness").value=saved.business;$("setEmail").value=saved.email;$("setCurrency").value=saved.currency;$("setMargin").value=saved.margin;$("setTax").value=saved.tax}
 btn.onclick=()=>{localStorage.setItem("quotepilot-settings",JSON.stringify({business:$("setBusiness").value,email:$("setEmail").value,currency:$("setCurrency").value,margin:$("setMargin").value,tax:$("setTax").value}));toast("Settings saved")};
}
initReports();initSettings();

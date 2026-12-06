(() => {
const DB='fintrix_trade_finance_v3';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const read=()=>{try{return JSON.parse(localStorage.getItem(DB))||null}catch{return null}};
const save=db=>{try{localStorage.setItem(DB,JSON.stringify(db));return true}catch(err){console.error('FinTrix storage error:',err);toast('Browser storage is full. Download a backup and remove large files.');return false}};
const uid=prefix=>prefix+'-'+Math.random().toString(36).slice(2,8).toUpperCase();
const now=()=>new Date().toLocaleString();
const seed=()=>({users:[{id:'U-ADMIN',name:'System Administrator',email:'admin@trade.com',password:'Admin@123',role:'Admin',status:'Approved',created:now()}],trades:[],documents:[],payments:[],instruments:[],claims:[],notifications:[],audit:[],shipments:[],workflow:[],conversations:[]});
let db=read()||seed();
const collections=['users','trades','documents','payments','instruments','claims','notifications','audit','shipments','workflow','conversations'];
collections.forEach(key=>{if(!Array.isArray(db[key]))db[key]=[];});
if(!db.users.some(u=>u.role==='Admin'))db.users.unshift({id:'U-ADMIN',name:'System Administrator',email:'admin@trade.com',password:'Admin@123',role:'Admin',status:'Approved',created:now()});
save(db);
let current=JSON.parse(sessionStorage.getItem('fintrix_session')||'null');
if(current){current=db.users.find(u=>u.id===current.id)||null;if(current)sessionStorage.setItem('fintrix_session',JSON.stringify(current));else sessionStorage.removeItem('fintrix_session');}
const path=location.pathname.split('/').pop()||'index.html';
ensureTradeAssignments();
let reopenedLegacyApprovals=false;
db.trades.forEach(t=>{
 if(t.status==='Approved'&&!tradeDocumentReview(t.id).allVerified){
  t.previousBankDecision={status:'Approved',by:t.reviewedBy||'Unknown',at:t.reviewedAt||null};
  t.status='Pending';t.updated=now();t.approvalReopenedReason='Document verification is now mandatory before approval.';
  db.workflow.unshift({id:uid('EVT'),tradeId:t.id,stage:'Approval reopened',detail:'Reopened because active supporting documents are not all verified.',time:now(),timestamp:Date.now(),by:'System'});
  notify(t.importerId,'Trade '+t.id+' has returned to Pending because supporting documents must be verified before bank approval.');
  reopenedLegacyApprovals=true;
 }
});
if(reopenedLegacyApprovals)save(db);
if(reopenedLegacyApprovals)ensureTradeAssignments();
const rolePages={
Admin:[['overview.html','◈','Overview'],['approvals.html','✓','User Approvals'],['users.html','♙','User Management'],['applications.html','▤','Trade Applications'],['instruments.html','◇','LC / BG Instruments'],['payments.html','＄','Payments'],['claims.html','⚑','BG Claims'],['reports.html','▥','Reports'],['audit.html','⌁','Audit Log'],['notifications.html','♢','Notifications'],['documents.html','▧','Documents'],['document-review.html','✓','Review Submissions'],['shipments.html','⇢','Shipments'],['transaction-history.html','▤','Transaction History'],['workflow.html','⌁','Workflow'],['communications.html','✉','Messages'],['profile.html','⚙','My Profile']],
Importer:[['overview.html','◈','Dashboard'],['new-trade.html','＋','Create Trade'],['applications.html','▤','My Applications'],['documents.html','▧','Documents'],['instruments.html','◇','LC / BG'],['payments.html','＄','Payments'],['shipments.html','⇢','Shipments'],['notifications.html','♢','Notifications'],['profile.html','⚙','My Profile'],['transaction-history.html','▤','Transaction History'],['workflow.html','⌁','Workflow'],['communications.html','✉','Messages']],
Exporter:[['overview.html','◈','Dashboard'],['applications.html','▤','Trade Requests'],['documents.html','▧','Documents'],['instruments.html','◇','LC / BG'],['shipments.html','⇢','Shipment Updates'],['payments.html','＄','Payment Status'],['notifications.html','♢','Notifications'],['profile.html','⚙','My Profile'],['transaction-history.html','▤','Transaction History'],['workflow.html','⌁','Workflow'],['communications.html','✉','Messages']],
Banker:[['overview.html','◈','Dashboard'],['applications.html','▤','Application Queue'],['documents.html','▧','Bank Documents'],['instruments.html','◇','Issue LC / BG'],['payments.html','＄','Manage Payments'],['claims.html','⚑','BG Claims'],['document-review.html','✓','Review Submissions'],['shipments.html','⇢','Shipments'],['notifications.html','♢','Notifications'],['profile.html','⚙','My Profile'],['transaction-history.html','▤','Transaction History'],['workflow.html','⌁','Workflow'],['communications.html','✉','Messages'],['document-review.html','✓','Document Review']]
};
function log(action,detail=''){db.audit.unshift({id:uid('LOG'),user:current?.email||'Guest',action,detail,time:now()});save(db)}
function notify(userId,message){db.notifications.unshift({id:uid('NTF'),userId,message,time:now(),read:false});}
function toast(msg){let t=$('#toast');if(!t)return;t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function statusBadge(s){return `<span class="badge ${safe(String(s||'').toLowerCase().replace(/[^a-z0-9-]/g,''))}">${safe(s||'—')}</span>`}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function requireLogin(){if(!current){location.href='index.html';return false}current=db.users.find(u=>u.id===current.id)||null;if(!current||current.status!=='Approved'){sessionStorage.removeItem('fintrix_session');location.href='index.html';return false}return true}
function requireRole(){if(!requireLogin())return false;let allowed=(document.body.dataset.roles||'').split(',').filter(Boolean);if(allowed.length&&!allowed.includes(current.role)){location.href='overview.html';return false}return true}
function layout(){if(!current)return;let role=current.role,nav=rolePages[role]||[];let active=path;
let navHtml=nav.map(([href,ic,label])=>`<a href="${href}" class="${active===href?'active':''}"><span>${ic}</span>${label}</a>`).join('');
let shell=$('#app-shell');if(!shell)return;
shell.innerHTML=`<div class="shell"><aside class="sidebar"><div class="side-brand"><div class="brand"><img class="brand-logo brand-logo-full" src="assets/img/fyntrix-logo.webp" alt="FynTrix Trade Finance Automation"></div><div class="muted" style="font-size:10px;margin:8px 0 0 45px">TRADE FINANCE SUITE</div></div><div><div class="nav-label">${role} workspace</div><nav class="nav-list">${navHtml}</nav></div><div class="side-bottom"><div style="display:flex;align-items:center;gap:10px"><div class="avatar">${safe((current.name||'U')[0].toUpperCase())}</div><div><b>${safe(current.name)}</b><div class="muted" style="font-size:11px">${role}</div></div></div><button class="secondary" style="width:100%;margin-top:14px" id="logoutBtn">↗ Sign out</button></div></aside><main class="main"><header class="topbar"><div class="brand"><img class="brand-logo brand-logo-full" src="assets/img/fyntrix-logo.webp" alt="FynTrix Trade Finance Automation"></div><div class="top-actions"><span class="muted user-label">${role} workspace</span><button class="theme-toggle" id="themeToggle" type="button" aria-label="Toggle colour theme">☾ <span>Dark mode</span></button><a class="avatar" href="notifications.html" title="Notifications">♢</a><a class="avatar" href="profile.html">${safe((current.name||'U')[0].toUpperCase())}</a></div></header><section class="content" id="page-content"></section></main></div>`;
$('#logoutBtn').onclick=()=>{log('Logout');sessionStorage.removeItem('fintrix_session');location.href='index.html'};wireThemeToggle();
}
function pageHead(title,desc,action=''){return `<div class="page-head"><div><div class="eyebrow">${safe(current?.role||'Workspace')} / FynTrix workspace</div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`}
function metric(label,value,foot='Live workspace data'){return `<div class="card metric"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-foot">${foot}</div></div>`}
function table(headers,rows){return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="empty">No records found yet.</td></tr>`}</tbody></table></div>`}
function notifyTradeParties(trade,message){
 if(trade?.importerId)notify(trade.importerId,message);
 const exporter=db.users.find(u=>u.role==='Exporter'&&u.email.toLowerCase()===String(trade?.exporterEmail||'').toLowerCase());
 if(exporter)notify(exporter.id,message);
 else if(trade?.exporterEmail)db.notifications.unshift({id:uid('NTF'),userId:null,recipientEmail:String(trade.exporterEmail).toLowerCase(),message,time:now(),read:false,pendingRegistration:true});
}
function textDataUrl(text,mime='text/html'){
 const bytes=new TextEncoder().encode(text);
 let binary='';bytes.forEach(b=>binary+=String.fromCharCode(b));
 return `data:${mime};base64,${btoa(binary)}`;
}
function makeBankDocumentHtml({title,trade,instrument,issuedBy,extra=''}){
 const esc=safe;
 const date=now();
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} - ${esc(instrument.id)}</title><style>
 body{font:14px/1.6 Arial,sans-serif;color:#172b46;margin:0;background:#eef3f8}.sheet{max-width:850px;margin:28px auto;background:#fff;padding:42px 52px;box-shadow:0 8px 35px #0d28441c;position:relative}.watermark{position:absolute;right:34px;top:28px;color:#b3261e;border:2px solid #b3261e;padding:5px 10px;font-weight:bold;transform:rotate(5deg);font-size:12px}.brand{font-size:25px;font-weight:800;color:#075e9f;letter-spacing:.5px}.sub{color:#61758a;font-size:11px;letter-spacing:2px}.rule{height:3px;background:linear-gradient(90deg,#0878c9,#22b8c4);margin:20px 0 28px}.heading{text-align:center;margin:24px 0}.heading h1{font-size:24px;margin:0}.heading p{color:#60758b}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.field{padding:12px;background:#f4f7fa;border:1px solid #e0e8f0;border-radius:6px}.field small{display:block;color:#718399;text-transform:uppercase;font-size:10px;letter-spacing:1px}.field b{display:block;margin-top:4px;overflow-wrap:anywhere}.section{margin-top:24px}.section h3{border-bottom:1px solid #dce5ed;padding-bottom:7px}.notice{background:#fff8e7;border:1px solid #f1d79a;padding:14px;margin-top:28px;font-size:12px}.sign{margin-top:50px;display:flex;justify-content:space-between}.sign div{width:42%;border-top:1px solid #91a2b3;padding-top:8px;color:#66798d;font-size:11px}.foot{border-top:1px solid #dce5ed;margin-top:35px;padding-top:12px;color:#718399;font-size:10px}@media print{body{background:#fff}.sheet{box-shadow:none;margin:0;max-width:none}}
 </style></head><body><main class="sheet"><div class="watermark">ACADEMIC DEMO · NOT LEGALLY OPERATIVE</div><div class="brand">FynTrix</div><div class="sub">TRADE FINANCE MANAGEMENT PLATFORM</div><div class="rule"></div><div class="heading"><h1>${esc(title)}</h1><p>Generated trade finance record · ${esc(date)}</p></div>
 <div class="grid"><div class="field"><small>Instrument reference</small><b>${esc(instrument.id)}</b></div><div class="field"><small>Trade reference</small><b>${esc(trade.id)}</b></div><div class="field"><small>Applicant / Importer</small><b>${esc(trade.importerEmail)}</b></div><div class="field"><small>Beneficiary / Exporter</small><b>${esc(instrument.beneficiary||trade.exporterEmail)}</b></div><div class="field"><small>Instrument amount</small><b>INR ${Number(instrument.amount).toLocaleString('en-IN')}</b></div><div class="field"><small>Issuing banker</small><b>${esc(issuedBy)}</b></div><div class="field"><small>Country</small><b>${esc(trade.country||'—')}</b></div><div class="field"><small>Issue date</small><b>${esc(instrument.issued)}</b></div></div>
 <div class="section"><h3>Instrument terms / details</h3><p>${esc(instrument.terms||'As recorded in the approved trade application and instrument register.')}</p>${extra}</div>
 <div class="notice"><b>Important demonstration notice:</b> This document is generated by the FynTrix academic prototype for workflow demonstration and record keeping. It is not a bank-issued negotiable instrument, authenticated SWIFT message, payment undertaking or legally operative Letter of Credit / Bank Guarantee. A real instrument must be issued and authenticated by an authorised financial institution under its applicable procedures.</div>
 <div class="sign"><div>Recorded by<br><b>${esc(issuedBy)}</b></div><div>FynTrix system record<br><b>${esc(instrument.id)}</b></div></div><div class="foot">FynTrix · Trade Finance Automation · Generated from LocalStorage demonstration data</div></main><script>window.onload=()=>{if(new URLSearchParams(location.search).has('print'))window.print()}</script></body></html>`;
}
function addBankIssuedDocument(trade,instrument,category,title,extra=''){
 const html=makeBankDocumentHtml({title,trade,instrument,issuedBy:current.email,extra});
 const doc={id:uid('DOC'),tradeId:trade.id,documentType:'bank-issued',category,name:`${instrument.id}_${category.replace(/[^a-z0-9]+/gi,'_')}.html`,size:(new Blob([html]).size/1024).toFixed(1)+' KB',uploaded:now(),uploadedBy:current.email,issuer:current.email,data:textDataUrl(html),reviewStatus:'Not Required',instrumentId:instrument.id,generated:true};
 db.documents.unshift(doc);return doc;
}
function downloadStoredDocument(doc){
 if(!doc?.data){toast('The stored file data is unavailable.');return}
 try{
  const match=doc.data.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);
  if(!match){const a=document.createElement('a');a.href=doc.data;a.download=doc.name||'FynTrix-document';document.body.appendChild(a);a.click();a.remove();return}
  const mime=match[1]||'application/octet-stream',payload=match[3];
  let blob;
  if(match[2]){const raw=atob(payload),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);blob=new Blob([bytes],{type:mime})}
  else blob=new Blob([decodeURIComponent(payload)],{type:mime});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=doc.name||'FynTrix-document';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 }catch(err){console.error(err);toast('Unable to prepare the document download.')}
}
function activeTradeDocuments(tradeId){
 return db.documents.filter(d=>d.tradeId===tradeId&&!d.superseded&&d.documentType!=='bank-issued');
}
function tradeDocumentReview(tradeId){
 const docs=activeTradeDocuments(tradeId),trade=db.trades.find(t=>t.id===tradeId);
 const terminal=['Verified','Rejected','Correction required'];
 const importerDocs=docs.filter(d=>d.uploadedByRole==='Importer'||String(d.uploadedBy||'').toLowerCase()===String(trade?.importerEmail||'').toLowerCase());
 const exporterDocs=docs.filter(d=>d.uploadedByRole==='Exporter'||String(d.uploadedBy||'').toLowerCase()===String(trade?.exporterEmail||'').toLowerCase());
 const bothPartiesSubmitted=importerDocs.length>0&&exporterDocs.length>0;
 return {
  count:docs.length,importerDocCount:importerDocs.length,exporterDocCount:exporterDocs.length,bothPartiesSubmitted,
  allReviewed:docs.length>0&&bothPartiesSubmitted&&docs.every(d=>terminal.includes(d.reviewStatus)),
  allVerified:docs.length>0&&bothPartiesSubmitted&&docs.every(d=>d.reviewStatus==='Verified'),
  hasCorrection:docs.some(d=>d.reviewStatus==='Correction required'),
  hasRejected:docs.some(d=>d.reviewStatus==='Rejected')
 };
}
function canBankDecide(trade,decision){
 if(!trade||trade.status!=='Pending')return false;
 const review=tradeDocumentReview(trade.id);
 if(!review.allReviewed)return false;
 if(decision==='Approved')return review.allVerified;
 if(decision==='Rejected')return true;
 return false;
}
function approvedBankers(){return db.users.filter(u=>u.role==='Banker'&&u.status==='Approved')}
function pendingLoad(bankerId){return db.trades.filter(t=>t.status==='Pending'&&t.assignedBankerId===bankerId).length}
function assignBanker(trade,preferredId=null){
 const bankers=approvedBankers();
 if(!bankers.length){trade.assignedBankerId=null;trade.assignedBankerEmail='';trade.assignmentStatus='Unassigned';return null}
 let banker=preferredId?bankers.find(u=>u.id===preferredId):null;
 if(!banker)banker=bankers.slice().sort((a,b)=>pendingLoad(a.id)-pendingLoad(b.id)||String(a.created||'').localeCompare(String(b.created||'')))[0];
 trade.assignedBankerId=banker.id;trade.assignedBankerEmail=banker.email;trade.assignmentStatus='Assigned';trade.assignedAt=now();
 notify(banker.id,'Trade application '+trade.id+' has been assigned to you for review.');
 return banker;
}
function ensureTradeAssignments(){
 let changed=false;
 db.trades.forEach(t=>{
  if(t.status==='Pending'&&!t.assignedBankerId){
   assignBanker(t);changed=true;
  }
 });
 if(changed)save(db);
}
function visibleTrades(){
 if(current.role==='Admin')return db.trades;
 if(current.role==='Banker')return db.trades.filter(t=>t.assignedBankerId===current.id);
 return db.trades.filter(t=>t.importerId===current.id||t.exporterEmail===current.email);
}
function pageOverview(){
 const trades=visibleTrades(),pending=db.users.filter(u=>u.status==='Pending').length;
 const instruments=db.instruments.filter(x=>trades.some(t=>t.id===x.tradeId));
 const payments=db.payments.filter(p=>trades.some(t=>t.id===p.tradeId)&&p.status==='Paid');
 const paid=payments.reduce((sum,p)=>sum+Number(p.amount||0),0);
 const stats=current.role==='Admin'?
  [metric('Registered users',db.users.length,'All platform accounts'),metric('Pending approvals',pending,'Awaiting administrator action'),metric('Trade applications',db.trades.length,'Across all participants'),metric('Instruments issued',db.instruments.filter(x=>x.status==='Issued').length,'Active LC / BG records')]:
  [metric('Trade applications',trades.length,'Your trade portfolio'),metric('Pending review',trades.filter(t=>t.status==='Pending').length,'Awaiting bank action'),metric('LC / BG instruments',instruments.length,'Linked to your trades'),metric('Payment volume','₹'+paid.toLocaleString('en-IN'),'Payments marked as paid')];
 const rows=trades.slice().sort((a,b)=>new Date(b.updated||b.created)-new Date(a.updated||a.created)).slice(0,6).map(t=>`<tr><td><b>${safe(t.id)}</b></td><td>${safe(t.company||t.exporterEmail||'—')}</td><td>${safe(t.type||'—')}</td><td>${statusBadge(t.completionStatus||t.status)}</td><td>${safe(t.created)}</td></tr>`).join('');
 const types=[['Letter of Credit (LC)',trades.filter(t=>(t.instrument||'').toLowerCase().includes('lc')||(t.type||'').toLowerCase().includes('letter')).length,'#1689df'],['Bank Guarantee (BG)',trades.filter(t=>(t.instrument||'').toLowerCase().includes('bg')||(t.type||'').toLowerCase().includes('guarantee')).length,'#18b9b0'],['Other trade finance',trades.filter(t=>!((t.instrument||'').toLowerCase().includes('lc')||(t.instrument||'').toLowerCase().includes('bg')||(t.type||'').toLowerCase().includes('letter')||(t.type||'').toLowerCase().includes('guarantee'))).length,'#7378e8']];
 const total=trades.length,lc=total?types[0][1]/total*100:0,bg=total?types[1][1]/total*100:0;
 const donut=`conic-gradient(#1689df 0 ${lc}%,#18b9b0 ${lc}% ${lc+bg}%,#7378e8 ${lc+bg}% 100%)`;
 $('#page-content').innerHTML=pageHead('Command Centre','A clear view of your cross-border trade finance activity')+
 `<div class="grid stats">${stats.join('')}</div>
 <div class="dashboard-grid"><section class="card activity-card"><div class="section-title"><div><span class="section-icon">▣</span><h2>Recent trade activity</h2></div><a class="link" href="applications.html">View all →</a></div>${table(['Reference','Company / Counterparty','Trade type','Status','Created'],rows)}${!rows?'<div class="empty-state"><div class="empty-symbol">▤</div><b>No trade activity yet</b><p>Your recent trade applications will appear here.</p>'+(current.role==='Importer'?'<a class="btn" href="new-trade.html">＋ Create trade</a>':'')+'</div>':''}</section>
 <section class="card workflow-card"><div class="section-title"><div><span class="section-icon">⌘</span><h2>Workflow snapshot</h2></div><a class="link" href="workflow.html">Open workflow →</a></div><div class="workflow-steps"><div class="workflow-step"><i>01</i><div><b>Registration & account verification</b><small>Admin approves importer, exporter and banker access</small></div></div><div class="workflow-step"><i>02</i><div><b>Trade application & documents</b><small>Trade request and supporting documents are submitted</small></div></div><div class="workflow-step"><i>03</i><div><b>Bank review & instrument issuance</b><small>Bank reviews documents and issues LC / BG records</small></div></div><div class="workflow-step"><i>04</i><div><b>Shipment, payment & closure</b><small>Milestones and settlement are tracked through completion</small></div></div></div></section>
 <section class="card type-card"><div class="section-title"><div><span class="section-icon">◉</span><h2>Trade type distribution</h2></div></div><div class="distribution"><div class="donut" style="background:${donut}"><div><b>${total}</b><small>Trades</small></div></div><div class="distribution-legend">${types.map(([label,count,color])=>`<div><i style="background:${color}"></i><span>${label}</span><b>${total?Math.round(count/total*100):0}%</b></div>`).join('')}</div></div></section>
 <section class="card quick-card"><div class="section-title"><div><span class="section-icon">↗</span><h2>Workspace shortcuts</h2></div></div><div class="shortcut-list">${(current.role==='Importer'?[['＋','Create a trade','new-trade.html'],['▤','My applications','applications.html'],['▧','Upload documents','documents.html']]:[['▤','Trade applications','applications.html'],['▧','Documents','documents.html'],['⇢','Shipment tracking','shipments.html']]).map(([ic,label,url])=>`<a href="${url}"><span>${ic}</span><b>${label}</b><i>→</i></a>`).join('')}</div><p class="small-note">Workspace figures are calculated from records saved in this browser.</p></section></div>`;
}
function pageApprovals(){let rows=db.users.filter(u=>u.role!=='Admin').map(u=>`<tr><td>${safe(u.name)}</td><td>${safe(u.email)}</td><td>${safe(u.role)}</td><td>${statusBadge(u.status)}</td><td>${safe(u.created)}</td><td class="actions">${u.status==='Pending'?`<button class="small success" data-approve="${u.id}">Approve</button><button class="small danger" data-reject="${u.id}">Reject</button>`:''}</td></tr>`).join('');
$('#page-content').innerHTML=pageHead('User approvals','Review and authorise new platform registrations')+`<div class="card"><div class="toolbar"><span class="muted">Pending registrations: ${db.users.filter(u=>u.status==='Pending').length}</span></div>${table(['Name','Email','Role','Status','Registered','Action'],rows)}</div>`;
$$('[data-approve]').forEach(b=>b.onclick=()=>{let u=db.users.find(x=>x.id===b.dataset.approve);u.status='Approved';notify(u.id,'Your FynTrix account has been approved. You can now sign in.');log('User approved',u.email);save(db);pageApprovals();toast('User approved')});
$$('[data-reject]').forEach(b=>b.onclick=()=>{let u=db.users.find(x=>x.id===b.dataset.reject);u.status='Rejected';notify(u.id,'Your registration was not approved. Contact the administrator.');log('User rejected',u.email);save(db);pageApprovals();toast('Registration rejected')});
}
function pageUsers(){let rows=db.users.map(u=>`<tr><td>${safe(u.name)}</td><td>${safe(u.email)}</td><td>${safe(u.role)}</td><td>${statusBadge(u.status)}</td><td>${safe(u.created)}</td><td class="actions">${u.role!=='Admin'?`<button class="small secondary" data-toggle="${u.id}">${u.status==='Suspended'?'Activate':'Suspend'}</button><button class="small danger" data-delete="${u.id}">Delete</button>`:'System owner'}</td></tr>`).join('');
$('#page-content').innerHTML=pageHead('User management','Control platform access and account status')+`<div class="card">${table(['Name','Email','Role','Status','Created','Actions'],rows)}</div>`;
$$('[data-toggle]').forEach(b=>b.onclick=()=>{let u=db.users.find(x=>x.id===b.dataset.toggle);u.status=u.status==='Suspended'?'Approved':'Suspended';log('User status changed',u.email+' → '+u.status);save(db);pageUsers()});
$$('[data-delete]').forEach(b=>b.onclick=()=>{if(confirm('Delete this user account?')){db.users=db.users.filter(x=>x.id!==b.dataset.delete);log('User deleted',b.dataset.delete);save(db);pageUsers()}})
}
function pageNewTrade(){if(current.role!=='Importer'){location.href='applications.html';return}
$('#page-content').innerHTML=pageHead('Create trade application','Submit a new cross-border trade finance request')+`<div class="notice info">After submitting, the Importer and Exporter must each upload their supporting documents. The assigned Banker can approve the trade only after both parties have submitted documents and every active document is verified.</div><div class="card"><form id="tradeForm"><div class="form-grid"><div class="field"><label>Company / Counterparty name *</label><input name="company" required></div><div class="field"><label>Exporter email *</label><input name="exporterEmail" type="email" required></div><div class="field"><label>Trade type *</label><select name="type" required><option value="">Select type</option><option>Import</option><option>Export</option></select></div><div class="field"><label>Instrument requested *</label><select name="instrument" required><option>Letter of Credit (LC)</option><option>Bank Guarantee (BG)</option></select></div><div class="field"><label>Amount (INR) *</label><input name="amount" type="number" min="1" required></div><div class="field"><label>Country *</label><input name="country" required></div><div class="field wide"><label>Trade description *</label><textarea name="description" required></textarea></div><div class="field wide"><label>Expected shipment date</label><input name="shipmentDate" type="date"></div></div><button>Submit application</button></form></div>`;
$('#tradeForm').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target));d.amount=Number(d.amount);if(!Number.isFinite(d.amount)||d.amount<=0){toast('Enter a valid trade amount');return}d.exporterEmail=d.exporterEmail.trim().toLowerCase();let t={id:uid('TRD'),...d,importerId:current.id,importerEmail:current.email,status:'Pending',created:now(),updated:now(),currency:'INR'};db.trades.unshift(t);const assigned=assignBanker(t);addWorkflow(t.id,'Application submitted',assigned?'Automatically assigned to '+assigned.email:'Submitted; awaiting Banker assignment because no approved Banker is available');log('Trade submitted',t.id);save(db);toast('Trade application submitted');location.href='applications.html'}
}
function pageApplications(){
 const headers=['Reference','Company','Type','Instrument','Amount','Status','Assigned banker','Submitted','Action'];
 const renderRows=list=>list.map(t=>{
  const assigned=approvedBankers().find(u=>u.id===t.assignedBankerId);
  const assignment=current.role==='Admin'
   ? `<div class="assignment-control"><select data-assign-select="${safe(t.id)}"><option value="">${assigned?safe(assigned.name):'Unassigned'}</option>${approvedBankers().filter(u=>u.id!==t.assignedBankerId).map(u=>`<option value="${safe(u.id)}">${safe(u.name)} · ${safe(u.email)}</option>`).join('')}</select><button class="small secondary" data-assign="${safe(t.id)}">Assign</button></div>`
   : safe(assigned?assigned.name:(t.assignmentStatus||'Unassigned'));
  const review=tradeDocumentReview(t.id);
  let decision='';
  if(current.role==='Banker'&&t.status==='Pending'&&t.assignedBankerId===current.id){
   if(review.allVerified){
    decision=` <button class="small success" data-decision="${safe(t.id)}" data-value="Approved">Approve</button><button class="small danger" data-decision="${safe(t.id)}" data-value="Rejected">Reject</button>`;
   }else if(review.allReviewed&&(review.hasCorrection||review.hasRejected)){
    decision=` <button class="small secondary" data-decision="${safe(t.id)}" data-value="Changes Required">Request correction</button><button class="small danger" data-decision="${safe(t.id)}" data-value="Rejected">Reject</button>`;
   }else if(review.allReviewed&&review.hasRejected){
    decision=` <button class="small danger" data-decision="${safe(t.id)}" data-value="Rejected">Reject</button>`;
   }else{
    decision=` <span class="muted decision-hint">${review.count===0?'Upload documents first':'Document review pending'}</span>`;
   }
  }
  return `<tr><td><b>${safe(t.id)}</b></td><td>${safe(t.company)}</td><td>${safe(t.type)}</td><td>${safe(t.instrument)}</td><td>₹${Number(t.amount).toLocaleString('en-IN')}</td><td>${statusBadge(t.completionStatus||t.status)}</td><td>${assignment}</td><td>${safe(t.created)}</td><td><button class="small secondary" data-detail="${safe(t.id)}">Details</button>${decision}</td></tr>`;
 }).join('');
 const all=visibleTrades();
 $('#page-content').innerHTML=pageHead(current.role==='Banker'?'Assigned application queue':current.role==='Admin'?'All trade applications':'Trade applications',current.role==='Banker'?'Review applications assigned specifically to your Banker account.': 'Track trade applications, assignment and review status')+
 `<div class="card"><div class="toolbar"><input id="tradeSearch" placeholder="Search reference or company..." style="max-width:280px"><select id="tradeFilter"><option value="">All statuses</option><option>Pending</option><option>Approved</option><option>Rejected</option><option>Changes Required</option></select></div><div id="tradeTable">${table(headers,renderRows(all))}</div></div>`;
 const render=()=>{const q=$('#tradeSearch').value.toLowerCase(),s=$('#tradeFilter').value;const subset=visibleTrades().filter(t=>(String(t.id)+String(t.company)).toLowerCase().includes(q)&&(!s||t.status===s));$('#tradeTable').innerHTML=table(headers,renderRows(subset));wireRows()};
 function wireRows(){
  $$('[data-detail]').forEach(b=>b.onclick=()=>{let t=db.trades.find(x=>x.id===b.dataset.detail),banker=approvedBankers().find(u=>u.id===t.assignedBankerId);showModal('Trade application',`<p><b>Reference:</b> ${safe(t.id)}</p><p><b>Company:</b> ${safe(t.company)}</p><p><b>Importer:</b> ${safe(t.importerEmail)}</p><p><b>Exporter:</b> ${safe(t.exporterEmail)}</p><p><b>Assigned banker:</b> ${safe(banker?banker.name+' ('+banker.email+')':'Not assigned')}</p><p><b>Trade:</b> ${safe(t.type)} · ${safe(t.country)}</p><p><b>Requested:</b> ${safe(t.instrument)} · ₹${Number(t.amount).toLocaleString('en-IN')}</p><p><b>Description:</b> ${safe(t.description)}</p><p><b>Documents:</b> ${tradeDocumentReview(t.id).count} active · ${tradeDocumentReview(t.id).allVerified?'All verified':tradeDocumentReview(t.id).allReviewed?'Review completed; action required':'Review pending'}</p><p><b>Status:</b> ${statusBadge(t.status)}</p>`);});
  $$('[data-decision]').forEach(b=>b.onclick=()=>{
   let t=db.trades.find(x=>x.id===b.dataset.decision),decision=b.dataset.value;
   if(!t||current.role!=='Banker'||t.assignedBankerId!==current.id){toast('This application is not assigned to your Banker account.');return}
   if(decision==='Changes Required'){
    const review=tradeDocumentReview(t.id);
    if(!review.allReviewed||(!review.hasCorrection&&!review.hasRejected)){toast('At least one document must be marked Rejected or Correction required first.');return}
    t.status='Changes Required';t.updated=now();t.reviewedBy=current.email;t.reviewedAt=now();
    addWorkflow(t.id,'Correction requested','Banker requested corrected supporting documents.');
    notify(t.importerId,'Trade '+t.id+' requires corrected supporting documents.');
    log('Trade correction requested',t.id);save(db);render();toast('Correction request sent');return;
   }
   if(!canBankDecide(t,decision)){
    const review=tradeDocumentReview(t?.id);
    toast(review.count===0?'Cannot decide: no supporting documents have been uploaded.':!review.bothPartiesSubmitted?'Cannot decide: both Importer and Exporter must upload their supporting documents.':!review.allReviewed?'Cannot decide: review every uploaded document first.':'Cannot approve: every active document must be Verified.');
    return;
   }
   t.status=decision;t.reviewedBy=current.email;t.reviewedAt=now();t.updated=now();
   addWorkflow(t.id,'Bank decision',t.status+' by '+current.email);
   notify(t.importerId,`Trade ${t.id} has been ${t.status.toLowerCase()} by the bank.`);
   log('Trade decision',t.id+' '+t.status);save(db);render();toast('Decision saved')
  });
  $$('[data-assign]').forEach(b=>b.onclick=()=>{if(current.role!=='Admin')return;let t=db.trades.find(x=>x.id===b.dataset.assign),select=$(`[data-assign-select="${b.dataset.assign}"]`);if(!t||!select||!select.value){toast('Choose an approved Banker first.');return}const old=t.assignedBankerEmail;const banker=assignBanker(t,select.value);if(!banker){toast('No approved Banker is available.');return}t.reassignedBy=current.email;t.reassignedAt=now();addWorkflow(t.id,'Banker assignment','Assigned to '+banker.email+(old?' (reassigned from '+old+')':''));log('Banker assigned',t.id+' → '+banker.email);save(db);render();toast('Application assigned to '+banker.name)});
 }
 wireRows();
 $('#tradeSearch').oninput=render;$('#tradeFilter').onchange=render;
}
function pageDocuments(){
 const trades=visibleTrades();
 const canUpload=current.role!=='Admin';
 const uploadTrades=current.role==='Banker'?trades.filter(t=>t.status==='Approved'):trades;
 const docs=db.documents.filter(d=>(trades.some(t=>t.id===d.tradeId)||current.role==='Admin')&&!d.superseded);
 const categories=current.role==='Importer'
  ? ['Commercial Invoice','Proforma Invoice','Purchase Order','Import Declaration','Insurance Certificate','Other Import Supporting Document']
  : current.role==='Exporter'
   ? ['Commercial Invoice','Packing List','Bill of Lading','Air Waybill','Certificate of Origin','Insurance Certificate','Inspection Certificate','Export Declaration','Other Shipping Document']
   : current.role==='Banker'
    ? ['LC Amendment','Bank Advice','Payment Confirmation','SWIFT Message Copy','Other Bank Correspondence']
    : [];
 const tradeOptions=uploadTrades.map(t=>`<option value="${safe(t.id)}">${safe(t.id)} — ${safe(t.company)}</option>`).join('');
 const docRows=docs.map(d=>{
  const kind=d.documentType==='bank-issued'?'Bank-issued':'Supporting';
  return `<tr><td><b>${safe(d.name)}</b></td><td>${safe(d.tradeId)}</td><td>${safe(d.category)}</td><td>${kind}</td><td>${safe(d.uploaded)}</td><td>${statusBadge(d.reviewStatus||'Pending')}</td><td><button class="small secondary" data-file="${safe(d.id)}">Download</button></td></tr>`;
 }).join('');
 const uploadPanel=canUpload&&uploadTrades.length?`<div class="card"><h2>${current.role==='Banker'?'Upload bank-issued supporting record':'Submit trade documents'}</h2>
 <p class="muted">${current.role==='Banker'?'Upload bank correspondence, amendments or payment evidence. Issued LC/BG documents are generated automatically when you issue an instrument.':'Upload documents that support this trade. The assigned Banker will review these files before the relevant approval or payment stage.'}</p>
 <form id="docForm"><div class="form-grid"><div class="field"><label>Trade application *</label><select name="tradeId" required>${tradeOptions}</select></div><div class="field"><label>Document category *</label><select name="category" required>${categories.map(c=>`<option>${safe(c)}</option>`).join('')}</select></div><div class="field wide"><label>Select file (maximum 1 MB) *</label><input name="file" type="file" required></div></div><button>${current.role==='Banker'?'Upload bank document':'Upload supporting document'}</button></form><p class="footer-note">Files are stored in this browser's LocalStorage. Keep files small and export a backup regularly.</p></div>`:
 `<div class="card"><h2>${current.role==='Admin'?'Document oversight':'Document upload'}</h2><p class="muted">${current.role==='Admin'?'Administrators can inspect and download documents but do not submit trade or bank documents.':'There are no eligible trade applications available for document upload yet.'}</p></div>`;
 const help=current.role==='Banker'
  ? `<div class="notice info"><b>Banker document desk:</b> Upload LC amendments, bank advice, payment confirmations and bank correspondence here. The system automatically generates the Issued Letter of Credit / Issued Bank Guarantee record when you issue an instrument; do not upload those as ordinary files.</div>`
  : current.role==='Exporter'
   ? `<div class="notice info"><b>Exporter submissions:</b> Upload shipment and fulfilment evidence such as the commercial invoice, packing list, bill of lading / air waybill, certificate of origin and insurance or inspection certificates. These are reviewed by the assigned Banker.</div>`
   : current.role==='Importer'
    ? `<div class="notice info"><b>Importer submissions:</b> Upload the purchase order, proforma/commercial invoice, import declarations and other documents supporting the trade request. These are reviewed by the assigned Banker.</div>`
    : `<div class="notice info">This page provides an overview of supporting documents and bank-issued records across the platform.</div>`;
 $('#page-content').innerHTML=pageHead(current.role==='Banker'?'Bank document centre':'Document centre','Role-specific document submission, bank-issued records and secure retrieval')+
 help+`<div class="grid two">${uploadPanel}<div class="card"><h2>Document handling</h2><div class="timeline"><div class="timeline-item">Supporting documents<small>Submitted by Importer and Exporter for review</small></div><div class="timeline-item">Bank verification<small>Assigned Banker records a decision and remarks</small></div><div class="timeline-item">Bank-issued records<small>Generated automatically for LC / BG issuance and payment confirmations</small></div></div></div></div>
 <div class="card" style="margin-top:16px"><h2>Documents for your trades</h2>${table(['File','Trade reference','Category','Document type','Uploaded','Status','Action'],docRows)}</div>`;
 if($('#docForm'))$('#docForm').onsubmit=async e=>{
  e.preventDefault();const f=e.target.file.files[0];if(!f)return;
  if(f.size>1024*1024){toast('File exceeds 1 MB limit');return}
  const tradeId=e.target.tradeId.value,category=e.target.category.value,trade=trades.find(t=>t.id===tradeId);
  if(!trade){toast('Select a trade you are authorised to access');return}
  if(current.role==='Banker'&&(trade.assignedBankerId!==current.id||trade.status!=='Approved')){toast('Bank documents can only be uploaded for an approved trade assigned to you.');return}
  if(current.role==='Importer'&&trade.importerId!==current.id){toast('You can only upload documents for your own trade applications.');return}
  if(current.role==='Exporter'&&trade.exporterEmail.toLowerCase()!==current.email.toLowerCase()){toast('You can only upload documents for trades addressed to your exporter account.');return}
  const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
  const bankIssued=current.role==='Banker';
  const doc={id:uid('DOC'),tradeId,reviewStatus:bankIssued?'Not Required':'Pending',documentType:bankIssued?'bank-issued':'supporting',category,name:f.name,size:(f.size/1024).toFixed(1)+' KB',uploaded:now(),uploadedBy:current.email,uploadedByRole:current.role,data};
  db.documents.unshift(doc);
  if(!bankIssued){
   const rejected=db.documents.filter(d=>d.id!==doc.id&&d.tradeId===tradeId&&d.documentType!=='bank-issued'&&!d.superseded&&d.category===category&&['Rejected','Correction required'].includes(d.reviewStatus));
   rejected.forEach(d=>{d.superseded=true;d.supersededAt=now();d.replacedBy=doc.id});
   if(trade.status==='Changes Required'){trade.status='Pending';trade.updated=now();addWorkflow(tradeId,'Corrected documents submitted','Replacement uploaded: '+f.name)}
   if(trade.assignedBankerId)notify(trade.assignedBankerId,'New supporting document uploaded for '+tradeId+': '+f.name);
   addWorkflow(tradeId,'Supporting document uploaded',current.role+' uploaded '+f.name);
  }else{
   addWorkflow(tradeId,'Bank document uploaded',category+': '+f.name);
   notifyTradeParties(trade,'The bank uploaded '+category+' for trade '+tradeId+'.');
  }
  log('Document uploaded',f.name+' · '+tradeId+' · '+category);save(db);pageDocuments();toast('Document uploaded successfully');
 };
 $$('[data-file]').forEach(b=>b.onclick=()=>downloadStoredDocument(db.documents.find(d=>d.id===b.dataset.file)));
}
function pageInstruments(){
 const trades=visibleTrades();
 const items=db.instruments.filter(i=>trades.some(t=>t.id===i.tradeId)||current.role==='Admin');
 const rows=items.map(i=>{
  const doc=db.documents.find(d=>d.id===i.generatedDocumentId);
  return `<tr><td><b>${safe(i.id)}</b></td><td>${safe(i.tradeId)}</td><td>${safe(i.type)}</td><td>₹${Number(i.amount).toLocaleString('en-IN')}</td><td>${safe(i.beneficiary)}</td><td>${statusBadge(i.status)}</td><td>${safe(i.issued)}</td><td>${doc?`<button class="small secondary" data-instrument-download="${safe(doc.id)}">Download advice</button>`:'—'}</td></tr>`;
 }).join('');
 const approved=trades.filter(t=>t.status==='Approved'&&tradeDocumentReview(t.id).allVerified&&current.role==='Banker'&&t.assignedBankerId===current.id).map(t=>`<option value="${safe(t.id)}">${safe(t.id)} — ${safe(t.company)}</option>`).join('');
 const form=current.role==='Banker'?`<div class="card"><h2>Issue new instrument</h2><p class="muted">Issuing an instrument automatically generates a downloadable FynTrix issuance advice and notifies both the Importer and Exporter.</p><form id="instrumentForm"><div class="form-grid"><div class="field"><label>Approved trade *</label><select name="tradeId" required>${approved}</select></div><div class="field"><label>Instrument type *</label><select name="type"><option>Letter of Credit (LC)</option><option>Bank Guarantee (BG)</option></select></div><div class="field"><label>Amount (INR) *</label><input name="amount" type="number" min="1" required></div><div class="field"><label>Beneficiary / Exporter *</label><input name="beneficiary" required></div><div class="field wide"><label>Terms / validity</label><textarea name="terms" placeholder="Enter validity, presentation terms and other recorded conditions"></textarea></div></div><button>Issue instrument &amp; generate advice</button></form><p class="footer-note">The generated advice is an academic demonstration record, not a legally operative bank instrument.</p></div>`:'';
 $('#page-content').innerHTML=pageHead('LC / BG instruments','Instrument register, issuance advice and beneficiary notifications')+form+`<div class="card" style="margin-top:16px"><h2>Instrument register</h2>${table(['Instrument ID','Trade reference','Type','Amount','Beneficiary','Status','Issued','Generated document'],rows)}</div>`;
 if($('#instrumentForm'))$('#instrumentForm').onsubmit=e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const trade=db.trades.find(t=>t.id===d.tradeId);d.amount=Number(d.amount);
  if(!trade||trade.status!=='Approved'||trade.assignedBankerId!==current.id){toast('Only the assigned Banker can issue an instrument for an approved trade.');return}
  if(!tradeDocumentReview(trade.id).allVerified){toast('LC/BG issuance is blocked until all active Importer and Exporter supporting documents are verified.');return}
  if(!Number.isFinite(d.amount)||d.amount<=0||d.amount>Number(trade.amount)){toast('Instrument amount must be positive and cannot exceed the approved trade value.');return}
  if(db.instruments.some(x=>x.tradeId===d.tradeId&&x.type===d.type&&x.status==='Issued')){toast('An instrument of this type is already issued for this trade.');return}
  const inst={id:uid(d.type.startsWith('Letter')?'LC':'BG'),...d,status:'Issued',issued:now(),issuedBy:current.email,beneficiary:d.beneficiary||trade.exporterEmail,currency:'INR'};
  db.instruments.unshift(inst);
  const isLC=d.type.includes('Letter');
  const category=isLC?'Issued Letter of Credit (LC)':'Issued Bank Guarantee (BG)';
  const title=isLC?'Letter of Credit – Issuance Advice':'Bank Guarantee – Issuance Advice';
  const doc=addBankIssuedDocument(trade,inst,category,title);
  inst.generatedDocumentId=doc.id;
  addWorkflow(trade.id,isLC?'Letter of Credit generated':'Bank Guarantee generated',inst.id+' generated and shared with Importer and Exporter.');
  if(!isLC)db.claims.unshift({id:uid('CLM'),instrumentId:inst.id,tradeId:inst.tradeId,status:'No claim',amount:0});
  notifyTradeParties(trade,`${isLC?'Letter of Credit':'Bank Guarantee'} ${inst.id} has been issued in the FynTrix demo workspace. The issuance advice is available in your LC / BG and Documents sections.`);
  log('Instrument issued and advice generated',inst.id+' · '+trade.id);save(db);pageInstruments();toast('Instrument generated and sent to Importer and Exporter');
 };
 $$('[data-instrument-download]').forEach(b=>b.onclick=()=>downloadStoredDocument(db.documents.find(d=>d.id===b.dataset.instrumentDownload)));
}
function pagePayments(){
 const trades=visibleTrades();
 const tradeById=id=>db.trades.find(t=>t.id===id);
 const items=db.payments.filter(p=>trades.some(t=>t.id===p.tradeId)||current.role==='Admin');
 const rows=items.map(p=>`<tr><td><b>${safe(p.id)}</b></td><td>${safe(p.tradeId)}</td><td>₹${Number(p.amount).toLocaleString('en-IN')}</td><td>${safe(p.method||'—')}</td><td>${statusBadge(p.status)}</td><td>${safe(p.date||p.submittedAt||'')}</td><td>${safe(p.paymentReference||'—')}</td><td>${p.generatedDocumentId?`<button class="small secondary" data-payment-doc="${safe(p.generatedDocumentId)}">Confirmation</button>`:'—'}</td></tr>`).join('');
 const issuedLC=tradeId=>db.instruments.find(i=>i.tradeId===tradeId&&i.status==='Issued'&&i.type.includes('Letter'));
 const exporterEligible=trades.filter(t=>{
  const docs=activeTradeDocuments(t.id),exporterDocs=docs.filter(d=>d.uploadedByRole==='Exporter'||db.users.some(u=>u.role==='Exporter'&&u.email.toLowerCase()===String(d.uploadedBy||'').toLowerCase()));
  const lc=issuedLC(t.id);
  const committed=db.payments.filter(p=>p.tradeId===t.id&&['Pending','Paid'].includes(p.status)).reduce((n,p)=>n+Number(p.amount||0),0);
  return current.role==='Exporter'&&lc&&docs.length>0&&exporterDocs.length>0&&tradeDocumentReview(t.id).allVerified&&committed<Number(lc.amount);
 });
 const exporterOptions=exporterEligible.map(t=>`<option value="${safe(t.id)}">${safe(t.id)} — LC ${safe(issuedLC(t.id).id)} · ${safe(t.company)}</option>`).join('');
 const pendingPayments=items.filter(p=>p.status==='Pending'&&tradeById(p.tradeId)?.assignedBankerId===current.id);
 const pendingOptions=pendingPayments.map(p=>`<option value="${safe(p.id)}">${safe(p.id)} — ${safe(p.tradeId)} · ₹${Number(p.amount).toLocaleString('en-IN')} · ${safe(p.beneficiary||'')}</option>`).join('');
 let actionPanel='';
 if(current.role==='Exporter'){
  actionPanel=`<div class="card"><h2>Submit documents for LC payment</h2><p class="muted">After the LC is issued and the assigned Banker has verified the shipping documents, submit a payment presentation for bank processing.</p>${exporterEligible.length?`<form id="paymentPresentationForm"><div class="form-grid"><div class="field"><label>Trade / issued LC *</label><select name="tradeId" required>${exporterOptions}</select></div><div class="field"><label>Presentation amount (INR) *</label><input name="amount" type="number" min="1" required></div><div class="field"><label>Payment terms</label><select name="method"><option>At sight</option><option>Usance / deferred payment</option></select></div><div class="field"><label>Beneficiary account name *</label><input name="beneficiary" value="${safe(current.name)}" required></div><div class="field wide"><label>Presentation note</label><textarea name="remarks" placeholder="Add invoice or shipment presentation details"></textarea></div></div><button>Submit payment presentation</button></form>`:'<div class="empty-state"><b>No eligible LC presentations</b><p>An issued LC and verified exporter shipping documents are required before payment presentation.</p></div>'}</div>`;
 }else if(current.role==='Banker'){
  actionPanel=`<div class="card"><h2>Process LC payment presentation</h2><p class="muted">Review the verified shipping documents and process a submitted presentation. Record a payment reference when marking it Paid.</p>${pendingPayments.length?`<form id="paymentProcessForm"><div class="form-grid"><div class="field wide"><label>Pending presentation *</label><select name="paymentId" required>${pendingOptions}</select></div><div class="field"><label>Decision *</label><select name="status"><option value="Paid">Paid / honoured</option><option value="Failed">Rejected / not honoured</option></select></div><div class="field"><label>Payment reference</label><input name="paymentReference" placeholder="Bank transaction reference"></div><div class="field wide"><label>Bank remarks</label><textarea name="remarks" placeholder="Enter payment or discrepancy remarks"></textarea></div></div><button>Save payment decision</button></form>`:'<div class="empty-state"><b>No pending LC presentations</b><p>Exporter payment presentations assigned to you will appear here.</p></div>'}</div>`;
 }else if(current.role==='Importer'){
  actionPanel=`<div class="card"><h2>Payment tracking</h2><p class="muted">The issuing Banker processes compliant exporter presentations under the issued LC. You can monitor payment and confirmation records here.</p></div>`;
 }
 $('#page-content').innerHTML=pageHead('Payments','LC presentation, bank payment processing and settlement records')+actionPanel+`<div class="card" style="margin-top:16px"><h2>Payment ledger</h2>${table(['Payment ID','Trade reference','Amount','Terms','Status','Date','Bank reference','Confirmation'],rows)}</div>`;
 if($('#paymentPresentationForm'))$('#paymentPresentationForm').onsubmit=e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),trade=tradeById(d.tradeId),lc=issuedLC(d.tradeId);
  d.amount=Number(d.amount);
  if(current.role!=='Exporter'||!trade||trade.exporterEmail.toLowerCase()!==current.email.toLowerCase()||!lc){toast('You are not authorised to submit this presentation.');return}
  const docs=activeTradeDocuments(trade.id),exporterDocs=docs.filter(x=>x.uploadedByRole==='Exporter'||db.users.some(u=>u.role==='Exporter'&&u.email.toLowerCase()===String(x.uploadedBy||'').toLowerCase()));
  if(!docs.length||!exporterDocs.length||!tradeDocumentReview(trade.id).allVerified){toast('All active Importer and Exporter documents must be verified before payment presentation.');return}
  const committed=db.payments.filter(p=>p.tradeId===trade.id&&['Pending','Paid'].includes(p.status)).reduce((n,p)=>n+Number(p.amount||0),0);
  if(!Number.isFinite(d.amount)||d.amount<=0||committed+d.amount>Number(lc.amount)){toast('Presentation amount exceeds the remaining issued LC value.');return}
  const p={id:uid('PAY'),tradeId:trade.id,amount:d.amount,method:d.method,status:'Pending',beneficiary:d.beneficiary,remarks:d.remarks,submittedAt:now(),date:now(),submittedBy:current.email};
  db.payments.unshift(p);addWorkflow(trade.id,'LC payment presentation submitted',p.id+' · ₹'+p.amount.toLocaleString('en-IN'));
  notify(trade.assignedBankerId,'Exporter submitted an LC payment presentation for '+trade.id+'. Review documents and process the payment.');
  notify(trade.importerId,'Exporter submitted an LC payment presentation for '+trade.id+'.');
  log('LC payment presentation submitted',p.id+' · '+trade.id);save(db);pagePayments();toast('Payment presentation submitted to the assigned Banker');
 };
 if($('#paymentProcessForm'))$('#paymentProcessForm').onsubmit=e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),p=db.payments.find(x=>x.id===d.paymentId),trade=p&&tradeById(p.tradeId),lc=p&&issuedLC(p.tradeId);
  if(current.role!=='Banker'||!p||p.status!=='Pending'||!trade||trade.assignedBankerId!==current.id){toast('This payment presentation is not assigned to your Banker account.');return}
  if(!lc||!tradeDocumentReview(trade.id).allVerified){toast('Payment is blocked until an LC is issued and all active supporting documents are verified.');return}
  if(d.status==='Paid'&&!d.paymentReference.trim()){toast('Enter the bank payment reference before confirming payment.');return}
  const paidOther=db.payments.filter(x=>x.tradeId===trade.id&&x.id!==p.id&&x.status==='Paid').reduce((n,x)=>n+Number(x.amount||0),0);
  if(d.status==='Paid'&&paidOther+Number(p.amount)>Number(lc.amount)){toast('Payment exceeds the issued LC amount.');return}
  p.status=d.status;p.paymentReference=d.paymentReference.trim();p.bankRemarks=d.remarks.trim();p.processedBy=current.email;p.processedAt=now();p.date=now();
  if(d.status==='Paid'){
   const paymentRecord={id:p.id,issued:p.date,amount:p.amount,beneficiary:p.beneficiary,terms:`Payment method: ${p.method}. Bank reference: ${p.paymentReference}. Remarks: ${p.bankRemarks||'—'}`};
   const confirmation=addBankIssuedDocument(trade,paymentRecord,'Payment Confirmation','LC Payment Confirmation');
   p.generatedDocumentId=confirmation.id;
  }
  addWorkflow(trade.id,'LC payment '+(d.status==='Paid'?'honoured':'not honoured'),p.id+' · '+d.status+(p.paymentReference?' · '+p.paymentReference:''));
  notifyTradeParties(trade,`LC payment presentation ${p.id} for trade ${trade.id} was marked ${d.status}. ${p.paymentReference?'Bank reference: '+p.paymentReference:''} ${p.generatedDocumentId?'Payment confirmation is available in Documents.':''}`);
  log('LC payment processed',p.id+' '+d.status);save(db);pagePayments();toast('Payment decision saved');
 };
 $$('[data-payment-doc]').forEach(b=>b.onclick=()=>downloadStoredDocument(db.documents.find(d=>d.id===b.dataset.paymentDoc)));
}
function pageClaims(){let rows=db.claims.map(c=>`<tr><td>${safe(c.id)}</td><td>${safe(c.instrumentId)}</td><td>${safe(c.tradeId)}</td><td>₹${Number(c.amount||0).toLocaleString('en-IN')}</td><td>${statusBadge(c.status)}</td><td>${current.role==='Banker'?`<button class="small secondary" data-claim="${c.id}">Update</button>`:'—'}</td></tr>`).join('');
$('#page-content').innerHTML=pageHead('Bank guarantee claims','Register and review claims against issued guarantees')+`<div class="card">${table(['Claim ID','BG instrument','Trade reference','Claim amount','Status','Action'],rows)}</div>`;
$$('[data-claim]').forEach(b=>b.onclick=()=>{let c=db.claims.find(x=>x.id===b.dataset.claim);let amount=prompt('Enter claim amount (INR)',c.amount||'0');if(amount===null)return;let status=prompt('Enter status: Under review / Accepted / Rejected',c.status);if(status===null)return;c.amount=Number(amount);if(!Number.isFinite(c.amount)||c.amount<0){toast('Enter a valid claim amount');return}if(!['Under review','Accepted','Rejected','No claim'].includes(status)){toast('Choose a valid claim status');return}c.status=status;c.updatedAt=now();c.updatedBy=current.email;log('BG claim updated',c.id);save(db);pageClaims()});
}
function pageShipments(){let trades=visibleTrades();let rows=db.shipments.filter(s=>trades.some(t=>t.id===s.tradeId)).sort((a,b)=>(b.timestamp||0)-(a.timestamp||0)).map(s=>`<tr><td>${safe(s.tradeId)}</td><td>${safe(s.location)}</td><td>${safe(s.status)}</td><td>${safe(s.updated)}</td></tr>`).join('');
let opts=trades.map(t=>`<option value="${t.id}">${t.id} — ${safe(t.company)}</option>`).join('');
let form=['Exporter','Banker'].includes(current.role)?`<div class="card"><h2>Update shipment</h2><form id="shipForm"><div class="form-grid"><div class="field"><label>Trade reference</label><select name="tradeId" required>${opts}</select></div><div class="field"><label>Current location</label><input name="location" required></div><div class="field wide"><label>Shipment status</label><select name="status"><option>Booked</option><option>In Transit</option><option>At Customs</option><option>Delivered</option><option>Delayed</option></select></div></div><button>Save shipment update</button></form></div>`:'';
$('#page-content').innerHTML=pageHead('Shipment tracking','Follow shipment milestones for active trade transactions')+form+`<div class="card" style="margin-top:16px"><h2>Shipment activity</h2>${table(['Trade reference','Location','Status','Last updated'],rows)}</div>`;
if($('#shipForm'))$('#shipForm').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target));db.shipments.unshift({...d,updated:now(),timestamp:Date.now(),updatedBy:current.email});addWorkflow(d.tradeId,'Shipment updated',d.status+' — '+d.location);let t=db.trades.find(x=>x.id===d.tradeId);notify(t.importerId,'Shipment update: '+d.status+' — '+d.location);log('Shipment updated',d.tradeId+' '+d.status);save(db);pageShipments();toast('Shipment updated')};
}
function pageNotifications(){let items=db.notifications.filter(n=>n.userId===current.id||current.role==='Admin');let rows=items.map(n=>`<tr><td>${safe(n.message)}</td><td>${safe(n.time)}</td><td>${n.read?'Read':'New'}</td><td><button class="small secondary" data-read="${n.id}">Mark read</button></td></tr>`).join('');
$('#page-content').innerHTML=pageHead('Notifications','Important updates from your trade finance workspace')+`<div class="card">${table(['Message','Time','State','Action'],rows)}</div>`;
$$('[data-read]').forEach(b=>b.onclick=()=>{let n=db.notifications.find(x=>x.id===b.dataset.read);n.read=true;save(db);pageNotifications()});
}
function pageProfile(){ $('#page-content').innerHTML=pageHead('My profile','Manage your account information and password')+`<div class="card" style="max-width:700px"><form id="profileForm"><div class="field"><label>Full name</label><input name="name" value="${safe(current.name)}" required></div><div class="field"><label>Email address</label><input value="${safe(current.email)}" disabled></div><div class="field"><label>Role</label><input value="${safe(current.role)}" disabled></div><div class="field"><label>New password (leave blank to keep current)</label><input name="password" type="password" minlength="8"></div><button>Save profile</button></form></div>`;
$('#profileForm').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target));let u=db.users.find(x=>x.id===current.id);u.name=d.name;if(d.password)u.password=d.password;current=u;sessionStorage.setItem('fintrix_session',JSON.stringify(current));log('Profile updated');save(db);toast('Profile updated');layout();pageProfile()};
}
function pageReports(){let total=db.trades.length,approved=db.trades.filter(t=>t.status==='Approved').length,issued=db.instruments.length,pay=db.payments.filter(p=>p.status==='Paid').reduce((s,p)=>s+Number(p.amount||0),0);$('#page-content').innerHTML=pageHead('Reports & analytics','Operational summary across users, trade applications and instruments')+`<div class="grid stats">${metric('Total applications',total)}${metric('Approved applications',approved)}${metric('Issued instruments',issued)}${metric('Payment value','₹'+pay.toLocaleString('en-IN'))}</div><div class="card"><h2>Trade application status</h2>${['Pending','Approved','Rejected'].map(s=>{let n=db.trades.filter(t=>t.status===s).length;return `<div style="margin:16px 0"><div style="display:flex;justify-content:space-between;margin-bottom:7px"><span>${s}</span><b>${n}</b></div><div class="progress"><span style="width:${total?100*n/total:0}%"></span></div></div>`}).join('')}<button id="csvExport" class="secondary">Export trade report (CSV)</button> <button id="jsonExport" class="secondary">Backup data (JSON)</button> <label class="btn secondary" for="restoreFile">Restore JSON</label><input id="restoreFile" type="file" accept="application/json" hidden></div>`;
$('#csvExport').onclick=()=>download('fintrix-trade-report.csv','Reference,Company,Type,Amount,Status,Created\n'+db.trades.map(t=>[t.id,t.company,t.type,t.amount,t.status,t.created].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n'),'text/csv');
$('#jsonExport').onclick=()=>download('fintrix-backup.json',JSON.stringify(db,null,2),'application/json');
$('#restoreFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let x=JSON.parse(await f.text());if(!x.users||!x.trades)throw Error();if(confirm('Replace current browser data with this backup?')){db=x;save(db);toast('Backup restored');pageReports()}}catch{toast('Invalid backup file')}};
}
function pageAudit(){let rows=db.audit.map(a=>`<tr><td>${safe(a.time)}</td><td>${safe(a.user)}</td><td>${safe(a.action)}</td><td>${safe(a.detail)}</td></tr>`).join('');$('#page-content').innerHTML=pageHead('Audit log','Chronological record of key actions in this browser demo')+`<div class="card">${table(['Timestamp','User','Action','Details'],rows)}</div>`}

function addWorkflow(tradeId,stage,detail){
 db.workflow.unshift({id:uid('EVT'),tradeId,stage,detail,time:now(),timestamp:Date.now(),by:current?.email||'System'});
}
function canCloseTrade(tradeId){
 const t=db.trades.find(x=>x.id===tradeId);if(!t||t.status!=='Approved')return false;
 const delivered=db.shipments.some(x=>x.tradeId===tradeId&&x.status==='Delivered');
 const paid=db.payments.filter(x=>x.tradeId===tradeId&&x.status==='Paid').reduce((n,x)=>n+Number(x.amount||0),0);
 const issued=db.instruments.some(x=>x.tradeId===tradeId&&x.status==='Issued');
 const tradeDocs=db.documents.filter(x=>x.tradeId===tradeId);const docsVerified=tradeDocs.length>0&&tradeDocs.every(x=>x.reviewStatus==='Verified');
 return delivered&&paid>=Number(t.amount||0)&&issued&&docsVerified;
}
function closeTrade(tradeId){const t=db.trades.find(x=>x.id===tradeId);if(!t||!canCloseTrade(tradeId)){toast('Closure requires verified documents, an issued LC/BG, delivered shipment and paid amount covering the trade value.');return}if(t.completionStatus==='Completed'){toast('This trade is already completed.');return}t.completionStatus='Completed';t.completedAt=now();t.completedBy=current.email;addWorkflow(tradeId,'Transaction completed','All closure conditions have been satisfied.');[t.importerId,...db.users.filter(u=>u.role==='Banker'&&u.status==='Approved').map(u=>u.id)].filter(Boolean).forEach(id=>notify(id,'Trade '+tradeId+' has been marked completed.'));log('Trade completed',tradeId);save(db);toast('Transaction marked as completed')}
function pageTransactionHistory(){
 const trades=visibleTrades();
 const rows=trades.map(t=>{
  const inst=db.instruments.find(x=>x.tradeId===t.id);
  const paid=db.payments.filter(x=>x.tradeId===t.id&&x.status==='Paid').reduce((n,p)=>n+Number(p.amount||0),0);
  const ship=db.shipments.filter(x=>x.tradeId===t.id).sort((a,b)=>(b.timestamp||new Date(b.updated).getTime())-(a.timestamp||new Date(a.updated).getTime()))[0];
  return `<tr><td><b>${safe(t.id)}</b></td><td>${safe(t.company)}</td><td>${safe(t.type)}</td><td>${inst?safe(inst.id):'—'}</td><td>₹${Number(t.amount||0).toLocaleString('en-IN')}</td><td>${statusBadge(t.completionStatus||t.status)}</td><td>${ship?safe(ship.status):'Not updated'}</td><td>₹${paid.toLocaleString('en-IN')}</td><td><a class="link" href="workflow.html?trade=${encodeURIComponent(t.id)}">View workflow</a></td></tr>`;
 }).join('');
 $('#page-content').innerHTML=pageHead('Transaction history','A consolidated record of trade applications, instruments, shipment and payments')+
 `<div class="card"><div class="toolbar"><input id="historySearch" placeholder="Search by reference or company" style="max-width:300px"><button class="secondary" id="historyExport">Export CSV</button></div><div id="historyTable">${table(['Reference','Company','Type','LC / BG','Trade value','Application','Shipment','Paid','Timeline'],rows)}</div></div>`;
 $('#historySearch').oninput=()=>{let q=$('#historySearch').value.toLowerCase();$$('#historyTable tbody tr').forEach(r=>r.style.display=r.textContent.toLowerCase().includes(q)?'':'none')};
 $('#historyExport').onclick=()=>download('fintrix-transaction-history.csv','Reference,Company,Type,Amount,Status,Created\n'+trades.map(t=>[t.id,t.company,t.type,t.amount,t.status,t.created].map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n'),'text/csv');
}
function pageWorkflow(){
 const trades=visibleTrades();const requested=new URLSearchParams(location.search).get('trade');
 const opts=trades.map(t=>`<option value="${t.id}" ${requested===t.id?'selected':''}>${safe(t.id)} — ${safe(t.company)}</option>`).join('');
 $('#page-content').innerHTML=pageHead('Trade workflow','Follow each transaction from submission through bank review and settlement')+
 `<div class="card"><div class="field"><label>Select trade application</label><select id="workflowTrade">${opts}</select></div><div id="workflowView"></div></div>`;
 const render=()=>{let id=$('#workflowTrade').value,t=db.trades.find(x=>x.id===id);if(!t){$('#workflowView').innerHTML='<div class="empty">Select a trade application to view its progress.</div>';return}
  let events=db.workflow.filter(e=>e.tradeId===id).sort((a,b)=>(b.timestamp||new Date(b.time).getTime())-(a.timestamp||new Date(a.time).getTime()));
  const tradeDocs=db.documents.filter(x=>x.tradeId===id),docsVerified=tradeDocs.length>0&&tradeDocs.every(x=>x.reviewStatus==='Verified');
  const stages=['Application submitted','Documents uploaded','Document review','Documents verified','Bank decision','LC/BG issued','Shipment updated','Payment recorded','Transaction completed'];
  if(t.completionStatus==='Completed'&&!events.some(e=>e.stage==='Transaction completed'))addWorkflow(id,'Transaction completed','Transaction closed');let done=new Set(db.workflow.filter(e=>e.tradeId===id&&!(e.stage==='Documents verified'&&!docsVerified)).map(e=>e.stage));
  let timeline=stages.map((s,i)=>{let e=events.find(x=>x.stage===s);if(s==='Documents verified'&&!docsVerified)e=null;return `<div class="timeline-item"><b>${safe(s)}</b><small>${e?safe(e.detail)+' · '+safe(e.time)+' · '+safe(e.by):'Awaiting this step'}</small></div>`}).join('');
  const closeAction=current.role==='Banker'&&t.completionStatus!=='Completed'?`<button id="closeTradeBtn" ${canCloseTrade(id)?'':'disabled title="Requires verified documents, issued instrument, delivered shipment and full payment"'}>Mark transaction complete</button>`:'';$('#workflowView').innerHTML=`<div class="notice">Reference <b>${safe(t.id)}</b> · Current application status ${statusBadge(t.completionStatus||t.status)} ${t.completionStatus==='Completed'?'· Closed '+safe(t.completedAt):''}</div><div class="workflow-actions">${closeAction}</div><div class="progress"><span style="width:${Math.round(done.size/stages.length*100)}%"></span></div><div class="timeline" style="margin-top:18px">${timeline}</div>`;
 };
 $('#workflowTrade').onchange=render;render();$('#workflowView').addEventListener('click',e=>{if(e.target.id==='closeTradeBtn'){closeTrade($('#workflowTrade').value);render()}});
}
function pageCommunications(){
 const trades=visibleTrades();let opts=trades.map(t=>`<option value="${t.id}">${safe(t.id)} — ${safe(t.company)}</option>`).join('');
 const messages=db.conversations.filter(m=>m.from===current.id||m.to===current.id||current.role==='Admin');
 const rows=messages.map(m=>`<tr><td>${safe(m.tradeId)}</td><td>${safe(m.fromName)}</td><td>${safe(m.toName)}</td><td>${safe(m.message)}</td><td>${safe(m.time)}</td></tr>`).join('');
 const recipients=db.users.filter(u=>u.id!==current.id&&u.status==='Approved');
 $('#page-content').innerHTML=pageHead('Trade messages','Send a query or update to another approved participant')+
 `<div class="grid two"><div class="card"><h2>Compose message</h2><form id="messageForm"><div class="field"><label>Related trade</label><select name="tradeId" required>${opts}</select></div><div class="field"><label>Send to</label><select name="to" required>${recipients.map(u=>`<option value="${u.id}">${safe(u.name)} (${safe(u.role)})</option>`).join('')}</select></div><div class="field"><label>Message</label><textarea name="message" maxlength="1000" required placeholder="Write your query or update..."></textarea></div><button>Send message</button></form><p class="footer-note">Messages are stored locally in this browser demonstration. They are not sent by email.</p></div><div class="card"><h2>Communication guidance</h2><div class="timeline"><div class="timeline-item">Keep messages trade-specific<small>Choose the related application reference</small></div><div class="timeline-item">Use clear, actionable updates<small>Include the document or decision requiring attention</small></div><div class="timeline-item">Follow the workflow<small>Bank decisions and document reviews remain recorded separately</small></div></div></div></div><div class="card" style="margin-top:16px"><h2>Message history</h2>${table(['Trade','From','To','Message','Date'],rows)}</div>`;
 $('#messageForm').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target)),to=recipients.find(u=>u.id===d.to);if(!trades.some(t=>t.id===d.tradeId)||!to){toast('Select a valid trade and recipient');return}let m={id:uid('MSG'),tradeId:d.tradeId,from:current.id,to:to.id,fromName:current.name,toName:to.name,message:d.message,time:now()};db.conversations.unshift(m);notify(to.id,'New message about trade '+d.tradeId+' from '+current.name);log('Message sent',d.tradeId+' to '+to.email);save(db);pageCommunications();toast('Message sent')};
}
function pageDocumentReview(){
 if(!['Banker','Admin'].includes(current.role)){location.href='documents.html';return}
 const allowedTradeIds=new Set(visibleTrades().map(t=>t.id));
 const reviewableDocs=db.documents.filter(d=>!d.superseded&&d.documentType!=='bank-issued'&&(current.role==='Admin'||allowedTradeIds.has(d.tradeId)));
 const rows=reviewableDocs.map(d=>`<tr><td><b>${safe(d.name)}</b></td><td>${safe(d.tradeId)}</td><td>${safe(d.category)}</td><td>${statusBadge(d.reviewStatus||'Pending')}</td><td>${safe(d.remarks||'—')}</td><td><div class="doc-actions"><button class="small secondary" data-download-doc="${safe(d.id)}">Download</button><button class="small" data-review="${safe(d.id)}">Open &amp; review</button></div></td></tr>`).join('');
 $('#page-content').innerHTML=pageHead('Document verification','Open or download each submitted file before recording a review.')+
 `<div class="notice info">Both Importer and Exporter must submit their trade documents. Review every actual uploaded file, then choose Verified, Rejected or Correction required. A document cannot be verified until you have opened or downloaded it.</div><div class="card doc-review-card">${reviewableDocs.length?table(['Document','Trade reference','Category','Review status','Remarks','Actions'],rows):'<div class="empty-state"><h3>No documents submitted yet</h3><p>Documents uploaded against applications assigned to you will appear here.</p></div>'}</div>`;
 const getDoc=id=>db.documents.find(x=>x.id===id&&!x.superseded);
 const downloadDoc=d=>{
  if(!d?.data){toast('The stored file data is unavailable. Ask the importer to upload the document again.');return}
  downloadStoredDocument(d);
  d.openedBy=current.email;d.openedAt=now();d.reviewFileAccessed=true;save(db);
 };
 $$('[data-download-doc]').forEach(b=>b.onclick=()=>downloadDoc(getDoc(b.dataset.downloadDoc)));
 $$('[data-review]').forEach(b=>b.onclick=()=>{
  let d=getDoc(b.dataset.review),relatedTrade=db.trades.find(t=>t.id===d?.tradeId);
  if(!d||!relatedTrade||(current.role==='Banker'&&relatedTrade.assignedBankerId!==current.id)){toast('You are not authorised to review this document.');return}
  const data=d.data||'',mime=(data.match(/^data:([^;,]+)/)||[])[1]||'';
  let preview='';
  if(data&&mime==='application/pdf')preview=`<iframe class="document-preview-frame" title="PDF document preview" src="${data}"></iframe>`;
  else if(data&&mime.startsWith('image/'))preview=`<img class="document-preview-image" src="${data}" alt="Uploaded document preview">`;
  else preview=`<div class="document-preview-placeholder"><b>Preview not available in browser</b><p>This file type may need its original application. Download the file to inspect it before making a decision.</p></div>`;
  showModal('Review submitted document',`<div class="document-review-meta"><b>${safe(d.name)}</b><span>${safe(d.tradeId)} · ${safe(d.category)} · ${safe(d.size||'')}</span></div><div class="document-preview">${preview}</div><div class="document-download-row"><span>Inspect the original uploaded file before reviewing.</span><button type="button" class="small secondary" id="downloadCurrentDoc">Download original</button></div><div class="field"><label for="docDecision">Verification decision</label><select id="docDecision" required><option value="">Choose a decision</option><option ${d.reviewStatus==='Verified'?'selected':''} value="Verified">Verified</option><option ${d.reviewStatus==='Rejected'?'selected':''} value="Rejected">Rejected</option><option ${d.reviewStatus==='Correction required'?'selected':''} value="Correction required">Correction required</option></select></div><div class="field"><label for="docRemarks">Remarks (required for rejection or correction)</label><textarea id="docRemarks" rows="3" placeholder="Explain what was checked or what needs correction">${safe(d.remarks||'')}</textarea></div><button id="saveDocReview">Save review</button>`);
  $('#downloadCurrentDoc').onclick=()=>{downloadDoc(d);d.reviewFileAccessed=true};
  $('#saveDocReview').onclick=()=>{
   const decision=$('#docDecision').value,remarks=$('#docRemarks').value.trim();
   if(!decision){toast('Choose a verification decision');return}
   if(!d.reviewFileAccessed){toast('Download or open the original document before saving your review.');return}
   if(['Rejected','Correction required'].includes(decision)&&!remarks){toast('Add remarks explaining the rejection or required correction.');return}
   d.reviewStatus=decision;d.remarks=remarks;d.reviewedBy=current.email;d.reviewedAt=now();
   let t=db.trades.find(x=>x.id===d.tradeId);
   const allDocsVerified=tradeDocumentReview(d.tradeId).allVerified;
   if(t&&['Rejected','Correction required'].includes(decision)){t.status='Changes Required';t.updated=now();notifyTradeParties(t,'Document '+d.name+' requires attention: '+decision+'. '+remarks)}
   else if(t&&allDocsVerified){t.documentsVerifiedAt=now();t.documentsVerifiedBy=current.email;notify(t.importerId,'All submitted trade documents have been verified for '+t.id)}
   else if(t)notify(t.importerId,'Document '+d.name+' review: '+decision);
   addWorkflow(d.tradeId,allDocsVerified?'Documents verified':'Document review',decision+' — '+(remarks||'No remarks'));
   log('Document reviewed',d.id+' '+decision);save(db);closeModal();pageDocumentReview();toast('Document review saved');
  };
 });
}

function download(name,data,type){let blob=new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function showModal(title,body){let m=$('#modal');if(!m)return;m.querySelector('h2').textContent=title;m.querySelector('.modal-body').innerHTML=body;m.hidden=false;m.classList.add('show')}
function closeModal(){let m=$('#modal');if(m){m.classList.remove('show');m.hidden=true}}
function applyTheme(theme){document.documentElement.dataset.theme=theme;localStorage.setItem('fyntrix_theme',theme);$$('#themeToggle').forEach(b=>{b.innerHTML=theme==='dark'?'☀ <span>Light mode</span>':'☾ <span>Dark mode</span>';b.setAttribute('aria-label',theme==='dark'?'Switch to light theme':'Switch to dark theme')})}
function wireThemeToggle(){applyTheme(localStorage.getItem('fyntrix_theme')||'light');$$('#themeToggle').forEach(b=>b.onclick=()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'))}
function wirePasswordToggles(){document.addEventListener('click',e=>{const b=e.target.closest('[data-toggle-password]');if(!b)return;const input=document.getElementById(b.dataset.togglePassword);if(!input)return;const show=input.type==='password';input.type=show?'text':'password';b.innerHTML=show?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1 0 1.9-.2 2.7-.5"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';b.setAttribute('aria-label',show?'Hide password':'Show password')})}
function init(){wireThemeToggle();wirePasswordToggles();if(path==='index.html'||path==='register.html'){authInit();return}if(!requireRole())return;layout();let routes={'overview.html':pageOverview,'approvals.html':pageApprovals,'users.html':pageUsers,'new-trade.html':pageNewTrade,'applications.html':pageApplications,'documents.html':pageDocuments,'instruments.html':pageInstruments,'payments.html':pagePayments,'claims.html':pageClaims,'shipments.html':pageShipments,'notifications.html':pageNotifications,'profile.html':pageProfile,'reports.html':pageReports,'audit.html':pageAudit,'transaction-history.html':pageTransactionHistory,'workflow.html':pageWorkflow,'communications.html':pageCommunications,'document-review.html':pageDocumentReview};(routes[path]||pageOverview)();$('#modalClose')?.addEventListener('click',closeModal);$('#modal')?.addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});}
function authInit(){if(path==='index.html'&&current){location.href='overview.html';return}let form=$('#loginForm');if(form){const remembered=localStorage.getItem('fyntrix_remembered_email');if(remembered){form.email.value=remembered;const remember=$('#rememberMe');if(remember)remember.checked=true}form.onsubmit=e=>{e.preventDefault();let email=form.email.value.trim().toLowerCase(),pass=form.password.value,u=db.users.find(x=>x.email.toLowerCase()===email&&x.password===pass);let msg=$('#authMessage');if(!u){msg.innerHTML='<div class="notice error">Invalid email or password.</div>';return}if(u.status!=='Approved'){msg.innerHTML=`<div class="notice error">Your account status is ${safe(u.status)}. ${u.status==='Pending'?'Please wait for Admin approval.':'Contact the administrator.'}</div>`;return}const remember=$('#rememberMe');if(remember?.checked)localStorage.setItem('fyntrix_remembered_email',email);else localStorage.removeItem('fyntrix_remembered_email');current=u;sessionStorage.setItem('fintrix_session',JSON.stringify(u));log('Login');location.href='overview.html'}};
let forgot=$('#forgotPassword');if(forgot)forgot.onclick=()=>{const msg=$('#authMessage');msg.innerHTML='<div class="notice">Password reset is managed by your administrator in this LocalStorage demo. Ask the administrator to update your account password.</div>'};
let reg=$('#registerForm');if(reg)reg.onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(reg));d.email=d.email.trim().toLowerCase();d.name=d.name.trim();if(d.password.length<8){$('#authMessage').innerHTML='<div class="notice error">Password must contain at least 8 characters.</div>';return}if(!['Importer','Exporter','Banker'].includes(d.role)){toast('Choose a valid account role');return}if(d.password!==d.confirmPassword){$('#authMessage').innerHTML='<div class="notice error">Passwords do not match.</div>';return}if(db.users.some(u=>u.email.toLowerCase()===d.email.toLowerCase())){$('#authMessage').innerHTML='<div class="notice error">This email is already registered.</div>';return}let u={id:uid('USR'),name:d.name,email:d.email,password:d.password,role:d.role,status:'Pending',created:now()};db.users.push(u);db.notifications.filter(n=>!n.userId&&n.recipientEmail===u.email).forEach(n=>{n.userId=u.id;n.pendingRegistration=false});notify(db.users.find(x=>x.role==='Admin').id,'New registration awaiting approval: '+u.email);save(db);$('#authMessage').innerHTML='<div class="notice success">Registration submitted. Admin approval is required before login.</div>';reg.reset()};
}
document.addEventListener('DOMContentLoaded',init);
window.FinTrix={closeModal};
})();

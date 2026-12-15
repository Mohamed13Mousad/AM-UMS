/* UAT additions: report snapshots, release cache, bulk AI with explicit provider. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RELEASE_KEY='aam_confluence_release_cache_v1';
function releases(){try{return JSON.parse(localStorage.getItem(RELEASE_KEY)||'{}').releases||[]}catch{return []}}
function reportGroups(){return [
 ['Test Cases',DB.testCases||[],['Passed','Failed','Pending','In Progress','Blocked']],
 ['Bug Tracker',DB.bugs||[],['Open','In Progress','Resolved','Closed','Reopened']],
 ['Release Notes',releases(),['Released','Planned','Draft']]
]}
function downloadCSV(name,rows){
 const keys=[...new Set(rows.flatMap(x=>Object.keys(x)))];
 const csv=[keys.join(','),...rows.map(r=>keys.map(k=>'"'+String(typeof r[k]==='object'?JSON.stringify(r[k]??''):r[k]??'').replace(/"/g,'""')+'"').join(','))].join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const SUMMARY_REFRESH_KEY='aam_reports_last_refresh';
function summaryTimestamp(){return localStorage.getItem(SUMMARY_REFRESH_KEY)||'';}
function prettyTimestamp(value){if(!value)return 'Not refreshed yet';const date=new Date(value);return Number.isNaN(date.getTime())?'Not available':date.toLocaleString();}
window.initSummaryReports=function(){
 const section=$('page-reports');if(!section||$('uatSummaryReports'))return;
 const header=document.createElement('div');header.className='uat-report-toolbar';header.innerHTML='<button type="button" class="btn-primary" id="refreshAllReports"><i class="fas fa-rotate"></i> Refresh All</button><span id="allReportsLastRefresh" aria-live="polite"></span>';
 const host=document.createElement('div');host.id='uatSummaryReports';section.prepend(host);section.prepend(header);
 $('refreshAllReports').addEventListener('click',()=>{
   const stamp=new Date().toISOString();localStorage.setItem(SUMMARY_REFRESH_KEY,stamp);
   renderSummaryReports();
 });
 section.addEventListener('click',e=>{const b=e.target.closest('[data-report-export]');if(!b)return;const i=Number(b.dataset.reportExport);const group=reportGroups()[i];if(group)downloadCSV(group[0].replace(/ /g,'_'),group[1]);});
};
window.renderSummaryReports=function(){
 const host=$('uatSummaryReports');if(!host)return;
 const updated=$('allReportsLastRefresh');if(updated)updated.textContent='Last refreshed: '+prettyTimestamp(summaryTimestamp());
 host.innerHTML=reportGroups().map(([name,items,states],i)=>{
  const last=items.map(x=>x.updatedAt||x.createdAt||x.date||'').filter(Boolean).sort().at(-1)||'';
  const values=states.map(st=>items.filter(x=>x.status===st).length);
  return `<section class="uat-summary"><h3>${esc(name)}</h3><div class="uat-table-scroll"><table class="uat-summary-table"><thead><tr><th colspan="${states.length+1}">${esc(name)}</th></tr><tr>${states.map(st=>`<th>${esc(st)}</th>`).join('')}<th>Total</th></tr></thead><tbody><tr>${values.map(v=>`<td>${v}</td>`).join('')}<td class="uat-total">${items.length}</td></tr></tbody></table></div><p class="uat-source-update">Latest record update: ${last?prettyTimestamp(last):'Not available'}</p><button class="btn-secondary" data-report-export="${i}">Download ${esc(name)} CSV</button></section>`;
 }).join('');
};
const previousNavigate=window.navigateTo;
// Defined in app.js later; page rendering calls renderSummaryReports via reports.js hook below.
const oldRender=window.generateReport;
function initBulk(){
 $('bulkAiBtn')?.addEventListener('click',()=>{
  if(!hasPermission('create_tc')){showToast('No permission','error');return;}
  openModal('Bulk AI Test Cases',`<label>AI Provider</label><select id="bulkProvider" class="form-input"><option value="gemini">Gemini</option><option value="copilot">Microsoft Copilot</option></select><label>Project</label><input id="bulkProject" class="form-input" value="Payments"><label>Number of Test Cases (1-50)</label><input id="bulkCount" type="number" min="1" max="50" value="5" class="form-input"><label>Requirement / UAT Note</label><textarea id="bulkNote" class="form-input" rows="6"></textarea><div id="bulkResult" aria-live="polite"></div>`, `<button class="btn-primary" id="bulkGenerate">Generate</button><button class="btn-secondary" id="bulkSave" disabled>Save All</button>`);
  let pending=[];
  $('bulkGenerate')?.addEventListener('click',async()=>{
   const provider=$('bulkProvider').value, count=Math.max(1,Math.min(50,Number($('bulkCount').value)||5));
   const note=$('bulkNote').value.trim(),project=$('bulkProject').value.trim()||'General';
   if(!note){showToast('Enter a requirement','error');return;}
   $('bulkResult').textContent='Generating...';
   try{
    const res=await fetch('/api/bulk-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider,count,note,project})});
    const result=await res.json();if(!res.ok)throw Error(result.message||'AI unavailable');
    pending=(Array.isArray(result.testCases)?result.testCases:[]).slice(0,count).map(tc=>({...tc,module:project}));
    $('bulkResult').innerHTML=`<p>${pending.length} cases ready. Review before saving.</p>`+pending.map((tc,i)=>`<label style="display:block;margin:.5rem 0"><input type="checkbox" data-bulk-select="${i}" checked> ${esc(tc.title||'Untitled')}</label>`).join('');
    $('bulkSave').disabled=!pending.length;
   }catch(err){$('bulkResult').textContent=err.message;}
  });
  $('bulkSave')?.addEventListener('click',()=>{
   const selected=[...document.querySelectorAll('[data-bulk-select]:checked')].map(el=>pending[Number(el.dataset.bulkSelect)]).filter(Boolean);
   if(!selected.length)return;
   const group='AI-'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
   selected.forEach(tc=>DB.testCases.push({id:'TC-'+crypto.randomUUID().slice(0,8).toUpperCase(),groupId:group,title:tc.title||'Untitled',module:tc.module||'General',priority:tc.priority||'Medium',status:'Pending',assignedTo:'',description:tc.description||'',preconditions:tc.preconditions||'',steps:Array.isArray(tc.steps)?tc.steps:[],expectedResult:tc.expectedResult||tc.expected_result||'',actualResult:'',environment:'UAT',version:'',createdBy:currentUser()?.id||'',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}));
   saveDB();closeModal();renderTestCases();showToast(`${selected.length} test cases saved in ${group}`,'success');
  });
 });
}
window.initUATExtensions=function(){initBulk();};
window.renderReleaseNotes=function(){
 const list=$('releaseList');if(!list)return;
 const q=($('releaseSearch')?.value||'').toLowerCase();const rows=releases().filter(x=>(x.title||'').toLowerCase().includes(q));
 list.innerHTML=rows.map(x=>`<div class="uat-summary"><strong>${esc(x.title)}</strong> <span>${esc(x.version||'')}</span><button class="btn-secondary" data-rel="${esc(x.id)}">View</button></div>`).join('')||'<p>No cached releases. Sync requires Confluence connection.</p>';
 list.querySelectorAll('[data-rel]').forEach(b=>b.addEventListener('click',()=>{const x=rows.find(r=>String(r.id)===b.dataset.rel);if(x)$('releaseDetails').textContent=x.content||'No readable text';}));
};
window.initReleaseNotes=function(){
 $('releaseSearch')?.addEventListener('input',renderReleaseNotes);
 const isLocal=window.location.hostname==='localhost'||window.location.hostname==='127.0.0.1';
 const cached=releases();
 const status=$('releaseSyncStatus');
 if(status){
  status.textContent=cached.length
   ? `${cached.length} cached release${cached.length===1?'':'s'} available`
   : (isLocal?'No cached releases. Connect Confluence to sync.':'Confluence sync requires the local UAT backend.');
 }
 $('releaseSync')?.addEventListener('click',async()=>{
  if(!isLocal){
   if(status) status.textContent='Confluence sync is unavailable in Offline (Local Mode). Run the local backend and configure Confluence credentials.';
   return;
  }
  if(status) status.textContent='Syncing...';
  try{
   const r=await fetch('/api/confluence/sync',{method:'POST',headers:{'Accept':'application/json'}});
   const contentType=r.headers.get('content-type')||'';
   if(!contentType.includes('application/json'))throw Error('The local UAT backend is unavailable');
   const data=await r.json();
   if(!r.ok||!data.success)throw Error(data.message||'Sync failed');
   localStorage.setItem(RELEASE_KEY,JSON.stringify(data));renderReleaseNotes();renderSummaryReports();
   if(status) status.textContent=`Synced ${data.releases.length} releases`;
  }catch(e){
   if(status) status.textContent=cached.length
    ? `Offline cache retained. ${e.message}`
    : `Sync unavailable: ${e.message}`;
  }
 });
};
})();

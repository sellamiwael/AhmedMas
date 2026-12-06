/* Statistiques issues des dossiers existants (aucune donnée supplémentaire). */
const reportISO = date => {
 const s = String(date || '');
 const iso = /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : toISO(s);
 if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
 const d = new Date(iso+'T00:00:00Z');
 return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === iso ? iso : '';
};
const reportShift = (iso, days) => {
 const d = new Date(iso+'T00:00:00Z');
 d.setUTCDate(d.getUTCDate()+days);
 return d.toISOString().slice(0,10);
};
const reportMonth = iso => iso.slice(0,7)+'-01';
const reportWeek = iso => reportShift(iso,-((new Date(iso+'T00:00:00Z').getUTCDay()+6)%7));
const reportNextMonth = iso => {
 const d=new Date(reportMonth(iso)+'T00:00:00Z');
 d.setUTCMonth(d.getUTCMonth()+1);
 return d.toISOString().slice(0,10);
};
const reportKey = (date, group) => group==='week'?reportWeek(date):group==='month'?reportMonth(date):date;
const reportNext = (date,group) => group==='month'?reportNextMonth(date):reportShift(date,group==='week'?7:1);
const reportLabel = (key,group) => group==='week' ? toFR(key)+' – '+toFR(reportShift(key,6)) : group==='month' ? new Date(key+'T00:00:00Z').toLocaleDateString('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'}) : toFR(key);
const reportMills = n => Math.round(Number(n)*1000);
const reportMoney = n => fmt(n/1000);
function reportRecords(mode){
 return jobs.filter(j=>mode==='revenue'?!!j.invoice:j.status==='Terminée').map(j=>{
  const inv=mode==='revenue'?invoiceFor(j):null;
  return {job:j,date:reportISO(inv?inv.date:j.date),inv};
 }).filter(r=>r.date);
}
function reportBounds(records,preset,now=todayISO()){
 if(preset==='today')return [now,now];
 if(preset==='week'){const m=reportWeek(now);return [m,reportShift(m,6)];}
 if(preset==='month')return [reportMonth(now),reportShift(reportNextMonth(now),-1)];
 const dates=records.map(r=>r.date).sort();return [dates[0]||now,dates.at(-1)||now];
}
function reportAggregate(records,start,end,group,mode){
 const selected=records.filter(r=>r.date>=start&&r.date<=end);
 const make=key=>({key,vehicles:new Set(),count:0,unbilled:0,ht:0,ttc:0,paid:0,unpaid:0});
 const buckets=new Map(), summary=make(''), types=new Map();
 function add(b,r){
  b.count++;b.vehicles.add(r.job.vid);
  if(r.inv){b.ht+=reportMills(r.inv.ht);b.ttc+=reportMills(r.inv.ttc);b[r.inv.status==='Payée'?'paid':'unpaid']+=reportMills(r.inv.ttc);}
  else if(!r.job.invoice)b.unbilled++;
 }
 for(const r of selected){
  const key=reportKey(r.date,group);
  if(!buckets.has(key))buckets.set(key,make(key));
  add(buckets.get(key),r);add(summary,r);
  if(mode==='activity'){
   const unique=new Set(r.job.lignes.map(l=>l[3]||r.job.type||'Autre'));
   for(const type of unique)types.set(type,(types.get(type)||0)+1);
  }
 }
 // Include idle dates for ordinary reporting periods; bound work for very long histories.
 const days=(new Date(end+'T00:00:00Z')-new Date(start+'T00:00:00Z'))/86400000;
 const omitEmpty=group==='day'?days>366:group==='week'?days>366*7:days>366*30;
 if(!omitEmpty)for(let k=reportKey(start,group);k<=end;k=reportNext(k,group))if(!buckets.has(k))buckets.set(k,make(k));
 return {summary,buckets:[...buckets.values()].sort((a,b)=>a.key.localeCompare(b.key)),types:[...types].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),omitEmpty};
}
function reportBars(rows,format){
 if(!rows.length)return '<p class="empty">Aucune donnée sur cette période.</p>';
 const max=Math.max(0,...rows.map(r=>r.value));
 return '<div class="report-bar-list">'+rows.map(r=>'<div class="report-bar-row"><span class="report-bar-label">'+esc(r.label)+'</span><div class="report-bar-track" aria-hidden="true">'+(r.value>0?'<div class="report-bar-fill" style="width:'+Math.max(0,Math.min(100,100*r.value/max)).toFixed(3)+'%"></div>':'')+'</div><span class="report-bar-value">'+esc(format(r.value))+'</span></div>').join('')+'</div>';
}
function reportExportCSV(headers,rows,name){
 const encode=v=>'"'+String(v).replace(/"/g,'""')+'"';
 const content='\uFEFF'+[headers,...rows].map(row=>row.map(encode).join(';')).join('\r\n');
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
 a.href=url;a.download=name+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function renderStatistics(mode){
 const revenue=mode==='revenue',records=reportRecords(mode),period=$('period'),from=$('date-from'),to=$('date-to'),group=$('grouping'),exportBtn=$('export-csv');
 let exportHeaders=[],exportRows=[];
 const num=n=>(n/1000).toFixed(3).replace('.',',');
 function refresh(){
  const start=reportISO(from.value),end=reportISO(to.value),g=group.value;
  if(!start||!end||start>end){
   $('period-caption').textContent='Choisissez une date de début et une date de fin valides.';
   $('report-stats').innerHTML='';$('report-chart').innerHTML='<p class="empty">Période invalide.</p>';$('report-table').innerHTML='';$('chart-caption').textContent='';$('table-caption').textContent='';
   if(!revenue)$('type-breakdown').innerHTML='';exportBtn.disabled=true;return;
  }
  const {summary:s,buckets,types,omitEmpty}=reportAggregate(records,start,end,g,mode);
  $('period-caption').textContent='Du '+toFR(start)+' au '+toFR(end)+' inclus.';
  $('report-stats').innerHTML=revenue?
   stat('Total facturé TTC',reportMoney(s.ttc),'Toutes les factures émises')+stat('Total facturé HT',reportMoney(s.ht),'Hors taxes')+stat('Factures payées',reportMoney(s.paid),'Statut payé à ce jour')+stat('Reste à payer',reportMoney(s.unpaid),'Factures non payées')+stat('Nombre de factures',s.count,'Factures validées')+stat('Panier moyen TTC',reportMoney(s.count?Math.round(s.ttc/s.count):0),'Montant moyen par facture'):
   stat('Véhicules réparés',s.vehicles.size,'Véhicules distincts sur la période')+stat('Interventions terminées',s.count,'Toutes les interventions réalisées')+stat('À facturer',s.unbilled,'Interventions terminées sans facture');
  const chartRows=buckets.slice(-14);
  $('chart-caption').textContent=buckets.length>14?'14 dernières lignes · détail complet ci-dessous':'Période sélectionnée';
  $('report-chart').innerHTML=reportBars(chartRows.map(b=>({label:reportLabel(b.key,g),value:revenue?b.ttc:b.vehicles.size})),revenue?reportMoney:String);
  const dateHead=g==='day'?'Date':g==='week'?'Semaine (lun. – dim.)':'Mois';
  const headings=revenue?[dateHead,'Factures','Total HT','Total TTC','Payé TTC','À payer TTC']:[dateHead,'Véhicules distincts','Interventions terminées','À facturer'];
  $('report-table').innerHTML=table(headings,buckets.map(b=>tr(revenue?[esc(reportLabel(b.key,g)),b.count,reportMoney(b.ht),reportMoney(b.ttc),reportMoney(b.paid),reportMoney(b.unpaid)]:[esc(reportLabel(b.key,g)),b.vehicles.size,b.count,b.unbilled])));
  $('table-caption').textContent=(omitEmpty?'Pour cette longue période, seules les lignes avec activité sont affichées. ':'')+(revenue?'Les montants sont exprimés en dinars tunisiens (DT).':'Un même véhicule peut apparaître sur plusieurs lignes. Le total de véhicules distincts sur la période n’est donc pas la somme de ces lignes.');
  if(!revenue)$('type-breakdown').innerHTML=reportBars(types.map(([label,value])=>({label,value})),String);
  exportHeaders=revenue?[dateHead,'Factures','Total HT (DT)','Total TTC (DT)','Payé TTC (DT)','À payer TTC (DT)']:headings;
  exportRows=buckets.map(b=>revenue?[reportLabel(b.key,g),b.count,num(b.ht),num(b.ttc),num(b.paid),num(b.unpaid)]:[reportLabel(b.key,g),b.vehicles.size,b.count,b.unbilled]);
  exportBtn.disabled=!buckets.length;
 }
 function preset(){if(period.value!=='custom'){[from.value,to.value]=reportBounds(records,period.value);syncFrenchDate(from);syncFrenchDate(to);}refresh();}
 period.addEventListener('change',preset);group.addEventListener('change',refresh);
 for(const el of [from,to])el.addEventListener('change',()=>{period.value='custom';refresh();});
 exportBtn.addEventListener('click',()=>reportExportCSV(exportHeaders,exportRows,(revenue?'chiffre-affaires':'activite-atelier')+'_'+from.value+'_'+to.value));
 preset();installFrenchDates();
}

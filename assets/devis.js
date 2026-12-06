/* Devis autonomes : aucun montant n'entre dans le chiffre d'affaires des factures. */
const devis=Array.isArray(db.devis)?db.devis:(db.devis=[]);
const quoteStatuses=['Brouillon','Envoyé','Accepté','Refusé'];
function quoteBadge(status){return '<span class="badge '+({'Brouillon':'blue','Envoyé':'orange','Accepté':'green','Refusé':''}[status]||'')+'">'+esc(status)+'</span>';}
function quoteNumber(date){
 const prefix='DEV-'+date.slice(0,4)+'-';
 const max=devis.reduce((n,d)=>d.id.startsWith(prefix)&&/^\d+$/.test(d.id.slice(prefix.length))?Math.max(n,Number(d.id.slice(prefix.length))):n,0);
 return prefix+String(max+1).padStart(3,'0');
}
function quoteFind(id){return devis.find(d=>d.id===id);}
function quoteFor(d){return {num:d.id,date:d.date,status:d.status,tva:.19,lignes:d.lignes,...documentAmounts(d.lignes)};}
function renderQuoteForm(edit){
 const record=edit?quoteFind(q.get('devis')):null,form=$('edit-form'),fields=$('fields'),message=$('form-message');
 if((edit&&!record)||!cars.length){fields.innerHTML='<p class="empty">'+(edit?'Devis introuvable.':'Ajoutez d’abord un véhicule.')+'</p>';disableSubmit(form);return;}
 const linked=record?findJob(record.jobId):findJob(q.get('intervention'));
 const initialVid=record?.vid||linked?.vid||findCar(q.get('vehicule'))?.id||'';
 if(record&&!findCar(record.vid)){fields.innerHTML='<p class="notice wide">Le véhicule associé a été supprimé. Ce devis reste consultable et imprimable.</p>';disableSubmit(form);return;}
 fields.innerHTML=formSelect('quote-vehicle','Véhicule *',cars.map(v=>[v.id,carName(v)+' · '+v.plaque+' · '+clientOf(v).nom]))+
  '<label for="quote-job">Intervention associée (facultatif)<select id="quote-job"></select></label>'+
  formInput('quote-num','Numéro de devis (automatique)',record?.id||quoteNumber(todayISO()),'readonly')+
  formInput('quote-date','Date du devis *',toISO(record?.date)||todayISO(),'type="date" required')+
  formSelect('quote-status','Statut du devis *',quoteStatuses.map(s=>[s,s]))+
  '<div class="notice wide" id="quote-client" aria-live="polite"></div>'+invoiceEntryMarkup();
 $('quote-vehicle').value=initialVid;$('quote-status').value=record?.status||'Brouillon';
 const editor=invoiceLineEditor(record?.lignes||linked?.lignes||[]);
 function related(jobId=''){
  const v=findCar(val('quote-vehicle'));
  $('quote-job').innerHTML='<option value="">Aucune intervention</option>'+jobs.filter(j=>j.vid===v?.id).map(j=>'<option value="'+esc(j.id)+'">'+esc(j.id+' · '+j.type+' · '+j.date)+'</option>').join('');
  $('quote-job').value=jobs.some(j=>j.id===jobId&&j.vid===v?.id)?jobId:'';
  $('quote-client').textContent=v?clientOf(v).nom+' · '+carName(v)+' · '+v.plaque:'Choisissez un véhicule.';
 }
 related(linked?.id||'');
 enhanceLookupSelect('quote-vehicle','vehicle','Immatriculation, modèle, client…');
 const jobLookup=enhanceLookupSelect('quote-job','job','Aucune intervention');
 $('quote-vehicle').addEventListener('change',()=>{related();jobLookup.sync();});
 $('quote-job').addEventListener('change',()=>{const j=findJob(val('quote-job'));if(j)editor.reset(j.lignes);});
 $('quote-date').addEventListener('change',()=>{if(!record)$('quote-num').value=quoteNumber(val('quote-date')||todayISO());});
 if(record)$('cancel').href='devis/devis.html?devis='+encodeURIComponent(record.id);
 form.addEventListener('submit',e=>{
  e.preventDefault();message.textContent='';
  const v=findCar(val('quote-vehicle')),date=val('quote-date'),status=val('quote-status'),lignes=editor.read(),jobId=val('quote-job'),j=findJob(jobId);
  if(!v||!date||!quoteStatuses.includes(status)||!lignes||(jobId&&(!j||j.vid!==v.id))){message.textContent='Complétez les informations et les lignes du devis.';return;}
  const item={id:record?.id||quoteNumber(date),vid:v.id,jobId:jobId||null,date:toFR(date),status,lignes,
   snapshot:{client:{...clientOf(v)},vehicle:{...v},km:j?.km??v.km,type:j?.type||interventionTypes(lignes)}};
  if(record)Object.assign(record,item);else devis.push(item);
  go('devis/devis.html?devis='+encodeURIComponent(item.id));
 });
}
function quotePreview(d){
 const inv=quoteFor(d),snap=d.snapshot,c=snap.client,v=snap.vehicle;
 return '<div class="invoice-heading">'+invoiceIssuerMarkup()+'<div class="invoice-reference"><h2>DEVIS</h2><div class="primary">'+esc(d.id)+'</div><div class="sub">Date : '+esc(d.date)+'</div><div style="margin-top:8px">'+quoteBadge(d.status)+'</div></div></div>'+
 '<div class="invoice-address"><div><div class="tag">Client</div><strong>'+esc(c.nom)+'</strong><br>Tél. : '+esc(c.tel||'—')+(c.tel2?'<br>Tél. 2 : '+esc(c.tel2):'')+'<br>Réf. '+esc(c.id)+'</div><div><div class="tag">Véhicule / Intervention</div><strong>'+esc(carName(v))+'</strong><br>Immatriculation : '+esc(v.plaque)+'<br>Kilométrage : '+km(Number(snap.km)||0)+'<br>'+esc([d.jobId,snap.type].filter(Boolean).join(' · '))+'</div></div>'+
 groupedInvoiceMarkup(inv)+'<div class="invoice-note">Offre de prix — ne constitue pas une facture. Taux de TVA illustratif.</div>';
}
function makeQuotePDF(d){
 const inv=quoteFor(d),snap=d.snapshot;
 return workshopDocumentPDF({number:d.id,date:d.date,title:'DEVIS',client:snap.client,vehicle:snap.vehicle,jobId:d.jobId||'Sans intervention associée',mileage:snap.km,status:d.status,groups:invoiceGroups(inv).map(g=>({...g,lines:g.lines.map(l=>({designation:l[0],quantity:Number(l[1]),price:Number(l[2]),type:l[3],discount:lineDiscount(l),reference:lineReference(l)}))})),summary:inv});
}
function downloadQuotePDF(d){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([makeQuotePDF(d)],{type:'application/pdf'}));
 a.href=url;a.download='Vector-Mecanic-'+d.id+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function renderQuotes(){
 let chosen=null;
 function list(){
  const term=$('quote-search').value;
  $('stats').innerHTML=stat('Devis enregistrés',devis.length,'Toutes les offres')+stat('Devis acceptés',devis.filter(d=>d.status==='Accepté').length,'Offres approuvées')+stat('Montant des devis TTC',fmt(devis.reduce((s,d)=>s+quoteFor(d).ttc,0)),'Montant estimé, non facturé');
  $('quote-list').innerHTML=table(['Devis','Client / Véhicule','Date','Statut','Total TTC','Actions'],devis.filter(d=>searchMatch([d.id,d.snapshot.client.nom,d.snapshot.vehicle.plaque,carName(d.snapshot.vehicle),d.jobId||'',d.status].join(' '),term)).map(d=>tr([esc(d.id),inline(d.snapshot.client.nom,d.snapshot.vehicle.plaque),esc(d.date),quoteBadge(d.status),fmt(quoteFor(d).ttc),'<div class="actions-row">'+ficheButton('devis',d.id)+(findCar(d.vid)?link('Modifier','devis/modifydevis.html?devis='+encodeURIComponent(d.id)):'')+'</div>'])));
 }
 $('quote-search').addEventListener('input',list);list();
 const open=bindDossierDialog('devis',$('quote-list'),id=>{
  const d=quoteFind(id);if(!d)return false;
  chosen=d;$('devis-dialog-title').textContent=d.id;$('devis-dialog-ref').textContent='DEVIS · '+d.date;
  $('paper').innerHTML=quotePreview(d);$('print-paper').innerHTML=$('paper').innerHTML;
  const c=d.snapshot.client,v=d.snapshot.vehicle;
  $('related').innerHTML=(d.jobId?detailrow(d.snapshot.type,d.jobId,findJob(d.jobId)?link('Intervention','interventions/interventions.html?intervention='+encodeURIComponent(d.jobId)):''):'')+detailrow(carName(v),v.plaque,findCar(v.id)?link('Véhicule','vehicules/vehicules.html?vehicule='+encodeURIComponent(v.id)):'')+detailrow(c.nom,c.id,findClient(c.id)?link('Client','clients/clients.html?client='+encodeURIComponent(c.id)):'');
  return true;
 });
 $('pdf').addEventListener('click',()=>{if(chosen)downloadQuotePDF(chosen);});
 $('print').addEventListener('click',()=>{if(chosen)window.print();});
 if(quoteFind(q.get('devis')))open(q.get('devis'));
}

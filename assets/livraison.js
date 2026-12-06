/* Bon de livraison séparé de la facture ; les données sont figées à la validation. */
function deliveryNumber(date){
 const prefix='BL-'+date.slice(0,4)+'-';
 const max=jobs.reduce((n,j)=>{
  const code=String(j.delivery?.number||'');
  return code.startsWith(prefix)&&/^\d+$/.test(code.slice(prefix.length))?Math.max(n,Number(code.slice(prefix.length))):n;
 },0);
 return prefix+String(max+1).padStart(3,'0');
}
function deliverySnapshot(j,date){
 return {number:deliveryNumber(date),date:toFR(date),jobId:j.id,jobDate:j.date,client:{...clientOfJob(j)},vehicle:{...carOf(j)},lines:(j.invoiceLines||j.lignes).map(l=>({type:l[3]||j.type,designation:l[0],quantity:Number(l[1]),nature:lineNature(l),price:Number(l[2]),discount:lineDiscount(l),reference:lineReference(l)}))};
}
function deliveryGroups(d){
 return documentNatures.map(([key,label])=>({key,label,lines:d.lines.filter(l=>(l.nature||lineNature([l.designation]))===key)}));
}
function deliveryAmounts(d){
 return d.lines.every(l=>l.price!=null&&Number.isFinite(Number(l.price)))?documentAmounts(d.lines.map(l=>['',l.quantity,l.price,'',{},'',l.discount])):null;
}
function groupedDeliveryMarkup(d){
 const a=deliveryAmounts(d);
 return deliveryGroups(d).map(g=>'<section class="document-group commercial-group"><h3>'+g.label+'</h3>'+table(columnsForNature(g.key),g.lines.map(l=>commercialRow(l,g.key)))+'</section>').join('')+(a?commercialTotalsMarkup(a):'<p class="muted">Montants non enregistrés sur ce bon historique.</p>');
}
function deliveryPreview(d){
 const c=d.client,v=d.vehicle;
 return '<div class="invoice-heading">'+invoiceIssuerMarkup()+'<div><h2>BON DE LIVRAISON</h2><b>'+esc(d.number)+'</b><div class="sub">Date de remise : '+esc(d.date)+'</div></div></div><div class="invoice-address"><div><div class="tag">Client</div><strong>'+esc(c.nom)+'</strong><br>Tél. : '+esc(c.tel||'—')+(c.tel2?'<br>Tél. 2 : '+esc(c.tel2):'')+'</div><div><div class="tag">Véhicule / Intervention</div><strong>'+esc(carName(v))+'</strong><br>Immatriculation : '+esc(v.plaque)+'<br>N° de châssis : '+esc(v.chassis||'—')+'<br>'+esc(d.jobId)+' · '+esc(d.jobDate)+'</div></div>'+groupedDeliveryMarkup(d)+'<div class="delivery-signatures"><div><b>Signature de l’atelier</b></div><div><b>Signature du client</b></div></div><div class="invoice-note">Document de remise du véhicule. Ne remplace pas une facture. Prototype de démonstration.</div>';
}
function makeDeliveryPDF(d){
 return workshopDocumentPDF({number:d.number,date:d.date,title:'BON DE LIVRAISON',client:d.client,vehicle:d.vehicle,jobId:d.jobId,jobDate:d.jobDate,groups:deliveryGroups(d),summary:deliveryAmounts(d)});
}
function downloadDeliveryPDF(d){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([makeDeliveryPDF(d)],{type:'application/pdf'}));
 a.href=url;a.download='Vector-Mecanic-'+d.number+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function renderDelivery(){
 const j=findJob(q.get('intervention')),form=$('delivery-form'),paper=$('delivery-paper'),date=$('delivery-date'),actions=$('delivery-actions');
 if(!j||(!j.delivery&&j.status!=='Terminée')){
  form.hidden=true;actions.hidden=true;paper.innerHTML='<p class="empty">Sélectionnez une intervention terminée pour créer un bon de livraison.</p>';return;
 }
 $('back-job').href='interventions/interventions.html?intervention='+encodeURIComponent(j.id);
 function show(){
  if(j.delivery){
   form.hidden=true;actions.hidden=false;$('delivery-title').textContent=j.delivery.number+' · Bon de livraison validé';$('delivery-notice').textContent='Ce document est conservé séparément de la facture et peut être réimprimé.';paper.innerHTML=deliveryPreview(j.delivery);
  }else if(date.value){paper.innerHTML=deliveryPreview(deliverySnapshot(j,date.value));}
  else paper.innerHTML='<p class="empty">Choisissez la date de remise.</p>';
 }
 form.hidden=!!j.delivery;actions.hidden=!j.delivery;
 date.value=todayISO();date.addEventListener('change',show);
 form.addEventListener('submit',e=>{
  e.preventDefault();if(j.delivery||j.status!=='Terminée'||!date.value)return;
  if(!confirm('Valider ce bon de livraison ? Son contenu sera conservé.'))return;
  j.delivery=deliverySnapshot(j,date.value);persist();show();
 });
 $('delivery-pdf').addEventListener('click',()=>{if(j.delivery)downloadDeliveryPDF(j.delivery);});$('delivery-print').addEventListener('click',()=>{if(j.delivery)window.print();});show();
}

// Registre des bons validés avec accès aux interventions restant à livrer.
function renderDeliveryList(){
 const issued=jobs.filter(j=>j.delivery),eligible=jobs.filter(j=>j.status==='Terminée'&&!j.delivery);
 const list=$('delivery-list'),pending=$('delivery-eligible'),search=$('delivery-search');
 let chosen=null;
 $('stats').innerHTML=stat('Bons validés',issued.length,'Documents de remise')+stat('À préparer',eligible.length,'Interventions terminées sans bon')+stat('Véhicules livrés',new Set(issued.map(j=>j.delivery.vehicle.id)).size,'Véhicules distincts avec bon validé');
 function refresh(){
  const term=search.value;
  const shown=issued.filter(j=>searchMatch([j.delivery.number,j.delivery.client.nom,carName(j.delivery.vehicle),j.delivery.vehicle.plaque,j.id,j.delivery.date].join(' '),term));
  list.innerHTML=table(['Bon de livraison','Client / Véhicule','Date de remise','Intervention','Actions'],shown.map(j=>{
   const d=j.delivery;
   return tr([esc(d.number),inline(d.client.nom,carName(d.vehicle)+' · '+d.vehicle.plaque),esc(d.date),esc(d.jobId),'<div class="actions-row">'+ficheButton('livraison',j.id)+'<button class="outline small" type="button" data-delivery-pdf="'+esc(j.id)+'">PDF</button><button class="outline small" type="button" data-delivery-print="'+esc(j.id)+'">Imprimer</button></div>']);
  }));
  pending.innerHTML=table(['Intervention','Client / Véhicule','Date','Actions'],eligible.filter(j=>searchMatch([j.id,j.type,clientOfJob(j).nom,carName(carOf(j)),carOf(j).plaque,j.date].join(' '),term)).map(j=>tr([inline(j.type,j.id),inline(clientOfJob(j).nom,carName(carOf(j))+' · '+carOf(j).plaque),esc(j.date),link('Créer le bon','interventions/bondelivraison.html?intervention='+encodeURIComponent(j.id),'orange small')])));
 }
 search.addEventListener('input',refresh);refresh();bindDeliveryPicker();
 const open=bindDossierDialog('livraison',list,id=>{
  const j=issued.find(x=>x.id===id);if(!j)return false;
  chosen=j.delivery;
  $('livraison-dialog-title').textContent=chosen.number;
  $('livraison-dialog-ref').textContent='BON DE LIVRAISON · '+chosen.date;
  $('delivery-paper').innerHTML=deliveryPreview(chosen);
  $('print-paper').innerHTML=$('delivery-paper').innerHTML;
  $('delivery-related').innerHTML=detailrow(j.type,j.id,link('Intervention','interventions/interventions.html?intervention='+encodeURIComponent(j.id)))+detailrow(carName(chosen.vehicle),chosen.vehicle.plaque,link('Véhicule','vehicules/vehicules.html?vehicule='+encodeURIComponent(chosen.vehicle.id)))+detailrow(chosen.client.nom,chosen.client.id,link('Client','clients/clients.html?client='+encodeURIComponent(chosen.client.id)))+(j.invoice?detailrow('Facture',j.invoice,link('Voir facture','factures/factures.html?intervention='+encodeURIComponent(j.id))):'');
  return true;
 });
 list.addEventListener('click',e=>{
  const pdf=e.target.closest('[data-delivery-pdf]'),print=e.target.closest('[data-delivery-print]');
  if(pdf){const j=issued.find(x=>x.id===pdf.getAttribute('data-delivery-pdf'));if(j)downloadDeliveryPDF(j.delivery);}
  if(print){const j=issued.find(x=>x.id===print.getAttribute('data-delivery-print'));if(j){open(j.id,print);window.print();}}
 });
 $('delivery-pdf').addEventListener('click',()=>{if(chosen)downloadDeliveryPDF(chosen);});
 $('delivery-print').addEventListener('click',()=>{if(chosen)window.print();});
 const requested=q.get('intervention');if(issued.some(j=>j.id===requested))open(requested);
}

// Sélecteur d'intervention : la recherche est indépendante du filtre du registre.
function deliveryPickerMatches(j,term){
 const v=carOf(j),c=clientOfJob(j);
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const parts=[j.id,j.type,j.date,j.invoice,c.nom,c.tel,c.tel2,v.marque,v.modele,v.plaque];
 const hay=norm(parts.join(' ')),query=norm(term);
 if(!query)return true;
 if(query.split(/\s+/).every(t=>hay.includes(t)))return true;
 const compact=s=>norm(s).replace(/[^a-z0-9]/g,'');
 return [j.id,j.invoice,c.tel,c.tel2,v.plaque].some(value=>compact(query).length>0&&compact(value).includes(compact(query)));
}
function bindDeliveryPicker(){
 const dialog=$('delivery-picker'),button=$('add-delivery'),close=$('delivery-picker-close'),input=$('delivery-picker-search'),results=$('delivery-picker-results'),count=$('delivery-picker-count');
 function draw(){
  const available=jobs.filter(j=>j.status==='Terminée'&&!j.delivery);
  const matching=available.filter(j=>deliveryPickerMatches(j,input.value));
  count.textContent=matching.length+' intervention'+(matching.length!==1?'s':'')+' disponible'+(matching.length!==1?'s':'')+(matching.length>50?' · 50 premiers résultats, affinez la recherche.':'');
  results.innerHTML=matching.slice(0,50).map(j=>{
   const v=carOf(j),c=clientOfJob(j);
   return '<article class="delivery-pick-card"><div class="delivery-pick-main"><div class="tag">'+esc(j.id)+' · '+esc(j.date)+'</div><strong>'+esc(j.type)+'</strong><span class="muted">Facture : '+esc(j.invoice||'Non créée')+'</span></div><div class="delivery-pick-client"><strong>'+esc(c.nom)+'</strong><span class="muted">'+esc(c.tel||'—')+'</span><span>'+esc(carName(v))+'</span>'+plate(v)+'</div>'+link('Choisir →','interventions/bondelivraison.html?intervention='+encodeURIComponent(j.id),'orange')+'</article>';
  }).join('')||'<p class="empty">'+(available.length?'Aucune intervention ne correspond à votre recherche.':'Aucune intervention terminée sans bon de livraison.')+'</p>';
 }
 button.addEventListener('click',()=>{input.value='';draw();dialog.showModal();input.focus();});
 input.addEventListener('input',draw);
 $('delivery-picker-form').addEventListener('submit',e=>{e.preventDefault();draw();input.focus();});
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>button.focus({preventScroll:true}));
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
}

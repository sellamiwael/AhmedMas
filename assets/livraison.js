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
 return {number:deliveryNumber(date),date:toFR(date),jobId:j.id,jobDate:j.date,client:{...clientOfJob(j)},vehicle:{...carOf(j)},lines:j.lignes.map(l=>({type:l[3]||j.type,designation:l[0],quantity:Number(l[1])}))};
}
function deliveryPreview(d){
 const c=d.client,v=d.vehicle;
 return '<div class="invoice-heading"><div><div class="tag">ATELIER MÉCANIQUE · SFAX</div><h2>VECTOR <span style="color:#e77d18">MECANIC</span></h2><div class="tag">Document de démonstration</div></div><div><h2>BON DE LIVRAISON</h2><b>'+esc(d.number)+'</b><div class="sub">Date de remise : '+esc(d.date)+'</div></div></div><div class="invoice-address"><div><div class="tag">Client</div><strong>'+esc(c.nom)+'</strong><br>Tél. : '+esc(c.tel||'—')+(c.tel2?'<br>Tél. 2 : '+esc(c.tel2):'')+'</div><div><div class="tag">Véhicule / Intervention</div><strong>'+esc(carName(v))+'</strong><br>Immatriculation : '+esc(v.plaque)+'<br>N° de châssis : '+esc(v.chassis||'—')+'<br>'+esc(d.jobId)+' · '+esc(d.jobDate)+'</div></div>'+table(['Type d’intervention','Pièce / prestation','Qté'],d.lines.map(l=>tr([esc(l.type),esc(l.designation),esc(l.quantity)])))+'<div class="delivery-signatures"><div><b>Signature de l’atelier</b></div><div><b>Signature du client</b></div></div><div class="invoice-note">Document de remise du véhicule, sans montant. Ne remplace pas une facture. Prototype de démonstration.</div>';
}
function makeDeliveryPDF(d){
 const commands=[],c=d.client,v=d.vehicle;
 const special={'€':128,'–':150,'—':151,'’':146,'œ':156,'Œ':140,' ':32,' ':32};
 const hex=s=>Array.from(String(s??''),ch=>(special[ch]??(ch.charCodeAt(0)<=255?ch.charCodeAt(0):63)).toString(16).padStart(2,'0')).join('').toUpperCase();
 const t=(x,y,s,size=10,bold=false,col='0.07 0.14 0.21')=>commands.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+col+' rg 1 0 0 1 '+x+' '+y+' Tm <'+hex(s)+'> Tj ET');
 const rect=(x,y,w,h,color)=>commands.push(color+' rg '+x+' '+y+' '+w+' '+h+' re f');
 const line=(x,y,w)=>rect(x,y,w,.8,'0.84 0.88 0.91');
 const wrap=(s,max)=>{const a=[];let rest=String(s??'');while(rest.length>max){let at=rest.lastIndexOf(' ',max);if(at<=0)at=max;a.push(rest.slice(0,at));rest=rest.slice(at).trim();}if(rest)a.push(rest);return a;};
 const pageHeader=()=>{rect(0,742,595,100,'0.043 0.114 0.196');rect(0,739,595,3,'1 0.58 0.17');t(40,805,'VECTOR MECANIC',23,true,'1 1 1');t(40,782,'ATELIER MÉCANIQUE · SFAX',10,false,'0.72 0.8 0.88');t(40,763,'DOCUMENT DE DÉMONSTRATION',9,true,'1 0.58 0.17');t(327,805,'BON DE LIVRAISON',17,true,'1 1 1');t(327,782,d.number,11,true,'1 1 1');t(327,765,'Date de remise : '+d.date,10,false,'0.72 0.8 0.88');};
 pageHeader();t(40,712,'CLIENT',10,true);wrap(c.nom,39).slice(0,2).forEach((x,i)=>t(40,692-i*13,x,11,true));t(40,653,'Tél. : '+(c.tel||'—'));if(c.tel2)t(40,637,'Tél. 2 : '+c.tel2);
 t(315,712,'VÉHICULE / INTERVENTION',10,true);wrap(carName(v),40).slice(0,3).forEach((x,i)=>t(315,692-i*13,x,11,true));t(315,653,'Immatriculation : '+v.plaque);t(315,637,'N° châssis : '+(v.chassis||'—'),9);t(315,621,d.jobId+' · '+d.jobDate,9);
 rect(40,585,515,25,'0.91 0.94 0.97');t(50,594,'TYPE D’INTERVENTION',9,true);t(228,594,'PIÈCE / PRESTATION',9,true);t(505,594,'QTÉ',9,true);
 let y=570;
 d.lines.forEach(l=>{
  const types=wrap(l.type,30),names=wrap(l.designation,45);
  types.forEach((x,i)=>t(50,y-i*10,x,8));names.forEach((x,i)=>t(228,y-i*10,x,9));t(505,y,l.quantity,10,true);
  const h=Math.max(1,types.length,names.length)*10+10;line(40,y-h+5,515);y-=h;
 });
 const sig=Math.min(y-20,224);t(40,sig,'Signature de l’atelier',10,true);t(315,sig,'Signature du client',10,true);line(40,sig-45,225);line(315,sig-45,240);line(40,74,515);t(40,57,'Document de remise sans montant. Ne remplace pas une facture.',9);t(40,43,'Prototype de démonstration.',8);
 const stream=commands.join('\n')+'\n';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});const xref=pdf.length;return pdf+'xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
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
 search.addEventListener('input',refresh);refresh();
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

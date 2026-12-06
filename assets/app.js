
const seed={clients:[{"id": "CL-001", "nom": "Wael Sellami", "tel": "21 399 585", "tel2": "55 812 406", "email": "wael@example.com", "ville": "Sfax", "depuis": "12/01/2026"}, {"id": "CL-002", "nom": "Morched Masmoudi", "tel": "97 858 320", "tel2": "23 674 951", "email": "morched@example.com", "ville": "Sfax", "depuis": "08/03/2026"}, {"id": "CL-003", "nom": "Fatma Masmoudi", "tel": "50 231 654", "tel2": "98 345 672", "email": "fatma@example.com", "ville": "Sfax", "depuis": "21/04/2026"}, {"id": "CL-004", "nom": "Ahmed Masmoudi", "tel": "22 000 000", "tel2": "52 716 843", "email": "ahmed@example.com", "ville": "Sfax", "depuis": "02/09/2026"}],cars:[{"id": "VH-001", "cid": "CL-001", "marque": "Volkswagen", "modele": "Polo 7", "annee": 2018, "plaque": "7816 TN 192", "km": 98500, "energie": "Essence"}, {"id": "VH-002", "cid": "CL-002", "marque": "Ford", "modele": "Focus", "annee": 2019, "plaque": "1234 TN 127", "km": 112300, "energie": "Diesel"}, {"id": "VH-003", "cid": "CL-003", "marque": "Land Rover", "modele": "Range Rover", "annee": 2021, "plaque": "RS 12345678", "km": 62000, "energie": "Diesel"}, {"id": "VH-004", "cid": "CL-004", "marque": "Ford", "modele": "Escort", "annee": 1998, "plaque": "1234 TN 64", "km": 187300, "energie": "Essence"}],jobs:[
{id:'INT-001',vid:'VH-001',date:'05/12/2026',type:'Vidange & filtres',status:'Terminée',km:98500,note:'Remplacement de l’huile moteur et du filtre à huile. Contrôle des niveaux effectué.',lignes:[['Huile moteur 5W-30 (litre)',4,25],['Filtre à huile',1,18],['Main-d’œuvre – vidange',1,35]],invoice:'FAC-2026-001',payment:'Payée'},
{id:'INT-002',vid:'VH-002',date:'06/12/2026',type:'Freinage',status:'En cours',km:112300,note:'Remplacement des plaquettes avant et contrôle des disques.',lignes:[['Jeu de plaquettes avant',1,150],['Main-d’œuvre – freinage',1,60]],invoice:null},
{id:'INT-003',vid:'VH-003',date:'04/12/2026',type:'Diagnostic électronique',status:'Terminée',km:62000,note:'Lecture des codes défauts, contrôle électronique et remise à zéro.',lignes:[['Diagnostic électronique',1,60],['Contrôle et essai',1,25]],invoice:'FAC-2026-002',payment:'À payer'},
{id:'INT-004',vid:'VH-004',date:'06/12/2026',type:'Réparation mécanique',status:'Terminée',km:187300,note:'Remplacement du kit de distribution et de la pompe à eau.',lignes:[['Kit de distribution',1,240],['Pompe à eau',1,95],['Liquide de refroidissement',2,15],['Main-d’œuvre – distribution',1,130]],invoice:null},
{id:'INT-005',vid:'VH-001',date:'07/12/2026',type:'Climatisation',status:'Planifiée',km:98500,note:'Contrôle du circuit et recherche de fuite prévue.',lignes:[['Contrôle climatisation',1,50]],invoice:null}]};
// Un devis fictif pour la première ouverture du prototype uniquement.
seed.devis=[{id:'DEV-2026-001',vid:'VH-004',jobId:null,date:'06/12/2026',status:'Brouillon',lignes:[['Kit de distribution',1,240,'Réparation mécanique',{},'piece',0,'EX-KD-001'],['Main-d’œuvre – distribution',1,130,'Réparation mécanique',{},'labour',0,'']],snapshot:{client:{...seed.clients[3]},vehicle:{...seed.cars[3]},km:seed.cars[3].km,type:'Réparation mécanique'}}];
const KEY='vector-mecanic-demo-v3';
let useHash=location.protocol==='file:';
let db;
try{if(!useHash){const saved=localStorage.getItem(KEY);if(saved)db=JSON.parse(saved);localStorage.setItem(KEY,JSON.stringify(db||seed));}}catch(e){useHash=true;}
if(useHash&&location.hash.startsWith('#vm=')){try{db=JSON.parse(decodeURIComponent(location.hash.slice(4)));}catch(e){db=null;}}
if(!db||!Array.isArray(db.clients)||!Array.isArray(db.cars)||!Array.isArray(db.jobs))db=JSON.parse(JSON.stringify(seed));
const clients=db.clients,cars=db.cars,jobs=db.jobs;

// Nature comptable distincte du type d’intervention. Les anciens libellés restent compatibles.
function lineNature(l){
 const explicit=l[5];if(explicit==='piece'||explicit==='labour')return explicit;
 const name=String(l[0]||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe');
 return /^(main[\s-]*d[’'\s-]*oeuvre|diagnostic|controle|essai|lecture|effacement|geometrie|parallelisme|reglage|montage|equilibrage|permutation|recherche|reparation|vidange|recharge|entretien|remplacement|cardonniste)\b/.test(name)?'labour':'piece';
}
function natureOptions(value){
 return '<option value="">Choisir…</option>'+[['piece','Pièces de rechange'],['labour','Main-d’œuvre']].map(([v,t])=>'<option value="'+v+'" '+(value===v?'selected':'')+'>'+t+'</option>').join('');
}
function clientSearchMatch(c,term){
 const q=String(term).trim(),digits=q.replace(/\D/g,'');
 const compact=q.toLowerCase().replace(/[^a-z0-9]/g,'');
 const plateMatch=!!compact&&cars.some(v=>v.cid===c.id&&String(v.plaque||'').toLowerCase().replace(/[^a-z0-9]/g,'').includes(compact));
 return plateMatch||searchMatch(Object.values(c).join(' '),q)||(/^[\d\s()+.-]+$/.test(q)&&!!digits&&[c.tel,c.tel2].some(p=>String(p||'').replace(/\D/g,'').includes(digits)));
}


// Montants en millimes : remise arrondie par ligne, TVA sur le total net HT.
function validDiscount(value){return value===''||value==null||(Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=100&&Math.abs(Number(value)*100-Math.round(Number(value)*100))<1e-6);}
function lineReference(l){return lineNature(l)==='piece'?String(l[7]??'').trim().slice(0,24):'';}
function lineDiscount(l){return validDiscount(l[6])?Number(l[6]||0):0;}
function lineMoney(l){
 const gross=Math.round((Number(l[1])||0)*(Number(l[2])||0)*1000);
 const discount=Math.round(gross*Math.round(lineDiscount(l)*100)/10000);
 return {gross,discount,net:gross-discount};
}
function documentAmounts(lines){
 const sums=lines.reduce((s,l)=>{const m=lineMoney(l);s.gross+=m.gross;s.discount+=m.discount;s.net+=m.net;return s;},{gross:0,discount:0,net:0});
 const tax=Math.round(sums.net*19/100);
 return {gross:sums.gross/1000,discount:sums.discount/1000,ht:sums.net/1000,tax:tax/1000,ttc:(sums.net+tax)/1000};
}
function discountLabel(value){return Number(value||0).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});}

for(const j of jobs){
 const legacyType=j.type||'Autre';
 j.lignes=j.lignes.map(l=>[l[0],l[1],l[2],l[3]||legacyType,l[4]||{},lineNature(l),lineDiscount(l),lineReference(l)]);
 if(j.invoice){j.invoiceLines=(j.invoiceLines||j.lignes).map(l=>[l[0],l[1],l[2],l.length>=4?l[3]:legacyType,l[4]||{},lineNature(l),lineDiscount(l),lineReference(l)]);if(!j.invoiceDate)j.invoiceDate=j.date;}
}
function stateHash(){return '#vm='+encodeURIComponent(JSON.stringify(db));}
function persist(){if(!useHash){try{localStorage.setItem(KEY,JSON.stringify(db));return;}catch(e){useHash=true;}}history.replaceState(null,'',location.href.split('#')[0]+stateHash());}
function urlWithState(href){return useHash?href.split('#')[0]+stateHash():href;}
function go(href){persist();location.href=new URL(urlWithState(href),document.baseURI).href;}
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||!useHash||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const href=a.getAttribute('href');if(/^(?:[a-z]+\/)*[a-z]+\.html(?:\?|$)/i.test(href)){e.preventDefault();location.href=new URL(urlWithState(href),document.baseURI).href;}});
function refreshPage(){persist();location.reload();}
function dateFr(){return toFR(todayISO());}
function nextId(prefix,arr){let n=1;while(arr.some(x=>x.id===prefix+String(n).padStart(3,'0')))n++;return prefix+String(n).padStart(3,'0');}
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search);
const findClient=id=>clients.find(c=>c.id===id), findCar=id=>cars.find(v=>v.id===id), findJob=id=>jobs.find(j=>j.id===id);
const carName=v=>v.marque+' '+v.modele, clientOf=v=>findClient(v.cid), carOf=j=>findCar(j.vid), clientOfJob=j=>clientOf(carOf(j));
function captureInvoice(j){return {client:{...clientOfJob(j)},vehicle:{...carOf(j)},km:j.km,type:j.type};}
let snapshotMigration=false;for(const j of jobs)if(j.invoice&&!j.invoiceSnapshot){j.invoiceSnapshot=captureInvoice(j);snapshotMigration=true;}
if(snapshotMigration&&!useHash)try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){useHash=true;}

const fmt=n=>Number(n).toLocaleString('fr-FR',{minimumFractionDigits:3,maximumFractionDigits:3})+' DT', km=n=>n.toLocaleString('fr-FR')+' km';
const total=j=>documentAmounts(j.lignes).ht, esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge=s=>'<span class="badge '+({'Terminée':'green','En cours':'orange','Planifiée':'blue','Payée':'green','À payer':'orange','Brouillon':'blue'}[s]||'')+'">'+esc(s)+'</span>';
const link=(name,url,kind='outline small')=>'<a class="btn '+kind+'" href="'+url+'">'+name+'</a>';
const searchMatch=(value,term)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(term.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());
const stat=(label,value,sub)=>'<div class="stat"><div class="tag">'+label+'</div><strong>'+value+'</strong><small>'+sub+'</small></div>';
const table=(head,rows)=>'<div class="tablewrap"><table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+ (rows.length?rows.join(''):'<tr><td class="empty" colspan="'+head.length+'">Aucun résultat.</td></tr>')+'</tbody></table></div>';
const tr=(cells,selected=false)=>'<tr'+(selected?' class="selected"':'')+'>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';
const inline=(p,s)=>'<span class="primary">'+esc(p)+'</span><span class="sub">'+esc(s)+'</span>';
const field=(k,v)=>'<div><span class="tag">'+k+'</span><strong>'+v+'</strong></div>';
const plate=v=>'<span class="plate">'+esc(v.plaque)+'</span>';
const detailrow=(p,s,a)=>'<div class="detail-row"><div>'+inline(p,s)+'</div>'+a+'</div>';
const filterNote=(text,url)=>'<p class="filter-note">'+text+' · <a class="back" href="'+url+'">Afficher tout</a></p>';
function ficheButton(kind,id){
 return '<button type="button" class="outline small" data-'+kind+'-fiche="'+esc(id)+'" aria-haspopup="dialog" aria-controls="'+kind+'-dialog">Fiche</button>';
}
// Shared modal behaviour: preserve the list, its filters and the scroll position.
function bindDossierDialog(kind,list,render){
 const dialog=$(kind+'-dialog'),body=$(kind+'-dialog-body'),close=$(kind+'-dialog-close');
 let trigger=null;
 function open(id,button=null){
  if(!render(id))return;
  trigger=button;
  if(!dialog.open)dialog.showModal();
  body.scrollTop=0;close.focus({preventScroll:true});
 }
 list.addEventListener('click',e=>{const b=e.target.closest('[data-'+kind+'-fiche]');if(b)open(b.getAttribute('data-'+kind+'-fiche'),b);});
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null;});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return open;
}
function disableSubmit(form){form.querySelectorAll('button[type=submit]').forEach(b=>b.disabled=true);}
function actionButtons(kind,id,view){
 const protectedRecord=kind==='client'?jobs.some(j=>(j.invoice||j.delivery)&&(carOf(j)?.cid===id||j.invoiceSnapshot?.client?.id===id||j.delivery?.client?.id===id)):kind==='vehicule'?jobs.some(j=>(j.invoice||j.delivery)&&j.vid===id):!!(findJob(id)?.invoice||findJob(id)?.delivery);
 return '<div class="actions-row">'+ficheButton(kind,id)+link('Modifier',({client:'clients/modifyclient.html',vehicule:'vehicules/modifyvehicule.html',intervention:'interventions/modifyintervention.html'})[kind]+'?'+kind+'='+id)+(protectedRecord?'<span class="sub">Document validé · suppression bloquée</span>':'<button type="button" class="danger small" data-delete="'+kind+'" data-id="'+id+'">Supprimer</button>')+'</div>';
}
function removeRecord(kind,id){
 if(kind==='intervention'||kind==='facture'){removeJobOrInvoice(kind,id);return;}
 const record=kind==='client'?findClient(id):findCar(id);if(!record)return;
 const vids=kind==='client'?cars.filter(v=>v.cid===id).map(v=>v.id):[id];
 const linked=jobs.filter(j=>vids.includes(j.vid));
 const invoices=linked.filter(j=>j.invoice||j.delivery).length;
 if(invoices||(kind==='client'&&jobs.some(j=>j.invoiceSnapshot?.client?.id===id||j.delivery?.client?.id===id))){alert('Suppression impossible : ce dossier est lié à un document validé.');return;}
 const label=kind==='client'?record.nom:carName(record);
 const extra=kind==='client'?'\nVéhicules associés : '+vids.length:'';
 if(!confirm('Supprimer définitivement du prototype : '+label+' ?'+extra+'\nInterventions liées : '+linked.length+'\nTous les dossiers non facturés liés seront également supprimés.'))return;
 if(kind==='client')clients.splice(clients.indexOf(record),1);
 for(let i=cars.length-1;i>=0;i--)if(vids.includes(cars[i].id))cars.splice(i,1);
 for(let i=jobs.length-1;i>=0;i--)if(vids.includes(jobs[i].vid))jobs.splice(i,1);
 go(kind==='client'?'clients/clients.html':'vehicules/vehicules.html');
}
function bindDelete(){document.addEventListener('click',e=>{const b=e.target.closest('button[data-delete]');if(b)removeRecord(b.dataset.delete,b.dataset.id);});}
function clientCompletedJobs(id){
 const ids=new Set(cars.filter(v=>v.cid===id).map(v=>v.id));
 return jobs.filter(j=>ids.has(j.vid)&&j.status==='Terminée').sort((a,b)=>toISO(b.date).localeCompare(toISO(a.date))||b.id.localeCompare(a.id));
}
function renderClients(){
 const dialog=$('client-dialog'),list=$('list'),search=$('search'),detail=$('detail'),close=$('client-dialog-close');
 let trigger=null;
 $('stats').innerHTML=stat('Clients',clients.length,'Fichier clients')+stat('Véhicules',cars.length,'Parc enregistré')+stat('Clients multi-véhicules',clients.filter(c=>cars.filter(v=>v.cid===c.id).length>1).length,'Plus d’un véhicule');
 function refresh(){
  const filtered=clients.filter(c=>clientSearchMatch(c,search.value));
  list.innerHTML=table(['Référence','Client','Téléphone 1','Téléphone 2','Véhicules / Immatriculations','Interventions effectuées','Actions'],filtered.map(c=>{
   const own=cars.filter(v=>v.cid===c.id),history=clientCompletedJobs(c.id);
   return tr([esc(c.id),esc(c.nom),esc(c.tel),esc(c.tel2||'—'),'<b>'+own.length+'</b>'+own.map(v=>'<div class="client-plate">'+plate(v)+'</div>').join(''),'<button type="button" class="outline small" data-client-fiche="'+esc(c.id)+'" data-client-history>Historique ('+history.length+')</button>',actionButtons('client',c.id,'clients/clients.html?client='+c.id)]);
  }));
 }
 function openClient(id,button=null){
  const chosen=findClient(id);if(!chosen)return;
  trigger=button;
  const own=cars.filter(v=>v.cid===chosen.id);
  const history=clientCompletedJobs(chosen.id);
  const historyMarkup='<section id="client-history" class="client-history"><h3>Interventions effectuées ('+history.length+')</h3>'+ (history.length?table(['Date','Véhicule / Immatriculation','Intervention','Total HT','Actions'],history.map(j=>{const v=carOf(j);return tr([esc(j.date),inline(carName(v),v.plaque),inline(j.type,j.id),fmt(total(j)),link('Détails','interventions/interventions.html?intervention='+encodeURIComponent(j.id))]);})):'<p class="muted">Aucune intervention effectuée.</p>')+'</section>';
  $('client-dialog-title').textContent=chosen.nom;
  $('client-dialog-ref').textContent='DOSSIER '+chosen.id;
  detail.innerHTML='<div class="detail-grid">'+field('Téléphone 1',esc(chosen.tel))+field('Téléphone 2',esc(chosen.tel2||'—'))+field('Client depuis',esc(chosen.depuis||'—'))+'</div><h3>Véhicules associés ('+own.length+')</h3>'+(own.length?own.map(v=>detailrow(carName(v),v.plaque+' · '+v.annee,link('Voir le véhicule','vehicules/vehicules.html?client='+chosen.id+'&vehicule='+v.id))).join(''):'<p class="muted">Aucun véhicule associé.</p>')+historyMarkup+'<div class="actions-row client-dialog-actions">'+link('Modifier le client','clients/modifyclient.html?client='+chosen.id,'outline')+link('Tous les véhicules du client →','vehicules/vehicules.html?client='+chosen.id,'outline')+link('＋ Ajouter un véhicule','vehicules/addvehicule.html?client='+chosen.id,'orange')+'</div>';
  if(!dialog.open)dialog.showModal();
  detail.scrollTop=0;
  close.focus({preventScroll:true});
 }
 search.addEventListener('input',refresh);
 list.addEventListener('click',e=>{const b=e.target.closest('[data-client-fiche]');if(b){openClient(b.dataset.clientFiche,b);if(b.hasAttribute('data-client-history'))$('client-history')?.scrollIntoView({block:'start'});}});
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(trigger?.isConnected)trigger.focus({preventScroll:true});trigger=null;});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 refresh();bindDelete();
 // Links from invoices, vehicles and edited client records also open the requested dossier immediately.
 if(q.has('client'))openClient(q.get('client'));
}
function renderCars(){
 const cid=findClient(q.get('client'))?.id||'';
 const requested=findCar(q.get('vehicule'));
 const chosen=requested&&(!cid||requested.cid===cid)?requested:null;
 $('stats').innerHTML=stat('Véhicules',cars.length,'Parc enregistré')+stat('Essence',cars.filter(v=>v.energie==='Essence').length,'Motorisations')+stat('Diesel',cars.filter(v=>v.energie==='Diesel').length,'Motorisations');
 $('owner').innerHTML='<option value="">Tous les clients</option>'+clients.map(c=>'<option value="'+c.id+'">'+esc(c.nom)+'</option>').join('');$('owner').value=cid;enhanceLookupSelect('owner','client','Tous les clients');
 function refresh(){const term=$('search').value,owner=$('owner').value;const filtered=cars.filter(v=>(!owner||v.cid===owner)&&searchMatch([v.id,carName(v),v.plaque,v.chassis||'',clientOf(v).nom].join(' '),term));$('list').innerHTML=table(['Véhicule','Immatriculation','Propriétaire','Kilométrage','Actions'],filtered.map(v=>tr([inline(carName(v),v.annee+' · '+v.energie+' · '+v.id),plate(v),'<a class="back" href="clients/clients.html?client='+v.cid+'">'+esc(clientOf(v).nom)+'</a>',km(v.km),actionButtons('vehicule',v.id,'vehicules/vehicules.html?vehicule='+v.id+(owner?'&client='+owner:'')) ])));$('add-car').href='vehicules/addvehicule.html'+(owner?'?client='+owner:'');}
 $('search').addEventListener('input',refresh);$('owner').addEventListener('change',refresh);refresh();bindDelete();
 const open=bindDossierDialog('vehicule',$('list'),id=>{
 const chosen=findCar(id);if(!chosen)return false;
 $('vehicule-dialog-title').textContent=carName(chosen);$('vehicule-dialog-ref').textContent='DOSSIER '+chosen.id+' · '+chosen.plaque;
 const own=jobs.filter(j=>j.vid===chosen.id);
 $('detail').innerHTML='<div class="detail-grid">'+field('Propriétaire','<a href="clients/clients.html?client='+chosen.cid+'">'+esc(clientOf(chosen).nom)+'</a>')+field('Année',esc(chosen.annee))+field('Carburant',esc(chosen.energie))+field('Couleur',esc(chosen.couleur||'—'))+field('Chevaux fiscaux',chosen.chevaux?esc(chosen.chevaux)+' CV':'—')+field('N° de châssis',esc(chosen.chassis||'—'))+field('Type d’immatriculation',esc(chosen.immatriculationType||(chosen.plaque.startsWith('RS')?'FCR':'Local')))+field('Kilométrage',km(chosen.km))+'</div><h3>Historique des interventions ('+own.length+')</h3>'+(own.length?own.map(j=>detailrow(j.type,j.date+' · '+j.id,link('Détails','interventions/interventions.html?vehicule='+chosen.id+'&intervention='+j.id))).join(''):'<p class="muted">Aucune intervention enregistrée.</p>')+'<div style="margin-top:15px">'+link('Interventions de ce véhicule →','interventions/interventions.html?vehicule='+chosen.id,'outline')+' '+link('＋ Ajouter une intervention','interventions/addintervention.html?vehicule='+chosen.id,'orange')+'</div>';
 return true;});
 if(chosen)open(chosen.id);
}

// Sources (consultées le 06/12/2026) : https://www.automobile.tn/fr/neuf/concessionnaires
// https://www.automobile.tn/fr/magazine/enquetes/2026-01-09-statistiques-des-immatriculations-2025.html
// https://www.automobile.tn/fr/magazine/enquetes/2025-01-10-statistiques-des-immatriculations-des-vehicules-en-tunisie-2024.html
// Marques complémentaires : véhicules anciens et importés ; saisie libre autorisée.
const vehicleBrands=["Abarth", "Acura", "Alfa Romeo", "Aston Martin", "Audi", "Avantier", "BAIC", "BAIC YX", "Bako", "Bentley", "Bestune", "BMW", "Brillance", "BYD", "Cenntro", "Changan", "Chery", "Chevrolet", "Chrysler", "Citroën", "Cupra", "Dacia", "Daewoo", "Daihatsu", "Datsun", "Deepal", "DFSK", "Dodge", "Dongfeng", "DS", "Faw", "Ferrari", "Fiat", "Foday", "Ford", "Foton", "GAC", "Geely", "Genesis", "GMC", "Golden Dragon", "Great Wall", "GWM", "Haval", "Honda", "Hummer", "Hyundai", "IM Motors", "Infiniti", "Isuzu", "Iveco", "JAC", "Jaecoo", "Jaguar", "Jeep", "Jetour", "JMC", "JMEV", "KGM", "KIA", "King Long", "Lada", "Lancia", "Land Rover", "Landwind", "Lexus", "Lifan", "Lucid", "Lynk & Co", "M-Hero", "Mahindra", "Maserati", "Maxus", "Mazda", "Mercedes-Benz", "MG", "Mini", "Mitsubishi", "Nissan", "Omoda", "Omoda & Jaecoo", "Opel", "Peugeot", "Pontiac", "Porsche", "Renault", "Rolls-Royce", "Rover", "Saab", "Seat", "Shineray", "Skoda", "Smart", "Soueast", "Ssangyong", "Subaru", "Suzuki", "T-King", "Tata", "Tesla", "Toyota", "Volkswagen", "Volvo", "Voyah", "Wallyscar", "Xpeng", "ZXAUTO"];
const lookupIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>';
function lookupMarkup(id,label,help){
 return '<div class="lookup-label"><label for="'+id+'">'+label+'</label><div class="lookup"><input id="'+id+'" name="'+id+'" type="text" required maxlength="'+(id==='client-search'?100:40)+'" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+id+'-list" aria-describedby="'+id+'-help"><button id="'+id+'-toggle" class="lookup-toggle" type="button" aria-label="'+(id==='client-search'?'Rechercher un client':'Rechercher une marque')+'">'+lookupIcon+'</button><div id="'+id+'-list" class="lookup-list" role="listbox" aria-label="'+(id==='client-search'?'Clients correspondants':'Marques correspondantes')+'" hidden></div></div><small class="field-help" id="'+id+'-help">'+help+'</small></div>';
}
function initLookup(id,items,choose,changed,filter){
 const input=$(id),list=$(id+'-list'),toggle=$(id+'-toggle');
 let matching=[],active=-1;
 function close(){list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
 function draw(clear=false){
  let term=clear?'':input.value.trim();
  const results=(typeof items==='function'?items():items).filter(x=>filter(x,term)), count=results.length;
  matching=results.slice(0,30);active=-1;
  list.innerHTML=matching.map((x,i)=>'<div id="'+id+'-opt-'+i+'" role="option" aria-selected="false" class="lookup-option" data-index="'+i+'">'+esc(x.label)+(x.sub?'<small>'+esc(x.sub)+'</small>':'')+'</div>').join('')+(count>30?'<div class="lookup-hint">30 premiers résultats sur '+count+' — affinez votre recherche.</div>':!count?'<div class="lookup-hint">'+(id==='marque'?'Aucune marque correspondante. Vous pouvez saisir cette marque.':'Aucun résultat correspondant.')+'</div>':'');
  list.hidden=false;input.setAttribute('aria-expanded','true');input.removeAttribute('aria-activedescendant');
 }
 function select(i){const x=matching[i];if(!x)return;input.value=x.label;choose(x);close();}
 function highlight(i){active=i;list.querySelectorAll('[role=option]').forEach((option,j)=>option.setAttribute('aria-selected',String(j===i)));const el=$(id+'-opt-'+i);if(el){input.setAttribute('aria-activedescendant',el.id);el.scrollIntoView({block:'nearest'});}}
 input.addEventListener('input',()=>{changed();draw();});
 input.addEventListener('focus',()=>draw(true));
 toggle.addEventListener('pointerdown',e=>e.preventDefault());
 toggle.addEventListener('click',()=>{if(!list.hidden){close();return;}input.focus();draw(true);});
 list.addEventListener('pointerdown',e=>{if(e.target.closest('[data-index]'))e.preventDefault();});
 list.addEventListener('click',e=>{const el=e.target.closest('[data-index]');if(el)select(Number(el.dataset.index));});
 input.addEventListener('keydown',e=>{
  if(e.key==='Escape'){close();return;}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(list.hidden)draw();if(matching.length)highlight(active<0?(e.key==='ArrowDown'?0:matching.length-1):Math.max(0,Math.min(matching.length-1,active+(e.key==='ArrowDown'?1:-1))));}
  if(e.key==='Enter'&&!list.hidden&&(active>=0||id==='client-search'||typeof items==='function')){e.preventDefault();if(active>=0)select(active);else if(matching.length===1)select(0);}
  if(e.key==='Tab')close();
 });
 document.addEventListener('pointerdown',e=>{if(!input.parentElement.contains(e.target))close();});
 input.addEventListener('blur',e=>{if(!input.parentElement.contains(e.relatedTarget))close();});
 return {close};
}

// Search by any displayed field, including compact Tunisian plates and phone numbers.
function lookupNormalize(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
function lookupMatches(record,term){
 const query=lookupNormalize(term),compact=x=>lookupNormalize(x).replace(/[^a-z0-9]/g,'');
 if(!query)return true;
 return query.split(/\s+/).every(t=>lookupNormalize(record.search).includes(t))||[record.id,...record.keys].some(x=>compact(query)&&compact(x).includes(compact(query)));
}
function lookupRecord(kind,id,label){
 let v,c,j;
 if(kind==='vehicle'){v=findCar(id);c=v&&clientOf(v);}
 if(kind==='client')c=findClient(id);
 if(kind==='job'){j=findJob(id);v=j&&carOf(j);c=v&&clientOf(v);}
 const keys=[id,v?.id,v?.plaque,v?.chassis,c?.id,c?.tel,c?.tel2,j?.invoice].filter(Boolean);
 return {id,label,sub:[v?.plaque,c?.nom,c?.tel,j?.date].filter(Boolean).join(' · '),keys,
  search:[label,...keys,v?.marque,v?.modele,c?.nom,j?.type,j?.date,j?.status].filter(Boolean).join(' ')};
}
// Keep the original select as the single source of record IDs. The visible
// combobox is required/validated, so a typed label is never mistaken for an ID.
function enhanceLookupSelect(id,kind,placeholder=''){
 const select=$(id),inputId=id+'-search',required=select.required,disabled=select.disabled;
 const wrapper=document.createElement('div');wrapper.className='lookup searchable-select';
 const label=select.closest('label');if(label)label.htmlFor=inputId;
 select.before(wrapper);wrapper.append(select);
 const fieldName=kind==='vehicle'?'un véhicule':kind==='job'?'une intervention':'un client';
 const aria=label?.firstChild?.textContent?.trim()||select.getAttribute('aria-label')||'Rechercher '+fieldName;
 wrapper.insertAdjacentHTML('beforeend','<input id="'+inputId+'" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+inputId+'-list" aria-label="'+esc(aria)+'" placeholder="'+esc(placeholder)+'"><button type="button" class="lookup-toggle" id="'+inputId+'-toggle" aria-label="Rechercher '+fieldName+'">'+lookupIcon+'</button><div id="'+inputId+'-list" class="lookup-list" role="listbox" aria-label="Résultats de recherche" hidden></div>');
 select.required=false;select.hidden=true;select.tabIndex=-1;select.setAttribute('aria-hidden','true');
 const input=$(inputId),button=$(inputId+'-toggle');input.required=required;input.disabled=disabled;button.disabled=disabled;
 let committed=select.value;
 const records=()=>Array.from(select.options).filter(o=>o.value||!required).map(o=>lookupRecord(kind,o.value,o.textContent));
 function sync(){committed=select.value;input.value=select.value?select.selectedOptions[0]?.textContent||'':'';input.setCustomValidity('');controller.close();}
 function change(){select.dispatchEvent(new Event('change',{bubbles:true}));}
 function choose(record){const previous=committed;select.value=record.id;sync();if(previous!==record.id)change();}
 function changed(){select.value='';input.setCustomValidity(input.value.trim()?'Sélectionnez '+fieldName+' dans les résultats.':'');if(!input.value.trim()&&committed){committed='';change();}}
 const controller=initLookup(inputId,records,choose,changed,lookupMatches);
 select.addEventListener('change',()=>sync());
 sync();return {sync};
}
function enhanceSearchInputs(){
 document.querySelectorAll('input.search[type=search]').forEach(input=>{
  if(input.closest('.search-with-icon'))return;
  const wrapper=document.createElement('div');wrapper.className='lookup search-with-icon';
  input.before(wrapper);wrapper.append(input);
  const button=document.createElement('button');button.type='button';button.className='lookup-toggle';button.setAttribute('aria-label','Rechercher');button.innerHTML=lookupIcon;
  wrapper.append(button);button.addEventListener('click',()=>input.focus());
 });
}
document.addEventListener('DOMContentLoaded',enhanceSearchInputs);

function initVehicleLookups(initialClient){
 const clientInput=$('client-search'),cid=$('cid');
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const records=clients.map(c=>({id:c.id,label:c.nom,sub:[c.id,c.tel,c.tel2].filter(Boolean).join(' · '),search:normalize([c.nom,c.id,c.tel,c.tel2].join(' ')),phones:[c.tel,c.tel2].filter(Boolean).map(t=>t.replace(/\D/g,''))})).sort((a,b)=>a.label.localeCompare(b.label,'fr'));
 const matched=(x,term)=>{const clean=normalize(term).trim(),digits=clean.replace(/\D/g,'');return !clean||clean.split(/\s+/).every(t=>x.search.includes(t))||(/^[\d\s+()-]+$/.test(clean)&&digits&&x.phones.some(t=>t.includes(digits)));};
 function setClient(x){cid.value=x.id;clientInput.setCustomValidity('');}
 function clearClient(){cid.value='';clientInput.setCustomValidity(clientInput.value.trim()?'Sélectionnez un client dans les résultats.':'');}
 initLookup('client-search',records,setClient,clearClient,matched);
 if(initialClient){const x=records.find(c=>c.id===initialClient);if(x){clientInput.value=x.label;setClient(x);}}
 const brandItems=[...new Set([...vehicleBrands,...cars.map(c=>c.marque)])].sort((a,b)=>a.localeCompare(b,'fr')).map(b=>({label:b}));
 initLookup('marque',brandItems,()=>{},()=>{},(x,t)=>normalize(x.label).includes(normalize(t)));
}

function normalizePlate(value){
 const s=value.trim().toUpperCase().replace(/\s+/g,'');
 let m=s.match(/^(\d{1,4})(?:TN|تونس)(\d{2,6})$/);
 if(m)return m[1]+' TN '+m[2];
 m=s.match(/^(?:RS|ن\.ت)(\d{1,8})$/);
 return m?'RS '+m[1]:'';
}
function plateFields(item){
 const old=normalizePlate(item.plaque||''),local=old.match(/^(\d+) TN (\d+)$/),rs=old.match(/^RS (\d+)$/);
 return '<fieldset class="plate-fieldset wide"><legend>Immatriculation *</legend><div class="plate-radio"><label><input type="radio" name="plate-kind" id="plate-local" value="local" '+(!rs?'checked':'')+'> Véhicule local</label><label><input type="radio" name="plate-kind" id="plate-fcr" value="fcr" '+(rs?'checked':'')+'> FCR / RS</label></div><div class="registration-parts" id="local-parts"><label for="plate-left">Numéro<input id="plate-left" type="text" inputmode="numeric" pattern="[0-9]{1,4}" maxlength="4" value="'+esc(local?.[1]||'')+'"></label><span class="plate-separator">TN</span><label for="plate-right">Série<input id="plate-right" type="text" inputmode="numeric" pattern="[0-9]{2,6}" maxlength="6" value="'+esc(local?.[2]||'')+'"></label></div><div class="registration-parts rs-parts" id="fcr-parts"><span class="plate-separator">RS</span><label for="plate-rs">Numéro<input id="plate-rs" type="text" inputmode="numeric" pattern="[0-9]{1,8}" maxlength="8" value="'+esc(rs?.[1]||'')+'"></label></div><small class="field-help">Exemples : 4861 TN 64 ou 32 TN 192 · FCR / RS : RS 12345678.</small></fieldset>';
}
function initPlateFields(){
 const switchMode=()=>{
  const fcr=$('plate-fcr').checked;
  $('local-parts').hidden=fcr;$('fcr-parts').hidden=!fcr;
  for(const id of ['plate-left','plate-right','plate-rs']){
   const active=id==='plate-rs'?fcr:!fcr;
   $(id).required=active;$(id).disabled=!active;
  }
 };
 for(const id of ['plate-local','plate-fcr'])$(id).addEventListener('change',switchMode);
 for(const id of ['plate-left','plate-right','plate-rs'])$(id).addEventListener('input',()=>{$(id).value=$(id).value.replace(/\D/g,'');});
 switchMode();
}
function readPlateFields(){
 return normalizePlate($('plate-fcr').checked?'RS '+val('plate-rs'):val('plate-left')+' TN '+val('plate-right'));
}
function renderForm(kind,edit){
 const isClient=kind==='client',list=isClient?clients:cars,base=isClient?'clients/clients.html':'vehicules/vehicules.html',record=edit?list.find(r=>r.id===q.get(kind)):null;
 const form=$('edit-form'),fields=$('fields'),message=$('form-message');
 if(edit&&!record){fields.innerHTML='<p class="empty">Dossier introuvable. Retournez à la liste.</p>';form.querySelector('button[type=submit]').disabled=true;return;}
 const item=record||{},input=(id,label,opts='')=>'<label for="'+id+'">'+label+'<input id="'+id+'" name="'+id+'" value="'+esc(item[id]??'')+'" '+opts+'></label>';
 if(isClient){
 fields.innerHTML=input('nom','Nom et prénom *','required maxlength="70"')+input('tel','Téléphone 1 *','required type="tel" maxlength="15"')+input('tel2','Téléphone 2','type="tel" maxlength="15"')+formInput('depuis','Client depuis',toISO(item.depuis),'type="date"');
 }else{
 if(!clients.length){fields.innerHTML='<p>Ajoutez d’abord un client. '+link('Nouveau client','clients/addclient.html','orange')+'</p>';disableSubmit(form);return;}
 fields.innerHTML=lookupMarkup('client-search','Propriétaire *','Rechercher par nom, téléphone ou référence client.')+'<input type="hidden" id="cid" name="cid">'+lookupMarkup('marque','Marque *','Sélectionner une marque ou la saisir librement.')+input('modele','Modèle *','required maxlength="60" list="vm-models" autocomplete="off"')+suggestionList('vm-models',cars.map(v=>v.modele))+input('couleur','Couleur','maxlength="40" list="vehicle-colors" autocomplete="off"')+'<datalist id="vehicle-colors">'+['Blanc','Noir','Gris','Argent','Bleu','Rouge','Vert','Beige','Marron','Jaune','Orange','Violet','Autre'].map(c=>'<option value="'+esc(c)+'"></option>').join('')+'</datalist>'+input('chevaux','Nombre de chevaux fiscaux (CV)','type="number" min="1" max="999" step="1" inputmode="numeric"')+plateFields(item)+input('chassis','N° de châssis','maxlength="30" autocomplete="off" style="text-transform:uppercase"')+input('annee','Année *','required type="number" min="1900" max="2100" step="1"')+input('km','Kilométrage *','required type="number" min="0" max="9999999" step="1"')+'<label for="energie">Carburant *<select id="energie" required><option value=""></option>'+['Essence','Diesel','Hybride','Électrique','Autre'].map(s=>'<option>'+s+'</option>').join('')+'</select></label>';
 initVehicleLookups(item.cid||findClient(q.get('client'))?.id||'');
 $('marque').value=item.marque||'';$('energie').value=item.energie||'';
 initPlateFields();
 $('chassis').addEventListener('input',()=>{$('chassis').value=$('chassis').value.toUpperCase();});
 }
 installFrenchDates(fields);
 if(record)$('cancel').href=base+'?'+kind+'='+record.id;
 const val=id=>$(id).value.trim(),phone=s=>s.replace(/\D/g,''),formatPhone=s=>s?phone(s).replace(/^(\d{2})(\d{3})(\d{3})$/,'$1 $2 $3'):'';
 form.addEventListener('submit',e=>{
 e.preventDefault();message.textContent='';
 let data;
 if(isClient){
 if(!val('nom')||!/^[\d ]+$/.test(val('tel'))||phone(val('tel')).length!==8||(val('tel2')&&(!/^[\d ]+$/.test(val('tel2'))||phone(val('tel2')).length!==8))){message.textContent='Indiquez un nom et des numéros de téléphone à 8 chiffres (Téléphone 2 facultatif).';return;}
 if(val('depuis')&&!parseFrenchDate(toFR(val('depuis')))){message.textContent='La date doit être au format JJ/MM/AAAA.';return;}
 data={nom:val('nom'),tel:formatPhone(val('tel')),tel2:formatPhone(val('tel2')),email:item.email||'',ville:item.ville||'',depuis:val('depuis')?toFR(val('depuis')):dateFr()};
 }else{
 const plaque=readPlateFields(),chassis=val('chassis').toUpperCase(),couleur=val('couleur'),chevaux=val('chevaux');
 if(chevaux&&(!/^\d{1,3}$/.test(chevaux)||Number(chevaux)<1)){message.textContent='Indiquez un nombre entier positif de chevaux fiscaux (CV).';return;}
 if(!plaque){message.textContent='Immatriculation invalide. Exemples : 4861 TN 64, 32 TN 192 ou RS 12345678.';return;}
 if(!findClient(val('cid'))||!val('marque')||!val('modele')||!plaque||!val('annee')||!val('km')||!val('energie')){message.textContent='Complétez tous les champs obligatoires.';return;}
 if(cars.some(v=>v!==record&&normalizePlate(v.plaque)===plaque)){message.textContent='Cette immatriculation existe déjà.';return;}
 if(chassis&&!/^[A-Z0-9-]{1,30}$/.test(chassis)){message.textContent='Le numéro de châssis doit contenir des lettres, des chiffres ou des tirets.';return;}
 if(chassis&&cars.some(v=>v!==record&&String(v.chassis||'').toUpperCase()===chassis)){message.textContent='Ce numéro de châssis est déjà enregistré.';return;}
 data={cid:val('cid'),marque:val('marque'),modele:val('modele'),couleur,chevaux:chevaux?Number(chevaux):null,plaque,chassis,immatriculationType:$('plate-fcr').checked?'FCR':'Local',annee:Number(val('annee')),km:Number(val('km')),energie:val('energie')};
 }
 const id=record?.id||nextId(isClient?'CL-':'VH-',list);if(record)Object.assign(record,data);else list.push({id,...data});
 if(!edit&&e.submitter?.value==='next'){go(isClient?'vehicules/addvehicule.html?client='+encodeURIComponent(id):'interventions/addintervention.html?vehicule='+encodeURIComponent(id));return;}
 go(base+'?'+kind+'='+id);
 });
}
const jobTypes=['Vidange & filtres','Freinage','Diagnostic électronique','Réparation mécanique','Climatisation','Géométrie','Distribution','Pneumatiques','Électricité','Batterie','Suspension','Autre'];
const jobStatuses=['Planifiée','En cours','Terminée'];
const paymentStatuses=['À payer','Payée'];
const val=id=>$(id).value.trim();
const toISO=s=>s?String(s).split('/').reverse().join('-'):'';
const toFR=s=>s.split('-').reverse().join('/');
const todayISO=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};

// Keep ISO values for calculations, but display a locale-independent French date.
function parseFrenchDate(value){
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value).trim());
 if(!m||m[3]==='0000')return '';
 const iso=m[3]+'-'+m[2]+'-'+m[1],d=new Date(iso+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===iso?iso:'';
}
function syncFrenchDate(native){if(native._frenchText){native._frenchText.value=native.value?toFR(native.value):'';native._frenchText.setCustomValidity('');}}
function installFrenchDates(root=document){
 for(const native of root.querySelectorAll('input[type="date"]')){
  if(native._frenchText)continue;
  const label=native.closest('label'),wrap=document.createElement('span'),text=document.createElement('input');
  wrap.className='fr-date';text.type='text';text.className='fr-date-text';text.placeholder='JJ/MM/AAAA';text.maxLength=10;text.inputMode='numeric';text.autocomplete='off';text.required=native.required;text.disabled=native.disabled;
  if(native.id){text.id=native.id+'-fr';if(label)label.htmlFor=text.id;}
  if(label)text.setAttribute('aria-label',label.firstChild?.textContent.trim()+' (JJ/MM/AAAA)');
  else text.setAttribute('aria-label','Date (JJ/MM/AAAA)');
  native.before(wrap);wrap.append(text,native);native.classList.add('fr-date-native');native.required=false;native.setAttribute('aria-label','Ouvrir le calendrier');native._frenchText=text;
  function update(){const raw=text.value.trim(),iso=parseFrenchDate(raw);native.value=iso;text.setCustomValidity(raw&&!iso?'Saisissez une date valide au format JJ/MM/AAAA.':'');}
  text.addEventListener('input',()=>{if(/^\d{0,8}$/.test(text.value)||/^\d{2}\/\d{3,6}$/.test(text.value)){const digits=text.value.replace(/\D/g,'');text.value=digits.replace(/^(\d{2})(\d)/,'$1/$2').replace(/^(\d{2}\/\d{2})(\d)/,'$1/$2');}update();});
  text.addEventListener('change',()=>{update();native.dispatchEvent(new Event('change',{bubbles:true}));});
  native.addEventListener('input',()=>syncFrenchDate(native));
  native.addEventListener('change',()=>{if(native.value||!text.value.trim())syncFrenchDate(native);});
  native.addEventListener('click',()=>{try{native.showPicker?.();}catch(e){}});
  syncFrenchDate(native);
 }
}

function optionList(items){return '<option value=""></option>'+items.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('');}
function formInput(id,label,value='',attrs=''){return '<label for="'+id+'">'+label+'<input id="'+id+'" value="'+esc(value)+'" '+attrs+'></label>';}
function formSelect(id,label,items){return '<label for="'+id+'">'+label+'<select id="'+id+'" required>'+optionList(items)+'</select></label>';}

// The first three positions stay compatible with existing calculation code.
// A line is [designation, quantity, price, type, service details].
const serviceFields={
 'Vidange & filtres':[
  ['mileage','Kilométrage lors de la vidange (km)','number'],['nextKm','Prochaine vidange (km)','number'],['nextDate','Date de la prochaine vidange','date'],['oil','Type / viscosité de l’huile','text']],
 'Distribution':[
  ['mileage','Kilométrage au remplacement (km)','number'],['nextKm','Prochain remplacement (km)','number'],['nextDate','Date du prochain remplacement','date'],['kit','Référence du kit','text']],
 'Freinage':[['mileage','Kilométrage au contrôle (km)','number'],['axle','Essieu / position','select',['Avant','Arrière','Avant et arrière']],['part','Pièce contrôlée / remplacée','text']],
 'Pneumatiques':[['mileage','Kilométrage au montage (km)','number'],['dimension','Dimension des pneus','text'],['position','Position','select',['Avant','Arrière','Les quatre pneus']]],
 'Climatisation':[['refrigerant','Type de réfrigérant','text'],['grams','Quantité de réfrigérant (g)','number']],
 'Diagnostic électronique':[['code','Code défaut / diagnostic','text']],
 'Géométrie':[['axle','Essieu contrôlé','select',['Avant','Arrière','Avant et arrière']]],
 'Batterie':[['capacity','Capacité de batterie (Ah)','number'],['reference','Référence','text']],
 'Réparation mécanique':[['reference','Référence de pièce','text']],
 'Électricité':[['reference','Élément contrôlé / remplacé','text']],
 'Suspension':[['axle','Essieu / position','select',['Avant','Arrière','Avant et arrière']]]
};
// Free-text autocomplete : common workshop descriptions and previously saved values.
const workshopDescriptions={
 piece:['Filtre à huile','Filtre à air','Filtre à carburant','Filtre habitacle','Huile moteur','Huile moteur 5W-30','Huile moteur 10W-40','Joint de bouchon de vidange','Plaquettes de frein','Jeu de plaquettes avant','Disques de frein','Liquide de frein','Étrier de frein','Flexible de frein','Kit de distribution','Courroie de distribution','Chaîne de distribution','Galet tendeur','Pompe à eau','Liquide de refroidissement','Radiateur','Thermostat','Kit embrayage','Courroie accessoires','Bougie d’allumage','Bougie de préchauffage','Injecteur','Alternateur','Démarreur','Batterie','Fusible','Relais','Ampoule','Capteur ABS','Amortisseur','Rotule','Biellette','Triangle de suspension','Silentbloc','Pneu','Valve de pneu','Compresseur de climatisation','Condenseur','Réfrigérant R134a','Joint de culasse','Support moteur','Turbo'],
 labour:['Vidange moteur','Main-d’œuvre – vidange','Remplacement filtre à huile','Remplacement filtres','Diagnostic électronique','Lecture des défauts','Effacement des défauts','Contrôle et essai','Main-d’œuvre – freinage','Remplacement des plaquettes','Remplacement des disques','Purge du circuit de freinage','Main-d’œuvre – distribution','Remplacement du kit de distribution','Remplacement de la pompe à eau','Remplacement de l’embrayage','Main-d’œuvre mécanique','Montage et équilibrage','Réparation crevaison','Géométrie','Parallélisme','Contrôle climatisation','Recharge climatisation','Recherche de fuite','Contrôle électrique','Remplacement batterie','Contrôle suspension','Remplacement amortisseurs','Contrôle général','Main-d’œuvre']
};
const workshopServiceSuggestions={
 oil:['0W-20','0W-30','5W-20','5W-30','5W-40','10W-40','15W-40','20W-50'],
 part:['Plaquettes de frein','Disques de frein','Étrier de frein','Flexible de frein','Capteur ABS'],
 dimension:['155/70 R13','165/70 R14','175/65 R14','185/60 R15','185/65 R15','195/65 R15','205/55 R16','205/60 R16','215/55 R17','225/45 R17','225/55 R18','235/55 R18'],
 refrigerant:['R134a','R1234yf','R12'],kit:['Kit courroie','Kit courroie + pompe à eau','Kit chaîne','Galet tendeur'],
 code:['Aucun défaut détecté','Voyant moteur','Voyant ABS','Voyant airbag','Défaut de capteur','Défaut électrique']
};
function savedWorkshopLines(){
 return [...jobs.flatMap(j=>[...(j.lignes||[]),...(j.invoiceLines||[]),...(j.delivery?.lines||[]).map(l=>[l.designation,l.quantity,l.price,l.type,{},l.nature,l.discount,l.reference])]),...(db.devis||[]).flatMap(d=>d.lignes||[])];
}
function uniqueSuggestions(values,limit=80){
 const seen=new Set();return values.map(v=>String(v??'').trim()).filter(v=>{const k=v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(!v||seen.has(k))return false;seen.add(k);return true;}).slice(0,limit);
}
function suggestionList(id,values){return '<datalist id="'+id+'">'+uniqueSuggestions(values).map(v=>'<option value="'+esc(v)+'"></option>').join('')+'</datalist>';}
function workshopLineLists(){
 const saved=savedWorkshopLines();
 return ['piece','labour'].map(n=>suggestionList('vm-desc-'+n,[...saved.filter(l=>lineNature(l)===n).map(l=>l[0]),...workshopDescriptions[n]])).join('')+
 suggestionList('vm-desc-all',[...saved.map(l=>l[0]),...workshopDescriptions.piece,...workshopDescriptions.labour])+
 suggestionList('vm-part-refs',saved.filter(l=>lineNature(l)==='piece').map(l=>lineReference(l)));
}
function serviceSuggestions(type,key){
 const defaults=key==='reference'?(type==='Batterie'?['Standard','EFB','AGM']:type==='Électricité'?['Alternateur','Démarreur','Fusible','Relais','Ampoule','Capteur']:[]):(workshopServiceSuggestions[key]||[]);
 return uniqueSuggestions([...savedWorkshopLines().filter(l=>l[3]===type).map(l=>l[4]?.[key]),...defaults]);
}

function fieldsForService(type){return Object.prototype.hasOwnProperty.call(serviceFields,type)?serviceFields[type]:[];}
function serviceFieldsMarkup(type,data={},uid=0){
 const fields=fieldsForService(type).slice();
 if(data.operationReference!==undefined)fields.unshift(['operationReference','Référence de l’opération','text']);
 if(!fields.length)return '';
 return '<div class="service-extra-heading">Informations complémentaires · '+esc(type)+'</div>'+fields.map(([key,label,kind,choices])=>{
 const selected=String(data[key]??'');
 return '<label>'+label+(kind==='select'?'<select data-service-field="'+key+'"><option value=""></option>'+choices.map(c=>'<option value="'+esc(c)+'" '+(c===selected?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select>':'<input data-service-field="'+key+'" type="'+kind+'" value="'+esc(selected)+'" '+(kind==='number'?'min="0" max="9999999" step="1"':kind==='text'?'maxlength="'+(key==='operationReference'?24:80)+'" list="vm-service-'+uid+'-'+key+'" autocomplete="off"':'')+'>'+(kind==='text'?suggestionList('vm-service-'+uid+'-'+key,serviceSuggestions(type,key)):'') )+'</label>';
 }).join('')+(fields.some(f=>f[0]==='nextKm')?'<div class="service-hint">Renseignez les échéances selon le véhicule et les préconisations du constructeur. Aucun intervalle n’est imposé.</div>':'');
}
function serviceDetails(line){
 const fields=fieldsForService(line[3]),data=line[4]||{};
 const details=fields.filter(([key])=>data[key]!==undefined&&data[key]!==null&&data[key]!=='').map(([key,label,kind])=>esc(label)+' : '+esc(kind==='date'?toFR(String(data[key])):String(data[key])));
 const reference=lineReference(line)||data.operationReference;
 if(reference)details.unshift('Référence : '+esc(reference));
 return details.length?'<small class="service-detail-text">'+details.join(' · ')+'</small>':'';
}
function interventionTypes(lines){return [...new Set(lines.map(l=>l[3]).filter(Boolean))].join(' / ')||'Autre';}
function validateServiceDetails(lines){
 for(const l of lines){
  const d=l[4]||{};
  for(const key of ['mileage','nextKm','grams','capacity']){
   if(d[key]!==undefined&&d[key]!==''&&(!Number.isInteger(Number(d[key]))||Number(d[key])<0||Number(d[key])>9999999))return 'Vérifiez les valeurs numériques des informations complémentaires.';
  }
  if(d.nextKm!==undefined&&d.nextKm!==''&&(d.mileage===undefined||d.mileage===''||Number(d.nextKm)<=Number(d.mileage)))return 'Le prochain kilométrage doit être supérieur au kilométrage de cette opération.';
 }
 return '';
}
function lineEditor(initial,{service=false}={}){
 const root=$('line-editor'),rows=initial.map(r=>[...r]);
 function readRows(){return [...root.querySelectorAll('.edit-line')].map(r=>{
  const type=r.querySelector('.line-type').value;
  const data=Object.fromEntries([...r.querySelectorAll('[data-service-field]')].map(f=>[f.dataset.serviceField,f.value.trim()]).filter(([,v])=>v!==''));
  return [r.querySelector('.line-name').value.trim(),r.querySelector('.line-qty').value,r.querySelector('.line-price').value,type,data,r.dataset.nature,r.querySelector('.line-discount').value,r.querySelector('.line-reference')?.value||''];
 });}
 function calc(){const sum=documentAmounts(readRows()).ht;$('line-total').textContent=fmt(sum);if($('invoice-total'))$('invoice-total').textContent=fmt(Math.round((sum+Math.round(sum*.19*1000)/1000)*1000)/1000);}
 function render(){
 root.innerHTML=documentNatures.map(([nature,label])=>{const items=rows.map((r,i)=>({r,i})).filter(({r})=>r[5]===nature).map(({r,i})=>{
  const types=[...new Set([...jobTypes,r[3]].filter(Boolean))];
  const typeOptions='<option value=""></option>'+types.map(t=>'<option value="'+esc(t)+'" '+(t===r[3]?'selected':'')+'>'+esc(t)+'</option>').join('');
  return '<div class="edit-line typed-line" data-nature="'+nature+'"><label>Type d’intervention '+(service?'*':'')+'<select class="line-type" '+(service?'required':'')+'>' +typeOptions+'</select></label>'+('<label class="part-reference" '+(r[5]==='piece'?'':'hidden')+'>Référence<input class="line-reference" maxlength="24" list="vm-part-refs" autocomplete="off" value="'+esc(r[7]??'')+'" '+(r[5]==='piece'?'':'disabled')+'></label>')+'<label>Description<input class="line-name" value="'+esc(r[0])+'" maxlength="48" autocomplete="off" list="vm-desc-'+(r[5]||'all')+'"></label><label>Quantité *<input class="line-qty" type="number" min="1" max="999" step="1" required value="'+esc(r[1])+'"></label><label>PUHT (DT) *<input class="line-price" type="number" min="0" max="99999.999" step="0.001" required value="'+esc(r[2])+'"></label><label>R% (remise)<input class="line-discount" type="number" min="0" max="100" step="0.01" value="'+esc(r[6]??0)+'"></label><button class="danger small line-remove" type="button" data-row="'+i+'">Supprimer</button>'+(service?'<div class="line-service-extra" '+(fieldsForService(r[3]).length||r[4]?.operationReference?'':'hidden')+'>'+serviceFieldsMarkup(r[3],r[4],i)+'</div>':'')+'</div>';
 }).join('');
 return '<section class="invoice-entry-block"><h3 class="invoice-entry-heading">'+label+'</h3><div class="invoice-entry-body">'+(items||'<p class="muted invoice-entry-empty">Aucune ligne.</p>')+'<button class="outline" type="button" data-add-nature="'+nature+'" '+(rows.length>=10?'disabled':'')+'>＋ '+(nature==='piece'?'Ajouter une pièce':'Ajouter une main-d’œuvre')+'</button></div></section>';
 }).join('')+workshopLineLists();$('line-count').textContent=rows.length+' / 10 lignes';installFrenchDates(root);calc();
 }
 root.addEventListener('input',calc);
 root.addEventListener('change',e=>{if(service&&e.target.classList.contains('line-type')){
 const extra=e.target.closest('.edit-line').querySelector('.line-service-extra');
 const existingRef=extra.querySelector('[data-service-field=operationReference]')?.value;
 const data=existingRef!==undefined?{operationReference:existingRef}:{};
 extra.innerHTML=serviceFieldsMarkup(e.target.value,data,[...root.querySelectorAll('.edit-line')].indexOf(e.target.closest('.edit-line')));
 extra.hidden=!fieldsForService(e.target.value).length&&existingRef===undefined;installFrenchDates(extra);
 }calc();});
 function order(items){return ['piece','labour'].flatMap(n=>items.filter(r=>r[5]===n));}
 root.addEventListener('click',e=>{const add=e.target.closest('[data-add-nature]'),b=e.target.closest('.line-remove');if(!add&&!b)return;
 const current=readRows();if(add&&current.length<10)current.push(['',1,'','',{},add.dataset.addNature,0,'']);else if(b&&current.length>0)current.splice(Number(b.dataset.row),1);else return;
 rows.splice(0,rows.length,...order(current));render();});
 function reset(items){rows.splice(0,rows.length,...order(items.map(r=>[...r.slice(0,5),lineNature(r),r[6],r[7]])));render();}
 reset(initial);
 return {reset,read:()=>{const r=readRows();if(!r.length||r.some(l=>!['piece','labour'].includes(l[5])||(service&&!l[3])||l[1]===''||l[2]===''||!Number.isInteger(Number(l[1]))||Number(l[1])<1||Number(l[1])>999||!Number.isFinite(Number(l[2]))||Number(l[2])<0||Number(l[2])>99999.999||!validDiscount(l[6])))return null;return r.map(l=>[l[0],Number(l[1]),Number(l[2]),l[3],l[4],l[5],lineDiscount(l),lineReference(l)]);}};
}

// Invoice-specific editor: each block determines its own nature.
function invoiceLineEditor(initial){
 const root=$('line-editor');
 let rows=[];
 const natureKeys=['piece','labour'];
 function readRows(){
  return [...root.querySelectorAll('.invoice-edit-line')].map(r=>[
   r.querySelector('.line-name').value.trim(),r.querySelector('.line-qty').value,
   r.querySelector('.line-price').value,r.querySelector('.line-type').value,{},r.dataset.nature,r.querySelector('.line-discount').value,r.querySelector('.line-reference')?.value??''
  ]);
 }
 function calc(){
  const {gross,discount,ht,tax,ttc}=documentAmounts(readRows());
  $('line-total').textContent=fmt(gross);$('invoice-discount-total').textContent=fmt(discount);$('invoice-tax-total').textContent=fmt(tax);$('invoice-total').textContent=fmt(ttc);
 }
 function render(){
  root.innerHTML=documentNatures.map(([nature,label])=>{
   const group=rows.map((r,i)=>({r,i})).filter(({r})=>r[5]===nature);
   const items=group.map(({r,i})=>{
    const opts='<option value=""></option>'+[...new Set([...jobTypes,r[3]].filter(Boolean))].map(t=>'<option value="'+esc(t)+'" '+(t===r[3]?'selected':'')+'>'+esc(t)+'</option>').join('');
    return '<div class="edit-line invoice-edit-line" data-nature="'+nature+'"><label>Type d’intervention<select class="line-type">'+opts+'</select></label>'+(nature==='piece'?'<label>Référence<input class="line-reference" maxlength="24" list="vm-part-refs" autocomplete="off" value="'+esc(r[7]??'')+'"></label>':'')+'<label>Description<input class="line-name" value="'+esc(r[0])+'" maxlength="48" autocomplete="off" list="vm-desc-'+nature+'"></label><label>Quantité *<input class="line-qty" type="number" min="1" max="999" step="1" required value="'+esc(r[1])+'"></label><label>PUHT (DT) *<input class="line-price" type="number" min="0" max="99999.999" step="0.001" required value="'+esc(r[2])+'"></label><label>R% (remise)<input class="line-discount" type="number" min="0" max="100" step="0.01" value="'+esc(r[6]??0)+'"></label><button class="danger small line-remove" type="button" data-row="'+i+'">Supprimer</button></div>';
   }).join('');
   return '<section class="invoice-entry-block"><h3 class="invoice-entry-heading">'+label+'</h3><div class="invoice-entry-body">'+(items||'<p class="muted invoice-entry-empty">Aucune ligne. Ajoutez une ligne si nécessaire.</p>')+'<button class="outline" type="button" data-add-nature="'+nature+'" '+(rows.length>=10?'disabled':'')+'>＋ '+(nature==='piece'?'Ajouter une pièce':'Ajouter une main-d’œuvre')+'</button></div></section>';
  }).join('')+workshopLineLists();
  $('invoice-line-count').textContent=rows.length+' / 10 lignes';
  calc();
 }
 // Store the same order as the DOM (pieces first); row indices remain stable after editing.
 function ordered(items){return natureKeys.flatMap(k=>items.filter(l=>l[5]===k));}
 function reset(items){rows=ordered(items.map(l=>[l[0],l[1],l[2],l[3]||'',{},lineNature(l),lineDiscount(l),lineReference(l)]));render();}
 root.addEventListener('input',calc);
 root.addEventListener('change',calc);
 root.addEventListener('click',e=>{
  const add=e.target.closest('[data-add-nature]'),remove=e.target.closest('.line-remove');
  if(!add&&!remove)return;
  rows=readRows();
  if(add&&rows.length<10&&natureKeys.includes(add.dataset.addNature)){
   rows.push(['',1,'','',{},add.dataset.addNature]);rows=ordered(rows);render();
   const block=add.dataset.addNature;
   const newRows=[...root.querySelectorAll('.invoice-edit-line')].filter(r=>r.dataset.nature===block);
   newRows.at(-1)?.querySelector('.line-name')?.focus();
  }else if(remove){rows.splice(Number(remove.dataset.row),1);render();}
 });
 reset(initial);
 return {reset,read(){
  const r=readRows();
  if(!r.length||r.length>10||r.some(l=>!natureKeys.includes(l[5])||l[1]===''||l[2]===''||!Number.isInteger(Number(l[1]))||Number(l[1])<1||Number(l[1])>999||!Number.isFinite(Number(l[2]))||Number(l[2])<0||Number(l[2])>99999.999||!validDiscount(l[6])))return null;
  return r.map(l=>[l[0],Number(l[1]),Number(l[2]),l[3],l[4],l[5],lineDiscount(l),lineReference(l)]);
 }};
}
function invoiceEntryMarkup(){
 return '<section class="wide lines-section"><div id="line-editor"></div><p class="sub" id="invoice-line-count" aria-live="polite"></p><div class="total-row"><b>Total HT</b><b id="line-total"></b></div><div class="total-row"><b>Total R%</b><b id="invoice-discount-total"></b></div><div class="total-row"><b>Total TVA (19 %)</b><b id="invoice-tax-total"></b></div><div class="total-row final"><b>Total NET (TTC)</b><b id="invoice-total"></b></div></section>';
}
function linesMarkup(invoice=false){return '<section class="wide lines-section"><h3>Pièces et main-d’œuvre</h3>'+(!invoice?'<p class="muted line-intro">Ajoutez les pièces et la main-d’œuvre dans leurs blocs respectifs. Les champs complémentaires apparaissent selon l’intervention.</p>':'')+'<div id="line-editor"></div><p class="sub" id="line-count" aria-live="polite"></p><div class="total-row final"><b>Total HT</b><b id="line-total"></b></div>'+(invoice?'<div class="total-row"><b>Total TTC (TVA démo 19 %)</b><b id="invoice-total"></b></div>':'')+'</section>';}
function updateVehicleMileage(j){
 if(j.status!=='Terminée')return;
 const car=findCar(j.vid);
 if(car&&Number.isFinite(Number(j.km)))car.km=Math.max(Number(car.km)||0,Number(j.km));
}
function renderJobForm(edit){
 const record=edit?findJob(q.get('intervention')):null, form=$('edit-form'),fields=$('fields'),message=$('form-message');
 if((edit&&!record)||!cars.length){fields.innerHTML='<p class="empty">'+(edit?'Intervention introuvable.':'Ajoutez d’abord un véhicule.')+'</p>';form.querySelector('button[type=submit]').disabled=true;return;}
 const item=record||{},locked=!!(item.invoice||item.delivery);
 fields.innerHTML=formSelect('vid','Véhicule *',cars.map(v=>[v.id,carName(v)+' · '+v.plaque+' · '+clientOf(v).nom]))+formInput('job-date','Date *',toISO(item.date)||todayISO(),'type="date" required')+(locked?'<p class="notice wide">Un document a été validé. Le véhicule est verrouillé et le contenu du document est conservé séparément.</p>':!edit?'<p class="notice wide">Une nouvelle intervention enregistrée est considérée comme réalisée et peut être facturée.</p>':'')+linesMarkup();
 $('vid').value=item.vid||findCar(q.get('vehicule'))?.id||'';
 if(locked)$('vid').disabled=true;
 enhanceLookupSelect('vid','vehicle','Immatriculation, modèle, client…');installFrenchDates(fields);
 if(record)$('cancel').href='interventions/interventions.html?intervention='+record.id;
 const editor=lineEditor(item.lignes||[],{service:true});
 form.addEventListener('submit',e=>{e.preventDefault();message.textContent='';const lignes=editor.read();const vid=locked?item.vid:val('vid'),status=record?item.status:'Terminée';
 if(!findCar(vid)||!val('job-date')||!lignes){message.textContent='Complétez les champs obligatoires et vérifiez les lignes.';return;}
 const problem=validateServiceDetails(lignes);if(problem){message.textContent=problem;return;}
 const mileages=lignes.map(l=>l[4]?.mileage).filter(v=>v!==undefined&&v!=='').map(Number);
 const mileage=mileages.length?Math.max(...mileages):(record&&record.vid===vid?item.km:findCar(vid).km);
 const data={vid,date:toFR(val('job-date')),type:interventionTypes(lignes),status,km:mileage,note:item.note||'',lignes};
 const id=record?.id||nextId('INT-',jobs);if(record)Object.assign(record,data);else jobs.push({id,...data,invoice:null});
 updateVehicleMileage(findJob(id));go('interventions/interventions.html?intervention='+id);});
}
function invoiceNumber(date){
 const year=(date||todayISO()).slice(0,4),prefix='FAC-'+year+'-';
 const max=jobs.reduce((n,j)=>{const v=String(j.invoice||'');return v.startsWith(prefix)&&/^\d+$/.test(v.slice(prefix.length))?Math.max(n,Number(v.slice(prefix.length))):n;},0);
 return prefix+String(max+1).padStart(3,'0');
}
function renderInvoiceForm(edit){
 const eligible=jobs.filter(j=>j.status==='Terminée'&&!j.invoice),form=$('edit-form'),fields=$('fields'),message=$('form-message');
 if(edit){fields.innerHTML='<p class="notice wide">Une facture validée ne peut pas être modifiée. '+link('Consulter les factures','factures/factures.html'+(findJob(q.get('intervention'))?.invoice?'?intervention='+encodeURIComponent(q.get('intervention')):''),'outline')+'</p>';form.querySelector('button[type=submit]').disabled=true;return;}
 if(!eligible.length){fields.innerHTML='<p class="empty">Aucune intervention terminée non facturée. '+link('Interventions','interventions/interventions.html','orange')+'</p>';form.querySelector('button[type=submit]').disabled=true;return;}
 const current=eligible.find(j=>j.id===q.get('intervention'));
 fields.innerHTML='<label for="invoice-vehicle">Véhicule (filtrer)<select id="invoice-vehicle">'+ '<option value="">Tous les véhicules</option>'+cars.filter(v=>eligible.some(j=>j.vid===v.id)).map(v=>'<option value="'+esc(v.id)+'">'+esc(carName(v)+' · '+v.plaque+' · '+clientOf(v).nom)+'</option>').join('')+'</select></label>'+formSelect('invoice-job','Intervention terminée *',eligible.map(j=>[j.id,j.id+' · '+j.type+' · '+clientOfJob(j).nom+' · '+carOf(j).plaque]))+formInput('invoice-num','Numéro de facture (automatique)',invoiceNumber(todayISO()),'readonly')+formInput('invoice-date','Date de facture *',todayISO(),'required type="date"')+formSelect('payment','Statut du paiement *',paymentStatuses.map(s=>[s,s]))+'<div class="wide notice" id="invoice-client" aria-live="polite"></div>'+invoiceEntryMarkup();
 installFrenchDates(fields);$('invoice-vehicle').value=current?.vid||'';
 $('invoice-job').value=current?.id||'';$('payment').value='À payer';
 const editor=invoiceLineEditor(current?current.lignes:[]);
 function related(){const j=findJob($('invoice-job').value);$('invoice-client').textContent=j?clientOfJob(j).nom+' · '+carName(carOf(j))+' · '+carOf(j).plaque:'Choisissez une intervention terminée.';}
 function filterJobs(keepId=''){
  const vid=val('invoice-vehicle'),filtered=eligible.filter(j=>!vid||j.vid===vid);
  $('invoice-job').innerHTML=optionList(filtered.map(j=>[j.id,j.id+' · '+j.type+' · '+clientOfJob(j).nom+' · '+carOf(j).plaque]));
  $('invoice-job').value=filtered.some(j=>j.id===keepId)?keepId:'';
 }
 filterJobs(current?.id||'');
 enhanceLookupSelect('invoice-vehicle','vehicle','Tous les véhicules');
 const jobLookup=enhanceLookupSelect('invoice-job','job','N° intervention, plaque, client…');
 related();$('invoice-job').addEventListener('change',()=>{const j=findJob($('invoice-job').value);editor.reset(j?.lignes||[]);related();});
 $('invoice-vehicle').addEventListener('change',()=>{const previous=val('invoice-job');filterJobs(previous);jobLookup.sync();if(val('invoice-job')!==previous)editor.reset([]);related();});
 $('invoice-date').addEventListener('change',()=>{$('invoice-num').value=invoiceNumber($('invoice-date').value);});
 form.querySelector('button[type=submit]').textContent='Valider la facture';
 form.addEventListener('submit',e=>{e.preventDefault();message.textContent='';const j=eligible.find(x=>x.id===val('invoice-job')),lines=editor.read(),date=val('invoice-date');
 if(!j||j.invoice||!date||!paymentStatuses.includes(val('payment'))||!lines){message.textContent='Complétez les informations et les lignes de facture.';return;}
 const number=invoiceNumber(date);
 if(!confirm('Valider définitivement '+number+' ? La facture ne pourra plus être modifiée ni supprimée.'))return;
 Object.assign(j,{invoice:number,payment:val('payment'),invoiceDate:toFR(date),invoiceLines:lines,invoiceSnapshot:captureInvoice(j)});go('factures/factures.html?intervention='+j.id);});
}
function removeJobOrInvoice(kind,id){
 const j=findJob(id);if(!j)return;
 if(kind==='facture'||j.invoice||j.delivery){alert('Suppression impossible : un document validé doit être conservé.');return;}
 if(!confirm('Supprimer l’intervention '+j.id+' ?'))return;
 jobs.splice(jobs.indexOf(j),1);go('interventions/interventions.html');
}
function jobDocumentButtons(j){
 const id=encodeURIComponent(j.id),completed=j.status==='Terminée';
 const invoice=j.invoice?link('Voir facture','factures/factures.html?intervention='+id):completed?link('Créer facture','factures/addfacture.html?intervention='+id,'orange small'):'<button class="outline small" disabled title="Terminez l’intervention d’abord">Créer facture</button>';
 const delivery=j.delivery?link('Voir bon de livraison','livraisons/livraisons.html?intervention='+id):completed?link('Créer bon de livraison','interventions/bondelivraison.html?intervention='+id,'outline small'):'<button class="outline small" disabled title="Terminez l’intervention d’abord">Créer bon de livraison</button>';
 return '<div class="actions-row job-docs">'+link('Créer devis','devis/adddevis.html?intervention='+id)+invoice+delivery+'</div>';
}
function renderJobs(){
 const vid=findCar(q.get('vehicule'))?.id||'',requested=findJob(q.get('intervention')),chosen=requested&&(!vid||requested.vid===vid)?requested:null;
 $('stats').innerHTML=stat('Interventions',jobs.length,'Toutes les opérations')+stat('En cours / planifiées',jobs.filter(j=>j.status!=='Terminée').length,'Travaux à suivre')+stat('Terminées',jobs.filter(j=>j.status==='Terminée').length,'Prêtes à facturer ou facturées');
 $('vehicle').innerHTML='<option value="">Tous les véhicules</option>'+cars.map(v=>'<option value="'+esc(v.id)+'">'+esc(carName(v)+' · '+v.plaque)+'</option>').join('');$('vehicle').value=vid;enhanceLookupSelect('vehicle','vehicle','Tous les véhicules');
 function refresh(){const term=$('search').value,vehicle=$('vehicle').value,status=$('status').value,filtered=jobs.filter(j=>(!vehicle||j.vid===vehicle)&&(!status||j.status===status)&&searchMatch([j.id,j.type,carName(carOf(j)),carOf(j).plaque,clientOfJob(j).nom].join(' '),term));$('list').innerHTML=table(['Intervention','Véhicule / Client','Total HT','Actions'],filtered.map(j=>tr([inline(j.type,j.id+' · '+j.date),inline(carName(carOf(j)),clientOfJob(j).nom+' · '+carOf(j).plaque),'<span class="money">'+fmt(total(j))+'</span>',actionButtons('intervention',j.id,'interventions/interventions.html?intervention='+j.id+(vehicle?'&vehicule='+vehicle:''))+jobDocumentButtons(j) ])));$('add-job').href='interventions/addintervention.html'+(vehicle?'?vehicule='+vehicle:'');}
 ['search','vehicle','status'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',refresh));refresh();bindDelete();
 const open=bindDossierDialog('intervention',$('list'),id=>{
 const chosen=findJob(id);if(!chosen)return false;
 $('intervention-dialog-title').textContent=chosen.type;$('intervention-dialog-ref').textContent=chosen.id+' · '+chosen.date;
 const car=carOf(chosen);
 $('detail').innerHTML='<div class="detail-grid">'+field('Véhicule','<a href="vehicules/vehicules.html?vehicule='+car.id+'">'+esc(carName(car))+'</a>')+field('Client',esc(clientOfJob(chosen).nom))+field('Kilométrage',km(chosen.km))+'</div><p class="job-note">'+esc(chosen.note)+'</p><h3>Pièces et main-d’œuvre</h3>'+table(['Type d’intervention','Description','Quantité','PUHT','R%','Total HT'],chosen.lignes.map(l=>tr([esc(l[3]||chosen.type),esc(l[0])+serviceDetails(l),esc(l[1]),fmt(l[2]),discountLabel(lineDiscount(l))+' %',fmt(lineMoney(l).net/1000)])))+'<div class="total-row final"><b>Total HT</b><b class="money">'+fmt(total(chosen))+'</b></div><div class="actions-row" style="margin-top:15px">'+link('Modifier','interventions/modifyintervention.html?intervention='+chosen.id,'outline')+(chosen.status==='Terminée'?'':'<button type="button" class="orange" id="finish-job">Marquer comme terminée</button>')+jobDocumentButtons(chosen)+'</div>';
 if(chosen.status!=='Terminée')$('finish-job').addEventListener('click',()=>{chosen.status='Terminée';updateVehicleMileage(chosen);go('interventions/interventions.html?intervention='+chosen.id);});
 return true;});
 if(chosen)open(chosen.id);
}
function invoiceFor(j){const lignes=j.invoiceLines||j.lignes;return {num:j.invoice||'BROUILLON-'+j.id,status:j.payment||'Brouillon',date:j.invoiceDate||j.date,tva:.19,...documentAmounts(lignes),lignes};}
const invoiceIssuer={
 name:'VECTOR MECANIC',
 address:['Route El Ain Km 1, Imm Hnena Kassas','El Marrekchi, Merkez Chaker, Sfax Ouest','Sfax, 3072'],
 matricule:'2004588A',tva:'P',category:'M',establishment:'000',email:'masmoudi32ahmed@gmail.com'
};
function issuerFiscalLine(){return 'M.F: '+invoiceIssuer.matricule+' / '+invoiceIssuer.tva+' / '+invoiceIssuer.category+' / '+invoiceIssuer.establishment;}
function invoiceIssuerMarkup(){
 return '<div class="invoice-issuer"><div class="tag">ATELIER MÉCANIQUE · SFAX</div><h2>VECTOR <span style="color:#e77d18">MECANIC</span></h2><div class="issuer-fiscal">'+esc(issuerFiscalLine())+'</div><div class="issuer-address">'+invoiceIssuer.address.map(esc).join('<br>')+'<br>'+esc(invoiceIssuer.email)+'</div></div>';
}

const documentNatures=[['piece','Pièces de rechange'],['labour','Main-d’œuvre']];
function invoiceGroups(inv){
 const groups=documentNatures.map(([key,label])=>{
  const lines=inv.lignes.filter(l=>lineNature(l)===key);
  const ht=lines.reduce((sum,l)=>sum+lineMoney(l).net,0);
  return {key,label,lines,ht,tax:Math.round(ht*inv.tva)};
 });
 // Keep the original invoice totals, including the one-millime rounding residual.
 const last=groups[1].lines.length?groups[1]:groups[0];
 last.ht+=Math.round(inv.ht*1000)-groups.reduce((a,g)=>a+g.ht,0);
 last.tax+=Math.round(inv.tax*1000)-groups.reduce((a,g)=>a+g.tax,0);
 return groups.map(g=>({...g,ht:g.ht/1000,tax:g.tax/1000,ttc:(g.ht+g.tax)/1000}));
}
const commercialColumns=['Description','Quantité','PUHT','R%','TVA','Total HT'];
function columnsForNature(nature){return nature==='piece'?['Référence',...commercialColumns]:commercialColumns;}
function commercialRow(l,nature){
 const priced=l.price!=null&&Number.isFinite(Number(l.price));
 return tr([...(nature==='piece'?[esc(l.reference||'—')]:[]),(l.type?'<span class="sub">'+esc(l.type)+'</span>':'')+esc(l.designation||'—'),esc(l.quantity),priced?fmt(l.price):'—',priced?discountLabel(l.discount):'—',priced?'19,00':'—',priced?fmt(lineMoney(['',l.quantity,l.price,'',{},'',l.discount]).net/1000):'—']);
}
function commercialTotalsMarkup(a){
 return '<div class="document-final-total commercial-totals">'+[['Total HT',a.gross],['Total R%',a.discount],['Total TVA',a.tax],['Total NET',a.ttc]].map(([label,val],i)=>'<div'+(i===3?' class="document-total-ttc"':'')+'><span>'+label+'</span><strong>'+fmt(val)+'</strong></div>').join('')+'</div>';
}
// Conversion du Total NET en lettres, à partir du montant arrondi au millime.
function frenchInteger(n){
 const units=['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize'];
 function under100(v,beforeMille=false){
  if(v<17)return units[v];
  if(v<20)return 'dix-'+units[v-10];
  if(v<70){const tens=['','','vingt','trente','quarante','cinquante','soixante'][Math.floor(v/10)],r=v%10;return tens+(r===0?'':r===1?' et un':'-'+units[r]);}
  if(v<80)return 'soixante'+(v===71?' et onze':'-'+under100(v-60));
  if(v===80)return beforeMille?'quatre-vingt':'quatre-vingts';
  return 'quatre-vingt-'+under100(v-80);
 }
 function under1000(v,beforeMille=false){
  if(v<100)return under100(v,beforeMille);
  const h=Math.floor(v/100),r=v%100;
  return (h===1?'cent':units[h]+' cent'+(!r&&!beforeMille?'s':''))+(r?' '+under100(r,beforeMille):'');
 }
 if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Montant hors limites');
 if(n===0)return units[0];
 const scales=['','mille','million','milliard','billion','billiard'],parts=[];
 for(let i=0;n>0;i++,n=Math.floor(n/1000)){
  const v=n%1000;if(!v)continue;
  parts.unshift(i===1&&v===1?'mille':under1000(v,i===1)+(i?' '+scales[i]+(i>=2&&v>1?'s':''):''));
 }
 return parts.join(' ');
}
function amountInWords(amount){
 const millimes=Math.round(Number(amount)*1000);
 if(!Number.isSafeInteger(millimes))return 'Montant hors limites.';
 const absolute=Math.abs(millimes),dinars=Math.floor(absolute/1000),rest=absolute%1000;
 const words=(millimes<0?'moins ':'')+frenchInteger(dinars)+(dinars>=1000000&&dinars%1000000===0?' de':'')+' dinar'+(dinars>1?'s':'')+' et '+frenchInteger(rest)+' millime'+(rest>1?'s':'');
 return words.charAt(0).toUpperCase()+words.slice(1)+'.';
}
const documentThanks='Nous vous remercions de votre confiance.';
function amountWordsLabel(kind){
 return kind==='delivery'?'Arrêté le présent bon de livraison à la somme de :':kind==='quote'?'Arrêté le présent devis à la somme de :':'Arrêtée la présente facture à la somme de :';
}
function documentClosingMarkup(summary,kind='invoice'){
 const amount=summary?'<div class="amount-in-words"><b>'+amountWordsLabel(kind)+'</b><p>'+esc(amountInWords(summary.ttc))+'</p></div>':'<p class="muted">Montants non enregistrés sur ce bon historique.</p>';
 const signatures=kind==='quote'?'':'<div class="document-signatures"><div><b>Signature et cachet</b></div>'+(kind==='delivery'?'<div><b>Signature du client</b></div>':'')+'</div>';
 return '<section class="document-closing"><div class="document-closing-grid">'+amount+(summary?commercialTotalsMarkup(summary):'')+'</div>'+signatures+'</section><div class="document-thanks">'+documentThanks+'</div>';
}
function groupedInvoiceMarkup(inv,kind='invoice'){
 const sections=invoiceGroups(inv).map(g=>'<section class="document-group commercial-group"><h3>'+g.label+'</h3>'+table(columnsForNature(g.key),g.lines.map(l=>commercialRow({designation:l[0],quantity:l[1],price:l[2],type:l[3],discount:lineDiscount(l),reference:lineReference(l)},g.key)))+'</section>').join('');
 return sections+documentClosingMarkup(inv,kind);
}

function renderInvoices(){
 const issued=jobs.filter(j=>j.invoice),requested=findJob(q.get('intervention'));let chosen=null;
 $('stats').innerHTML=stat('Factures émises',issued.length,'Dossiers facturés')+stat('À préparer',jobs.filter(j=>j.status==='Terminée'&&!j.invoice).length,'Interventions terminées non facturées')+stat('Total payé TTC',fmt(issued.filter(j=>j.payment==='Payée').reduce((s,j)=>s+invoiceFor(j).ttc,0)),'Données de démonstration');
 function list(){const term=$('invoice-search').value; $('invoice-list').innerHTML=table(['Facture','Client / Véhicule','Date','Paiement','Total TTC','Actions'],issued.filter(j=>searchMatch([j.invoice,j.invoiceSnapshot.client.nom,j.invoiceSnapshot.vehicle.plaque,carName(j.invoiceSnapshot.vehicle),j.id].join(' '),term)).map(j=>tr([esc(j.invoice),inline(j.invoiceSnapshot.client.nom,j.invoiceSnapshot.vehicle.plaque),esc(invoiceFor(j).date),badge(j.payment||'À payer'),fmt(invoiceFor(j).ttc),'<div class="actions-row">'+ficheButton('facture',j.id)+'</div>' ])));}
 $('invoice-search').addEventListener('input',list);list();bindDelete();
 function refresh(){const j=chosen,inv=invoiceFor(j),snap=j.invoiceSnapshot,c=snap.client,v=snap.vehicle;$('paper').innerHTML='<div class="invoice-heading">'+invoiceIssuerMarkup()+'<div class="invoice-reference"><h2>FACTURE</h2><div class="primary">'+esc(inv.num)+'</div><div class="sub">Date : '+esc(inv.date)+'</div><div style="margin-top:8px">'+badge(inv.status)+'</div></div></div><div class="invoice-address"><div><div class="tag">Facturé à</div><strong>'+esc(c.nom)+'</strong><br>'+esc(c.ville||c.tel||'')+'<br>'+esc(c.email||c.tel2||'')+'<br>Réf. '+esc(c.id)+'</div><div><div class="tag">Véhicule / Intervention</div><strong>'+esc(carName(v))+'</strong><br>Immatriculation : '+esc(v.plaque)+'<br>Kilométrage : '+km(snap.km)+'<br>'+esc(j.id+' · '+snap.type)+'</div></div>'+groupedInvoiceMarkup(inv);
 $('related').innerHTML=detailrow(j.type,j.id,link('Intervention','interventions/interventions.html?intervention='+j.id))+detailrow(carName(v),v.plaque,link('Véhicule','vehicules/vehicules.html?vehicule='+v.id))+detailrow(c.nom,c.id,link('Client','clients/clients.html?client='+c.id));}
 const open=bindDossierDialog('facture',$('invoice-list'),id=>{
  const j=issued.find(x=>x.id===id);if(!j)return false;
  chosen=j;$('facture-dialog-title').textContent=j.invoice;$('facture-dialog-ref').textContent='FACTURE · '+invoiceFor(j).date;
  refresh();$('print-paper').innerHTML=$('paper').innerHTML;return true;
 });
 $('pdf').addEventListener('click',()=>{if(chosen)downloadPDF(chosen);});
 $('print').addEventListener('click',()=>{if(chosen)window.print();});
 if(issued.includes(requested))open(requested.id);
}


// PDF A4 autonome : les longs libellés sont répartis sur plusieurs lignes et pages.
// En-tête des devis et bons : disposition inspirée du document de référence.
function positionedDocumentHeader(title,referenceMarkup,clientMarkup){
 return '<div class="positioned-document-header">'+invoiceIssuerMarkup()+'<div class="positioned-title"><h2>'+esc(title)+'</h2></div><div class="positioned-client">'+clientMarkup+'</div><div class="positioned-reference">'+referenceMarkup+'</div></div>';
}
function workshopDocumentPDF({number,date,title,client,vehicle,jobId,jobDate,mileage,status,groups,summary}){
 const pages=[];let commands=[],y=0;
 const special={'€':128,'–':150,'—':151,'’':146,'œ':156,'Œ':140,'“':147,'”':148,' ':32,' ':32};
 const hex=s=>Array.from(String(s??''),ch=>(special[ch]??(ch.charCodeAt(0)<=255?ch.charCodeAt(0):63)).toString(16).padStart(2,'0')).join('').toUpperCase();
 const t=(x,y,s,size=9,bold=false,col='0.07 0.14 0.21')=>commands.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+col+' rg 1 0 0 1 '+x+' '+y+' Tm <'+hex(s)+'> Tj ET');
 const rect=(x,y,w,h,col)=>commands.push(col+' rg '+x+' '+y+' '+w+' '+h+' re f');
 const line=(x,y,w)=>rect(x,y,w,.7,'0.80 0.85 0.90');
 const money=n=>Number(n).toFixed(3).replace('.',',')+' DT';
 const wrap=(s,max)=>{const a=[];let rest=String(s??'').trim();while(rest.length>max){let k=rest.lastIndexOf(' ',max);if(k<=0)k=max;a.push(rest.slice(0,k));rest=rest.slice(k).trim();}if(rest)a.push(rest);return a.length?a:['—'];};
 const isDelivery=title==='BON DE LIVRAISON',isQuote=title==='DEVIS', navy='0.043 0.114 0.196',white='1 1 1',orange='1 0.71 0.4';
 function newPage(){
  if(commands.length)pages.push(commands.join('\n')+'\n');
  commands=[];
  rect(0,742,595,100,navy);rect(0,739,595,3,'1 0.58 0.17');
  t(40,812,invoiceIssuer.name,22,true,white);t(40,795,issuerFiscalLine(),9,true,orange);
  invoiceIssuer.address.forEach((a,i)=>t(40,783-i*12,a,9,false,white));
  t(40,747,invoiceIssuer.email,9,false,white);
  if(isQuote||isDelivery){
   t(330,786,title,isDelivery?17:22,true,white);
   t(330,722,number,11,true);t(330,706,'Date : '+date,10);if(isQuote&&status)t(330,690,'Statut : '+status,9);
  }else{
   t(330,810,title,22,true,white);t(330,786,number,11,true,white);t(330,770,'Date : '+date,10,false,white);
  }
  line(40,45,515);
  t(510,30,'Page '+(pages.length+1),8);
  t(209,30,documentThanks,9);
  y=(isQuote||isDelivery)&&pages.length?665:715;
 }
 newPage();
 const positioned=isDelivery||isQuote,clientX=positioned?95:40;
 if(positioned)y-=12;
 t(clientX,y,positioned?'CLIENT':'FACTURÉ À',10,true);if(!positioned)t(310,y,'VÉHICULE / INTERVENTION',10,true);
 const left=[...wrap(client.nom,37), 'Tél. : '+(client.tel||'—'), ...(client.tel2?['Tél. 2 : '+client.tel2]:[]),'Réf. '+client.id];
 const right=(isQuote||isDelivery)?[]:[...wrap(carName(vehicle),38),'Immatriculation : '+vehicle.plaque,...(mileage!=null?['Kilométrage : '+km(Number(mileage))]:[]),...(isDelivery?['N° châssis : '+(vehicle.chassis||'—')]:[]),jobId+(jobDate?' · '+jobDate:''),...(status?[(isQuote?'Statut : ':'Paiement : ')+status]:[])];
 left.forEach((v,i)=>t(clientX,y-18-i*13,v,9,i===0));right.forEach((v,i)=>t(310,y-18-i*13,v,9,i===0));y-=Math.max(left.length,right.length)*13+29;
 function heading(label,parts){
  rect(40,y-22,515,22,navy);rect(40,y-22,3,22,'1 0.58 0.17');t(49,y-15,label,11,true,white);y-=22;
  rect(40,y-22,515,22,'0.91 0.94 0.97');
  [...(parts?[['RÉFÉRENCE',48]]:[]),['DESCRIPTION',parts?130:48],['QUANTITÉ',248],['PUHT',309],['R%',378],['TVA',422],['TOTAL HT',475]].forEach(([label,x])=>t(x,y-14,label,8,true));
  y-=22;
 }
 groups.forEach(g=>{
  const parts=g.key==='piece',descriptionX=parts?130:48;
  if(y<170)newPage();heading(g.label,parts);
  if(!g.lines.length){t(48,y-14,'Aucune ligne.',9);y-=25;line(40,y,515);}
  g.lines.forEach(l=>{
   const name=wrap(l.designation,parts?18:24),type=wrap(l.type,parts?20:28),reference=parts?wrap(l.reference||'—',12):[];
   const h=Math.max(reference.length,name.length+(l.type?type.length:0))*11+12;
   if(y-h<60){newPage();heading(g.label+' (suite)',parts);}
   reference.forEach((v,i)=>t(48,y-12-i*11,v,8));
   name.forEach((v,i)=>t(descriptionX,y-12-i*11,v,8.5));
   if(l.type)type.forEach((v,i)=>t(descriptionX,y-12-(name.length+i)*11,v,7,false,'0.35 0.44 0.53'));
   const known=l.price!=null&&Number.isFinite(Number(l.price));
   t(248,y-12,l.quantity,8);t(309,y-12,known?money(l.price):'—',7.5);
   t(378,y-12,known?discountLabel(l.discount):'—',8);t(422,y-12,known?'19,00':'—',8);
   t(475,y-12,known?money(lineMoney(['',l.quantity,l.price,'',{},'',l.discount]).net/1000):'—',7.5);
   y-=h;line(40,y,515);
  });y-=13;
 });
 const kind=isDelivery?'delivery':isQuote?'quote':'invoice';
 const words=summary?wrap(amountInWords(summary.ttc),43):[];
 const labelLines=summary?[amountWordsLabel(kind)]:[];
 const wordsHeight=(words.length+labelLines.length)*12+16;
 const totalsHeight=86;
 const closingHeight=Math.max(summary?totalsHeight:25,wordsHeight)+(isQuote?0:80);
 if(y<closingHeight+55)newPage();
 const top=y;
 if(summary){
  line(315,y,240);
  [['Total HT',summary.gross],['Total R%',summary.discount],['Total TVA',summary.tax],['Total NET',summary.ttc]].forEach(([label,value],i)=>{
   const size=i===3?11:10,amount=money(value);
   const width=Array.from(amount,c=>c==='D'?722:c==='T'?611:(c===','||c===' ')?278:556).reduce((a,b)=>a+b,0)*size/1000;
   t(324,y-15-i*18,label,size,true);
   t(546-width,y-15-i*18,amount,size,i===3);
  });
  y-=78;line(315,y,240);y-=8;
  {
   labelLines.forEach((v,i)=>t(40,top-15-i*12,v,9,true));
   words.forEach((v,i)=>t(40,top-15-(labelLines.length+i)*12,v,9));
   y=Math.min(y,top-wordsHeight);
  }
 }else if(isDelivery){
  t(40,y-12,'Montants non enregistrés sur ce bon historique.',9);y-=25;
 }
 if(!isQuote){
  y-=10;
  t(40,y-12,'Signature et cachet',10,true);line(40,y-62,225);
  if(isDelivery){t(315,y-12,'Signature du client',10,true);line(315,y-62,240);}
 }
 pages.push(commands.join('\n')+'\n');
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids ['+pages.map((_,i)=>(5+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
 pages.forEach((stream,i)=>{objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(6+i*2)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');});
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});const xref=pdf.length;return pdf+'xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
}
function makePDF(j){
 const inv=invoiceFor(j),snap=j.invoiceSnapshot,groups=invoiceGroups(inv);
 return workshopDocumentPDF({number:inv.num,date:inv.date,title:'FACTURE',client:snap.client,vehicle:snap.vehicle,jobId:j.id,mileage:snap.km,status:inv.status,groups:groups.map(g=>({...g,lines:g.lines.map(l=>({designation:l[0],quantity:Number(l[1]),price:Number(l[2]),type:l[3],discount:lineDiscount(l),reference:lineReference(l)}))})),summary:inv});
}
function downloadPDF(j){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([makePDF(j)],{type:'application/pdf'}));a.href=url;a.download='Vector-Mecanic-'+invoiceFor(j).num+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}



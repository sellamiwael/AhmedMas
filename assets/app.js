
const seed={clients:[{"id": "CL-001", "nom": "Wael Sellami", "tel": "21 399 585", "tel2": "55 812 406", "email": "wael@example.com", "ville": "Sfax", "depuis": "12/01/2026"}, {"id": "CL-002", "nom": "Morched Masmoudi", "tel": "97 858 320", "tel2": "23 674 951", "email": "morched@example.com", "ville": "Sfax", "depuis": "08/03/2026"}, {"id": "CL-003", "nom": "Fatma Masmoudi", "tel": "50 231 654", "tel2": "98 345 672", "email": "fatma@example.com", "ville": "Sfax", "depuis": "21/04/2026"}, {"id": "CL-004", "nom": "Ahmed Masmoudi", "tel": "22 000 000", "tel2": "52 716 843", "email": "ahmed@example.com", "ville": "Sfax", "depuis": "02/09/2026"}],cars:[{"id": "VH-001", "cid": "CL-001", "marque": "Volkswagen", "modele": "Polo 7", "annee": 2018, "plaque": "7816 TN 192", "km": 98500, "energie": "Essence"}, {"id": "VH-002", "cid": "CL-002", "marque": "Ford", "modele": "Focus", "annee": 2019, "plaque": "1234 TN 127", "km": 112300, "energie": "Diesel"}, {"id": "VH-003", "cid": "CL-003", "marque": "Land Rover", "modele": "Range Rover", "annee": 2021, "plaque": "RS 12345678", "km": 62000, "energie": "Diesel"}, {"id": "VH-004", "cid": "CL-004", "marque": "Ford", "modele": "Escort", "annee": 1998, "plaque": "1234 TN 64", "km": 187300, "energie": "Essence"}],jobs:[
{id:'INT-001',vid:'VH-001',date:'05/12/2026',type:'Vidange & filtres',status:'Terminée',km:98500,note:'Remplacement de l’huile moteur et du filtre à huile. Contrôle des niveaux effectué.',lignes:[['Huile moteur 5W-30 (litre)',4,25],['Filtre à huile',1,18],['Main-d’œuvre – vidange',1,35]],invoice:'FAC-2026-001',payment:'Payée'},
{id:'INT-002',vid:'VH-002',date:'06/12/2026',type:'Freinage',status:'En cours',km:112300,note:'Remplacement des plaquettes avant et contrôle des disques.',lignes:[['Jeu de plaquettes avant',1,150],['Main-d’œuvre – freinage',1,60]],invoice:null},
{id:'INT-003',vid:'VH-003',date:'04/12/2026',type:'Diagnostic électronique',status:'Terminée',km:62000,note:'Lecture des codes défauts, contrôle électronique et remise à zéro.',lignes:[['Diagnostic électronique',1,60],['Contrôle et essai',1,25]],invoice:'FAC-2026-002',payment:'À payer'},
{id:'INT-004',vid:'VH-004',date:'06/12/2026',type:'Réparation mécanique',status:'Terminée',km:187300,note:'Remplacement du kit de distribution et de la pompe à eau.',lignes:[['Kit de distribution',1,240],['Pompe à eau',1,95],['Liquide de refroidissement',2,15],['Main-d’œuvre – distribution',1,130]],invoice:null},
{id:'INT-005',vid:'VH-001',date:'07/12/2026',type:'Climatisation',status:'Planifiée',km:98500,note:'Contrôle du circuit et recherche de fuite prévue.',lignes:[['Contrôle climatisation',1,50]],invoice:null}]};
const KEY='vector-mecanic-demo-v3';
let useHash=location.protocol==='file:';
let db;
try{if(!useHash){const saved=localStorage.getItem(KEY);if(saved)db=JSON.parse(saved);localStorage.setItem(KEY,JSON.stringify(db||seed));}}catch(e){useHash=true;}
if(useHash&&location.hash.startsWith('#vm=')){try{db=JSON.parse(decodeURIComponent(location.hash.slice(4)));}catch(e){db=null;}}
if(!db||!Array.isArray(db.clients)||!Array.isArray(db.cars)||!Array.isArray(db.jobs))db=JSON.parse(JSON.stringify(seed));
const clients=db.clients,cars=db.cars,jobs=db.jobs;
for(const j of jobs){
 const legacyType=j.type||'Autre';
 j.lignes=j.lignes.map(l=>[l[0],l[1],l[2],l[3]||legacyType,l[4]||{}]);
 if(j.invoice){j.invoiceLines=(j.invoiceLines||j.lignes).map(l=>[l[0],l[1],l[2],l.length>=4?l[3]:legacyType]);if(!j.invoiceDate)j.invoiceDate=j.date;}
}
function stateHash(){return '#vm='+encodeURIComponent(JSON.stringify(db));}
function persist(){if(!useHash){try{localStorage.setItem(KEY,JSON.stringify(db));return;}catch(e){useHash=true;}}history.replaceState(null,'',location.href.split('#')[0]+stateHash());}
function urlWithState(href){return useHash?href.split('#')[0]+stateHash():href;}
function go(href){persist();location.href=new URL(urlWithState(href),document.baseURI).href;}
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||!useHash||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const href=a.getAttribute('href');if(/^(?:[a-z]+\/)*[a-z]+\.html(?:\?|$)/i.test(href)){e.preventDefault();location.href=new URL(urlWithState(href),document.baseURI).href;}});
function refreshPage(){persist();location.reload();}
function dateFr(){return new Date().toLocaleDateString('fr-FR');}
function nextId(prefix,arr){let n=1;while(arr.some(x=>x.id===prefix+String(n).padStart(3,'0')))n++;return prefix+String(n).padStart(3,'0');}
const $=id=>document.getElementById(id), q=new URLSearchParams(location.search);
const findClient=id=>clients.find(c=>c.id===id), findCar=id=>cars.find(v=>v.id===id), findJob=id=>jobs.find(j=>j.id===id);
const carName=v=>v.marque+' '+v.modele, clientOf=v=>findClient(v.cid), carOf=j=>findCar(j.vid), clientOfJob=j=>clientOf(carOf(j));
function captureInvoice(j){return {client:{...clientOfJob(j)},vehicle:{...carOf(j)},km:j.km,type:j.type};}
let snapshotMigration=false;for(const j of jobs)if(j.invoice&&!j.invoiceSnapshot){j.invoiceSnapshot=captureInvoice(j);snapshotMigration=true;}
if(snapshotMigration&&!useHash)try{localStorage.setItem(KEY,JSON.stringify(db));}catch(e){useHash=true;}

const fmt=n=>Number(n).toLocaleString('fr-FR',{minimumFractionDigits:3,maximumFractionDigits:3})+' DT', km=n=>n.toLocaleString('fr-FR')+' km';
const total=j=>j.lignes.reduce((s,l)=>s+l[1]*l[2],0), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
function renderClients(){
 const dialog=$('client-dialog'),list=$('list'),search=$('search'),detail=$('detail'),close=$('client-dialog-close');
 let trigger=null;
 $('stats').innerHTML=stat('Clients',clients.length,'Fichier clients')+stat('Véhicules',cars.length,'Parc enregistré')+stat('Clients multi-véhicules',clients.filter(c=>cars.filter(v=>v.cid===c.id).length>1).length,'Plus d’un véhicule');
 function refresh(){
  const filtered=clients.filter(c=>searchMatch(Object.values(c).join(' '),search.value));
  list.innerHTML=table(['Référence','Client','Téléphone 1','Téléphone 2','Véhicules','Actions'],filtered.map(c=>tr([esc(c.id),esc(c.nom),esc(c.tel),esc(c.tel2||'—'),'<b>'+cars.filter(v=>v.cid===c.id).length+'</b>',actionButtons('client',c.id,'clients/clients.html?client='+c.id)])));
 }
 function openClient(id,button=null){
  const chosen=findClient(id);if(!chosen)return;
  trigger=button;
  const own=cars.filter(v=>v.cid===chosen.id);
  $('client-dialog-title').textContent=chosen.nom;
  $('client-dialog-ref').textContent='DOSSIER '+chosen.id;
  detail.innerHTML='<div class="detail-grid">'+field('Téléphone 1',esc(chosen.tel))+field('Téléphone 2',esc(chosen.tel2||'—'))+field('Client depuis',esc(chosen.depuis||'—'))+'</div><h3>Véhicules associés ('+own.length+')</h3>'+(own.length?own.map(v=>detailrow(carName(v),v.plaque+' · '+v.annee,link('Voir le véhicule','vehicules/vehicules.html?client='+chosen.id+'&vehicule='+v.id))).join(''):'<p class="muted">Aucun véhicule associé.</p>')+'<div class="actions-row client-dialog-actions">'+link('Modifier le client','clients/modifyclient.html?client='+chosen.id,'outline')+link('Tous les véhicules du client →','vehicules/vehicules.html?client='+chosen.id,'outline')+link('＋ Ajouter un véhicule','vehicules/addvehicule.html?client='+chosen.id,'orange')+'</div>';
  if(!dialog.open)dialog.showModal();
  detail.scrollTop=0;
  close.focus({preventScroll:true});
 }
 search.addEventListener('input',refresh);
 list.addEventListener('click',e=>{const b=e.target.closest('[data-client-fiche]');if(b)openClient(b.dataset.clientFiche,b);});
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
 $('owner').innerHTML='<option value="">Tous les clients</option>'+clients.map(c=>'<option value="'+c.id+'">'+esc(c.nom)+'</option>').join('');$('owner').value=cid;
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
  const results=items.filter(x=>filter(x,term)), count=results.length;
  matching=results.slice(0,30);active=-1;
  list.innerHTML=matching.map((x,i)=>'<div id="'+id+'-opt-'+i+'" role="option" aria-selected="false" class="lookup-option" data-index="'+i+'">'+esc(x.label)+(x.sub?'<small>'+esc(x.sub)+'</small>':'')+'</div>').join('')+(count>30?'<div class="lookup-hint">30 premiers résultats sur '+count+' — affinez votre recherche.</div>':!count?'<div class="lookup-hint">'+(id==='marque'?'Aucune marque correspondante. Vous pouvez saisir cette marque.':'Aucun client correspondant.')+'</div>':'');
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
  if(e.key==='Enter'&&!list.hidden&&(active>=0||id==='client-search')){e.preventDefault();if(active>=0)select(active);else if(matching.length===1)select(0);}
  if(e.key==='Tab')close();
 });
 document.addEventListener('pointerdown',e=>{if(!input.parentElement.contains(e.target))close();});
 input.addEventListener('blur',e=>{if(!input.parentElement.contains(e.relatedTarget))close();});
}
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
 fields.innerHTML=input('nom','Nom et prénom *','required maxlength="70"')+input('tel','Téléphone 1 *','required type="tel" maxlength="15"')+input('tel2','Téléphone 2','type="tel" maxlength="15"')+input('depuis','Client depuis','maxlength="10"');
 }else{
 if(!clients.length){fields.innerHTML='<p>Ajoutez d’abord un client. '+link('Nouveau client','clients/addclient.html','orange')+'</p>';disableSubmit(form);return;}
 fields.innerHTML=lookupMarkup('client-search','Propriétaire *','Rechercher par nom, téléphone ou référence client.')+'<input type="hidden" id="cid" name="cid">'+lookupMarkup('marque','Marque *','Sélectionner une marque ou la saisir librement.')+input('modele','Modèle *','required maxlength="60"')+input('couleur','Couleur','maxlength="40" list="vehicle-colors" autocomplete="off"')+'<datalist id="vehicle-colors">'+['Blanc','Noir','Gris','Argent','Bleu','Rouge','Vert','Beige','Marron','Jaune','Orange','Violet','Autre'].map(c=>'<option value="'+esc(c)+'"></option>').join('')+'</datalist>'+input('chevaux','Nombre de chevaux fiscaux (CV)','type="number" min="1" max="999" step="1" inputmode="numeric"')+plateFields(item)+input('chassis','N° de châssis','maxlength="30" autocomplete="off" style="text-transform:uppercase"')+input('annee','Année *','required type="number" min="1900" max="2100" step="1"')+input('km','Kilométrage *','required type="number" min="0" max="9999999" step="1"')+'<label for="energie">Carburant *<select id="energie" required><option value=""></option>'+['Essence','Diesel','Hybride','Électrique','Autre'].map(s=>'<option>'+s+'</option>').join('')+'</select></label>';
 initVehicleLookups(item.cid||findClient(q.get('client'))?.id||'');
 $('marque').value=item.marque||'';$('energie').value=item.energie||'';
 initPlateFields();
 $('chassis').addEventListener('input',()=>{$('chassis').value=$('chassis').value.toUpperCase();});
 }
 if(record)$('cancel').href=base+'?'+kind+'='+record.id;
 const val=id=>$(id).value.trim(),phone=s=>s.replace(/\D/g,''),formatPhone=s=>s?phone(s).replace(/^(\d{2})(\d{3})(\d{3})$/,'$1 $2 $3'):'';
 form.addEventListener('submit',e=>{
 e.preventDefault();message.textContent='';
 let data;
 if(isClient){
 if(!val('nom')||!/^[\d ]+$/.test(val('tel'))||phone(val('tel')).length!==8||(val('tel2')&&(!/^[\d ]+$/.test(val('tel2'))||phone(val('tel2')).length!==8))){message.textContent='Indiquez un nom et des numéros de téléphone à 8 chiffres (Téléphone 2 facultatif).';return;}
 if(val('depuis')&&!/^\d{2}\/\d{2}\/\d{4}$/.test(val('depuis'))){message.textContent='La date doit être au format JJ/MM/AAAA.';return;}
 data={nom:val('nom'),tel:formatPhone(val('tel')),tel2:formatPhone(val('tel2')),email:item.email||'',ville:item.ville||'',depuis:val('depuis')||dateFr()};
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
function fieldsForService(type){return Object.prototype.hasOwnProperty.call(serviceFields,type)?serviceFields[type]:[];}
function serviceFieldsMarkup(type,data={}){
 const fields=fieldsForService(type);
 if(!fields.length)return '';
 return '<div class="service-extra-heading">Informations complémentaires · '+esc(type)+'</div>'+fields.map(([key,label,kind,choices])=>{
 const selected=String(data[key]??'');
 return '<label>'+label+(kind==='select'?'<select data-service-field="'+key+'"><option value=""></option>'+choices.map(c=>'<option value="'+esc(c)+'" '+(c===selected?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select>':'<input data-service-field="'+key+'" type="'+kind+'" value="'+esc(selected)+'" '+(kind==='number'?'min="0" max="9999999" step="1"':kind==='text'?'maxlength="80"':'')+'>')+'</label>';
 }).join('')+(fields.some(f=>f[0]==='nextKm')?'<div class="service-hint">Renseignez les échéances selon le véhicule et les préconisations du constructeur. Aucun intervalle n’est imposé.</div>':'');
}
function serviceDetails(line){
 const fields=fieldsForService(line[3]),data=line[4]||{};
 const details=fields.filter(([key])=>data[key]!==undefined&&data[key]!==null&&data[key]!=='').map(([key,label,kind])=>esc(label)+' : '+esc(kind==='date'?toFR(String(data[key])):String(data[key])));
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
  return [r.querySelector('.line-name').value.trim(),r.querySelector('.line-qty').value,r.querySelector('.line-price').value,type,data];
 });}
 function calc(){const sum=readRows().reduce((a,l)=>a+(Number(l[1])||0)*(Number(l[2])||0),0);$('line-total').textContent=fmt(sum);if($('invoice-total'))$('invoice-total').textContent=fmt(Math.round((sum+Math.round(sum*.19*1000)/1000)*1000)/1000);}
 function render(){
 root.innerHTML=rows.map((r,i)=>{
  const types=[...new Set([...jobTypes,r[3]].filter(Boolean))];
  const typeOptions='<option value=""></option>'+types.map(t=>'<option value="'+esc(t)+'" '+(t===r[3]?'selected':'')+'>'+esc(t)+'</option>').join('');
  return '<div class="edit-line typed-line"><label>Type d’intervention '+(service?'*':'')+'<select class="line-type" '+(service?'required':'')+'>'+typeOptions+'</select></label><label>Désignation *<input class="line-name" value="'+esc(r[0])+'" maxlength="48" required></label><label>Qté *<input class="line-qty" type="number" min="1" max="999" step="1" required value="'+esc(r[1])+'"></label><label>Prix unitaire HT (DT) *<input class="line-price" type="number" min="0" max="99999.999" step="0.001" required value="'+esc(r[2])+'"></label><button class="danger small line-remove" type="button" data-row="'+i+'" '+(rows.length===1?'disabled':'')+'>Supprimer</button>'+(service?'<div class="line-service-extra" '+(fieldsForService(r[3]).length?'':'hidden')+'>'+serviceFieldsMarkup(r[3],r[4])+'</div>':'')+'</div>';
 }).join('');$('add-line').disabled=rows.length>=10;calc();
 }
 $('add-line').addEventListener('click',()=>{rows.splice(0,rows.length,...readRows());if(rows.length<10)rows.push(['','','','',{}]);render();});
 root.addEventListener('input',calc);
 root.addEventListener('change',e=>{if(service&&e.target.classList.contains('line-type')){
 const extra=e.target.closest('.edit-line').querySelector('.line-service-extra');
 extra.innerHTML=serviceFieldsMarkup(e.target.value);
 extra.hidden=!fieldsForService(e.target.value).length;
 }calc();});
 root.addEventListener('click',e=>{const b=e.target.closest('.line-remove');if(!b||rows.length<=1)return;rows.splice(0,rows.length,...readRows());rows.splice(Number(b.dataset.row),1);render();});
 function reset(items){rows.splice(0,rows.length,...(items.length?items.map(r=>[...r]):[['','','','',{}]]));render();}
 reset(initial);
 return {reset,read:()=>{const r=readRows();if(!r.length||r.some(l=>(service&&!l[3])||!l[0]||l[1]===''||l[2]===''||!Number.isInteger(Number(l[1]))||Number(l[1])<1||Number(l[1])>999||!Number.isFinite(Number(l[2]))||Number(l[2])<0||Number(l[2])>99999.999))return null;return r.map(l=>service?[l[0],Number(l[1]),Number(l[2]),l[3],l[4]]:[l[0],Number(l[1]),Number(l[2]),l[3]]);}};
}
function linesMarkup(invoice=false){return '<section class="wide lines-section"><h3>Pièces et main-d’œuvre</h3>'+(!invoice?'<p class="muted line-intro">Choisissez un type par ligne. Les champs complémentaires apparaissent selon l’intervention.</p>':'')+'<div id="line-editor"></div><div class="actions-row" style="margin-top:12px"><button id="add-line" class="outline" type="button">＋ Ajouter une ligne</button><span class="sub">10 lignes maximum par document</span></div><div class="total-row final"><b>Total HT</b><b id="line-total"></b></div>'+(invoice?'<div class="total-row"><b>Total TTC (TVA démo 19 %)</b><b id="invoice-total"></b></div>':'')+'</section>';}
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
 if(record)$('cancel').href='interventions/interventions.html?intervention='+record.id;
 const editor=lineEditor(item.lignes||[['','','','',{}]],{service:true});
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
 fields.innerHTML=formSelect('invoice-job','Intervention terminée *',eligible.map(j=>[j.id,j.id+' · '+j.type+' · '+clientOfJob(j).nom+' · '+carOf(j).plaque]))+formInput('invoice-num','Numéro de facture (automatique)',invoiceNumber(todayISO()),'readonly')+formInput('invoice-date','Date de facture *',todayISO(),'required type="date"')+formSelect('payment','Statut du paiement *',paymentStatuses.map(s=>[s,s]))+'<div class="wide notice" id="invoice-client" aria-live="polite"></div>'+linesMarkup(true);
 $('invoice-job').value=current?.id||'';$('payment').value='À payer';
 const editor=lineEditor(current?current.lignes:[['','','']]);
 function related(){const j=findJob($('invoice-job').value);$('invoice-client').textContent=j?clientOfJob(j).nom+' · '+carName(carOf(j))+' · '+carOf(j).plaque:'Choisissez une intervention terminée.';}
 related();$('invoice-job').addEventListener('change',()=>{const j=findJob($('invoice-job').value);editor.reset(j?.lignes||[['','','']]);related();});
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
 return '<div class="actions-row job-docs">'+invoice+delivery+'</div>';
}
function renderJobs(){
 const vid=findCar(q.get('vehicule'))?.id||'',requested=findJob(q.get('intervention')),chosen=requested&&(!vid||requested.vid===vid)?requested:null;
 $('stats').innerHTML=stat('Interventions',jobs.length,'Toutes les opérations')+stat('En cours / planifiées',jobs.filter(j=>j.status!=='Terminée').length,'Travaux à suivre')+stat('Terminées',jobs.filter(j=>j.status==='Terminée').length,'Prêtes à facturer ou facturées');
 $('vehicle').innerHTML='<option value="">Tous les véhicules</option>'+cars.map(v=>'<option value="'+esc(v.id)+'">'+esc(carName(v)+' · '+v.plaque)+'</option>').join('');$('vehicle').value=vid;
 function refresh(){const term=$('search').value,vehicle=$('vehicle').value,status=$('status').value,filtered=jobs.filter(j=>(!vehicle||j.vid===vehicle)&&(!status||j.status===status)&&searchMatch([j.id,j.type,carName(carOf(j)),carOf(j).plaque,clientOfJob(j).nom].join(' '),term));$('list').innerHTML=table(['Intervention','Véhicule / Client','Total HT','Actions'],filtered.map(j=>tr([inline(j.type,j.id+' · '+j.date),inline(carName(carOf(j)),clientOfJob(j).nom+' · '+carOf(j).plaque),'<span class="money">'+fmt(total(j))+'</span>',actionButtons('intervention',j.id,'interventions/interventions.html?intervention='+j.id+(vehicle?'&vehicule='+vehicle:''))+jobDocumentButtons(j) ])));$('add-job').href='interventions/addintervention.html'+(vehicle?'?vehicule='+vehicle:'');}
 ['search','vehicle','status'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',refresh));refresh();bindDelete();
 const open=bindDossierDialog('intervention',$('list'),id=>{
 const chosen=findJob(id);if(!chosen)return false;
 $('intervention-dialog-title').textContent=chosen.type;$('intervention-dialog-ref').textContent=chosen.id+' · '+chosen.date;
 const car=carOf(chosen);
 $('detail').innerHTML='<div class="detail-grid">'+field('Véhicule','<a href="vehicules/vehicules.html?vehicule='+car.id+'">'+esc(carName(car))+'</a>')+field('Client',esc(clientOfJob(chosen).nom))+field('Kilométrage',km(chosen.km))+'</div><p class="job-note">'+esc(chosen.note)+'</p><h3>Pièces et main-d’œuvre</h3>'+table(['Type d’intervention','Désignation','Qté','Prix HT','Total HT'],chosen.lignes.map(l=>tr([esc(l[3]||chosen.type),esc(l[0])+serviceDetails(l),esc(l[1]),fmt(l[2]),fmt(l[1]*l[2])])))+'<div class="total-row final"><b>Total HT</b><b class="money">'+fmt(total(chosen))+'</b></div><div class="actions-row" style="margin-top:15px">'+link('Modifier','interventions/modifyintervention.html?intervention='+chosen.id,'outline')+(chosen.status==='Terminée'?'':'<button type="button" class="orange" id="finish-job">Marquer comme terminée</button>')+jobDocumentButtons(chosen)+'</div>';
 if(chosen.status!=='Terminée')$('finish-job').addEventListener('click',()=>{chosen.status='Terminée';updateVehicleMileage(chosen);go('interventions/interventions.html?intervention='+chosen.id);});
 return true;});
 if(chosen)open(chosen.id);
}
function invoiceFor(j){const lignes=j.invoiceLines||j.lignes,ht=Math.round(lignes.reduce((s,l)=>s+l[1]*l[2],0)*1000)/1000,tax=Math.round(ht*.19*1000)/1000;return {num:j.invoice||'BROUILLON-'+j.id,status:j.payment||'Brouillon',date:j.invoiceDate||j.date,tva:.19,ht,tax,ttc:Math.round((ht+tax)*1000)/1000,lignes};}
const invoiceIssuer={
 name:'VECTOR MECANIC',
 address:['Route El Ain Km 1, Imm Hnena Kassas','El Marrekchi, Merkez Chaker, Sfax Ouest','Sfax, 3072'],
 matricule:'2004588A',tva:'P',category:'M',establishment:'000',email:'masmoudi32ahmed@gmail.com'
};
function issuerFiscalLine(){return 'M.F: '+invoiceIssuer.matricule+' / '+invoiceIssuer.tva+' / '+invoiceIssuer.category+' / '+invoiceIssuer.establishment;}
function invoiceIssuerMarkup(){
 return '<div class="invoice-issuer"><div class="tag">ATELIER MÉCANIQUE · SFAX</div><h2>VECTOR <span style="color:#e77d18">MECANIC</span></h2><div class="issuer-fiscal">'+esc(issuerFiscalLine())+'</div><div class="issuer-address">'+invoiceIssuer.address.map(esc).join('<br>')+'<br>'+esc(invoiceIssuer.email)+'</div><div class="tag">Document de démonstration</div></div>';
}
function renderInvoices(){
 const issued=jobs.filter(j=>j.invoice),requested=findJob(q.get('intervention'));let chosen=null;
 $('stats').innerHTML=stat('Factures émises',issued.length,'Dossiers facturés')+stat('À préparer',jobs.filter(j=>j.status==='Terminée'&&!j.invoice).length,'Interventions terminées non facturées')+stat('Total payé TTC',fmt(issued.filter(j=>j.payment==='Payée').reduce((s,j)=>s+invoiceFor(j).ttc,0)),'Données de démonstration');
 function list(){const term=$('invoice-search').value; $('invoice-list').innerHTML=table(['Facture','Client / Véhicule','Date','Paiement','Total TTC','Actions'],issued.filter(j=>searchMatch([j.invoice,j.invoiceSnapshot.client.nom,j.invoiceSnapshot.vehicle.plaque,carName(j.invoiceSnapshot.vehicle),j.id].join(' '),term)).map(j=>tr([esc(j.invoice),inline(j.invoiceSnapshot.client.nom,j.invoiceSnapshot.vehicle.plaque),esc(invoiceFor(j).date),badge(j.payment||'À payer'),fmt(invoiceFor(j).ttc),'<div class="actions-row">'+ficheButton('facture',j.id)+'</div>' ])));}
 $('invoice-search').addEventListener('input',list);list();bindDelete();
 function refresh(){const j=chosen,inv=invoiceFor(j),snap=j.invoiceSnapshot,c=snap.client,v=snap.vehicle;$('paper').innerHTML='<div class="invoice-heading">'+invoiceIssuerMarkup()+'<div class="invoice-reference"><h2>FACTURE</h2><div class="primary">'+esc(inv.num)+'</div><div class="sub">Date : '+esc(inv.date)+'</div><div style="margin-top:8px">'+badge(inv.status)+'</div></div></div><div class="invoice-address"><div><div class="tag">Facturé à</div><strong>'+esc(c.nom)+'</strong><br>'+esc(c.ville||c.tel||'')+'<br>'+esc(c.email||c.tel2||'')+'<br>Réf. '+esc(c.id)+'</div><div><div class="tag">Véhicule / Intervention</div><strong>'+esc(carName(v))+'</strong><br>Immatriculation : '+esc(v.plaque)+'<br>Kilométrage : '+km(snap.km)+'<br>'+esc(j.id+' · '+snap.type)+'</div></div>'+table(['Désignation','Qté','P.U. HT','Total HT'],inv.lignes.map(l=>tr([(l[3]?'<span class="sub">'+esc(l[3])+'</span>':'')+esc(l[0]),esc(l[1]),fmt(l[2]),fmt(l[1]*l[2])])))+'<div class="totals"><div class="total-row"><span>Sous-total HT</span><b>'+fmt(inv.ht)+'</b></div><div class="total-row"><span>TVA démo (19 %)</span><b>'+fmt(inv.tax)+'</b></div><div class="total-row final"><span>Total TTC</span><span>'+fmt(inv.ttc)+'</span></div></div><div class="invoice-note">Merci de votre confiance. Document fictif sans valeur comptable ou fiscale. Le taux de TVA est illustratif et doit être validé avant toute utilisation professionnelle.</div>';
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

function makePDF(j){
 const inv=invoiceFor(j),snap=j.invoiceSnapshot,c=snap.client,v=snap.vehicle,commands=[];
 const hex=s=>{const special={'€':128,'–':150,'—':151,'’':146,'œ':156,'Œ':140,'“':147,'”':148,' ':32,' ':32};return Array.from(String(s),ch=>(special[ch]??(ch.charCodeAt(0)<=255?ch.charCodeAt(0):63)).toString(16).padStart(2,'0')).join('').toUpperCase()};
 const t=(x,y,s,size=10,bold=false,col='0.07 0.14 0.21')=>commands.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+col+' rg 1 0 0 1 '+x+' '+y+' Tm <'+hex(s)+'> Tj ET');
 const rect=(x,y,w,h,color)=>commands.push(color+' rg '+x+' '+y+' '+w+' '+h+' re f');
 const line=(x,y,w)=>rect(x,y,w,0.8,'0.84 0.88 0.91');
 const money=n=>n.toFixed(3).replace('.',',')+' DT';
 rect(0,742,595,100,'0.043 0.114 0.196');rect(0,739,595,3,'1 0.58 0.17');t(40,812,invoiceIssuer.name,23,true,'1 1 1');t(40,795,issuerFiscalLine(),9,true,'1 0.71 0.4');invoiceIssuer.address.forEach((a,i)=>t(40,783-i*12,a,9,false,'1 1 1'));t(40,747,invoiceIssuer.email,9,false,'1 1 1');t(405,805,'FACTURE',23,true,'1 1 1');t(405,782,inv.num,10,true,'1 1 1');t(405,765,inv.date,10,false,'0.72 0.8 0.88');t(405,751,'DÉMONSTRATION',9,true,'1 0.58 0.17');
 t(40,711,'FACTURÉ À',10,true,'0.26 0.39 0.53');t(40,690,c.nom,13,true);t(40,674,c.ville||c.tel||'');t(40,658,c.email||c.tel2||'');t(40,642,'Référence : '+c.id);
 t(325,711,'VÉHICULE / INTERVENTION',10,true,'0.26 0.39 0.53');t(325,690,carName(v),13,true);t(325,674,'Immatriculation : '+v.plaque);t(325,658,'Kilométrage : '+km(snap.km));t(325,642,j.id,9);t(325,626,'Statut : '+inv.status,10,true);
 rect(40,588,515,28,'0.91 0.94 0.97');[['DÉSIGNATION',50],['QTÉ',318],['P.U. HT',383],['TOTAL HT',475]].forEach(([s,x])=>t(x,598,s,9,true));
 let y=569;inv.lignes.forEach(l=>{if(l[3]){t(50,y+5,l[3],8,true,'0.26 0.39 0.53');t(50,y-6,l[0],9);}else t(50,y,l[0],9);t(320,y,l[1],9);t(383,y,money(l[2]),9);t(475,y,money(l[1]*l[2]),8);line(40,y-13,515);y-=32;});
 y-=18;t(345,y,'Sous-total HT');t(475,y,money(inv.ht),10,true);y-=23;t(345,y,'TVA démo (19 %)');t(475,y,money(inv.tax),10,true);y-=35;rect(328,y-10,227,32,'0.043 0.114 0.196');t(340,y,'TOTAL TTC',13,true,'1 1 1');t(462,y,money(inv.ttc),12,true,'1 0.71 0.4');
 line(40,100,515);t(40,83,'Merci de votre confiance.',10,true);t(40,67,'Document fictif sans valeur comptable ou fiscale. TVA illustrative.',9);t(40,52,'Vector Mecanic · Démonstration',8,false,'0.35 0.44 0.53');
 const stream=commands.join('\n')+'\n';const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream'];
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});let xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return pdf;
}
function downloadPDF(j){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([makePDF(j)],{type:'application/pdf'}));a.href=url;a.download='Vector-Mecanic-'+invoiceFor(j).num+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);}



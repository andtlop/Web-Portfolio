/* Entrenador de la página de DNS: inventa ejercicios de zonas y de named.conf y los corrige.
   Solo lo usa dns-examen.html. Se pone en marcha la primera vez que se abre el tema */
const DNS=(()=>{
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const T={30:'30 segundos',60:'1 minuto',300:'5 minutos',600:'10 minutos',900:'15 minutos',1800:'30 minutos',3600:'1 hora',7200:'2 horas',86400:'1 día',604800:'7 días',1209600:'14 días'};
const c=s=>`<code>${s}</code>`,rev=n=>n.split('.').reverse().join('.')+'.in-addr.arpa';
function make(tipo,seed){
 const r=rng(seed),el=a=>a[Math.floor(r()*a.length)];
 const dom=el(['instituto.test','tienda.test','hotel.test','clinica.test','taller.test','biblioteca.test']),net=el(['192.168.5','192.168.20','10.0.8','172.16.4','192.168.100']);
 const s={ttl:el([3600,7200,86400]),serial:1,refresh:el([60,1800,3600,7200]),retry:el([30,300,900]),expire:el([600,86400,604800,1209600]),neg:el([60,300,3600])};
 const base=el([20,50,100]),h=[['ns1',10],['ns2',11],['www',base],['ftp',base+1],['correo1',base+2],['correo2',base+3],[el(['moodle','intranet','wiki']),base+4]];
 const al=[['web','www'],[el(['archivos','descargas']),'ftp']],mx=r()<.5?[[10,'correo1'],[20,'correo2']]:[[10,'correo2'],[20,'correo1']],sub=el(['blog','soporte','eventos']),subip=el([40,41,42]);
 const q={tipo,seed,dom,net,s,h,al,mx,sub,subip},F=n=>n+'.'+dom+'.',P=(a,b)=>a.padEnd(b);
 const soa=n=>`$TTL ${s.ttl}\n@ IN SOA ns1.${dom}. admin.${dom}. (\n        ${n}  ; Serial\n        ${s.refresh}  ; Refresh\n        ${s.retry}  ; Retry\n        ${s.expire}  ; Expire\n        ${s.neg} )  ; Negative Cache TTL\n\n@ IN NS ns1.${dom}.\n@ IN NS ns2.${dom}.\n`;
 const dir=n=>soa(n)+mx.map(m=>`@ IN MX ${m[0]} ${F(m[1])}\n`).join('')+'\n'+h.map(x=>`${P(x[0],9)}IN A ${net}.${x[1]}\n`).join('')+'\n'+al.map(a=>`${P(a[0],10)}IN CNAME ${F(a[1])}\n`).join('');
 const inv=soa(1)+'\n'+h.map(x=>`${P(''+x[1],5)}IN PTR ${F(x[0])}\n`).join('');
 const soaT=`<p>Servidores ${c('ns1')} (maestro) y ${c('ns2')} (esclavo). Administrador ${c('admin@'+dom)}. TTL por defecto ${T[s.ttl]}. Serial 1, refresco ${T[s.refresh]}, reintento ${T[s.retry]}, expiración ${T[s.expire]}, caché negativa ${T[s.neg]}.</p>`;
 const hT=`<p>${h.map(x=>c(x[0])+' '+net+'.'+x[1]).join(', ')}.</p>`;
 const mT=`<p>Correo: ${c(mx[0][1])} es el preferente (10) y ${c(mx[1][1])} el alternativo (20). Alias: ${al.map(a=>c(a[0])+' apunta a '+c(a[1])).join(', ')}.</p>`;
 const z=[[dom,'db.'+dom],[rev(net),'db.'+net]];
 if(tipo=='directa')Object.assign(q,{enun:`<p><b>Escribe el fichero de zona directa de ${dom}.</b></p>`+soaT+hT+mT,ini:'',sol:dir(1)});
 if(tipo=='inversa')Object.assign(q,{enun:`<p><b>Escribe el fichero de la zona inversa de la red ${net}.0/24</b>, del dominio ${dom}.</p>`+soaT+hT,ini:'',sol:inv});
 if(tipo=='delegar')Object.assign(q,{enun:`<p><b>Delega ${sub}.${dom}</b> al servidor ${c('ns1.'+sub+'.'+dom)}, con IP ${net}.${subip}. Edita la zona padre, que es la de abajo. Lo que ya existe tiene que seguir funcionando.</p>`,ini:dir(1),sol:dir(2)+`\n; Delegación\n${sub} IN NS ns1.${sub}.${dom}.\nns1.${sub} IN A ${net}.${subip}\n`});
 if(tipo=='maestro')Object.assign(q,{enun:`<p><b>Declara en el maestro (${net}.10) las zonas directa e inversa de ${dom}</b>, red ${net}.0/24. Ficheros ${c('/etc/bind/'+z[0][1])} y ${c('/etc/bind/'+z[1][1])}. Solo el esclavo (${net}.11) puede transferir, y hay que notificarle los cambios de forma explícita.</p>`,ini:'',sol:z.map(x=>`zone "${x[0]}" {\n    type master;\n    file "/etc/bind/${x[1]}";\n    allow-transfer { ${net}.11; };\n    notify yes;\n    also-notify { ${net}.11; };\n};\n`).join('\n')});
 if(tipo=='esclavo')Object.assign(q,{enun:`<p><b>Declara en el esclavo (${net}.11) las zonas directa e inversa de ${dom}</b>, red ${net}.0/24. El maestro es ${net}.10. Las copias van en ${c('/var/cache/bind/')}, con nombres ${c(z[0][1])} y ${c(z[1][1])}. No permite transferencias a nadie.</p>`,ini:'',sol:z.map(x=>`zone "${x[0]}" {\n    type slave;\n    file "/var/cache/bind/${x[1]}";\n    masters { ${net}.10; };\n    allow-transfer { none; };\n};\n`).join('\n')});
 if(tipo=='fallos'){
  const m=mx[0][1],B=[t=>t.replace(`NS ns1.${dom}.`,`NS ns1.${dom}`),t=>t.replace(`admin.${dom}.`,`admin@${dom}.`),t=>t.replace(new RegExp(`^${m} +IN A.*\n`,'m'),''),t=>t.replace(`MX 20 ${F(mx[1][1])}`,`MX 20 ${net}.${h.find(x=>x[0]==mx[1][1])[1]}`),t=>t.replace(`CNAME ${F(al[0][1])}`,`CNAME ${F(al[0][1]).slice(0,-1)}`),t=>t.replace(new RegExp(`^${al[1][0]} +`,'m'),'www ')];
  for(let i=B.length-1;i>0;i--){const k=Math.floor(r()*(i+1));[B[i],B[k]]=[B[k],B[i]]}
  Object.assign(q,{enun:`<p><b>Este fichero de ${dom} tiene 3 fallos. Arréglalos.</b> Debería cumplir esto:</p>`+soaT+hT+mT,ini:B.slice(0,3).reduce((t,f)=>f(t),dir(1)),sol:dir(1)})}
 q.zona=tipo=='inversa'?rev(net):dom;return q}
const seg=v=>{const m=/^(\d+)([smhdw]?)$/i.exec(v);return m?m[1]*({s:1,m:60,h:3600,d:86400,w:604800}[m[2].toLowerCase()]||1):NaN};
function zona(txt,org){
 org=org.toLowerCase()+'.';const er=[],rr=[];let ttl=null,last=null,buf='',ab=0,ini=0,o=org;
 const abs=n=>{n=n.toLowerCase();return n=='@'?o:n.endsWith('.')?n:n+'.'+o};
 txt.split(/\r?\n/).forEach((l,i)=>{l=l.replace(/;.*/,'');if(!buf.trim()){ini=i+1;buf=''}buf+=(buf?' ':'')+l;ab+=(l.match(/\(/g)||[]).length-(l.match(/\)/g)||[]).length;if(ab>0)return;
  const b=buf.replace(/[()]/g,' ');buf='';ab=0;if(!b.trim())return;const t=b.trim().split(/\s+/),L=`Línea ${ini}: `;
  if(t[0].toUpperCase()=='$TTL'){ttl=seg(t[1]||'');return}if(t[0].toUpperCase()=='$ORIGIN'){o=(t[1]||'').toLowerCase();return}
  let n;if(/^\s/.test(b))n=last;else n=last=abs(t.shift());if(!n){er.push(L+'falta el nombre del registro');return}
  while(t.length&&(/^in$/i.test(t[0])||/^\d+[smhdw]?$/i.test(t[0])))t.shift();
  const y=(t.shift()||'').toUpperCase(),need={SOA:7,NS:1,A:1,AAAA:1,CNAME:1,PTR:1,MX:2}[y];
  if(!need){er.push(L+`no reconozco el tipo de registro «${y||'vacío'}»`);return}
  if(t.length!=need){er.push(L+(t.length<need?`al ${y} le faltan datos`:`al ${y} le sobra texto (¿un espacio dentro de un nombre?)`));return}
  if(y=='A'&&!(/^(\d{1,3}\.){3}\d{1,3}$/.test(t[0])&&t[0].split('.').every(x=>x<256))){er.push(L+`«${t[0]}» no es una IPv4 válida`);return}
  if(y=='MX'&&!/^\d+$/.test(t[0])){er.push(L+'el MX lleva primero la prioridad y luego el servidor');return}
  const x={n,y,l:ini,t};if(['NS','CNAME','PTR','MX'].includes(y)){const w=t[t.length-1];if(/^(\d+\.){3}\d+\.?$/.test(w)){er.push(L+`el ${y} apunta a una IP y tiene que apuntar a un nombre`);x.mal=1}x.d=abs(w)}rr.push(x)});
 if(ab>0)er.push('Falta cerrar el paréntesis del SOA');return{er,rr,ttl}}
function checkZona(q,txt){
 if(!txt.trim())return['El fichero está vacío'];
 const{er,rr,ttl}=zona(txt,q.zona),dom=q.dom+'.',org=q.zona+'.',f=n=>n+'.'+dom,s=q.s,R=[...er],G=(n,y)=>rr.filter(x=>x.n==n&&x.y==y),inv=q.tipo=='inversa';
 if(ttl==null)R.push('Falta $TTL en la primera línea');else if(ttl!=s.ttl)R.push(`El $TTL es ${ttl} y se pide ${s.ttl} (${T[s.ttl]})`);
 const so=rr.filter(x=>x.y=='SOA');if(!so.length)R.push('Falta el registro SOA');else{const x=so[0];if(rr[0]!=x)R.push('El SOA tiene que ser el primer registro');if(so.length>1)R.push('Solo puede haber un SOA');if(x.n!=org)R.push('El SOA tiene que ir en @');
  const ab=v=>v.endsWith('.')?v.toLowerCase():v.toLowerCase()+'.'+org;
  if(ab(x.t[0])!='ns1.'+dom)R.push(`SOA: el servidor debe ser ns1.${dom} (con punto final)`);if(x.t[1].includes('@'))R.push('SOA: en el correo la @ se cambia por un punto');else if(ab(x.t[1])!='admin.'+dom)R.push(`SOA: el correo debe ser admin.${dom} (con punto final)`);
  if(q.tipo=='delegar'){if(!(seg(x.t[2])>1))R.push('No has subido el serial')}else if(seg(x.t[2])!=1)R.push('SOA: el serial pedido es 1');
  [['refresh','Refresh'],['retry','Retry'],['expire','Expire'],['neg','Negative Cache TTL']].forEach(([k,n],i)=>{if(seg(x.t[3+i])!=s[k])R.push(`SOA: ${n} debe ser ${s[k]} (${T[s[k]]})`)})}
 const W=[];for(const n of['ns1','ns2'])W.push([org,'NS',f(n)]);
 if(inv)for(const[n,i]of q.h)W.push([i+'.'+org,'PTR',f(n)]);else{for(const[k,n]of q.mx)W.push([org,'MX',f(n),k]);for(const[n,i]of q.h)W.push([f(n),'A',q.net+'.'+i]);for(const[a,b]of q.al)W.push([f(a),'CNAME',f(b)])}
 if(q.tipo=='delegar')W.push([q.sub+'.'+dom,'NS',`ns1.${q.sub}.${dom}`],[`ns1.${q.sub}.${dom}`,'A',q.net+'.'+q.subip]);
 const used=new Set();for(const[n,y,d,k]of W){const g=G(n,y),v=x=>x.d===undefined?x.t[0]:x.d,ok=g.find(x=>v(x)==d);if(ok){used.add(ok);if(k!=null&&+ok.t[0]!=k)R.push(`Línea ${ok.l}: la prioridad de ${d} debe ser ${k}`);continue}
  const pt=g.find(x=>x.d&&x.d==d+org);if(pt){used.add(pt);R.push(`Línea ${pt.l}: falta el punto final. BIND lo lee como ${pt.d}`);continue}
  const mal=y=='MX'?g.find(x=>x.mal&&+x.t[0]==k):null;if(mal){used.add(mal);continue}
  const corto=n==org?'@':n.slice(0,-org.length-1),un=['A','CNAME','PTR'].includes(y)&&g.find(x=>!used.has(x));
  if(un){used.add(un);R.push(`Línea ${un.l}: ${corto} ${y} debería ser ${d}`)}else R.push(q.tipo=='delegar'&&d.startsWith(`ns1.${q.sub}.`)?'Falta el NS que delega el subdominio':q.tipo=='delegar'&&n.startsWith(`ns1.${q.sub}.`)?'Falta el glue: el registro A del servidor delegado':`Falta el registro: ${corto} IN ${y} ${k!=null?k+' ':''}${d}`)}
 for(const x of rr)if(x.y=='CNAME'&&rr.some(o=>o!=x&&o.n==x.n))R.push(`Línea ${x.l}: ${x.n} tiene un CNAME y otro registro a la vez`);
 for(const x of rr)if(x.y!='SOA'&&!used.has(x)&&!x.mal){if(q.tipo=='delegar'&&x.n.endsWith('.'+q.sub+'.'+dom))R.push(`Línea ${x.l}: los hosts del subdominio van en el servidor delegado, no aquí`);else if(!x.n.endsWith(org))R.push(`Línea ${x.l}: ${x.n} está fuera de la zona`);else if(!R.some(m=>m.startsWith(`Línea ${x.l}:`)))R.push(`Línea ${x.l}: ${x.n} ${x.y} no lo pide el enunciado o está repetido`)}
 return[...new Set(R)]}
function conf(txt){
 const er=[],tk=(txt.replace(/\/\*[\s\S]*?\*\//g,' ').replace(/(\/\/|#).*/g,'').match(/"[^"\n]*"|[{};]|[^\s{};"]+/g)||[]);let i=0;
 const bl=d=>{const o=[];let cur=[];while(i<tk.length){const t=tk[i++];if(t==';'){if(cur.length)o.push(cur);cur=[]}else if(t=='{'){cur.push(bl(d+1));if(tk[i]!=';'){er.push(`Falta ; después de la } de «${cur.filter(x=>typeof x=='string').join(' ')}»`);o.push(cur);cur=[]}}else if(t=='}'){if(!d){er.push('Sobra una }');continue}if(cur.length){er.push(`Falta ; después de «${cur.filter(x=>typeof x=='string').join(' ')}»`);o.push(cur)}return o}else cur.push(t)}
  if(d)er.push('Falta cerrar una }');if(cur.length)er.push(`Falta ; después de «${cur.filter(x=>typeof x=='string').join(' ')}»`),o.push(cur);return o};
 return{er,st:bl(0)}}
function checkConf(q,txt){
 if(!txt.trim())return['El fichero está vacío'];const{er,st}=conf(txt),R=[...er],u=x=>String(x==null?'':x).replace(/"/g,''),m=q.tipo=='maestro',Z=[[q.dom,'db.'+q.dom],[rev(q.net),'db.'+q.net]];
 const zs=st.filter(x=>x[0]=='zone');
 for(const[n,fi]of Z){const z=zs.find(x=>u(x[1]).toLowerCase()==n);if(!z){R.push(`Falta la zona "${n}"`);continue}
  const b=z.find(Array.isArray)||[],g=k=>b.find(x=>k.includes(x[0])),ls=x=>(x&&x.find(Array.isArray)||[]).map(y=>u(y[0])).join(' '),P=`Zona ${n}: `;
  const ty=g(['type']);if(!ty||!(m?['master','primary']:['slave','secondary']).includes(ty[1]))R.push(P+`el tipo debe ser ${m?'master':'slave'}`);
  const file=(m?'/etc/bind/':'/var/cache/bind/')+fi;if(u((g(['file'])||[])[1])!=file)R.push(P+`file debe ser "${file}"`);else if(!g(['file'])[1].startsWith('"'))R.push(P+'la ruta de file va entre comillas');
  const at=ls(g(['allow-transfer']));if(at!=(m?q.net+'.11':'none'))R.push(P+`allow-transfer debe permitir ${m?'solo '+q.net+'.11':'none, a nadie'}`);
  if(m){if(ls(g(['also-notify']))!=q.net+'.11')R.push(P+`falta also-notify con ${q.net}.11`);if(u((g(['notify'])||[])[1])=='no')R.push(P+'notify no puede estar en no')}else if(ls(g(['masters','primaries']))!=q.net+'.10')R.push(P+`masters debe ser ${q.net}.10`)}
 for(const z of zs)if(!Z.some(x=>x[0]==u(z[1]).toLowerCase()))R.push(`La zona "${u(z[1])}" no la pide el enunciado. ¿Octetos al revés?`);
 return R}
const check=(q,t)=>['maestro','esclavo'].includes(q.tipo)?checkConf(q,t):checkZona(q,t);
return{make,check}})();
window.APUNTE.alAbrir('entrenador', () => {
const { $, esc, lee, guarda } = window.APUNTE;
const tipos={directa:'Zona directa',inversa:'Zona inversa',delegar:'Delegar un subdominio',maestro:'named.conf.local del maestro',esclavo:'named.conf.local del esclavo',fallos:'Encuentra los 3 fallos'};
$('#e-tipo').innerHTML=Object.entries(tipos).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
let E;const abre=(tipo,seed,txt)=>{E=DNS.make(tipo,seed);$('#e-tipo').value=tipo;$('#e-enun').innerHTML=E.enun;$('#e-txt').value=txt===undefined?E.ini:txt;$('#e-res').innerHTML='';guarda('dns','ej',{tipo,seed,txt:$('#e-txt').value})};
const sem=()=>1+Math.floor(Math.random()*1e9);
$('#e-tipo').onchange=e=>abre(e.target.value,sem());$('#e-nuevo').onclick=()=>abre(E.tipo,sem());$('#e-reset').onclick=()=>abre(E.tipo,E.seed);
$('#e-txt').oninput=()=>{guarda('dns','ej',{tipo:E.tipo,seed:E.seed,txt:$('#e-txt').value})};
$('#e-ok').onclick=()=>{const r=DNS.check(E,$('#e-txt').value);$('#e-res').innerHTML=r.length?`<p class="dictamen no">${r.length==1?'Queda 1 cosa':'Quedan '+r.length+' cosas'} por arreglar</p><ul>${r.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="dictamen si">Correcto. Está todo lo que pedía el enunciado.</p>'};
$('#e-sol').onclick=()=>{$('#e-res').innerHTML=`<p><b>Una solución válida</b></p><pre class="salida"><code>${esc(E.sol)}</code></pre>`};
const j=lee('dns','ej');j&&tipos[j.tipo]?abre(j.tipo,j.seed,j.txt):abre('directa',sem());
});

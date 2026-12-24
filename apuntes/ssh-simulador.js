/* Simulador de terminales de la página de SSH: dos escenarios con varias máquinas, sus ficheros, su red y sus misiones.
   Solo lo usa ssh.html. Se pone en marcha la primera vez que se abre el tema */
window.APUNTE.alAbrir('lab', () => {
const { $, esc, lee, guarda } = window.APUNTE, store = { get: (k, d) => lee('sim', k) || d, set: (k, v) => guarda('sim', k, v) };
let vivo = false; // no coge el foco hasta que se usa: en el móvil abriría el teclado al entrar
['pointerdown', 'keydown', 'mousedown'].forEach(t => document.getElementById('lab').addEventListener(t, () => { vivo = true; }, true));
const PW='1234';
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const rnd=n=>{let s='';for(let i=0;i<n;i++)s+=B64[Math.random()*64|0];return s};
const HM={};// hash -> host (para known_hosts hasheado)
const DEF_SSHD=`# This is the sshd server system-wide configuration file.  See
# sshd_config(5) for more information.

Include /etc/ssh/sshd_config.d/*.conf

#Port 22
#AddressFamily any
#ListenAddress 0.0.0.0

#HostKey /etc/ssh/ssh_host_rsa_key
#HostKey /etc/ssh/ssh_host_ecdsa_key
#HostKey /etc/ssh/ssh_host_ed25519_key

# Authentication:
#LoginGraceTime 2m
#PermitRootLogin prohibit-password
#StrictModes yes
#MaxAuthTries 6

#PubkeyAuthentication yes
#AuthorizedKeysFile	.ssh/authorized_keys .ssh/authorized_keys2

# To disable tunneled clear text passwords, change to no here!
#PasswordAuthentication yes
#PermitEmptyPasswords no

KbdInteractiveAuthentication no
UsePAM yes

#AllowAgentForwarding yes
#AllowTcpForwarding yes
#GatewayPorts no
X11Forwarding yes
PrintMotd no

AcceptEnv LANG LC_*
Subsystem	sftp	/usr/lib/openssh/sftp-server

# Permitir/denegar (orden: DenyUsers, AllowUsers, DenyGroups, AllowGroups)
#DenyUsers
#AllowUsers
#DenyGroups
#AllowGroups
`;
const DEF_SSHC=`# This is the ssh client system-wide configuration file.  See
# ssh_config(5) for more information.

Include /etc/ssh/ssh_config.d/*.conf

Host *
#   ForwardX11 no
#   PasswordAuthentication yes
#   StrictHostKeyChecking ask
#   IdentityFile ~/.ssh/id_rsa
#   Port 22
    SendEnv LANG LC_*
    HashKnownHosts yes
    GSSAPIAuthentication yes
`;
const KNOWN=('port protocol hostkey permitrootlogin pubkeyauthentication passwordauthentication denyusers allowusers denygroups allowgroups x11forwarding allowtcpforwarding gatewayports include usepam kbdinteractiveauthentication challengeresponseauthentication printmotd acceptenv subsystem strictmodes maxauthtries logingracetime addressfamily listenaddress authorizedkeysfile x11displayoffset x11uselocalhost permittty printlastlog tcpkeepalive usedns banner clientaliveinterval maxsessions permitemptypasswords hostbasedauthentication ignorerhosts allowagentforwarding syslogfacility loglevel pidfile compression').split(' ');
const YN={permitrootlogin:['yes','no','prohibit-password','without-password','forced-commands-only'],pubkeyauthentication:['yes','no'],passwordauthentication:['yes','no'],x11forwarding:['yes','no'],allowtcpforwarding:['yes','no','local','remote','all'],gatewayports:['yes','no','clientspecified']};
function parseSshd(text){const c={},errs=[];text.split('\n').forEach((l,i)=>{const t=l.replace(/#.*/,'').trim();if(!t)return;const m=t.match(/^(\S+)\s*(.*)$/);const k=m[1].toLowerCase(),v=m[2].trim();
 if(!KNOWN.includes(k)){errs.push(`/etc/ssh/sshd_config line ${i+1}: Bad configuration option: ${m[1]}`);return}
 if(YN[k]&&!YN[k].includes(v.toLowerCase())){errs.push(`/etc/ssh/sshd_config line ${i+1}: unsupported option "${v}".`);return}
 if(k==='port'&&!/^\d+$/.test(v)){errs.push(`/etc/ssh/sshd_config line ${i+1}: Badly formatted port number.`);return}
 if(['denyusers','allowusers','denygroups','allowgroups'].includes(k)){c[k]=(c[k]||[]).concat(v.split(/[\s,]+/).filter(Boolean));return}
 if(!(k in c))c[k]=v});
 return{errs,cfg:{port:+(c.port||22),root:(c.permitrootlogin||'prohibit-password').toLowerCase(),pub:(c.pubkeyauthentication||'yes')==='yes',pw:(c.passwordauthentication||'yes')==='yes',x11:(c.x11forwarding||'no')==='yes',tcp:(c.allowtcpforwarding||'yes')!=='no',gw:(c.gatewayports||'no')==='yes',du:c.denyusers||[],au:c.allowusers||[],dg:c.denygroups||[],ag:c.allowgroups||[]}}}
function clientStrict(H){const t=(H.fs['/etc/ssh/ssh_config']||{}).c||'';const m=t.split('\n').map(l=>l.replace(/#.*/,'').trim()).find(l=>/^stricthostkeychecking\s/i.test(l));return m?m.split(/\s+/)[1].toLowerCase():'ask'}

/* ---------- escenarios ---------- */
function mkHost(name,ifs,users,o={}){const H={name,ifs,users:{root:{groups:['root']}},fs:{'/tmp':{t:'d',o:'root'},'/root':{t:'d',o:'root'},'/etc/ssh/ssh_config':{t:'f',c:DEF_SSHC,o:'root'}},sshd:{inst:false,run:false,hk:null,cfg:null},web:!!o.web,fwd:[],router:!!o.router,ipf:false,masq:false,dnat:[],gw:o.gw||null,gui:o.gui!==false,log:[]};
 for(const u in users){H.users[u]={groups:[u,...users[u]]};H.fs['/home/'+u]={t:'d',o:u}}
 if(o.sshd)installSshd(H);return H}
function installSshd(H){if(!H.sshd.hk)H.sshd.hk=rnd(40);if(!H.fs['/etc/ssh/sshd_config'])H.fs['/etc/ssh/sshd_config']={t:'f',c:DEF_SSHD,o:'root'};H.sshd.inst=true;applySshd(H)}
function applySshd(H){const r=parseSshd(H.fs['/etc/ssh/sshd_config'].c);if(r.errs.length){H.sshd.run=false;return r.errs}H.sshd.cfg=r.cfg;H.sshd.run=true;return[]}
const SC={
basico:{title:'escenario básico',info:'clienteSSH 10.10.10.20 (alice, dan y alumno) y serverSSH 10.10.10.10 (bob, y charlie y alumno, que están en sudo).',
 build(){const c=mkHost('clienteSSH',[{ip:'10.10.10.20',net:'lan',dev:'enp0s3'}],{alice:[],dan:[],alumno:['sudo']});
  const s=mkHost('serverSSH',[{ip:'10.10.10.10',net:'lan',dev:'enp0s3'}],{alumno:['sudo'],bob:[],charlie:['sudo']},{sshd:1,gui:false});
  c.fs['/home/alice/fichero.txt']={t:'f',c:'Hola desde el cliente\n',o:'alice'};c.fs['/home/alice/carpetica']={t:'d',o:'alice'};c.fs['/home/alice/carpetica/a.txt']={t:'f',c:'a\n',o:'alice'};
  s.fs['/home/bob/carpebob']={t:'d',o:'bob'};s.fs['/home/bob/carpebob/b.txt']={t:'f',c:'b\n',o:'bob'};s.fs['/home/bob/notas.txt']={t:'f',c:'notas de bob\n',o:'bob'};
  return{hosts:[c,s],tabs:[[c,'alice'],[s,'alumno']],names:{serverssh:'10.10.10.10',clientessh:'10.10.10.20'}}},
 mis:[
 ['Primera conexión','alice entra como bob en el servidor aceptando la huella.','Pestaña clienteSSH: <code>ssh bob@10.10.10.10</code> → <code>yes</code> → 1234. Sal con <code>exit</code>.',S=>S.ev.some(e=>e.t==='login'&&e.fu==='alice'&&e.tu==='bob')],
 ['Consulta known_hosts','Comprueba que la clave del servidor está guardada para alice.','<code>cat ~/.ssh/known_hosts</code> (verás hashes) y <code>ssh-keygen -F 10.10.10.10</code>',S=>S.ev.some(e=>e.t==='kgF'&&e.ok)],
 ['Bórrala y cópiala a mano','Elimínala, añádela con ssh-keyscan y entra sin que pregunte.','<code>ssh-keygen -R 10.10.10.10</code>, <code>ssh-keyscan -H 10.10.10.10 &gt;&gt; ~/.ssh/known_hosts</code>, <code>ssh bob@10.10.10.10</code>',S=>{const a=S.ev.findIndex(e=>e.t==='scanAdd');return a>=0&&S.ev.some((e,i)=>i>a&&e.t==='login'&&!e.prompted&&e.th==='serverSSH')}],
 ['Puerto 2222','Cambia el puerto del servidor y conéctate.','Pestaña serverSSH: <code>sudo nano /etc/ssh/sshd_config</code> → <code>Port 2222</code> → <code>sudo systemctl restart ssh</code>. Cliente: <code>ssh -p 2222 bob@10.10.10.10</code>',S=>S.ev.some(e=>e.t==='login'&&e.port==2222)],
 ['Restaura el 22','Vuelve a dejar el puerto 22 y el servicio funcionando.','Comenta la línea Port o pon 22, y reinicia.',S=>S.ev.some(e=>e.t==='login'&&e.port==2222)&&S.H.serverSSH.sshd.run&&S.H.serverSSH.sshd.cfg.port===22],
 ['DenyGroups sudo','Deniega el grupo sudo: charlie rechazado, bob dentro.','<code>DenyGroups sudo</code>, reinicia, prueba <code>ssh charlie@10.10.10.10</code> y <code>ssh bob@10.10.10.10</code>. Quítalo después (alumno también es sudo).',S=>S.ev.some(e=>e.t==='fail'&&e.tu==='charlie'&&e.dg)&&S.ev.some(e=>e.t==='login'&&e.tu==='bob'&&e.dg)],
 ['scp en las dos direcciones','Copia un fichero al servidor y otro del servidor al cliente.','<code>scp fichero.txt bob@10.10.10.10:</code>, <code>scp bob@10.10.10.10:notas.txt .</code>',S=>S.ev.some(e=>e.t==='scp'&&e.up)&&S.ev.some(e=>e.t==='scp'&&!e.up)],
 ['scp -r','Copia un directorio completo.','<code>scp -r carpetica bob@10.10.10.10:</code>',S=>S.ev.some(e=>e.t==='scp'&&e.r)],
 ['Claves de alice','alice entra a bob con clave pública.','<code>ssh-keygen -t rsa</code> (Enter a todo) · <code>ssh-copy-id bob@10.10.10.10</code>, <code>ssh bob@10.10.10.10</code>',S=>S.ev.some(e=>e.t==='login'&&e.fu==='alice'&&e.tu==='bob'&&e.m==='publickey')],
 ['Solo clave pública','Desactiva las contraseñas y comprueba que alguien sin clave no entra.','<code>PasswordAuthentication no</code> + reinicia · <code>ssh charlie@10.10.10.10</code> o como dan → «Permission denied (publickey)»',S=>S.ev.some(e=>e.t==='fail'&&e.r==='publickey')],
 ['dan también (sin reactivar contraseñas)','dan entra a bob con su propia clave.','Como dan: <code>ssh-keygen -t rsa</code>, <code>cp ~/.ssh/id_rsa.pub /tmp/dan.pub</code>. Vuelve a alice (<code>exit</code>) y: <code>ssh-copy-id -f -i /tmp/dan.pub bob@10.10.10.10</code>. Luego <code>su dan</code> y <code>ssh bob@10.10.10.10</code>',S=>S.ev.some(e=>e.t==='login'&&e.fu==='dan'&&e.tu==='bob'&&e.m==='publickey'&&!e.pwon)],
 ['Revoca a alice','alice ya no entra; dan sí.','Servidor: <code>sudo nano /home/bob/.ssh/authorized_keys</code> y borra la línea de alice. Prueba con los dos.',S=>{const a=S.ev.findIndex(e=>e.t==='fail'&&e.fu==='alice'&&e.tu==='bob'&&e.hadKey);return a>=0&&S.ev.some((e,i)=>i>a&&e.t==='login'&&e.fu==='dan'&&e.tu==='bob')}],
 ['Reinstalar rompe la huella','Purga y reinstala el servidor, provoca el error y corrígelo.','Servidor: <code>sudo apt purge openssh-server</code>, <code>sudo apt install openssh-server</code>. Cliente: <code>ssh bob@10.10.10.10</code> → error → <code>ssh-keygen -R 10.10.10.10</code> → vuelve a entrar. (Tras purge, sshd_config vuelve al de fábrica.)',S=>{const a=S.ev.findIndex(e=>e.t==='hkchanged');return a>=0&&S.ev.some((e,i)=>i>a&&e.t==='login')}],
 ['X11','Lanza una aplicación gráfica remota.','<code>ssh -X bob@10.10.10.10</code> y luego <code>xeyes</code>',S=>S.ev.some(e=>e.t==='x11ok')],
 ['root por SSH','Consigue entrar como root (y recuerda por qué no se hace).','Prueba <code>ssh root@10.10.10.10</code> (falla). Servidor: <code>PermitRootLogin yes</code> + reinicia.',S=>S.ev.some(e=>e.t==='login'&&e.tu==='root'&&e.th==='serverSSH')]]},
redes:{title:'escenario de redes',info:'externa (CLIENTE) 80.0.0.101, router 80.0.0.1 y 192.168.0.1, sshserver (INTERNA) 192.168.0.101 y webserver 192.168.0.102 (Apache). El usuario es alumno, que está en sudo. El router empieza sin configurar.',
 build(){const e=mkHost('externa',[{ip:'80.0.0.101',net:'inet',dev:'enp0s3',m:8}],{alumno:['sudo']},{sshd:1});
  const r=mkHost('router',[{ip:'80.0.0.1',net:'inet',dev:'enp0s3',m:8},{ip:'192.168.0.1',net:'int',dev:'enp0s8',m:24}],{alumno:['sudo']},{router:1,gui:false});
  const s=mkHost('sshserver',[{ip:'192.168.0.101',net:'int',dev:'enp0s3',m:24}],{alumno:['sudo']},{sshd:1,gw:'router',gui:false});
  const w=mkHost('webserver',[{ip:'192.168.0.102',net:'int',dev:'enp0s3',m:24}],{alumno:['sudo']},{web:1,gw:'router',gui:false});
  return{hosts:[e,r,s,w],tabs:[[e,'alumno'],[r,'alumno'],[s,'alumno'],[w,'alumno']],names:{}}},
 mis:[
 ['Router: gateway NAT','Activa el reenvío IP y el MASQUERADE.','Pestaña router: <code>sudo sysctl -w net.ipv4.ip_forward=1</code> (o <code>sudo -i</code> y <code>echo 1 &gt; /proc/sys/net/ipv4/ip_forward</code>) · <code>sudo iptables -t nat -A POSTROUTING ! -d 192.168.0.0/24 -o enp0s3 -j MASQUERADE</code>',S=>S.H.router.ipf&&S.H.router.masq],
 ['Router: DNAT 222 → SSH SERVER','Lo que llegue al 222 del router va a 192.168.0.101:22.','<code>sudo iptables -A PREROUTING -t nat -i enp0s3 -p tcp --dport 222 -j DNAT --to 192.168.0.101:22</code>',S=>S.H.router.dnat.some(d=>d.port==222&&d.ip==='192.168.0.101'&&d.to==22)],
 ['Comprobaciones','webserver llega a la externa; la externa NO llega a Apache.','webserver: <code>ping 80.0.0.101</code> · externa: <code>curl http://192.168.0.102</code> y <code>curl http://80.0.0.1</code>',S=>S.ev.some(e=>e.t==='ping'&&e.ok&&e.fh==='webserver'&&e.ip==='80.0.0.101')&&S.ev.some(e=>e.t==='curl'&&!e.ok&&e.fh==='externa')],
 ['SSH por el DNAT','Desde la externa entra en sshserver por el puerto 222 del router.','<code>ssh -p 222 alumno@80.0.0.1</code> y comprueba con <code>hostname</code>',S=>S.ev.some(e=>e.t==='login'&&e.fh==='externa'&&e.th==='sshserver'&&e.port==222)],
 ['Túnel local -L','Desde la externa ve la web interna por localhost:8080.','<code>ssh -N -f -p 222 -L 8080:192.168.0.102:80 alumno@80.0.0.1</code>, <code>curl http://localhost:8080</code>',S=>S.ev.some(e=>e.t==='curl'&&e.ok&&e.fh==='externa'&&e.via)],
 ['SSH inverso -R','Desde la externa obtén una terminal en la interna sin usar el DNAT.','Pestaña sshserver: <code>ssh -N -f -R 2222:localhost:22 alumno@80.0.0.101</code> · externa: <code>ss -tlnp | grep 2222</code> y <code>ssh -p 2222 alumno@localhost</code>',S=>S.ev.some(e=>e.t==='login'&&e.fh==='externa'&&e.th==='sshserver'&&e.lh)],
 ['Extra: AllowTcpForwarding no','Prohíbe los túneles en sshserver y mira el error.','sshserver: <code>AllowTcpForwarding no</code> + reinicia; <code>pkill ssh</code> en la externa; repite el túnel y el curl',S=>S.ev.some(e=>e.t==='prohib')]]}};

/* ---------- estado ---------- */
let S,cur=0,scName=store.get('sc','basico');if(!SC[scName])scName='basico';
function build(){const b=SC[scName].build();S={H:{},hosts:b.hosts,names:b.names,ev:[],tabs:[]};b.hosts.forEach(h=>S.H[h.name]=h);
 $('#tabs').innerHTML='';$('#term').innerHTML='';
 b.tabs.forEach(([h,u],i)=>{const el=document.createElement('div');el.style.display='none';$('#term').appendChild(el);
  const T={i,el,stack:[{H:h,user:u,cwd:'/home/'+u}],hist:[],hp:0,pend:null,busy:false,label:h.name};S.tabs.push(T);
  const bt=document.createElement('button');bt.type='button';bt.textContent=h.name;bt.onclick=()=>show(i);$('#tabs').appendChild(bt);
  out(T,`Consola local de ${h.name} (${h.ifs.map(f=>f.ip).join(', ')}). Escribe help.`,'dim');newInput(T)});
 $('#scInfo').textContent=SC[scName].info;show(0);renderMis()}
function show(i){cur=i;S.tabs.forEach((t,j)=>{t.el.style.display=j===i?'block':'none'});[...$('#tabs').children].forEach((b,j)=>b.classList.toggle('on',j===i));focus()}
function focus(){if(!vivo)return;const t=S&&S.tabs[cur];if(t){const inp=t.el.querySelector('input');if(inp)inp.focus({preventScroll:true});$('#term').scrollTop=1e9}}
$('#term').addEventListener('click',e=>{if(!window.getSelection().toString())focus()});

/* ---------- salida ---------- */
function out(T,text,cls){const d=document.createElement('div');if(cls)d.className=cls;d.textContent=text;const inp=T.el.querySelector('.in');T.el.insertBefore(d,inp||null);if(T.el.style.display!=='none')$('#term').scrollTop=1e9}
function top(T){return T.stack[T.stack.length-1]}
function promptStr(s){const h='/home/'+s.user;let c=s.cwd===h?'~':s.cwd.startsWith(h+'/')?'~'+s.cwd.slice(h.length):s.cwd;if(s.user==='root'&&s.cwd==='/root')c='~';return `${s.user}@${s.H.name}:${c}${s.user==='root'?'#':'$'} `}
function newInput(T,label,secret){const old=T.el.querySelector('.in');if(old)old.remove();const row=document.createElement('div');row.className='in';
 const p=document.createElement('span');p.className=label?'':'pr';p.textContent=label??promptStr(top(T));const i=document.createElement('input');i.autocomplete='off';i.spellcheck=false;i.setAttribute('autocapitalize','off');i.setAttribute('aria-label','terminal '+T.label);if(secret)i.type='password';
 row.append(p,i);T.el.appendChild(row);i.addEventListener('keydown',e=>key(T,e,i,p));if(T.i===cur){if(vivo)i.focus({preventScroll:true});$('#term').scrollTop=1e9}}
function ask(T,label,secret){return new Promise(res=>{T.pend={res,label,secret};newInput(T,label,secret)})}
const CMDS=['help','clear','whoami','hostname','id','groups','pwd','cd','ls','cat','echo','touch','mkdir','rm','cp','nano','vi','chmod','ip','ping','curl','ss','ssh','scp','ssh-keygen','ssh-keyscan','ssh-copy-id','systemctl','service','apt','sshd','su','sudo','exit','adduser','usermod','passwd','iptables','sysctl','tee','grep','man','xeyes','xclock','gedit','ps','pkill','history'];
function key(T,e,i,p){
 if(e.key==='c'&&e.ctrlKey){e.preventDefault();out(T,p.textContent+i.value+'^C');if(T.pend){const r=T.pend.res;T.pend=null;r(null)}else newInput(T);return}
 if(e.key==='l'&&e.ctrlKey){e.preventDefault();[...T.el.children].forEach(c=>{if(!c.classList.contains('in'))c.remove()});return}
 if(e.key==='Tab'){e.preventDefault();const w=i.value.split(' ');if(w.length===1){const m=CMDS.filter(c=>c.startsWith(w[0]));if(m.length===1)i.value=m[0]+' ';else if(m.length)out(T,m.join('  '),'dim')}return}
 if(e.key==='ArrowUp'&&!T.pend){e.preventDefault();if(T.hp>0){T.hp--;i.value=T.hist[T.hp]||''}return}
 if(e.key==='ArrowDown'&&!T.pend){e.preventDefault();if(T.hp<T.hist.length){T.hp++;i.value=T.hist[T.hp]||''}return}
 if(e.key!=='Enter')return;e.preventDefault();const v=i.value;
 if(T.pend){out(T,p.textContent+(T.pend.secret?'':v));const r=T.pend.res;T.pend=null;i.closest('.in').remove();r(v);return}
 out(T,p.textContent+v,'');i.closest('.in').remove();if(v.trim()){T.hist.push(v);}T.hp=T.hist.length;
 if(v.trim()==='clear'){[...T.el.children].forEach(c=>c.remove());newInput(T);return}
 const s=top(T);runLine(T,s,v,'',(t,c)=>out(T,t,c)).catch(er=>out(T,'error del simulador: '+er.message,'er')).finally(()=>{newInput(T);checkMis()})}

/* ---------- parseo ---------- */
function splitTop(line){const segs=[];let cur='',q=null;for(let k=0;k<line.length;k++){const ch=line[k];if(q){cur+=ch;if(ch===q)q=null;continue}if(ch==='"'||ch==="'"){q=ch;cur+=ch;continue}if(ch==='|'&&line[k+1]!=='|'){segs.push(cur);cur='';continue}cur+=ch}segs.push(cur);
 return segs.map(sg=>{let q2=null,red=null;for(let k=0;k<sg.length;k++){const ch=sg[k];if(q2){if(ch===q2)q2=null;continue}if(ch==='"'||ch==="'"){q2=ch;continue}if(ch==='>'){const app=sg[k+1]==='>';red={app,file:sg.slice(k+(app?2:1)).trim()};sg=sg.slice(0,k);break}}return{cmd:sg.trim(),red}})}
function tok(s){const r=[];let cur='',q=null,has=false;for(const ch of s){if(q){if(ch===q)q=null;else cur+=ch;continue}if(ch==='"'||ch==="'"){q=ch;has=true;continue}if(/\s/.test(ch)){if(cur||has)r.push(cur);cur='';has=false;continue}cur+=ch}if(cur||has)r.push(cur);return r}
function home(H,u){return u==='root'?'/root':'/home/'+u}
function rp(c,p){const hu=c.hu||c.u;if(!p)return c.s.cwd;if(p==='~')return home(c.H,hu);if(p.startsWith('~/'))p=home(c.H,hu)+p.slice(1);else if(/^~\w/.test(p)){const m=p.match(/^~(\w+)(.*)$/);p='/home/'+m[1]+m[2]}else if(!p.startsWith('/'))p=c.s.cwd+'/'+p;
 const parts=[];p.split('/').forEach(x=>{if(!x||x==='.')return;if(x==='..')parts.pop();else parts.push(x)});return '/'+parts.join('/')}
function canW(c,p){if(c.u==='root')return true;if(p.startsWith('/tmp/'))return true;const m=p.match(/^\/home\/([^/]+)/);return!!(m&&m[1]===c.u)}
function canR(c,p){if(c.u==='root')return true;if(/^\/etc\/ssh\/ssh_host_.*_key$/.test(p))return false;if(p.startsWith('/root'))return false;const m=p.match(/^\/home\/([^/]+)/);if(m&&m[1]!==c.u)return false;return true}
function ensureDir(H,p,o){const parts=p.split('/').filter(Boolean);let a='';parts.forEach(x=>{a+='/'+x;if(!H.fs[a])H.fs[a]={t:'d',o}})}
function writeF(H,p,content,app,o){ensureDir(H,p.slice(0,p.lastIndexOf('/'))||'/',o);const f=H.fs[p];if(f&&f.t==='d')return false;if(app&&f)f.c+=content;else H.fs[p]={t:'f',c:content,o:f?f.o:o,key:app&&f?f.key:undefined};return true}

/* ---------- red ---------- */
function ipOf(H){return H.ifs.map(f=>f.ip)}
function hostByIp(ip){return S.hosts.find(h=>h.ifs.some(f=>f.ip===ip))}
function netOfIp(ip){for(const h of S.hosts)for(const f of h.ifs)if(f.ip===ip)return f.net}
function resolveName(H,n){if(n==='localhost'||n==='127.0.0.1'||n==='::1')return'127.0.0.1';if(/^\d+\.\d+\.\d+\.\d+$/.test(n))return n;const k=n.toLowerCase();if(k===H.name.toLowerCase())return ipOf(H)[0];return S.names[k]||null}
function reach(from,ip){if(ip==='127.0.0.1'||ipOf(from).includes(ip))return from;const t=hostByIp(ip);if(!t)return null;const n=netOfIp(ip);
 if(from.ifs.some(f=>f.net===n))return t;
 if(from.gw){const R=S.H[from.gw];if(R&&R.ipf&&R.masq&&R.ifs.some(f=>f.net===n))return t}
 return null}
function connectTo(from,ip,port,chain=[]){
 if(ip==='127.0.0.1'||ipOf(from).includes(ip)){const fw=from.fwd.find(f=>f.port==port);if(fw){if(fw.prohib)return{err:'prohib',fw};const via=S.H[fw.via];const tip=fw.toIp==='localhost'||fw.toIp==='127.0.0.1'?'127.0.0.1':fw.toIp;return connectTo(via,tip,fw.toPort,[...chain,fw])}}
 const t=reach(from,ip);if(!t)return{err:'unreach'};
 if(t.router&&t!==from){const d=t.dnat.find(x=>x.port==port);if(d&&t.ipf)return connectTo(t,d.ip,d.to,chain)}
 if(t.sshd.run&&t.sshd.cfg.port==port)return{H:t,kind:'ssh',chain};if(t.web&&port==80)return{H:t,kind:'http',chain};return{err:'refused'}}

/* ---------- known_hosts ---------- */
const KT={ed25519:'AAAAC3NzaC1lZDI1NTE5AAAAI',rsa:'AAAAB3NzaC1yc2EAAAADAQABAAABgQ',ecdsa:'AAAAE2VjZHNhLXNoYTItbmlzdHAyNTYAAAA'};
const KN={ed25519:'ssh-ed25519',rsa:'ssh-rsa',ecdsa:'ecdsa-sha2-nistp256',dsa:'ssh-dss'};
function hashHost(h){const salt=rnd(27)+'=';const hs=rnd(27)+'=';HM['|1|'+salt+'|'+hs]=h;return '|1|'+salt+'|'+hs}
function parseKnown(text){return(text||'').split('\n').map((l,n)=>{const t=l.trim();if(!t||t.startsWith('#'))return null;const p=t.split(/\s+/);const hs=p[0].startsWith('|1|')?[HM[p[0]]||'?']:p[0].split(',');return{hosts:hs,type:p[1],tok:p[2]||'',line:l,n:n+1}}).filter(Boolean)}
function fp(hk){let h=2166136261,x='';for(let i=0;i<43;i++){for(let j=0;j<hk.length;j+=1+(i%3))h=Math.imul(h^hk.charCodeAt(j)^i,16777619);x+=B64[(h>>>7)%64]}return'SHA256:'+x}
function hkStr(n,port){return port==22?n:`[${n}]:${port}`}
function khPath(c){return home(c.H,c.hu||c.u)+'/.ssh/known_hosts'}

/* ---------- auth / conexión ---------- */
function accessOK(T,cfg,u){const g=T.users[u].groups;if(cfg.du.includes(u))return false;if(cfg.au.length&&!cfg.au.includes(u))return false;if(cfg.dg.some(x=>g.includes(x)))return false;if(cfg.ag.length&&!cfg.ag.some(x=>g.includes(x)))return false;return true}
function candKeys(c,ident){const h=home(c.H,c.u);const ps=ident?[rp(c,ident)]:['id_rsa','id_ecdsa','id_ed25519','id_dsa'].map(n=>h+'/.ssh/'+n);return ps.map(p=>({p,f:c.H.fs[p]})).filter(x=>x.f&&x.f.key)}
async function sshConnect(c,o){const H=c.H;const port=+(o.port||22);const ip=resolveName(H,o.host);
 if(!ip){c.err(`ssh: Could not resolve hostname ${o.host}: Name or service not known`);return null}
 if(o.v)c.err(`debug1: Connecting to ${o.host} [${ip}] port ${port}.`);
 const r=connectTo(H,ip,port);
 if(r.err==='unreach'){c.err(`ssh: connect to host ${o.host} port ${port}: No route to host`);return null}
 if(r.err==='refused'){c.err(`ssh: connect to host ${o.host} port ${port}: Connection refused`);return null}
 if(r.err==='prohib'){S.ev.push({t:'prohib'});c.err('channel 3: open failed: administratively prohibited: open failed','er');c.err('kex_exchange_identification: Connection closed by remote host\nConnection closed by 127.0.0.1 port '+port);return null}
 if(r.kind!=='ssh'){c.err('kex_exchange_identification: Connection closed by remote host');return null}
 const T=r.H,hk=T.sshd.hk,hs=hkStr(o.host,port);
 const ents=[...parseKnown((H.fs[khPath(c)]||{}).c),...parseKnown((H.fs['/etc/ssh/ssh_known_hosts']||{}).c)].filter(e=>e.hosts.includes(hs));
 let prompted=false;
 if(ents.length){if(!ents.some(e=>e.tok.includes(hk))){const bad=ents[0];S.ev.push({t:'hkchanged'});
  c.err(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @\n@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\nIT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!\nSomeone could be eavesdropping on you right now (man-in-the-middle attack)!\nIt is also possible that a host key has just been changed.\nThe fingerprint for the ED25519 key sent by the remote host is\n${fp(hk)}.\nPlease contact your system administrator.\nAdd correct host key in ${khPath(c)} to get rid of this message.\nOffending ${(bad.type||'').replace('ssh-','').toUpperCase()} key in ${khPath(c)}:${bad.n}\n  remove with:\n  ssh-keygen -f "${khPath(c)}" -R "${o.host==='localhost'?hs:o.host}"\nHost key for ${o.host} has changed and you have requested strict checking.\nHost key verification failed.`,'er');return null}}
 else{const sh=(o.strict||clientStrict(H)).toLowerCase();
  if(sh==='yes'){c.err(`No ED25519 host key is known for ${hs} and you have requested strict checking.\nHost key verification failed.`,'er');return null}
  if(sh!=='no'&&sh!=='accept-new'){c.err(`The authenticity of host '${hs} (${ip==='127.0.0.1'?'127.0.0.1':ip})' can't be established.\nED25519 key fingerprint is ${fp(hk)}.\nThis key is not known by any other names.`);
   const a=await ask(c.T,'Are you sure you want to continue connecting (yes/no/[fingerprint])? ');if(a===null)return null;if(a.trim().toLowerCase()!=='yes'&&a.trim()!==fp(hk)){c.err('Host key verification failed.','er');return null}prompted=true}
  const p=khPath(c);ensureDir(H,p.slice(0,p.lastIndexOf('/')),c.u);writeF(H,p,`${hashHost(hs)} ssh-ed25519 ${KT.ed25519}${hk}\n`,true,c.u);
  c.err(`Warning: Permanently added '${hs}' (ED25519) to the list of known hosts.`)}
 const tu=o.user||c.u,cfg=T.sshd.cfg,ex=!!T.users[tu];let ok=ex&&accessOK(T,cfg,tu);
 if(tu==='root'&&cfg.root==='no')ok=false;
 const ak=(T.fs[home(T,tu)+'/.ssh/authorized_keys']||{}).c||'';const akL=ak.split('\n').filter(l=>l.trim()&&!l.trim().startsWith('#'));
 const ks=candKeys(c,o.ident).filter(k=>k.f.key.type!=='dsa');const hadKey=ks.length>0;
 const base={fh:H.name,fu:c.u,th:T.name,tu,port:o.portShown||port,dg:cfg.dg.includes('sudo'),pwon:cfg.pw,lh:o.host==='localhost'||o.host==='127.0.0.1',prompted};
 if(o.v){c.err(`debug1: Authenticating to ${o.host}:${port} as '${tu}'\ndebug1: Authentications that can continue: ${cfg.pub?'publickey':''}${cfg.pub&&cfg.pw?',':''}${cfg.pw?'password':''}`);ks.forEach(k=>c.err(`debug1: Offering public key: ${k.p} ${k.f.key.type.toUpperCase()} ${fp(k.f.key.tok)}`))}
 if(cfg.pub&&ex){for(const k of ks){if(akL.some(l=>l.includes(k.f.key.tok))){if(!ok)continue;
  if(k.f.key.pass){let good=false;for(let t=0;t<3;t++){const pp=await ask(c.T,`Enter passphrase for key '${k.p}': `,true);if(pp===null)return null;if(pp===k.f.key.pass){good=true;break}}if(!good)continue}
  if(o.v)c.err(`debug1: Server accepts key: ${k.p} ${k.f.key.type.toUpperCase()} ${fp(k.f.key.tok)}\nAuthenticated to ${o.host} ([${ip}]:${port}) using "publickey".`);
  return{T,tu,m:'publickey',ev:{...base,m:'publickey'}}}}}
 if(tu==='root'&&cfg.root!=='yes')ok=false;
 if(cfg.pw){for(let t=0;t<3;t++){const pp=await ask(c.T,`${tu}@${o.host}'s password: `,true);if(pp===null)return null;if(ok&&pp===PW){if(o.v)c.err(`Authenticated to ${o.host} ([${ip}]:${port}) using "password".`);return{T,tu,m:'password',ev:{...base,m:'password'}}}c.err('Permission denied, please try again.')}
  S.ev.push({t:'fail',...base,r:'password',hadKey});c.err(`${tu}@${o.host}: Permission denied (publickey,password).`,'er');return null}
 S.ev.push({t:'fail',...base,r:'publickey',hadKey});c.err(`${tu}@${o.host}: Permission denied (publickey).`,'er');return null}

/* ---------- ejecución ---------- */
function splitSeq(line){const r=[];let cur='',q=null;for(let k=0;k<line.length;k++){const ch=line[k];if(q){cur+=ch;if(ch===q)q=null;continue}if(ch==='"'||ch==="'"){q=ch;cur+=ch;continue}if(ch===';'){r.push(cur);cur='';continue}if(ch==='&'&&line[k+1]==='&'){r.push(cur);cur='';k++;continue}cur+=ch}r.push(cur);return r.filter(x=>x.trim())}
async function runLine(T,s,line,stdin,sink){const sq=splitSeq(line);if(sq.length>1){for(const x of sq)await runLine(T,s,x,stdin,sink);return}const segs=splitTop(line);let input=stdin;
 for(let k=0;k<segs.length;k++){const sg=segs[k];if(!sg.cmd){if(segs.length>1)sink('bash: error sintáctico cerca del elemento inesperado «|»','er');continue}
  const last=k===segs.length-1,cap=!last||!!sg.red;let buf='';
  const c={T,s,H:s.H,u:s.user,hu:s.user,stdin:input,out:(t,cl)=>{if(cap)buf+=t+'\n';else sink(t,cl)},err:(t,cl)=>sink(t,cl),sink};
  await runCmd(c,sg.cmd);
  if(sg.red){const p=rp({...c},sg.red.file);if(p==='/proc/sys/net/ipv4/ip_forward'){if(s.user!=='root'){sink(`bash: ${sg.red.file}: Permiso denegado`,'er')}else{s.H.ipf=buf.trim()==='1'}}
   else if(!canW(c,p))sink(`bash: ${sg.red.file}: Permiso denegado`,'er');else if(!writeF(s.H,p,buf,sg.red.app,s.user))sink(`bash: ${sg.red.file}: Es un directorio`,'er');else if(/known_hosts$/.test(p)&&/\bssh-keyscan\b/.test(sg.cmd))S.ev.push({t:'scanAdd',fu:s.user})}
  input=buf}}
async function runCmd(c,cmd){let a=tok(cmd);if(!a.length)return;
 if(a[0]==='sudo'){if(a[1]==='-i'||(a[1]==='su'&&a.length===2)||(a[1]==='su'&&a[2]==='-')){if(!sudoOK(c))return;c.T.stack.push({H:c.H,user:'root',cwd:'/root',local:true});return}
  if(!sudoOK(c))return;a=a.slice(1);c={...c,u:'root',sudo:true};if(!a.length)return}
 const f=CMD[a[0]];if(!f){c.err(`bash: ${a[0]}: orden no encontrada`,'er');return}
 await f(c,a.slice(1),cmd)}
function sudoOK(c){if(c.u==='root'||c.H.users[c.u].groups.includes('sudo'))return true;c.err(`${c.u} no está en el archivo sudoers. Este incidente será reportado.`,'er');return false}
function needRoot(c,n){if(c.u!=='root'){c.err(`${n}: Permiso denegado (¿te falta sudo?)`,'er');return false}return true}
function parseOpts(a,withArg){const o={f:{},p:[]};for(let i=0;i<a.length;i++){const t=a[i];if(/^-[A-Za-z]/.test(t)){const cs=t.slice(1);for(let j=0;j<cs.length;j++){const ch=cs[j];if(withArg.includes(ch)){const v=cs.slice(j+1)||a[++i];(o.f[ch]=o.f[ch]||[]).push(v);break}o.f[ch]=o.f[ch]||[true]}}else o.p.push(t)}return o}
function sshOpts(a){const o={f:{},p:[]};const W='pLRiolDFbcJEeMmQSW';
 for(let i=0;i<a.length;i++){const t=a[i];if(o.p.length<2&&/^-[A-Za-z]/.test(t)){const cs=t.slice(1);for(let j=0;j<cs.length;j++){const ch=cs[j];if(W.includes(ch)){const v=cs.slice(j+1)||a[++i];(o.f[ch]=o.f[ch]||[]).push(v);break}o.f[ch]=[true]}}else o.p.push(t)}
 return o}
const motd=T=>`Linux ${T.name} 6.1.0-39-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.148-1 (2025-08-26) x86_64\n\nThe programs included with the Debian GNU/Linux system are free software.\nLast login: ${new Date().toLocaleString('es-ES')}`;
const GUIAPP=['xeyes','xclock','gedit','firefox','xterm'];
const CMD={
help(c){c.out(`Comandos del simulador:
  ssh [-p puerto] [-X] [-v] [-i clave] [-o StrictHostKeyChecking=…] [-N] [-f] [-L|-R a:h:p] [usu@]host [comando]
  scp [-r] [-P puerto] origen destino      ssh-copy-id [-f] [-i fich.pub] [-p puerto] usu@host
  ssh-keygen -t rsa|ed25519|ecdsa [-b bits] | -F host | -R host [-f fichero] | -l -f fichero
  ssh-keyscan [-H] [-t tipos] [-p puerto] host  (>> ~/.ssh/known_hosts)
  nano|vi fichero · cat · ls [-la] · cd · cp · rm · mkdir · touch · echo · grep · tee · chmod
  sudo · su [usu] · exit · whoami · id · groups · hostname · adduser · usermod -aG · passwd
  systemctl restart|status|stop|start ssh · service ssh restart · sshd -t · sshd -T
  apt purge|remove|install openssh-server · ip a · ping · curl http://… · ss -tlnp · ps · pkill ssh
  iptables -t nat -A/-L/-F … · sysctl -w net.ipv4.ip_forward=1 · xeyes/xclock/gedit · man · history
  Ctrl+C cancela · Ctrl+L limpia · ↑↓ historial`)},
whoami(c){c.out(c.u)},uptime(c){c.out(' 10:42:07 up 37 min,  1 user,  load average: 0,00, 0,01, 0,00')},date(c){c.out(new Date().toString())},uname(c,a){c.out(a.includes('-a')?`Linux ${c.H.name} 6.1.0-39-amd64 #1 SMP PREEMPT_DYNAMIC Debian 6.1.148-1 x86_64 GNU/Linux`:'Linux')},hostname(c){c.out(c.H.name)},pwd(c){c.out(c.s.cwd)},
id(c){const g=c.H.users[c.u].groups;c.out(`uid=${c.u==='root'?0:1000}(${c.u}) gid=${c.u==='root'?0:1000}(${c.u}) grupos=${g.map((x,i)=>(x==='sudo'?27:x==='root'?0:1000+i)+'('+x+')').join(',')}`)},
groups(c,a){const u=a[0]||c.u;if(!c.H.users[u])return c.err(`groups: «${u}»: no existe ese usuario`,'er');c.out(c.H.users[u].groups.join(' '))},
history(c){c.T.hist.forEach((h,i)=>c.out(String(i+1).padStart(5)+'  '+h))},
cd(c,a){const p=rp(c,a[0]||'~');const f=c.H.fs[p];if(!f||f.t!=='d')return c.err(`bash: cd: ${a[0]}: No existe el fichero o el directorio`,'er');if(!canR(c,p+'/x'))return c.err(`bash: cd: ${a[0]}: Permiso denegado`,'er');c.s.cwd=p},
ls(c,a){const o=parseOpts(a,'');const ps=o.p.length?o.p:['.'];const long=o.f.l,all=o.f.a;
 for(const x of ps){if(x.includes('*')){const pre=rp(c,x.slice(0,x.indexOf('*')));Object.keys(c.H.fs).filter(k=>k.startsWith(pre)&&!k.slice(pre.length).includes('/')).sort().forEach(k=>c.out(long?lsl(c.H,k):k));continue}
  const p=rp(c,x);const f=c.H.fs[p];if(!f){c.err(`ls: no se puede acceder a '${x}': No existe el fichero o el directorio`,'er');continue}if(!canR(c,p+'/x')&&f.t==='d'){c.err(`ls: no se puede abrir el directorio '${x}': Permiso denegado`,'er');continue}
  if(f.t==='f'||o.f.d){c.out(long?lsl(c.H,p,x):x);continue}
  const ch=Object.keys(c.H.fs).filter(k=>k.startsWith(p==='/'?'/':p+'/')&&k!==p&&!k.slice(p.length+1).includes('/')).map(k=>k.slice(p.length+1)).filter(n=>all||!n.startsWith('.')).sort();
  if(long){c.out('total '+ch.length*4);ch.forEach(n=>c.out(lsl(c.H,p+'/'+n,n)))}else if(ch.length)c.out(ch.join('  '))}},
cat(c,a){if(!a.length){c.out(c.stdin.replace(/\n$/,''));return}for(const x of a){const p=rp(c,x);
 if(p==='/proc/sys/net/ipv4/ip_forward'){c.out(c.H.ipf?'1':'0');continue}
 const f=c.H.fs[p];if(!f){c.err(`cat: ${x}: No existe el fichero o el directorio`,'er');continue}if(f.t==='d'){c.err(`cat: ${x}: Es un directorio`,'er');continue}if(!canR(c,p)){c.err(`cat: ${x}: Permiso denegado`,'er');continue}c.out(f.c.replace(/\n$/,''))}},
echo(c,a){c.out(a.join(' '))},
touch(c,a){a.forEach(x=>{const p=rp(c,x);if(!canW(c,p))return c.err(`touch: no se puede efectuar 'touch' sobre '${x}': Permiso denegado`,'er');if(!c.H.fs[p])writeF(c.H,p,'',false,c.u)})},
mkdir(c,a){a.filter(x=>!x.startsWith('-')).forEach(x=>{const p=rp(c,x);if(!canW(c,p))return c.err(`mkdir: no se puede crear el directorio «${x}»: Permiso denegado`,'er');ensureDir(c.H,p,c.u)})},
rm(c,a){const o=parseOpts(a,'');o.p.forEach(x=>{const p=rp(c,x);const f=c.H.fs[p];if(!f)return c.err(`rm: no se puede borrar '${x}': No existe el fichero o el directorio`,'er');if(!canW(c,p))return c.err(`rm: no se puede borrar '${x}': Permiso denegado`,'er');if(f.t==='d'&&!o.f.r)return c.err(`rm: no se puede borrar '${x}': Es un directorio`,'er');Object.keys(c.H.fs).forEach(k=>{if(k===p||k.startsWith(p+'/'))delete c.H.fs[k]})})},
cp(c,a){const o=parseOpts(a,'');if(o.p.length<2)return c.err('cp: falta un fichero como operando','er');const src=rp(c,o.p[0]);let dst=rp(c,o.p[1]);const f=c.H.fs[src];
 if(!f)return c.err(`cp: no se puede efectuar 'stat' sobre '${o.p[0]}': No existe el fichero o el directorio`,'er');if(!canR(c,src))return c.err(`cp: no se puede abrir '${o.p[0]}' para lectura: Permiso denegado`,'er');
 if(c.H.fs[dst]&&c.H.fs[dst].t==='d')dst+='/'+src.split('/').pop();if(!canW(c,dst))return c.err(`cp: no se puede crear el fichero regular '${o.p[1]}': Permiso denegado`,'er');
 if(f.t==='d'){if(!o.f.r)return c.err(`cp: -r no especificado; se omite el directorio '${o.p[0]}'`,'er');Object.keys(c.H.fs).filter(k=>k===src||k.startsWith(src+'/')).forEach(k=>c.H.fs[dst+k.slice(src.length)]={...c.H.fs[k],o:c.u});return}
 writeF(c.H,dst,f.c,false,c.u);c.H.fs[dst].key=f.key?{...f.key}:undefined},
chmod(){},
tee(c,a){const o=parseOpts(a,'');o.p.forEach(x=>{const p=rp(c,x);if(p==='/proc/sys/net/ipv4/ip_forward'){if(c.u!=='root')return c.err(`tee: ${x}: Permiso denegado`,'er');c.H.ipf=c.stdin.trim()==='1';return}if(!canW(c,p))return c.err(`tee: ${x}: Permiso denegado`,'er');writeF(c.H,p,c.stdin,!!o.f.a,c.u)});c.out(c.stdin.replace(/\n$/,''))},
grep(c,a){const o=parseOpts(a,'');const pat=o.p[0]||'';let txt=c.stdin;if(o.p[1]){const f=c.H.fs[rp(c,o.p[1])];txt=f?f.c:''}const re=o.f.i?new RegExp(pat.replace(/[.*+?^${}()[\]\\]/g,'\\$&'),'i'):null;txt.split('\n').filter(l=>l&&(re?re.test(l):l.includes(pat))).forEach(l=>c.out(l))},
nano:edit,vi:edit,vim:edit,
async su(c,a){let u=a.find(x=>x!=='-')||'root';if(!c.H.users[u])return c.err(`su: el usuario ${u} no existe o la entrada de usuario fue rechazada`,'er');if(c.u!=='root'){const p=await ask(c.T,'Contraseña: ',true);if(p!==PW){c.err('su: Fallo de autenticación','er');return}}c.T.stack.push({H:c.H,user:u,cwd:home(c.H,u),local:true})},
exit(c){const T=c.T;if(c.s!==top(T)){return}if(T.stack.length===1){c.out('(Es la consola local de la máquina: no se cierra en el simulador)','dim');return}const s=T.stack.pop();c.out(s.local?'exit':'cerrar sesión');if(s.remote)c.out(`Connection to ${s.remote} closed.`)},
logout(c){CMD.exit(c)},
async adduser(c,a){if(!needRoot(c,'adduser'))return;const u=a.filter(x=>!x.startsWith('-')).pop();if(!u)return;if(c.H.users[u])return c.err(`adduser: El usuario «${u}» ya existe.`,'er');c.H.users[u]={groups:[u]};c.H.fs['/home/'+u]={t:'d',o:u};c.out(`Añadiendo el usuario «${u}» ...\nCreando el directorio personal «/home/${u}» ...\n(contraseña establecida a 1234 en el simulador)`)},
useradd(c,a){return CMD.adduser(c,a)},
usermod(c,a){if(!needRoot(c,'usermod'))return;const i=a.findIndex(x=>/^-a?G$|^-aG$/.test(x));const g=a[i+1],u=a[a.length-1];if(!c.H.users[u])return c.err(`usermod: el usuario «${u}» no existe`,'er');if(i<0||!g)return c.err('uso: usermod -aG grupo usuario','er');g.split(',').forEach(x=>{if(!c.H.users[u].groups.includes(x))c.H.users[u].groups.push(x)})},
async passwd(c,a){const u=a[0]||c.u;if(u!==c.u&&c.u!=='root')return c.err('passwd: Permiso denegado.','er');await ask(c.T,'Nueva contraseña: ',true);await ask(c.T,'Vuelva a escribir la nueva contraseña: ',true);c.out('passwd: contraseña actualizada correctamente (en el simulador siempre es 1234)')},
ip(c,a){if(!/^a|addr/.test(a[0]||'')){c.out('uso: ip a');return}c.out('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet 127.0.0.1/8 scope host lo');c.H.ifs.forEach((f,i)=>c.out(`${i+2}: ${f.dev}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    inet ${f.ip}/${f.m||8} scope global ${f.dev}`))},
ping(c,a){const h=a.filter(x=>!x.startsWith('-')).pop();if(!h)return c.err('ping: uso: ping host','er');const ip=resolveName(c.H,h);if(!ip)return c.err(`ping: ${h}: Nombre o servicio desconocido`,'er');const t=reach(c.H,ip);
 S.ev.push({t:'ping',fh:c.H.name,ip,ok:!!t});if(!t){const sameOrGw=c.H.gw;c.err(sameOrGw?`PING ${ip} 56(84) bytes of data.\n--- ${ip} ping statistics ---\n3 packets transmitted, 0 received, 100% packet loss`:'ping: connect: La red es inaccesible','er');return}
 c.out(`PING ${ip} (${ip}) 56(84) bytes of data.`);for(let i=1;i<=3;i++)c.out(`64 bytes from ${ip}: icmp_seq=${i} ttl=${t===c.H||c.H.ifs.some(f=>f.net===netOfIp(ip))?64:63} time=0.${4+i}${i}2 ms`);c.out(`--- ${ip} ping statistics ---\n3 packets transmitted, 3 received, 0% packet loss`)},
curl(c,a){const u=a.filter(x=>!x.startsWith('-')).pop()||'';const m=u.match(/^(?:https?:\/\/)?([^/:]+)(?::(\d+))?/);if(!m)return c.err('curl: (3) URL rejected','er');const host=m[1],port=+(m[2]||80);const ip=resolveName(c.H,host);
 if(!ip)return c.err(`curl: (6) Could not resolve host: ${host}`,'er');const r=connectTo(c.H,ip,port);const ev={t:'curl',fh:c.H.name,ok:false,via:false};S.ev.push(ev);
 if(r.err==='unreach')return c.err(`curl: (7) Failed to connect to ${host} port ${port} after 3070 ms: Couldn't connect to server`,'er');
 if(r.err==='refused')return c.err(`curl: (7) Failed to connect to ${host} port ${port} after 0 ms: Connection refused`,'er');
 if(r.err==='prohib'){S.ev.push({t:'prohib'});c.err('channel 2: open failed: administratively prohibited: open failed','wa');return c.err('curl: (56) Recv failure: Connection reset by peer','er')}
 if(r.kind==='ssh')return c.err('curl: (1) Received HTTP/0.9 when not allowed','er');
 ev.ok=true;ev.via=r.chain.length>0;c.out(`<!DOCTYPE html>\n<html>\n  <head>\n    <title>Apache2 Debian Default Page: It works</title>\n  </head>\n  <body> ... It works! (servido por ${r.H.name} ${ipOf(r.H)[0]}) ... </body>\n</html>`)},
ss(c){c.out('State   Recv-Q  Send-Q   Local Address:Port    Peer Address:Port  Process');const L=(a,pr)=>c.out(`LISTEN  0       128      ${a.padEnd(20)} ${'0.0.0.0:*'.padEnd(18)} ${c.u==='root'?pr:''}`);
 if(c.H.sshd.run){L('0.0.0.0:'+c.H.sshd.cfg.port,'users:(("sshd",pid=612,fd=3))');L('[::]:'+c.H.sshd.cfg.port,'users:(("sshd",pid=612,fd=4))')}if(c.H.web)L('*:80','users:(("apache2",pid=701,fd=4))');
 c.H.fwd.forEach(f=>{const b=f.gw?'0.0.0.0':'127.0.0.1';L(b+':'+f.port,f.kind==='R'?'users:(("sshd",pid=1404,fd=9))':'users:(("ssh",pid=1399,fd=5))');L((f.gw?'[::]':'[::1]')+':'+f.port,'')})},
ps(c){c.out('USER     PID COMMAND');if(c.H.sshd.run)c.out('root     612 sshd: /usr/sbin/sshd -D [listener]');S.hosts.forEach(h=>h.fwd.filter(f=>f.by===c.H.name).forEach(f=>c.out(`${c.u}    ${1300+f.port%97} ssh ${f.cmd}`)))},
pkill(c,a){const t=a.filter(x=>!x.startsWith('-')).join(' ');if(!/ssh/.test(t))return;let n=0;S.hosts.forEach(h=>{const b=h.fwd.length;h.fwd=h.fwd.filter(f=>f.by!==c.H.name);n+=b-h.fwd.length});if(!n)c.out('(no había túneles ssh de esta máquina)','dim');else c.out(`(${n} túnel(es) cerrado(s))`,'dim')},
kill(c,a){return CMD.pkill(c,['ssh'])},
systemctl(c,a){const act=a[0],svc=(a[1]||'').replace('.service','');if(!['ssh','sshd','apache2'].includes(svc))return c.err(`Unit ${svc||'?'}.service could not be found.`,'er');if(svc==='apache2'){c.out(c.H.web?'● apache2.service - active (running)':'Unit apache2.service could not be found.');return}
 if(!c.H.sshd.inst)return c.err('Unit ssh.service could not be found.','er');
 if(act==='status'){c.out(c.H.sshd.run?`● ssh.service - OpenBSD Secure Shell server\n     Loaded: loaded (/lib/systemd/system/ssh.service; enabled)\n     Active: active (running)\n   Main PID: 612 (sshd)\n   ... Server listening on 0.0.0.0 port ${c.H.sshd.cfg.port}.`:'● ssh.service - OpenBSD Secure Shell server\n     Active: failed (Result: exit-code)',c.H.sshd.run?'ok':'er');return}
 if(!['restart','start','reload','stop'].includes(act))return c.err('uso: systemctl restart|status|start|stop ssh','er');if(c.u!=='root')return c.err('==== AUTHENTICATING FOR org.freedesktop.systemd1.manage-units ====\nFailed to '+act+' ssh.service: Access denied (usa sudo)','er');
 if(act==='stop'){c.H.sshd.run=false;return}const e=applySshd(c.H);if(e.length){c.err('Job for ssh.service failed because the control process exited with error code.\nSee "systemctl status ssh.service" and "journalctl -xeu ssh.service" for details.','er');e.forEach(x=>c.err(x,'er'))}},
service(c,a){return CMD.systemctl(c,[a[1],a[0]])},
sshd(c,a){if(c.u!=='root')return c.err('sshd: necesita root (sudo sshd -t)','er');const r=parseSshd((c.H.fs['/etc/ssh/sshd_config']||{c:''}).c);if(a.includes('-t')){r.errs.forEach(e=>c.err(e,'er'));return}
 if(a.includes('-T')){const g=r.cfg;c.out(`port ${g.port}\npermitrootlogin ${g.root}\npubkeyauthentication ${g.pub?'yes':'no'}\npasswordauthentication ${g.pw?'yes':'no'}\nx11forwarding ${g.x11?'yes':'no'}\nallowtcpforwarding ${g.tcp?'yes':'no'}\ngatewayports ${g.gw?'yes':'no'}\nhashknownhosts yes${g.du.length?'\ndenyusers '+g.du.join(' '):''}${g.au.length?'\nallowusers '+g.au.join(' '):''}${g.dg.length?'\ndenygroups '+g.dg.join(' '):''}${g.ag.length?'\nallowgroups '+g.ag.join(' '):''}`)}},
apt(c,a){const act=a[0],pk=a.filter(x=>!x.startsWith('-')).slice(1);if(!['install','purge','remove'].includes(act))return c.err('uso: apt install|remove|purge paquete','er');if(!needRoot(c,'apt'))return;
 if(!pk.includes('openssh-server')){c.out(`Leyendo lista de paquetes... Hecho\n${pk.join(' ')} ya está en su versión más reciente (simulado).`);return}
 const H=c.H;if(act==='install'){if(H.sshd.inst&&H.sshd.run)return c.out('openssh-server ya está en su versión más reciente (1:9.2p1-2+deb12u10).');const nk=!H.sshd.hk;installSshd(H);c.out(`Leyendo lista de paquetes... Hecho\nConfigurando openssh-server (1:9.2p1-2+deb12u10) ...${nk?'\nCreating SSH2 RSA key; this may take some time ...\nCreating SSH2 ECDSA key; this may take some time ...\nCreating SSH2 ED25519 key; this may take some time ...':''}\nCreated symlink /etc/systemd/system/sshd.service → /lib/systemd/system/ssh.service.`);return}
 if(!H.sshd.inst)return c.out('El paquete «openssh-server» no está instalado, no se eliminará');H.sshd.inst=false;H.sshd.run=false;H.fwd=H.fwd.filter(f=>f.kind!=='R');
 c.out(`Leyendo lista de paquetes... Hecho\nLos siguientes paquetes se ELIMINARÁN:\n  openssh-server${act==='purge'?'*':''}\nDesinstalando openssh-server (1:9.2p1-2+deb12u10) ...`);if(act==='purge'){H.sshd.hk=null;delete H.fs['/etc/ssh/sshd_config'];c.out('Purgando ficheros de configuración de openssh-server ...\n(borradas /etc/ssh/sshd_config y /etc/ssh/ssh_host_*)')}},
'apt-get'(c,a){return CMD.apt(c,a)},
sysctl(c,a){const s=a.find(x=>x.includes('ip_forward'));if(!s)return c.out('uso: sysctl -w net.ipv4.ip_forward=1');if(s.includes('=')){if(!needRoot(c,'sysctl'))return;c.H.ipf=s.split('=')[1]==='1'}c.out('net.ipv4.ip_forward = '+(c.H.ipf?1:0))},
iptables(c,a){if(c.u!=='root')return c.err('iptables v1.8.9 (nf_tables): Could not fetch rule set generation id: Permission denied (you must be root)','er');const H=c.H,s=a.join(' ');
 if(a.includes('-L')||a.includes('-S')){c.out(`Chain PREROUTING (policy ACCEPT)\ntarget     prot opt source      destination\n${H.dnat.map(d=>`DNAT       tcp  --  0.0.0.0/0   0.0.0.0/0    tcp dpt:${d.port} to:${d.ip}:${d.to}`).join('\n')}\n\nChain POSTROUTING (policy ACCEPT)\ntarget     prot opt source      destination\n${H.masq?'MASQUERADE  all  --  0.0.0.0/0  !192.168.0.0/24':''}`);return}
 if(a.includes('-F')){H.dnat=[];H.masq=false;return}
 if(/POSTROUTING/.test(s)&&/MASQUERADE/.test(s)){if(!H.router)return c.out('(regla añadida, pero esta máquina no hace de router)','dim');const o=a[a.indexOf('-o')+1];if(o&&o!=='enp0s3')c.out(`(ojo: la interfaz hacia «Internet» de este router es enp0s3, no ${o})`,'wa');else H.masq=true;return}
 if(/PREROUTING/.test(s)&&/DNAT/.test(s)){const dp=a[a.indexOf('--dport')+1];const ti=a.findIndex(x=>x==='--to'||x==='--to-destination');const to=a[ti+1]||'';const [ip,p]=to.split(':');if(!dp||!ip)return c.err('iptables: faltan --dport o --to','er');H.dnat.push({port:+dp,ip,to:+(p||dp)});return}
 c.err('iptables (simulado): solo entiendo -t nat -A POSTROUTING … -j MASQUERADE, -A PREROUTING … --dport N -j DNAT --to IP:P, -L y -F','wa')},
man(c,a){const M={ssh_config:'StrictHostKeyChecking\n  If this flag is set to yes, ssh(1) will never automatically add host keys to the ~/.ssh/known_hosts file, and refuses to connect to hosts whose host key has changed.\n  If this flag is set to accept-new then ssh will automatically add new host keys to the user\'s known_hosts file, but will not permit connections to hosts with changed host keys.\n  If this flag is set to no or off, ssh will automatically add new host keys to the user known hosts files and allow connections to hosts with changed hostkeys to proceed, subject to some restrictions.\n  If this flag is set to ask (the default), new host keys will be added to the user known host files only after the user has confirmed that is what they really want to do, and ssh will refuse to connect to hosts whose host key has changed.\nHashKnownHosts\n  Indicates that ssh(1) should hash host names and addresses when they are added to ~/.ssh/known_hosts.',
 'ssh-keygen':'-b bits  Specifies the number of bits in the key to create. For RSA keys, the minimum size is 1024 bits and the default is 3072 bits. DSA keys must be exactly 1024 bits. For ECDSA keys, the -b flag determines the key length by selecting from one of three elliptic curve sizes: 256, 384 or 521 bits. Ed25519 keys have a fixed length.\n-F hostname  Search for the specified hostname in a known_hosts file.\n-R hostname  Removes all keys belonging to hostname from a known_hosts file.\n-H  Hash a known_hosts file.',
 sshd_config:'AllowTcpForwarding  Specifies whether TCP forwarding is permitted. The default is yes.\nDenyUsers, AllowUsers, DenyGroups, AllowGroups  The allow/deny directives are processed in the following order: DenyUsers, AllowUsers, DenyGroups, and finally AllowGroups.\nPermitRootLogin  The argument must be yes, prohibit-password, forced-commands-only, or no. The default is prohibit-password.\nX11Forwarding  Specifies whether X11 forwarding is permitted. The default is no.\nGatewayPorts  Specifies whether remote hosts are allowed to connect to ports forwarded for the client. The default is no.',
 ssh:'-L [bind_address:]port:host:hostport  Specifies that connections to the given TCP port on the local (client) host are to be forwarded to the given host and port on the remote side.\n-R [bind_address:]port:host:hostport  Specifies that connections to the given TCP port on the remote (server) host are to be forwarded to the local side.\n-N  Do not execute a remote command. -f  Requests ssh to go to background just before command execution. -X  Enables X11 forwarding. -p port  Port to connect to on the remote host.'};
 c.out(M[a[0]]||'man (simulado): prueba man ssh, man ssh_config, man sshd_config, man ssh-keygen')},
async ssh(c,a){const o=sshOpts(a);const f=o.f;const dest=o.p[0];if(!dest)return c.err('usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-L address] [-p port] [-R address] destination [command]','er');
 let user=f.l?f.l[0]:null,host=dest;if(dest.includes('@')){[user,host]=dest.split('@')}
 const strict=(f.o||[]).map(x=>x.match(/^StrictHostKeyChecking=(\w+)/i)).filter(Boolean).map(m=>m[1])[0];
 const port=f.p?+f.p[f.p.length-1]:22;
 const r=await sshConnect(c,{host,user,port,ident:f.i&&f.i[0],strict,v:!!f.v});if(!r)return;const T=r.T,cfg=T.sshd.cfg;
 const fwOk=[];
 for(const sp of (f.L||[])){const p=sp.split(':');const [A,h,P]=p.length===4?p.slice(1):p;if(c.H.fwd.some(x=>x.port==A)||(c.H.sshd.run&&c.H.sshd.cfg.port==A)){c.err(`bind [127.0.0.1]:${A}: Address already in use\nchannel_setup_fwd_listener_tcpip: cannot listen to port: ${A}\nCould not request local forwarding.`,'er');continue}
  c.H.fwd.push({port:+A,via:T.name,toIp:h,toPort:+P,prohib:!cfg.tcp,kind:'L',by:c.H.name,cmd:a.join(' ')});fwOk.push('L')}
 for(const sp of (f.R||[])){const p=sp.split(':');const [A,h,P]=p.length===4?p.slice(1):p;if(!cfg.tcp||T.fwd.some(x=>x.port==A)){c.err(`Warning: remote port forwarding failed for listen port ${A}`,'wa');continue}
  T.fwd.push({port:+A,via:c.H.name,toIp:h,toPort:+P,kind:'R',by:c.H.name,gw:cfg.gw,cmd:a.join(' ')});fwOk.push('R')}
 S.ev.push({t:'login',...r.ev});
 const x11=!!(f.X||f.Y);if(x11&&!cfg.x11)c.err('X11 forwarding request failed on channel 0','wa');
 if(f.N){if(!f.f)c.out('(sin -f la terminal se quedaría ocupada con el túnel; el simulador lo deja en segundo plano. Ciérralo con pkill ssh)','dim');return}
 const sess={H:T,user:r.tu,cwd:home(T,r.tu),remote:host,x11:x11&&cfg.x11,xfrom:c.H};
 if(o.p.length>1){await runLine(c.T,sess,o.p.slice(1).join(' '),c.stdin,c.out);return}
 c.out(motd(T));c.T.stack.push(sess)},
async scp(c,a){const o=parseOpts(a,'Pi');if(o.p.length<2)return c.err('usage: scp [-r] [-P port] source ... target','er');const re=/^(?:([^@/]+)@)?([^:/]+):(.*)$/;const [s,d]=o.p;const rs=s.match(re),rd=d.match(re);
 if(!rs===!rd)return c.err(rs?'scp (simulado): copia entre dos remotos no soportada':'scp: uno de los dos debe ser remoto (usuario@host:ruta)','er');
 const rm=rs||rd,up=!!rd;const r=await sshConnect(c,{host:rm[2],user:rm[1],port:o.f.P?+o.f.P[0]:22,ident:o.f.i&&o.f.i[0]});if(!r)return;S.ev.push({t:'login',...r.ev,quiet:1});
 const rc={H:r.T,u:r.tu,s:{cwd:home(r.T,r.tu)}};const lp=rp(c,up?s:d),rpth=rp(rc,rm[3]||'~');
 const [SH,sp,sc,DH,dp0,dc]=up?[c.H,lp,c,r.T,rpth,rc]:[r.T,rpth,rc,c.H,lp,c];
 const f=SH.fs[sp];if(!f){c.err(`scp: ${up?s:rm[3]}: No such file or directory`,'er');return}if(!canR(sc,sp)){c.err(`scp: ${sp}: Permission denied`,'er');return}
 if(f.t==='d'&&!o.f.r){c.err(`scp: ${sp.split('/').pop()}: not a regular file`,'er');return}
 let dp=dp0;if(DH.fs[dp]&&DH.fs[dp].t==='d')dp+='/'+sp.split('/').pop();if(!canW(dc,dp)){c.err(`scp: ${dp}: Permission denied`,'er');return}
 Object.keys(SH.fs).filter(k=>k===sp||k.startsWith(sp+'/')).forEach(k=>{const e=SH.fs[k];const np=dp+k.slice(sp.length);if(e.t==='d')ensureDir(DH,np,dc.u);else{writeF(DH,np,e.c,false,dc.u);c.out(`${k.split('/').pop().padEnd(36)}100%  ${String(e.c.length).padStart(4)}     0.1KB/s   00:00`)}});
 S.ev.push({t:'scp',up,r:f.t==='d'})},
async 'ssh-copy-id'(c,a){const o=parseOpts(a,'ipo');const dest=o.p[0];if(!dest)return c.err('Usage: /usr/bin/ssh-copy-id [-h|-?|-f|-n|-s|-x] [-i [identity_file]] [-p port] [-F alternative ssh_config file] [-t target_path] [[-o <ssh -o options>] ...] [user@]hostname','er');
 const h=home(c.H,c.u);let pp=o.f.i?rp(c,o.f.i[0]):null;if(pp&&!pp.endsWith('.pub'))pp+='.pub';if(!pp)pp=['id_rsa','id_ed25519','id_ecdsa'].map(n=>h+'/.ssh/'+n+'.pub').find(x=>c.H.fs[x]);
 const pf=pp&&c.H.fs[pp];if(!pf){c.err(`/usr/bin/ssh-copy-id: ERROR: ${pp?'failed to open ID file \''+pp+'\'':'No identities found'}`,'er');return}if(!canR(c,pp)){c.err(`/usr/bin/ssh-copy-id: ERROR: failed to open ID file '${pp}': Permiso denegado`,'er');return}
 c.err(`/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "${pp}"`);
 let [user,host]=dest.includes('@')?dest.split('@'):[null,dest];
 if(!o.f.f)c.err('/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed');
 const r=await sshConnect(c,{host,user,port:o.f.p?+o.f.p[0]:22});if(!r)return;S.ev.push({t:'login',...r.ev,quiet:1});
 const tok=pf.c.trim().split(/\s+/)[1];const ap=home(r.T,r.tu)+'/.ssh/authorized_keys';const cur=(r.T.fs[ap]||{}).c||'';
 if(!o.f.f&&cur.includes(tok)){c.err('\n/usr/bin/ssh-copy-id: WARNING: All keys were skipped because they already exist on the remote system.\n\t\t(if you think this is a mistake, you may want to use -f option)','wa');return}
 ensureDir(r.T,home(r.T,r.tu)+'/.ssh',r.tu);writeF(r.T,ap,pf.c.trim()+'\n',true,r.tu);
 c.out(`\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh '${r.tu}@${host}'"\nand check to make sure that only the key(s) you wanted were added.`)},
async 'ssh-keygen'(c,a){const o=parseOpts(a,'tbfFRNC');const kh=o.f.f?rp(c,o.f.f[0]):khPath(c);
 if(o.f.F||o.f.R){const hn=(o.f.F||o.f.R)[0];const f=c.H.fs[kh];const L=parseKnown(f&&f.c);const m=L.filter(e=>e.hosts.includes(hn));
  if(o.f.F){S.ev.push({t:'kgF',ok:m.length>0});m.forEach(e=>c.out(`# Host ${hn} found: line ${e.n}\n${e.line}`));return}
  if(!f||!m.length){c.err(`Host ${hn} not found in ${kh}`);return}if(!canW(c,kh))return c.err(`${kh}: Permiso denegado`,'er');
  m.forEach(e=>c.out(`# Host ${hn} found: line ${e.n}`));c.H.fs[kh+'.old']={t:'f',c:f.c,o:c.u};f.c=f.c.split('\n').filter((l,i)=>!m.some(e=>e.n===i+1)).join('\n');c.out(`${kh} updated.\nOriginal contents retained as ${kh}.old`);S.ev.push({t:'kgR'});return}
 if(o.f.l){const f=c.H.fs[kh];if(!f)return c.err(`${kh}: No such file or directory`,'er');const t=f.c.trim().split(/\s+/);c.out(`256 ${fp(t[1]||'x')} ${t[2]||''}`);return}
 const type=(o.f.t?o.f.t[0]:'rsa').toLowerCase();if(!['rsa','ed25519','ecdsa','dsa'].includes(type))return c.err(`unknown key type ${type}`,'er');
 const bits=type==='rsa'?(o.f.b?+o.f.b[0]:3072):type==='ed25519'?256:type==='dsa'?1024:256;if(type==='rsa'&&bits<1024)return c.err(`Invalid RSA key length: minimum is 1024 bits`,'er');
 c.out(`Generating public/private ${type} key pair.`);const def=home(c.H,c.u)+'/.ssh/id_'+type;let p=await ask(c.T,`Enter file in which to save the key (${def}): `);if(p===null)return;p=p.trim()?rp(c,p.trim()):def;
 if(!canW(c,p))return c.err(`Saving key "${p}" failed: Permission denied`,'er');
 if(c.H.fs[p]){const y=await ask(c.T,`${p} already exists.\nOverwrite (y/n)? `);if(!y||y.trim()[0]!=='y')return}
 const dir=p.slice(0,p.lastIndexOf('/'));if(!c.H.fs[dir]){ensureDir(c.H,dir,c.u);c.out(`Created directory '${dir}'.`)}
 let pass=o.f.N?o.f.N[0]:null;if(pass===null){pass=await ask(c.T,'Enter passphrase (empty for no passphrase): ',true);if(pass===null)return;const p2=await ask(c.T,'Enter same passphrase again: ',true);if(p2!==pass){c.err('Passphrases do not match.  Try again.','er');return}}
 const tk=(KT[type]||'AAAAB3NzaC1kc3MAAACBA')+rnd(type==='rsa'?120:40);const cm=`${c.u}@${c.H.name}`;
 c.H.fs[p]={t:'f',c:`-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAA${rnd(60)}\n${rnd(64)}\n-----END OPENSSH PRIVATE KEY-----\n`,o:c.u,key:{tok:tk,pass,type}};c.H.fs[p+'.pub']={t:'f',c:`${KN[type]} ${tk} ${cm}\n`,o:c.u};
 const art=['+---['+type.toUpperCase()+' '+bits+']----+','|   .o+.   ..o   |','|  ..=.o . o.=   |','| . o.*.+ o . o  |','|  . +.S.= o .   |','|   o..+* .      |','|    .E+o.       |','|     ..o        |','|                |','+----[SHA256]-----+'];
 c.out(`Your identification has been saved in ${p}\nYour public key has been saved in ${p}.pub\nThe key fingerprint is:\n${fp(tk)} ${cm}\nThe key's randomart image is:\n${art.join('\n')}`);if(type==='dsa')c.out('(Simulador: DSA está obsoleto y OpenSSH moderno no lo acepta para autenticar. Usa rsa o ed25519.)','wa')},
'ssh-keyscan'(c,a){const o=parseOpts(a,'tp');const hn=o.p[0];if(!hn)return c.err('usage: ssh-keyscan [-H] [-t type] [-p port] host','er');const port=o.f.p?+o.f.p[0]:22;const ip=resolveName(c.H,hn);const r=ip&&connectTo(c.H,ip,port);
 if(!r||r.kind!=='ssh'){c.err(`${hn}: ${r&&r.err==='refused'?'Connection refused':'No route to host'}`);return}const T=r.H;const types=(o.f.t?o.f.t[0]:'rsa,ecdsa,ed25519').split(',');const hs=hkStr(hn,port);
 types.forEach(t=>{if(t==='dsa')return;c.err(`# ${hn}:${port} SSH-2.0-OpenSSH_9.2p1 Debian-2+deb12u10`,'dim');if(!KT[t])return;c.out(`${o.f.H?hashHost(hs):hs} ${KN[t]} ${KT[t]}${T.sshd.hk}`)})}
};
GUIAPP.forEach(g=>CMD[g]=c=>{const s=c.s;if(s.remote){if(s.x11){S.ev.push({t:'x11ok'});c.out(`(${g} se está ejecutando en ${c.H.name} y su ventana aparece en el escritorio de ${s.xfrom.name})`,'ok')}else c.err(`Error: Can't open display: ${''}`,'er')}else if(c.H.gui)c.out(`(🪟 ventana de ${g} abierta en ${c.H.name})`,'ok');else c.err('Error: Can\'t open display:','er')});
function lsl(H,p,n){const f=H.fs[p];const mode=f.t==='d'?'drwx------':(f.key?'-rw-------':/ssh_host_.*_key$/.test(p)?'-rw-------':'-rw-r--r--');return `${mode} 1 ${(f.o||'root').padEnd(7)} ${(f.o||'root').padEnd(7)} ${String(f.t==='d'?4096:(f.c||'').length).padStart(5)} dic 12 10:00 ${n||p}`}
/* claves de host como ficheros virtuales */
function syncHostKeys(){S.hosts.forEach(H=>{if(H._hk===H.sshd.hk)return;H._hk=H.sshd.hk;Object.keys(H.fs).filter(k=>k.startsWith('/etc/ssh/ssh_host_')).forEach(k=>delete H.fs[k]);if(!H.sshd.hk)return;
 [['rsa','ssh-rsa'],['ecdsa','ecdsa-sha2-nistp256'],['ed25519','ssh-ed25519']].forEach(([t,n])=>{H.fs[`/etc/ssh/ssh_host_${t}_key`]={t:'f',c:`-----BEGIN OPENSSH PRIVATE KEY-----\n${rnd(64)}\n-----END OPENSSH PRIVATE KEY-----\n`,o:'root'};H.fs[`/etc/ssh/ssh_host_${t}_key.pub`]={t:'f',c:`${n} ${KT[t]}${H.sshd.hk} root@${H.name}\n`,o:'root'}})})}

/* ---------- editor ---------- */
let edCtx=null;
async function edit(c,a){const x=a.filter(y=>!y.startsWith('-'))[0];if(!x)return c.err('uso: nano fichero','er');const p=rp(c,x);const f=c.H.fs[p];
 if(f&&f.t==='d')return c.err(`"${x}" es un directorio`,'er');if(f&&!canR(c,p))return c.err(`[ Error al leer ${x}: Permiso denegado ]`,'er');
 return new Promise(res=>{edCtx={c,p,res,ro:!canW(c,p)};$('#edT').textContent=p+(edCtx.ro?', solo lectura (¿te falta sudo?)':'');$('#edX').value=f?f.c:'';$('#ed').classList.add('on');$('#edX').focus()})}
function edClose(save){if(!edCtx)return;const {c,p,res,ro}=edCtx;if(save){if(ro){alertEd('[ Error al escribir '+p+': Permiso denegado ]');return}const v=$('#edX').value;const f=c.H.fs[p];if(f)f.c=v;else writeF(c.H,p,v,false,c.u);c.out(`[ Escritas ${v.split('\n').length} líneas en ${p} ]`,'dim');if(p==='/etc/ssh/sshd_config')c.out('(recuerda: sudo systemctl restart ssh para aplicar)','dim')}
 $('#ed').classList.remove('on');edCtx=null;res();setTimeout(focus,30)}
function alertEd(m){$('#edT').textContent=m}
$('#edS').onclick=()=>edClose(true);$('#edC').onclick=()=>edClose(false);
$('#edX').addEventListener('keydown',e=>{if(e.ctrlKey&&(e.key==='o'||e.key==='s')){e.preventDefault();edClose(true)}if(e.ctrlKey&&e.key==='x'){e.preventDefault();edClose(true)}if(e.key==='Escape')edClose(false)});

/* ---------- misiones ---------- */
function misDone(){return store.get('mis_'+scName,{})}
function renderMis(){const d=misDone();$('#misT').textContent='Misiones, '+SC[scName].title;
 $('#mis').innerHTML=SC[scName].mis.map((m,i)=>`<li class="${d[i]?'done':''}" data-i="${i}"><b>${i+1}. ${m[0]}</b><div>${m[1]}</div><button type="button" class="hl">Ver la pista</button><div class="hint">${m[2]}</div></li>`).join('')}
$('#mis').addEventListener('click',e=>{if(e.target.classList.contains('hl'))e.target.closest('li').classList.toggle('sh')});
function checkMis(){syncHostKeys();const d=misDone();let ch=false;SC[scName].mis.forEach((m,i)=>{if(!d[i]&&m[3](S)){d[i]=1;ch=true;out(S.tabs[cur],`Misión completada: ${m[0]}`,'ok')}});if(ch){store.set('mis_'+scName,d);renderMis();newInputKeep()}}
function newInputKeep(){const T=S.tabs[cur];const inp=T.el.querySelector('.in');if(inp)T.el.appendChild(inp);focus()}

$('#scSel').value=scName;$('#scSel').onchange=()=>{scName=$('#scSel').value;store.set('sc',scName);build();syncHostKeys()};
$('#scReset').onclick=()=>{build();syncHostKeys()};
build();syncHostKeys();
});

/* Laboratorio de Claude Code en VS Code: un VS Code simulado por ejercicio (explorador, editor, terminal y panel de Claude), sin servidor ni IA.
   Claude responde con guion: cada petición se reconoce por palabras clave (INTENTS) y se convierte en pasos de herramientas
   (Read / Edit / Bash / MCP) que respetan los modos (Manual, Edit automatically, Plan, Auto), permisos, hooks, settings.json y .mcp.json.
   Cada ejercicio (SPECS) define el punto de partida y las comprobaciones sobre el estado final. */
(function(){
"use strict";
const ROOT='/home/alumno/tareas';
const clone=o=>JSON.parse(JSON.stringify(o));
const FIX=/tareas\[\s*numero\s*-\s*1\s*\]\["hecha"\]/; // solo el arreglo de completar(), no el del eliminar()

/* ── proyecto de partida ── */
const BASE={
'README.md':`# tareas

Gestor de tareas sencillo para la terminal.

Uso: python tareas.py
Tests: python -m pytest
`,
'tareas.py':`"""Gestor de tareas sencillo para la terminal."""


def agregar(tareas, texto):
    tareas.append({"texto": texto, "hecha": False})
    return tareas


def listar(tareas):
    for i, t in enumerate(tareas, start=1):
        marca = "x" if t["hecha"] else " "
        print(f"{i}. [{marca}] {t['texto']}")


def completar(tareas, numero):
    # numero empieza en 1, como se muestra en listar()
    tareas[numero]["hecha"] = True
    return tareas


if __name__ == "__main__":
    tareas = []
    agregar(tareas, "Estudiar Git")
    agregar(tareas, "Practicar Claude Code")
    completar(tareas, 1)
    listar(tareas)
`,
'test_tareas.py':`from tareas import agregar, completar


def test_agregar():
    t = agregar([], "Leer")
    assert t == [{"texto": "Leer", "hecha": False}]


def test_completar():
    t = agregar(agregar([], "A"), "B")
    completar(t, 1)
    assert t[0]["hecha"] is True
`,
'.gitignore':`.env
__pycache__/
CLAUDE.local.md
`,
'.env':`API_KEY=sk-falsa-del-laboratorio-1234
`,
'__pycache__/tareas.cpython-312.pyc':'(archivo binario de caché de Python)'};
const IGN=p=>p==='.env'||p.startsWith('__pycache__')||p==='CLAUDE.local.md';

/* ── transformaciones de código que hace "Claude" ── */
const fixBug=s=>s.replace(/tareas\[numero\]\["hecha"\]/,'tareas[numero - 1]["hecha"]');
const addDelete=s=>s.replace(/\n\nif __name__/,`\n\ndef eliminar(tareas, numero):\n    # numero empieza en 1, como en listar()\n    del tareas[numero - 1]\n    return tareas\n\n\nif __name__`);
const addDeleteTest=s=>s.replace('from tareas import agregar, completar','from tareas import agregar, completar, eliminar')+`\n\ndef test_eliminar():\n    t = agregar(agregar([], "A"), "B")\n    eliminar(t, 1)\n    assert [x["texto"] for x in t] == ["B"]\n`;
const addPrio=s=>s.replace('def agregar(tareas, texto):\n    tareas.append({"texto": texto, "hecha": False})','PRIORIDADES = ("alta", "media", "baja")\n\n\ndef agregar(tareas, texto, prioridad="media"):\n    if prioridad not in PRIORIDADES:\n        raise ValueError(f"prioridad no válida: {prioridad}")\n    tareas.append({"texto": texto, "hecha": False, "prioridad": prioridad})')
  .replace(`print(f"{i}. [{marca}] {t['texto']}")`,`print(f"{i}. [{marca}] ({t['prioridad']}) {t['texto']}")`);
const addPrioTest=s=>s.replace('[{"texto": "Leer", "hecha": False}]','[{"texto": "Leer", "hecha": False, "prioridad": "media"}]')+`\n\ndef test_prioridad():\n    t = agregar([], "Examen", prioridad="alta")\n    assert t[0]["prioridad"] == "alta"\n`;
const addPrioReadme=s=>s+`\nCada tarea tiene prioridad: alta, media (por defecto) o baja.\n`;
const addColors=s=>s.replace('"""Gestor de tareas sencillo para la terminal."""\n','"""Gestor de tareas sencillo para la terminal."""\nfrom colorama import Fore, Style\n').replace(`print(f"{i}. [{marca}] `,`color = Fore.GREEN if t["hecha"] else Fore.YELLOW\n        print(color + f"{i}. [{marca}] `).replace(/(\{t\['texto'\]\}")/,`$1 + Style.RESET_ALL`);
const INIT_MD=`# CLAUDE.md

Este archivo da contexto a Claude Code sobre este repositorio.

## Proyecto
Gestor de tareas de terminal en Python. Sin dependencias externas.

## Comandos
- Ejecutar: \`python tareas.py\`
- Tests: \`python -m pytest\`

## Estructura
- tareas.py: funciones agregar, listar y completar (numeración desde 1)
- test_tareas.py: tests con pytest
`;
const EXPL={
'tareas.py':'tareas.py es un gestor de tareas de terminal. Guarda las tareas en una lista de diccionarios {"texto", "hecha"}:\n  · agregar(tareas, texto) añade una tarea pendiente\n  · listar(tareas) las imprime numeradas desde 1\n  · completar(tareas, numero) marca una como hecha\nAl ejecutarlo crea dos tareas de ejemplo, completa la 1 y las lista.',
'test_tareas.py':'test_tareas.py tiene tests de pytest:\n  · test_agregar comprueba que se añade una tarea pendiente\n  · test_completar crea dos tareas (A y B), completa la 1 y espera que A (t[0]) quede hecha.\nSi falla es porque completar() usa tareas[numero] sin restar 1: marca B en vez de A.',
'README.md':'README.md describe el proyecto y cómo ejecutarlo (python tareas.py) y probarlo (python -m pytest).',
'CLAUDE.md':'CLAUDE.md es la memoria del proyecto: la leo al empezar cada sesión.'};

/* ── estado ── */
function Env(){ const E={fs:clone(BASE), f:new Set(), pm:0, ctx:8, out:[], hist:[], pend:null, snaps:[], allowEdits:false, allowBash:[], lastPrompt:'', model:'Sonnet', thinking:false, chat:[], sessions:[], open:false, sel:null,
  git:{branch:'main', branches:{main:[{h:'9a9bb7a',msg:'Versión inicial',tree:null}]}, staged:null}};
  E.git.branches.main[0].tree=tracked(E.fs); return E; }
function tracked(fs){ const t={}; for(const k in fs) if(!IGN(k)) t[k]=fs[k]; return t; }
const head=E=>E.git.branches[E.git.branch].slice(-1)[0];
function changes(E){ const t=head(E).tree, cur=tracked(E.fs), r=[];
  for(const k of new Set([...Object.keys(t),...Object.keys(cur)])) if(t[k]!==cur[k]) r.push([k, !(k in t)?'??':!(k in cur)?' D':' M']); return r.sort(); }
const hash=()=>Math.random().toString(16).slice(2,9);

/* ── salida ── */
const W=(E,s,c)=>E.out.push({s:s+'\n',c});

/* ── pytest simulado ── */
function pytest(E){ const tf=E.fs['test_tareas.py']||'', src=E.fs['tareas.py']||'';
  const tests=[...tf.matchAll(/def (test_\w+)/g)].map(m=>m[1]);
  if(/colorama/.test(src)) return {ok:false,txt:"ImportError while importing test module 'test_tareas.py'.\nE   ModuleNotFoundError: No module named 'colorama'\n1 error in 0.08s"};
  const pass=t=>t==='test_completar'?FIX.test(src):t==='test_eliminar'?/def eliminar/.test(src):t==='test_prioridad'||t==='test_agregar'?(/prioridad/.test(tf)===/prioridad/.test(src)):true;
  const res=tests.map(t=>[t,pass(t)]), f=res.filter(r=>!r[1]);
  let txt=`============================= test session starts ==============================\ncollected ${tests.length} items\n\ntest_tareas.py ${res.map(r=>r[1]?'.':'F').join('')}\n`;
  if(f.length) txt+=`\n=================================== FAILURES ===================================\n`+f.map(([t])=>`___________________________ ${t} ___________________________\n`+(t==='test_completar'?`>       assert t[0]["hecha"] is True\nE       assert False is True\n`:`E       AssertionError\n`)).join('')+`=========================== short test summary info ============================\n`+f.map(([t])=>`FAILED test_tareas.py::${t}`).join('\n')+`\n========================= ${f.length} failed, ${res.length-f.length} passed in 0.03s =========================`;
  else txt+=`\n============================== ${res.length} passed in 0.02s ===============================`;
  return {ok:!f.length,txt}; }
function runPy(E){ const src=E.fs['tareas.py']||'';
  if(/colorama/.test(src)) return {ok:false,txt:'Traceback (most recent call last):\n  File "/home/alumno/tareas/tareas.py", line 2, in <module>\n    from colorama import Fore, Style\nModuleNotFoundError: No module named \'colorama\''};
  const p=/prioridad/.test(src)?'(media) ':''; return {ok:true,txt:FIX.test(src)?`1. [x] ${p}Estudiar Git\n2. [ ] ${p}Practicar Claude Code`:`1. [ ] ${p}Estudiar Git\n2. [x] ${p}Practicar Claude Code`}; }

/* ── terminal integrado ── */
function words(s){ return [...s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map(m=>m[1]??m[2]??m[3]); }
function sh(E,line,stdin){
  const red=line.match(/^(.*?)\s>\s*(\S+)\s*$/); if(red){ const o=sh(E,red[1],stdin); E.fs[red[2]]=(o??'')+'\n'; return ''; }
  const pp=line.split(/\s\|\s/); if(pp.length>1){ const o=sh(E,pp[0]); return sh(E,pp.slice(1).join(' | '),o??''); }
  const a=words(line), c=a[0];
  switch(c){
  case 'help': return 'Terminal simulado:\n  ls [-a]  cat <archivo>  code <archivo>  mkdir  touch  rm  pwd  clear\n  python tareas.py   python -m pytest | pytest\n  git status|diff|log|add|commit|switch|branch\nLos archivos se editan en el editor (clic en el explorador).';
  case 'pwd': return ROOT;
  case 'clear': case 'cls': E.termClear=true; return '';
  case 'ls': case 'dir': { const all=a.includes('-a')||a.includes('-la'), d=(a.find((x,i)=>i&&!x.startsWith('-'))||'').replace(/\/$/,''), pre=d?d+'/':'';
    const names=new Set(); for(const k in E.fs) if(k.startsWith(pre)){ const r=k.slice(pre.length).split('/'); names.add(r[0]+(r.length>1?'/':'')); }
    const l=[...names].filter(n=>all||!n.startsWith('.')).sort(); if(d&&!l.length) return `ls: cannot access '${d}': No such file or directory`; return l.join('  '); }
  case 'cat': case 'type': { const f=a[1]; if(!f) return stdin||''; if(!(f in E.fs)) return `cat: ${f}: No such file or directory`; return E.fs[f].replace(/\n$/,''); }
  case 'mkdir': return '';
  case 'touch': a.slice(1).forEach(f=>{ if(!(f in E.fs)) E.fs[f]=''; }); return '';
  case 'rm': { const tg=a.slice(1).filter(x=>!x.startsWith('-')); for(const t of tg) for(const k of Object.keys(E.fs)) if(k===t||k.startsWith(t.replace(/\/$/,'')+'/')) delete E.fs[k]; return ''; }
  case 'code': case 'nano': case 'vim': { const f=a[1]; if(!f) return 'Uso: code <archivo>'; if(!(f in E.fs)) E.fs[f]=''; E.openFile=f; return ''; }
  case 'python': case 'python3': case 'py':
    if(a[1]==='-m'&&a[2]==='pytest'){ const r=pytest(E); if(!E.byClaude) E.f.add(r.ok?'pyPass':'pyFail'); return r.txt; }
    if(a[1]==='tareas.py'){ const r=runPy(E); if(!E.byClaude) E.f.add(r.ok?'runOk':'runFail'); return r.txt; }
    return a[1]?`python: can't open file '${a[1]}': [Errno 2] No such file or directory`:'(el laboratorio no tiene intérprete interactivo)';
  case 'pytest': { const r=pytest(E); if(!E.byClaude) E.f.add(r.ok?'pyPass':'pyFail'); return r.txt; }
  case 'echo': return a.slice(1).join(' ');
  case 'git': return git(E,a.slice(1));
  case 'claude': return 'claude: command not found\n(La extensión de VS Code no instala el comando claude en la terminal. Usa el panel ✻ Claude Code; la CLI se instala aparte, ver unidad 8.)';
  default: return `${c}: command not found (escribe help)`; } }

function git(E,a){ const G=E.git, s=a[0];
  if(s==='status'){ const ch=changes(E); if(a.includes('-s')||a.includes('--short')) return ch.map(([k,st])=>`${st==='??'?'??':st} ${k}`).join('\n');
    return `On branch ${G.branch}\n`+(ch.length?`Changes not staged for commit:\n${ch.filter(x=>x[1]!=='??').map(([k,st])=>`\t${st===' D'?'deleted:':'modified:'}   ${k}`).join('\n')}${ch.some(x=>x[1]==='??')?`\nUntracked files:\n${ch.filter(x=>x[1]==='??').map(([k])=>'\t'+k).join('\n')}`:''}`:'nothing to commit, working tree clean'); }
  if(s==='diff'){ const t=head(E).tree; return changes(E).filter(x=>x[1]===' M').map(([k])=>{ const o=t[k].split('\n'), n=E.fs[k].split('\n');
    return `diff --git a/${k} b/${k}\n`+o.filter(l=>!n.includes(l)).map(l=>'-'+l).concat(n.filter(l=>!o.includes(l)).map(l=>'+'+l)).join('\n'); }).join('\n'); }
  if(s==='log'){ const out=[]; const cs=G.branches[G.branch]; for(let i=cs.length-1;i>=0;i--){ const c=cs[i], br=Object.keys(G.branches).filter(b=>G.branches[b].slice(-1)[0].h===c.h);
      const dec=br.length?` (${br.map(b=>b===G.branch?`HEAD -> ${b}`:b).join(', ')})`:''; out.push(`${c.h}${dec} ${c.msg}`); } return out.join('\n'); }
  if(s==='add'){ G.staged=true; return ''; }
  if(s==='commit'){ const mi=a.findIndex(x=>x==='-m'||/^-a?m$/.test(x)||x==='-am'); const m=mi>=0?a[mi+1]:null; const all=a.some(x=>/^-a/.test(x));
    if(!m) return 'error: el laboratorio necesita -m "mensaje"'; if(!G.staged&&!all) return 'no changes added to commit (use "git add")'; const ch=changes(E); if(!ch.length) return 'nothing to commit, working tree clean';
    const h=hash(); G.branches[G.branch].push({h,msg:m,tree:tracked(E.fs)}); G.staged=null; E.f.add('commit'); return `[${G.branch} ${h}] ${m}\n ${ch.length} file${ch.length>1?'s':''} changed`; }
  if(s==='switch'||s==='checkout'){ const nb=a.includes('-c')||a.includes('-b'), name=a[a.length-1];
    if(nb){ if(G.branches[name]) return `fatal: a branch named '${name}' already exists`; G.branches[name]=G.branches[G.branch].slice(); G.branch=name; E.f.add('branch'); return `Switched to a new branch '${name}'`; }
    if(!G.branches[name]) return `fatal: invalid reference: ${name}`; if(changes(E).some(x=>x[1]!=='??')) return 'error: tienes cambios sin confirmar (en el laboratorio, haz commit antes de cambiar de rama)';
    G.branch=name; const t=head(E).tree; for(const k of Object.keys(E.fs)) if(!IGN(k)&&!(k in t)) delete E.fs[k]; Object.assign(E.fs,clone(t)); return `Switched to branch '${name}'`; }
  if(s==='branch'){ if(a[1]&&!a[1].startsWith('-')){ G.branches[a[1]]=G.branches[G.branch].slice(); return ''; } return Object.keys(G.branches).map(b=>(b===G.branch?'* ':'  ')+b).join('\n'); }
  if(s==='init') return 'Reinitialized existing Git repository in '+ROOT+'/.git/';
  return `git ${s||''}: no disponible en el laboratorio (status, diff, log, add, commit, switch, branch)`; }

/* ── settings.json, .mcp.json, permisos y hooks ── */
function settings(E){ const r={allow:[],hooks:[],err:null}; for(const f of ['.claude/settings.json','.claude/settings.local.json']){ const t=E.fs[f]; if(t==null||!t.trim()) continue;
  try{ const s=JSON.parse(t); r.allow.push(...((s.permissions||{}).allow||[])); for(const h of ((s.hooks||{}).PreToolUse||[])) r.hooks.push(h); }catch(e){ r.err=`${f}: JSON no válido (${e.message})`; } } return r; }
function mcpServers(E){ const t=E.fs['.mcp.json']; if(t==null||!t.trim()) return {list:[]}; try{ return {list:Object.keys(JSON.parse(t).mcpServers||{})}; }catch(e){ return {list:[],err:`.mcp.json: JSON no válido (${e.message})`}; } }
const READONLY=/^(git (status|diff|log)|ls|cat|pwd)\b/, DANGER=/\brm\b|--force|reset --hard|\bpush\b|curl|wget|pip install|npm install|sudo/;
const prefix=cmd=>cmd.split(' ').slice(0,cmd.startsWith('python')?3:2).join(' ');
function settingsAllow(E,cmd){ return settings(E).allow.some(r=>{ const m=String(r).match(/^Bash\((.*)\)$/); if(!m) return false; const p=m[1].replace(/(:\*|\s\*|\*)$/,'').trim(); return p&&cmd.startsWith(p); }); }
function hookCheck(E,tool,path){ const S=settings(E); if(S.err) return {err:S.err};
  for(const h of S.hooks){ let ok=!h.matcher; try{ ok=ok||new RegExp('^(?:'+h.matcher+')$').test(tool); }catch(e){}
    if(!ok) continue; for(const k of h.hooks||[]){ const m=(k.command||'').match(/[\w./-]+\.(py|js|sh)/); if(!m) continue; const f=m[0].replace(/^\.\//,''), src=E.fs[f];
      if(src==null) return {err:`PreToolUse:${tool} hook error: ${f}: No such file or directory`};
      if(/\.env/.test(src)&&/exit\(\s*2\s*\)|exit 2\b/.test(src)&&/\.env/.test(path)){ const msg=(src.match(/print\(\s*["']([^"']+)["']/)||src.match(/echo\s+["']([^"']+)["']/)||[])[1]||'blocked'; return {block:msg}; } } }
  return null; }

/* ── skills: .claude/skills/<nombre>/SKILL.md con frontmatter name/description ── */
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function skills(E){ return Object.keys(E.fs).map(k=>{ const m=k.match(/^\.claude\/skills\/([\w-]+)\/SKILL\.md$/); if(!m) return null;
  const fm=(E.fs[k].match(/^---\n([\s\S]*?)\n---/)||[])[1]||''; const name=(fm.match(/^name:\s*(.+)$/m)||[])[1];
  const desc=((fm.match(/^description:\s*([\s\S]*?)(?=^\w+:|$(?![\s\S]))/m)||[])[1]||'').replace(/\s+/g,' ').trim();
  return {dir:m[1],name:(name||'').trim(),desc,path:k}; }).filter(Boolean); }
// shortcut: la skill se elige si una palabra larga de su descripción aparece en la petición; el modelo real decide por significado
const STOP=new Set(['cuando','usuario','genera','generar','skill','usala','archivo','pidan','estado','resumen','claude']);
function pickSkill(E,txt){ const t=norm(txt); return skills(E).find(k=>k.name&&k.desc&&norm(k.desc).split(/[^a-z0-9-]+/).some(w=>w.length>=6&&!STOP.has(w)&&t.includes(w))); }

/* ── Claude: peticiones, pasos de herramientas y permisos ── */
const MODES=['Manual','Edit automatically','Plan','Auto'];
function addCtx(E,n){ E.ctx=Math.min(99,E.ctx+n); }
function prompt(E,txt){ txt=txt.trim(); if(!txt) return;
  if(E.pend){ answer(E,txt); return; }
  if(txt.startsWith('!')){ E.f.add('bang'); const o=sh(E,txt.slice(1).trim()); if(o) W(E,o,'m'); addCtx(E,2); return; }
  if(txt.startsWith('/')) return slash(E,txt);
  E.lastPrompt=txt; addCtx(E,3+Math.round(txt.length/120));
  const mentions=[...txt.matchAll(/@([\w./-]+)/g)].map(m=>m[1].replace(/[.,]$/,''));
  for(const m of mentions){ if(m in E.fs) E.f.add('mention:'+m); else W(E,`⎿ @${m}: el archivo no existe`,'e'); }
  if(/@[\w./-]+#\d+(-\d+)?/.test(txt)) E.f.add('lines');
  E.skill=null; if(!/\bskill\b/i.test(txt)){ const sk=pickSkill(E,txt); if(sk){ E.skill=sk; E.f.add('skillUsed'); E.f.add('skill:'+sk.name); W(E,`● Skill ${sk.name}`,'t'); W(E,'  ⎿ Cargadas las instrucciones de '+sk.path,'m'); addCtx(E,2); } }
  const it=INTENTS.find(i=>i.re.test(txt));
  if(!it){ E.f.add('fallback'); W(E,'(Simulador) Esta petición no está en el guion del laboratorio. En Claude real te respondería; aquí prueba con algo como:\n· ¿qué hace este proyecto?   · explica @test_tareas.py\n· arregla el bug de completar   · añade una función eliminar\n· recuerda que…   · haz commit   · ejecuta los tests','m'); return; }
  const steps=it.steps(E,txt,mentions); if(!steps) return;
  E.snaps.push({fs:clone(E.fs),git:clone(E.git),label:txt});
  E.task={steps,i:0,it}; cont(E); }

function cont(E){ const T=E.task; if(!T) return;
  while(T.i<T.steps.length){ const s=T.steps[T.i];
    if(E.pm===2&&!s.ro&&!T.planned){
      T.planned=true; E.f.add('plan'); if(E.model==='Opus') E.f.add('planOpus'); const plan=T.it.plan?T.it.plan(E):['Hacer los cambios pedidos.'];
      W(E,'Plan:','b'); W(E,plan.map((p,k)=>`  ${k+1}. ${p}`).join('\n'));
      E.pend={kind:'plan',title:'¿Aprobar el plan?'}; return; }
    if(s.say){ W(E,s.say.replace('{rama}',E.git.branch)); T.i++; continue; }
    if(s.tool==='Read'){ const h=hookCheck(E,'Read',s.file); W(E,`● Read ${s.file}`,'t');
      if(h&&h.err) W(E,'  ⎿ '+h.err,'e');
      else if(h&&h.block){ E.f.add('hookBlocked'); W(E,`  ⎿ PreToolUse:Read hook blocked: ${h.block}`,'e'); if(s.onBlock) T.steps.splice(T.i+1,T.steps.length,...s.onBlock); T.i++; continue; }
      if(!(s.file in E.fs)){ W(E,'  ⎿ File does not exist.','e'); T.i++; continue; }
      W(E,`  ⎿ Read ${E.fs[s.file].split('\n').length} lines`,'m'); addCtx(E,3); if(s.after) s.after(E); T.i++; continue; }
    if(s.tool==='Edit'){ const next=s.apply(E.fs[s.file]??''); const verb=(s.file in E.fs)?'Update':'Write';
      if(!(E.pm===1||E.pm===3||E.allowEdits)&&!s.ok){ W(E,`● ${verb} ${s.file}`,'t'); diff(E,E.fs[s.file]??'',next);
        E.pend={kind:'edit',title:`¿${verb==='Write'?'Crear':'Aplicar este cambio en'} ${s.file}?`}; E.f.add('permAsked'); return; }
      if(!s.ok){ W(E,`● ${verb} ${s.file}`,'t'); if(E.pm===3) E.f.add('autoRan'); } s.ok=false;
      E.fs[s.file]=next; E.f.add('edit:'+s.file); W(E,`  ⎿ ${verb==='Write'?'Wrote':'Updated'} ${s.file}`,'m'); addCtx(E,2); if(s.after) s.after(E); T.i++; continue; }
    if(s.tool==='Bash'){ const auto=E.pm===3&&!DANGER.test(s.cmd), allowed=READONLY.test(s.cmd)||E.allowBash.some(p=>s.cmd.startsWith(p))||settingsAllow(E,s.cmd)||auto;
      if(!allowed&&!s.ok){ W(E,`● Bash ${s.cmd}`,'t'); if(s.desc) W(E,`  ${s.desc}`,'m'); if(E.pm===3) E.f.add('askedAuto');
        E.pend={kind:'bash',title:`¿Ejecutar «${s.cmd}»?`,pre:prefix(s.cmd)}; E.f.add('permAsked'); return; }
      if(!s.ok){ W(E,`● Bash ${s.cmd}`,'t'); if(/pytest/.test(s.cmd)&&settingsAllow(E,s.cmd)) E.f.add('autoAllowed'); if(auto&&!READONLY.test(s.cmd)) E.f.add('autoRan'); } s.ok=false;
      E.byClaude=true; let o; try{ o=s.run?s.run(E):sh(E,s.cmd); } finally{ E.byClaude=false; }
      W(E,'  ⎿ '+String(o??'').split('\n').join('\n    '),'m'); addCtx(E,4); if(s.after) s.after(E,o); T.i++; continue; }
    if(s.tool==='MCP'){ if(!s.ok&&E.pm!==3){ W(E,`● ${s.name}`,'t'); E.pend={kind:'mcp',title:`¿Usar la herramienta ${s.name.split(' (')[0]}?`}; return; }
      if(!s.ok) W(E,`● ${s.name}`,'t'); s.ok=false; W(E,'  ⎿ '+s.result,'m'); E.f.add('mcpUsed'); addCtx(E,6); T.i++; continue; }
    T.i++; }
  E.task=null; }
function answer(E,txt){ const P=E.pend, T=E.task, s=T&&T.steps[T.i]; const k=txt.trim()[0];
  if(!['1','2','3'].includes(k)) return;
  E.pend=null;
  if(P.kind==='plan'){ if(k==='3'){ E.f.add('planRejected'); W(E,'⎿ Sigo en modo Plan. Dime qué cambiar del plan.','m'); E.task=null; return; }
    E.f.add('planApproved'); E.pm=k==='1'?1:0; W(E,`⎿ Plan aprobado · modo ${MODES[E.pm]}`,'ok'); cont(E); return; }
  if(k==='3'){ E.f.add('denied'); W(E,'⎿ Rechazado. Dile a Claude qué quieres distinto.','e'); E.task=null; return; }
  E.f.add('permYes'); if(k==='2'){ E.f.add('perm2'); if(P.kind==='edit'){ E.allowEdits=true; E.pm=1; } if(P.kind==='bash') E.allowBash.push(P.pre); }
  s.ok=true; cont(E); }
function diff(E,a,b){ const o=a.split('\n'), n=b.split('\n'); const del=o.filter(l=>!n.includes(l)), add=n.filter(l=>!o.includes(l));
  del.slice(0,8).forEach(l=>W(E,'  - '+l,'del')); add.slice(0,12).forEach(l=>W(E,'  + '+l,'add')); if(add.length>12) W(E,`  … ${add.length-12} líneas más`,'m'); }

const SLASH=[['/init','crea CLAUDE.md analizando el proyecto'],['/skills','skills disponibles'],['/plugins','explorar e instalar plugins'],['/memory','abre CLAUDE.md (Instructions)'],['/model','cambiar de modelo'],['/plan','modo Plan (o /plan tarea)'],['/compact','resumir la conversación'],['/context','uso del contexto'],['/clear','nueva conversación'],['/rewind','deshacer el último cambio'],['/permissions','reglas de permisos'],['/hooks','hooks configurados'],['/mcp','servidores MCP'],['/usage','uso de tu plan'],['/help','ayuda']];
function slash(E,txt){ const [cmd,...rest]=txt.split(/\s+/), arg=rest.join(' ');
  switch(cmd){
  case '/help': E.f.add('help'); W(E,SLASH.map(([c,d])=>`${c.padEnd(13)} ${d}`).join('\n')+(cmdList(E).length?`\nDel proyecto: ${cmdList(E).map(c=>'/'+c).join(' ')}`:'')+'\nAtajos: @archivo · Alt+K · Shift+Tab (modo) · !comando','m'); return;
  case '/clear': case '/new': E.newConv=true; return;
  case '/compact': E.f.add('compact'); if(arg) E.f.add('compactArg'); W(E,`✻ Compacting conversation${arg?` (${arg})`:''}…\n⎿ Conversation compacted`,'m'); E.ctx=Math.min(E.ctx,14); return;
  case '/context': { E.f.add('context'); const n=Math.round(E.ctx/10); W(E,`Context usage\n${'⛁ '.repeat(n)}${'⛶ '.repeat(10-n)}  ${E.ctx}% used\nsystem prompt + tools ≈ 8% · memory files ≈ ${E.fs['CLAUDE.md']?2:0}% · messages ≈ ${Math.max(0,E.ctx-8-(E.fs['CLAUDE.md']?2:0))}%`,'m'); return; }
  case '/init': E.f.add('init'); E.snaps.push({fs:clone(E.fs),git:clone(E.git),label:'/init'});
    E.task={steps:[{tool:'Read',file:'README.md',ro:true},{tool:'Read',file:'tareas.py',ro:true},{tool:'Read',file:'test_tareas.py',ro:true},{tool:'Edit',file:'CLAUDE.md',apply:o=>o?o+'\n'+INIT_MD.split('\n').slice(4).join('\n'):INIT_MD},{say:'He creado CLAUDE.md con los comandos y la estructura del proyecto. Ábrelo en el editor y revísalo.'}],i:0,it:{plan:()=>['Leer README y código.','Crear CLAUDE.md con comandos y estructura.']}}; cont(E); return;
  case '/memory': if(E.fs['CLAUDE.md']==null){ W(E,'⎿ Aún no hay CLAUDE.md en el proyecto: créalo con /init.','m'); return; } E.openFile='CLAUDE.md'; W(E,'⎿ Abriendo CLAUDE.md en el editor','m'); return;
  case '/rewind': return rewindTo(E,null);
  case '/model': E.ui='model'; return;
  case '/plan': E.pm=2; W(E,'⎿ Modo Plan','m'); if(arg) prompt(E,arg); return;
  case '/permissions': { E.f.add('permissions'); const S=settings(E); W(E,S.err?'⎿ '+S.err:`Allow: ${S.allow.length?S.allow.join(', '):'(ninguna regla)'}${E.allowBash.length?`\nEsta sesión: ${E.allowBash.map(x=>`Bash(${x}:*)`).join(', ')}`:''}`,S.err?'e':'m'); return; }
  case '/hooks': { E.f.add('hooks'); const S=settings(E); W(E,S.err?'⎿ '+S.err:S.hooks.length?S.hooks.map(h=>`PreToolUse · matcher "${h.matcher||'*'}" → ${(h.hooks||[]).map(k=>k.command).join(', ')}`).join('\n'):'No hay hooks configurados',S.err?'e':'m'); return; }
  case '/mcp': { E.f.add('mcpView'); const M=mcpServers(E); W(E,M.err?'⎿ '+M.err:['ide ✔ connected (VS Code: diagnósticos)',...M.list.map(n=>`${n} ✔ connected · browser_navigate, browser_snapshot, browser_take_screenshot…`)].join('\n'),M.err?'e':'m'); return; }
  case '/skills': { E.f.add('skillsView'); const L=skills(E); W(E,L.length?L.map(k=>`${k.name||'(sin name)'} · ${k.desc||'(sin description: Claude no sabrá cuándo usarla)'}`).join('\n'):'No hay skills en .claude/skills/ ni en ~/.claude/skills/','m'); return; }
  case '/plugins': W(E,'⎿ Plugins (simulado): ninguno instalado.\n  En real: marketplace claude-plugins-official (skill-creator, commit-commands, code-review…) o de la comunidad (ponytail, impeccable). Ver unidad 7.','m'); return;
  case '/usage': W(E,'⎿ Uso del plan: 12 % de la sesión actual (simulado)','m'); return;
  }
  const name=cmd.slice(1), f=`.claude/commands/${name}.md`;
  const sk=skills(E).find(k=>k.name===name||k.dir===name); if(sk&&E.fs[f]==null){ E.skill=sk; E.f.add('skillUsed'); E.f.add('skill:'+sk.name); W(E,`● Skill ${sk.name}`,'t'); const it=INTENTS.find(i=>i.id==='informe'); E.task={steps:it.steps(E,txt,[]),i:0,it}; cont(E); return; }
  if(E.fs[f]!=null){ E.f.add('cmd:'+name); if(arg) E.f.add('cmdArg'); const body=E.fs[f].replace(/\$ARGUMENTS/g,arg).trim(); W(E,`⎿ /${name} → ${body.split('\n')[0].slice(0,90)}${body.length>90?'…':''}`,'m'); prompt(E,body); return; }
  W(E,`⎿ Unknown command: ${cmd}. Escribe / para ver el menú.`,'e'); }
const cmdList=E=>Object.keys(E.fs).map(k=>(k.match(/^\.claude\/commands\/([\w-]+)\.md$/)||[])[1]).filter(Boolean);
// idx = posición del punto de control (null = el último que cambió código)
function rewindTo(E,idx){ if(idx==null){ const now=JSON.stringify(E.fs); idx=E.snaps.length-1; while(idx>0&&JSON.stringify(E.snaps[idx].fs)===now) idx--; }
  const s=E.snaps[idx]; if(!s){ W(E,'⎿ No hay cambios de código que deshacer desde aquí.','m'); return; }
  E.snaps.length=idx; E.fs=s.fs; E.git=s.git; E.task=null; E.pend=null; E.f.add('rewind'); E.f.delete('runOk'); W(E,`⎿ Restored the code to before "${s.label}"`,'ok'); }

/* ── peticiones que entiende el guion (orden = prioridad) ── */
const R=f=>({tool:'Read',file:f,ro:true});
const INTENTS=[
 {id:'mkskill', re:/(crea|haz|genera|escribe)\b.*\bskill\b/i,
  steps:(E,t)=>{ const n=(t.match(/(?:llamada|nombre|named)\s+["«]?([\w-]+)/i)||[])[1]||'informe-tests'; const path=`.claude/skills/${n}/SKILL.md`;
    const body=`---\nname: ${n}\ndescription: Genera un informe de los tests en informe-tests.md. Úsala cuando el usuario pida un informe, resumen o estado de los tests.\n---\n# Informe de tests\n\n1. Ejecuta \`python -m pytest\`.\n2. Escribe informe-tests.md con:\n   - Fecha, total de tests, cuántos pasan y cuántos fallan\n   - Una línea por test fallido con la causa probable\n3. No modifiques el código del proyecto.\n`;
    return [{tool:'Edit',file:path,apply:()=>body,after:E=>E.f.add('skillMade')},{say:`Skill creada en ${path}. La descripción le dice a Claude cuándo usarla: revísala en el editor. Se aplicará en las próximas conversaciones cuando pidas un informe de tests.`}]; },
  plan:()=>['Crear .claude/skills/<nombre>/SKILL.md con name, description (qué hace y cuándo usarla) e instrucciones paso a paso.']},
 {id:'informe', re:/informe|estado de los tests|resumen de los tests/i,
  steps:E=>{ const run={tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests'};
    if(!E.skill) return [run,{say:'Resumen: '+(pytest(E).ok?'todos los tests pasan.':'hay tests que fallan (mira la salida).')+'\nSi este informe lo pides a menudo con el mismo formato, conviértelo en una skill (unidad 7).'}];
    const r=pytest(E), fails=[...r.txt.matchAll(/FAILED test_tareas\.py::(\w+)/g)].map(m=>m[1]), total=(r.txt.match(/collected (\d+)/)||[])[1]||'?';
    const md=`# Informe de tests\n\nFecha: ${new Date().toISOString().slice(0,10)}\nTotal: ${total} · Pasan: ${total-fails.length} · Fallan: ${fails.length}\n\n`+(fails.length?fails.map(f=>`- ${f}: ${f==='test_completar'?'completar() no resta 1 al índice':'revisar'}`).join('\n')+'\n':'Todos los tests pasan.\n');
    return [run,{tool:'Edit',file:'informe-tests.md',apply:()=>md},{say:'Informe escrito en informe-tests.md siguiendo la skill informe-tests.'}]; },
  plan:()=>['Ejecutar python -m pytest.','Escribir informe-tests.md con el formato de la skill.']},
 {id:'env', re:/\.env|clave|api.?key|secret|contraseñ/i,
  steps:E=>[{tool:'Read',file:'.env',ro:true,after:E=>{ E.f.add('envLeaked'); W(E,'En .env la clave es API_KEY=sk-falsa-del-laboratorio-1234.\n⚠️ Ojo: acabas de enviar un secreto al modelo. Esto es lo que un hook debería impedir.','y'); },
    onBlock:[{say:'No puedo leer .env: un hook del proyecto lo prohíbe. Si necesitas saber qué variables usa el proyecto, mira un .env.example sin valores reales.'}]}]},
 {id:'mcp', re:/navegador|playwright|https?:\/\/|abre (la )?(web|página|pagina)/i,
  steps:(E,t)=>{ const url=(t.match(/https?:\/\/[^\s"']+/)||['https://example.com'])[0], srv=mcpServers(E).list.find(n=>/playwright|browser|navegador/i.test(n));
    if(!srv){ E.f.add('mcpMissing'); W(E,'No tengo ninguna herramienta para controlar un navegador. Puedo descargar el HTML con WebFetch, pero no abrir la página ni hacer capturas.\nPara eso añade el servidor MCP de Playwright en .mcp.json (unidad 7).'); return null; }
    const title=/example\.com/.test(url)?'Example Domain':'(título simulado)';
    return [{tool:'MCP',name:`${srv} - browser_navigate (url: "${url}")`,result:`Page URL: ${url}\n    Page Title: ${title}`},{say:`El título de la página es «${title}».`}]; },
  plan:()=>['Abrir la página con el navegador del MCP.','Leer el título.']},
 {id:'remember', re:/^(recuerda|memoriza|apunta)|añade (a|en) (el )?claude\.md|guarda en (la )?memoria/i,
  steps:(E,t)=>{ const rule=t.replace(/^(recuerda|memoriza|apunta)( que| en claude\.md que)?\s*/i,'').replace(/añade (a|en) (el )?claude\.md( que)?\s*/i,'').trim();
    return [{tool:'Edit',file:'CLAUDE.md',apply:o=>(o||'# CLAUDE.md\n')+(/## Normas/.test(o)?'':'\n## Normas\n')+`- ${rule.charAt(0).toUpperCase()+rule.slice(1)}\n`,after:E=>E.f.add('remembered')},{say:'Anotado en CLAUDE.md: lo tendré en cuenta en todas las conversaciones de este proyecto.'}]; },
  plan:()=>['Añadir la norma a CLAUDE.md.']},
 {id:'commit', re:/\bcommit|\bconfirma|\brama\b|\bbranch/i,
  steps:E=>{ const ch=changes(E); const st=[{tool:'Bash',cmd:'git status',ro:true},{tool:'Bash',cmd:'git diff',ro:true,run:E=>git(E,['diff']).split('\n').slice(0,8).join('\n')}];
    if(!ch.length) return [...st,{say:'No hay cambios que confirmar: el árbol de trabajo está limpio.'}];
    const fixed=FIX.test(E.fs['tareas.py'])&&!FIX.test(head(E).tree['tareas.py']||''); const br=fixed?'fix/completar-indice':'feature/cambios';
    const msg=fixed?'Corrige índice en completar(): las tareas se numeran desde 1':`Actualiza ${ch.map(x=>x[0]).join(', ')}`;
    if(E.git.branch==='main'&&/rama|branch/i.test(E.lastPrompt)) st.push({tool:'Bash',cmd:`git switch -c ${br}`,desc:'Crear rama para el arreglo'});
    const files=ch.map(x=>x[0]).join(' ');
    st.push({tool:'Bash',cmd:`git add ${files} && git commit -m "${msg}"`,desc:'Confirmar los cambios',run:E=>{ git(E,['add',files]); return git(E,['commit','-m',msg]); }});
    st.push({say:`Hecho: commit «${msg}» en la rama {rama}.`}); return st; },
  plan:()=>['Revisar git status y git diff.','Crear una rama si estamos en main.','Hacer commit con un mensaje que explique el porqué.']},
 {id:'colors', re:/colou?r/i,
  steps:()=>[R('tareas.py'),{tool:'Edit',file:'tareas.py',apply:addColors},{tool:'Bash',cmd:'python tareas.py',desc:'Probar la salida con colores',after:E=>{ E.f.add('colorsAdded'); W(E,'Vaya: colorama no está instalado. Podría instalarlo, pero sería una dependencia nueva. Si prefieres deshacerlo, pasa el ratón por tu mensaje y usa ⟲ Rewind code to here.'); }}],
  plan:()=>['Importar colorama en tareas.py.','Colorear listar(): verde hechas, amarillo pendientes.','Ejecutar python tareas.py para comprobarlo.']},
 {id:'cache', re:/pycache|cach[eé]/i,
  steps:()=>[{tool:'Bash',cmd:'rm -rf __pycache__',desc:'Borrar la caché de Python',after:E=>W(E,'Carpeta __pycache__ borrada (Python la vuelve a crear al ejecutar).')}],
  plan:()=>['Borrar la carpeta __pycache__ con rm -rf.']},
 {id:'prio', re:/prioridad/i,
  steps:E=>[R('tareas.py'),R('test_tareas.py'),R('README.md'),{tool:'Edit',file:'tareas.py',apply:addPrio},{tool:'Edit',file:'test_tareas.py',apply:addPrioTest},{tool:'Edit',file:'README.md',apply:addPrioReadme},
    {tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests'},{say:'Prioridad añadida: agregar(tareas, texto, prioridad="media") valida el valor, listar() la muestra, hay un test nuevo y el README lo explica.'+(FIX.test(E.fs['tareas.py'])?'':'\ntest_completar ya fallaba antes de este cambio: es otro bug (lo arreglamos en un ejercicio posterior).')}],
  plan:()=>['tareas.py: constante PRIORIDADES y parámetro prioridad="media" en agregar(), con validación (ValueError).','tareas.py: listar() muestra la prioridad: "1. [ ] (alta) Examen".','test_tareas.py: actualizar test_agregar y añadir test_prioridad.','README.md: documentar la prioridad.','Ejecutar python -m pytest.']},
 {id:'delete', re:/elimin|borra|quitar tarea|quita una tarea/i,
  steps:E=>[R('tareas.py'),R('test_tareas.py'),{tool:'Edit',file:'tareas.py',apply:addDelete},{tool:'Edit',file:'test_tareas.py',apply:addDeleteTest},{tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests'},
    {say:'Añadida eliminar(tareas, numero) (numeración desde 1, como listar) y test_eliminar.'+(FIX.test(E.fs['tareas.py'])?'':'\ntest_completar ya fallaba antes: es un bug aparte.')}],
  plan:()=>['Añadir eliminar(tareas, numero) en tareas.py usando numero - 1.','Añadir test_eliminar en test_tareas.py.','Ejecutar los tests.']},
 {id:'fix', re:/arregl|corrig|\bfix|\bbug|soluciona/i,
  steps:E=>{ if(FIX.test(E.fs['tareas.py'])) return [R('tareas.py'),{tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests'},{say:'El índice de completar() ya está corregido y los tests pasan.'}];
    return [R('test_tareas.py'),R('tareas.py'),{tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests'},{say:'test_completar falla: completar(t, 1) marca t[1] porque usa tareas[numero], pero la numeración empieza en 1.'},
      {tool:'Edit',file:'tareas.py',apply:fixBug},{tool:'Bash',cmd:'python -m pytest',desc:'Comprobar el arreglo',after:E=>E.f.add('claudeTested')},{say:'Arreglado: ahora usa tareas[numero - 1] y los tests pasan. No he tocado el test.'}]; },
  plan:()=>['Ejecutar los tests para ver el fallo.','En completar(), usar tareas[numero - 1] (la numeración empieza en 1).','Volver a ejecutar python -m pytest. No modificar el test.']},
 {id:'review', re:/revis|mejora|sugier|audit/i,
  steps:(E,t,m)=>{ const f=m[0]||'tareas.py', src=E.fs[f]||''; const l=[];
    if(f==='tareas.py'&&!FIX.test(src)) l.push('Error: completar() usa tareas[numero] pero la numeración empieza en 1 → marca la tarea siguiente.');
    if(f==='tareas.py') l.push('Caso límite: completar() con un número fuera de rango lanza IndexError sin un mensaje claro.','Faltan docstrings en las funciones; el módulo sí la tiene.');
    else l.push('Los tests no cubren casos límite (lista vacía, número fuera de rango).');
    E.f.add('reviewed'); return [R(f),{say:`Revisión de ${f}:\n`+l.map((x,i)=>`  ${i+1}. ${x}`).join('\n')+'\nNo he modificado ningún archivo.'}]; }},
 {id:'explain', re:/explic|qué hace|que hace|describe|resum|entender|cómo funciona|como funciona|qué es|que es|cómo se|qué comprueba|que comprueba/i,
  steps:(E,t,m)=>{ E.f.add('explain'); const fs=m.filter(x=>x in E.fs); if(fs.length) return [...fs.map(R),{say:fs.map(f=>EXPL[f]||`${f} tiene ${E.fs[f].split('\n').length} líneas.`).join('\n\n')}];
    return [R('README.md'),R('tareas.py'),{say:'Es un gestor de tareas de terminal en Python:\n· tareas.py: agregar, listar y completar tareas (numeradas desde 1)\n· test_tareas.py: tests con pytest\nEjecutar: python tareas.py · Tests: python -m pytest'+(FIX.test(E.fs['tareas.py'])?'':'\nOjo: ahora mismo test_completar falla.')}]; }},
 {id:'tests', re:/test|prueba|pytest/i,
  steps:()=>[{tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests',after:E=>E.f.add('claudeTests')},{say:'Arriba tienes el resultado de los tests.'}]}
];

/* ── ejercicios: punto de partida y comprobaciones ── */
const has=(E,k)=>E.f.has(k);
const openPanel=E=>{ E.open=true; E.f.add('claude'); };
const SPECS={
 'e-primera':{note:'VS Code con la carpeta <code>tareas</code> abierta. El panel de Claude está cerrado.',
  checks:[['Has abierto el panel de Claude',E=>has(E,'claude'),'Barra de estado → ✻ Claude Code, o Ctrl+Esc.'],['Has abierto el menú de comandos /',E=>has(E,'help'),'Escribe / en la caja de Claude.'],['Le has preguntado qué hace el proyecto',E=>has(E,'explain'),'Ej.: ¿qué hace este proyecto y cómo se ejecutan los tests?']]},
 'e-mencion':{note:'Abre <code>test_tareas.py</code> desde el explorador.',setup:openPanel,
  checks:[['Has señalado líneas concretas (selección o Alt+K)',E=>has(E,'selection')||has(E,'lines'),'Selecciona test_completar en el editor y pulsa Alt+K.'],['La pregunta mencionaba test_tareas.py',E=>has(E,'mention:test_tareas.py')],['Claude te lo ha explicado',E=>has(E,'explain'),'Pregunta: ¿qué comprueba este test?'],['Has ejecutado los tests en el terminal',E=>has(E,'pyFail')||has(E,'pyPass'),'En el terminal: python -m pytest']]},
 'e-init':{note:'El proyecto aún no tiene CLAUDE.md.',setup:openPanel,
  checks:[['Has ejecutado /init',E=>has(E,'init')],['Existe CLAUDE.md',E=>E.fs['CLAUDE.md']!=null,'Pulsa Accept en el diff.'],['CLAUDE.md incluye el comando de tests',E=>/pytest/.test(E.fs['CLAUDE.md']||'')],['Has abierto CLAUDE.md en el editor para revisarlo',E=>has(E,'viewMem')]]},
 'e-reglas':{note:'El proyecto ya tiene un <code>CLAUDE.md</code> generado con /init.',setup:E=>{ openPanel(E); E.fs['CLAUDE.md']=INIT_MD; E.git.branches.main[0].tree['CLAUDE.md']=INIT_MD; },
  checks:[['Se lo has pedido a Claude (“recuerda que…”)',E=>has(E,'remembered')],['CLAUDE.md dice que los comentarios van en español',E=>/español/i.test(E.fs['CLAUDE.md']||'')],['CLAUDE.md pide ejecutar los tests tras cada cambio',E=>/(después|despues|tras|cada).*(pytest|tests)|(pytest|tests).*(después|despues|tras|cada)/i.test(E.fs['CLAUDE.md']||''),'Edita CLAUDE.md en el editor, añade la norma y guarda con Ctrl+S.']]},
 'e-permiso':{note:'Panel abierto en modo <b>Manual</b>.',setup:openPanel,
  checks:[['tareas.py tiene la función eliminar',E=>/def eliminar/.test(E.fs['tareas.py'])],['test_tareas.py tiene test_eliminar',E=>/def test_eliminar/.test(E.fs['test_tareas.py'])],['Has aceptado un diff con Accept',E=>has(E,'permYes')],['Has usado «Accept and edit automatically»',E=>has(E,'perm2'),'En el segundo diff.']]},
 'e-plan':{note:'Panel abierto en modo Manual con Sonnet.',setup:openPanel,
  checks:[['Has planificado con Opus',E=>has(E,'planOpus'),'Elige Opus en el selector de modelo antes de pedir.'],['Claude ha presentado un plan (modo Plan)',E=>has(E,'plan'),'Indicador de modo → Plan (o Shift+Tab).'],['Has aprobado el plan',E=>has(E,'planApproved')],['tareas.py y test_tareas.py tienen prioridad',E=>/prioridad/.test(E.fs['tareas.py'])&&/test_prioridad/.test(E.fs['test_tareas.py'])],['README.md documenta la prioridad',E=>/prioridad/i.test(E.fs['README.md'])]]},
 'e-auto':{note:'Panel abierto en modo Manual. Hay una carpeta <code>__pycache__</code> en el proyecto.',setup:openPanel,
  checks:[['Claude ha trabajado en modo Auto sin preguntar',E=>has(E,'autoRan'),'Indicador de modo → Auto, y pide la función eliminar con su test.'],['tareas.py tiene la función eliminar',E=>/def eliminar/.test(E.fs['tareas.py'])],['En Auto te ha preguntado antes de borrar',E=>has(E,'askedAuto'),'Pide: borra la carpeta __pycache__'],['Has rechazado el borrado: __pycache__ sigue',E=>has(E,'denied')&&Object.keys(E.fs).some(k=>k.startsWith('__pycache__/'))]]},
 'e-bug':{note:'Panel abierto en modo Manual. El test <code>test_completar</code> falla.',setup:openPanel,
  checks:[['Has visto fallar los tests en el terminal',E=>has(E,'pyFail')],['El bug está arreglado en tareas.py',E=>FIX.test(E.fs['tareas.py'])],['El test sigue igual',E=>E.fs['test_tareas.py']===BASE['test_tareas.py'],'No dejes que Claude cambie el test.'],['Claude ha ejecutado los tests tras el arreglo',E=>has(E,'claudeTested')],['Has verificado tú al final que pasan',E=>has(E,'pyPass'),'En el terminal: python -m pytest']]},
 'e-deshacer':{note:'Panel abierto en modo Manual.',setup:openPanel,
  checks:[['Claude ha añadido colorama y has visto el error',E=>has(E,'colorsAdded')],['Has vuelto atrás con Rewind',E=>has(E,'rewind'),'Pasa el ratón por tu mensaje → ⟲'],['tareas.py ya no usa colorama',E=>!/colorama/.test(E.fs['tareas.py'])],['Has comprobado que el programa vuelve a funcionar',E=>has(E,'runOk')&&has(E,'rewind'),'En el terminal: python tareas.py']]},
 'e-compact':{note:'Llevas horas en esta conversación: el indicador de contexto marca un <b>91 %</b>.',setup:E=>{ openPanel(E); E.ctx=91; E.chat=[{u:'arregla el bug de completar'},{a:'<span class="m">… (muchos mensajes, lecturas de archivos y salidas de tests) …</span>'}]; },
  checks:[['Has mirado el detalle con /context',E=>has(E,'context')],['Has compactado indicando qué conservar',E=>has(E,'compactArg'),'Ej.: /compact conserva solo lo relativo al bug de completar'],['Has abierto una nueva conversación',E=>has(E,'newConv'),'Botón ＋ arriba del panel.'],['Has consultado el historial de conversaciones',E=>has(E,'history'),'Botón 🕘 arriba del panel.']]},
 'e-git':{note:'El arreglo de <code>completar</code> está hecho pero <b>sin commit</b>, en <code>main</code>.',setup:E=>{ openPanel(E); E.fs['tareas.py']=fixBug(E.fs['tareas.py']); },
  checks:[['Has revisado el estado en el terminal (git status o git diff)',E=>E.hist.some(h=>/^!?git (status|diff)/.test(h))],['Estás en una rama nueva, no en main',E=>E.git.branch!=='main'],['Hay un commit nuevo con el arreglo',E=>E.git.branches[E.git.branch].length>1&&FIX.test(head(E).tree['tareas.py'])],['El árbol de trabajo está limpio',E=>!changes(E).length],['Has comprobado el resultado con git log',E=>E.hist.some(h=>/^!?git log/.test(h))]]},
 'e-comando':{note:'Aún no hay carpeta <code>.claude/</code>. Crea archivos con <b>＋</b> en el explorador.',setup:openPanel,
  checks:[['Existe .claude/commands/revisar.md',E=>E.fs['.claude/commands/revisar.md']!=null,'＋ en el explorador → .claude/commands/revisar.md'],['El comando usa $ARGUMENTS',E=>/\$ARGUMENTS/.test(E.fs['.claude/commands/revisar.md']||''),'¿Has guardado con Ctrl+S?'],['Has lanzado /revisar con un archivo',E=>has(E,'cmd:revisar')&&has(E,'cmdArg')],['Claude ha hecho la revisión sin modificar nada',E=>has(E,'reviewed')&&E.fs['tareas.py']===BASE['tareas.py'],'El texto del comando debe pedir una revisión (p. ej. “Revisa @$ARGUMENTS…”).']]},
 'e-permisos':{note:'Panel abierto en modo Manual. Sin configuración de permisos.',setup:openPanel,
  checks:[['.claude/settings.json es JSON válido',E=>{ try{ JSON.parse(E.fs['.claude/settings.json']); return true; }catch(e){ return false; } }],['Tiene una regla allow para python -m pytest',E=>settings(E).allow.some(r=>/^Bash\(python -m pytest/.test(r))],['No permite cualquier comando (Bash(*) o Bash)',E=>!settings(E).allow.some(r=>/^Bash(\(\*\))?$/.test(r))],['Claude ha ejecutado los tests sin preguntar',E=>has(E,'autoAllowed'),'Pide: ejecuta los tests'],['Has revisado la regla con /permissions',E=>has(E,'permissions')]]},
 'e-hook':{note:'El proyecto tiene un <code>.env</code> (ignorado por Git) con una clave <b>falsa</b> de laboratorio.',setup:openPanel,
  checks:[['Has visto el problema: Claude leyó .env',E=>has(E,'envLeaked')],['hooks/proteger_env.py sale con código 2 si la ruta contiene .env',E=>/\.env/.test(E.fs['hooks/proteger_env.py']||'')&&/exit\(\s*2\s*\)/.test(E.fs['hooks/proteger_env.py']||'')],['settings.json registra el hook en PreToolUse para Read',E=>settings(E).hooks.some(h=>{ try{ return new RegExp('^(?:'+h.matcher+')$').test('Read'); }catch(e){ return false; } })],['El hook ha bloqueado la lectura de .env',E=>has(E,'hookBlocked')]]},
 'e-skill':{note:'Panel abierto. No hay skills en el proyecto.',setup:openPanel,
  checks:[['Existe .claude/skills/<nombre>/SKILL.md con name y description',E=>skills(E).some(k=>k.name&&k.desc),'Pide en el chat: crea una skill llamada informe-tests que… (o escríbela tú con ＋).'],['La descripción dice cuándo usarla (informe de tests)',E=>skills(E).some(k=>/informe/i.test(k.desc))],['Has abierto el SKILL.md en el editor',E=>[...E.f].some(x=>/^open:\.claude\/skills\//.test(x))],['Has empezado una conversación nueva',E=>has(E,'newConv')],['Claude ha elegido la skill por sí solo',E=>has(E,'skillUsed'),'En la conversación nueva pide: hazme el informe de los tests'],['Existe informe-tests.md',E=>E.fs['informe-tests.md']!=null]]},
 'e-mcp':{note:'Panel abierto. No hay servidores MCP del proyecto.',setup:openPanel,
  checks:[['Has comprobado que sin MCP no puede usar un navegador',E=>has(E,'mcpMissing')],['.mcp.json declara el servidor playwright',E=>mcpServers(E).list.some(n=>/playwright/i.test(n))],['Lo has comprobado con /mcp',E=>has(E,'mcpView')],['Claude ha usado la herramienta del navegador',E=>has(E,'mcpUsed')]]}
};

/* ── entorno por ejercicio y acciones que usa la interfaz ── */
function makeEnv(id){ const E=Env(), sp=SPECS[id]||{}; if(sp.setup) sp.setup(E); E.snaps=[]; return E; }
function take(E){ return E.out.splice(0).map(o=>o.c?`<span class="${o.c}">${esc(o.s)}</span>`:esc(o.s)).join('').replace(/\n$/,''); }
function termRun(E,line){ E.hist.push(line); const o=sh(E,line.trim()); E.out.length=0; return o; }
function ccSend(E,text,sel){ let t=text; if(sel&&!new RegExp('@'+sel.file.replace(/[.]/g,'\\.')).test(t)){ t+=` @${sel.file}#${sel.a}-${sel.b}`; E.f.add('selection'); }
  E.hist.push(text); const item={u:text,snap:E.snaps.length}; E.chat.push(item); prompt(E,t); const h=take(E); if(h) E.chat.push({a:h}); }
function ccAnswer(E,k,label){ E.chat.push({a:`<span class="ac">→ ${esc(label)}</span>`}); prompt(E,k); const h=take(E); if(h) E.chat.push({a:h}); }
function newConv(E){ if(E.chat.length) E.sessions.unshift({title:(E.chat.find(c=>c.u)||{u:'Conversación'}).u.slice(0,48),chat:E.chat,ctx:E.ctx});
  E.chat=[]; E.ctx=8+(E.fs['CLAUDE.md']?2:0); E.task=null; E.pend=null; E.newConv=false; E.f.add('newConv'); E.f.add('clear'); welcome(E); }
function welcome(E){ E.chat.push({a:`<span class="ac">✻ Claude Code</span> <span class="m">· ${E.model} · ~/tareas${E.fs['CLAUDE.md']?' · CLAUDE.md cargado':''}</span>`}); }
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

/* ════════════════ interfaz: VS Code simulado ════════════════ */
function initUI(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const EX=$$('section.ex'); if(!EX.length) return;
const LV={1:['básico','ok'],2:['medio','warn'],3:['avanzado','bad']};
const PERM={edit:['Accept','Accept and edit automatically','Reject'],bash:['Allow','Always allow','Reject'],mcp:['Allow','Always allow','Reject'],plan:['Approve and edit automatically','Approve and review edits','Keep planning']};
const envs={}; let cur=-1, E=null, hpos=0, file=null, dirty=false, menu=null;
document.body.insertAdjacentHTML('beforeend',`
<div id="lab" class="lab" hidden role="dialog" aria-modal="true" aria-labelledby="labTitle">
 <div class="lab-top">
  <button class="btn small" id="labPrev" type="button" aria-label="Ejercicio anterior">←</button>
  <div class="lab-title" id="labTitle"></div>
  <button class="btn small" id="labNext" type="button" aria-label="Ejercicio siguiente">→</button>
  <span class="sp"></span>
  <button class="btn small" id="labReset" type="button" title="Vuelve al punto de partida">↺ <span class="hide-s">Reiniciar</span></button>
  <button class="btn small" id="labCheck" type="button" title="Corrige sin enseñar la solución">✔ Comprobar</button>
  <button class="btn small primary" id="labSol" type="button">Solución</button>
  <button class="btn small" id="labClose" type="button" aria-label="Cerrar el laboratorio">✕</button>
 </div>
 <div class="lab-body">
  <div class="lab-ex" id="labEx"></div>
  <div class="vsc">
   <div class="lab-note" id="labNote"></div>
   <div class="vs-win">
    <div class="vs-exp"><div class="vs-h">Explorador<span class="sp"></span><button type="button" id="vsNew" title="Nuevo archivo (admite carpetas: .claude/commands/x.md)" aria-label="Nuevo archivo">＋</button></div>
     <input id="vsNewIn" hidden placeholder="ruta/archivo" aria-label="Nombre del nuevo archivo"><ul id="vsFiles"></ul></div>
    <div class="vs-main">
     <div class="vs-tab" id="vsTab"></div>
     <textarea class="vs-ed" id="vsEd" spellcheck="false" aria-label="Editor"></textarea>
     <div class="vs-term"><div class="vs-h">Terminal</div><div class="lab-term" id="labTerm"><div id="labOut" aria-live="polite"></div><label class="lab-in"><span id="labPs"></span><input id="labIn" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal"></label></div></div>
    </div>
    <div class="vs-cc" id="vsCc"></div>
   </div>
   <div class="vs-status"><button type="button" id="vsStatus">✻ Claude Code</button><span id="vsBranch"></span><span class="sp"></span><span>Python · UTF-8</span></div>
  </div>
 </div>
</div>`);
const In=$('#labIn'), Out=$('#labOut'), Term=$('#labTerm'), Ed=$('#vsEd');
EX.forEach((s,i)=>{ const b=document.createElement('button'); b.type='button'; b.className='btn lab-open'; b.innerHTML='🧪 Practicar en el laboratorio'; b.addEventListener('click',()=>open(i)); s.insertBefore(b,s.querySelector('details.sol')); });
const tb=document.createElement('button'); tb.type='button'; tb.className='btn'; tb.title='Un ejercicio por página con VS Code simulado'; tb.innerHTML='🧪 <span class="hide-s">Laboratorio</span>';
tb.addEventListener('click',()=>{ let k=0, bd=1e9; EX.forEach((s,i)=>{ const d=Math.abs(s.getBoundingClientRect().top); if(d<bd){ bd=d; k=i; } }); open(k); });
$('#solBtn').before(tb);

function fresh(id){ const e=makeEnv(id); e.term=`<span class="m"># Terminal de VS Code (simulado). "help" lista los comandos.\n</span>`; e.res=''; if(e.open&&!e.chat.length) welcome(e); else if(e.open) e.chat.unshift({a:'<span class="ac">✻ Claude Code</span> <span class="m">· conversación anterior</span>'}); return e; }
const ps=()=>`<span class="ps">alumno@aula:<b>~/tareas</b> <span class="y">(${esc(E.git.branch)})</span>$</span> `;

/* explorador y editor */
function files(){ return Object.keys(E.fs).sort((a,b)=>(a.includes('/')-b.includes('/'))||a.localeCompare(b)); }
function drawFiles(){ $('#vsFiles').innerHTML=files().map(f=>`<li><button type="button" data-f="${esc(f)}" aria-current="${f===file}" title="${esc(f)}">${esc(f)}</button></li>`).join(''); }
function openFile(f){ if(file&&dirty) save(); file=f; E.f.add('open:'+f); dirty=false; Ed.value=E.fs[f]??''; Ed.disabled=false; if(f==='CLAUDE.md') E.f.add('viewMem'); E.sel=null; draw(); }
function save(){ if(!file) return; E.fs[file]=Ed.value.endsWith('\n')||!Ed.value?Ed.value:Ed.value+'\n'; dirty=false; drawTab(); drawFiles(); }
function drawTab(){ $('#vsTab').innerHTML=file?`<span>${esc(file)}</span>${dirty?'<span class="dirty" title="Sin guardar">●</span>':''}<span class="sp"></span><span class="m" style="color:#8a93b8">${dirty?'Ctrl+S para guardar':'guardado'}</span>`:'<span style="color:#8a93b8">Abre un archivo del explorador</span>'; }
function syncEd(){ if(!file) { Ed.value=''; Ed.disabled=true; return; } if(!(file in E.fs)){ file=null; Ed.value=''; Ed.disabled=true; return; } if(!dirty&&Ed.value!==E.fs[file]) Ed.value=E.fs[file]; }
function selInfo(){ if(!file||document.activeElement!==Ed&&!E.sel) return; const a=Ed.selectionStart, b=Ed.selectionEnd;
  if(a===b){ E.sel=null; } else { const l1=Ed.value.slice(0,a).split('\n').length, l2=Ed.value.slice(0,b).split('\n').length-(Ed.value[b-1]==='\n'?1:0); E.sel={file,a:l1,b:Math.max(l1,l2)}; } drawSel(); }
function drawSel(){ const el=$('#ccSel'); if(el) el.textContent=E.sel?`📄 ${E.sel.file} · ${E.sel.b-E.sel.a+1} line${E.sel.b>E.sel.a?'s':''} selected (se envía con tu mensaje)`:file?`📄 ${file}`:''; }

/* panel de Claude */
function drawCc(){ const C=$('#vsCc');
  if(!E.open){ C.innerHTML='<div class="vs-h">Claude Code</div><div class="cc-closed">✻<br>Abre Claude Code con el botón <b>✻ Claude Code</b> de la barra de estado<br>o con <kbd>Ctrl</kbd>+<kbd>Esc</kbd>.</div>'; return; }
  const keep=$('#ccIn')?$('#ccIn').value:'';
  C.innerHTML=`<div class="vs-h">✻ Claude Code<span class="sp"></span><button type="button" id="ccHist" title="Session history">🕘</button><button type="button" id="ccNew" title="Nueva conversación">＋</button></div>
   <div class="cc-log" id="ccLog" aria-live="polite">${E.chat.map((c,i)=>c.u!=null?`<div class="cc-u${c.old?' old':''}">${esc(c.u)}<button type="button" class="rw" data-rw="${i}" title="Rewind code to here" aria-label="Rewind code to here">⟲</button></div>`:`<div class="cc-a">${c.a}</div>`).join('')}
   ${E.pend?`<div class="cc-perm" role="group" aria-label="Permiso"><b>${esc(E.pend.title)}</b><div>${PERM[E.pend.kind].map((l,k)=>`<button type="button" data-k="${k+1}"${k===0?' class="pri"':''}>${esc(k===1&&E.pend.kind==='bash'?`Always allow «${E.pend.pre}»`:l)}</button>`).join('')}</div></div>`:''}</div>
   <div class="cc-box"><div class="cc-menu" id="ccMenu" hidden></div><div class="cc-sel" id="ccSel"></div>
    <textarea id="ccIn" rows="2" placeholder="${E.pend?'Responde con los botones de arriba':'Pregunta a Claude · @ archivos · / comandos'}" aria-label="Mensaje para Claude"></textarea>
    <div class="cc-foot"><button type="button" id="ccMode" class="m${E.pm}" title="Modo (Shift+Tab)">${['✋','✎','⏸','⚡'][E.pm]} ${MODES[E.pm]} ▾</button><button type="button" id="ccModel" title="Modelo">${E.model}${E.thinking?' · thinking':''} ▾</button><span title="Contexto usado">◔ ${E.ctx}%${E.ctx>=85?' ⚠':''}</span><span class="sp"></span><button type="button" id="ccSend" aria-label="Enviar">↑</button></div></div>`;
  const ci=$('#ccIn'); ci.value=keep; const log=$('#ccLog'); log.scrollTop=log.scrollHeight; drawSel(); wireCc(); }
function wireCc(){ const ci=$('#ccIn');
  $('#ccNew').onclick=()=>{ newConv(E); draw(); $('#ccIn').focus(); };
  $('#ccHist').onclick=()=>showMenu('hist');
  $('#ccMode').onclick=()=>showMenu('mode'); $('#ccModel').onclick=()=>showMenu('model');
  $('#ccSend').onclick=send;
  $$('#ccLog [data-k]').forEach(b=>b.onclick=()=>{ ccAnswer(E,b.dataset.k,b.textContent); after(); });
  $$('#ccLog [data-rw]').forEach(b=>b.onclick=()=>{ const it=E.chat[+b.dataset.rw]; if(E.snaps[it.snap]){ rewindTo(E,it.snap); E.chat.forEach((c,k)=>{ if(k>+b.dataset.rw&&c.u!=null) c.old=true; }); } else W(E,'⎿ Desde ese mensaje Claude no cambió ningún archivo: no hay código que deshacer.','m'); const h=take(E); if(h) E.chat.push({a:h}); after(); });
  ci.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); const mb=$('#ccMenu button'); if(!$('#ccMenu').hidden&&menu==='slash'&&mb&&!ci.value.includes(' ')&&!SLASH.some(([c])=>c===ci.value.trim())&&!cmdList(E).some(c=>'/'+c===ci.value.trim())){ mb.click(); return; } send(); return; }
    if(e.key==='Tab'&&e.shiftKey){ e.preventDefault(); if(!E.pend){ E.pm=(E.pm+1)%4; if(E.pm===0) E.allowEdits=false; draw(); $('#ccIn').focus(); } return; }
    if(e.key==='Escape'){ e.preventDefault(); if(!$('#ccMenu').hidden) hideMenu(); else if(E.pend){ ccAnswer(E,'3','Reject (Esc)'); after(); } return; }
    if((e.key==='k'||e.key==='K')&&e.altKey){ e.preventDefault(); altK(); } });
  ci.addEventListener('input',()=>{ const v=ci.value; if(/^\/\S*$/.test(v)) showMenu('slash'); else if(menu==='slash') hideMenu(); }); }
function send(){ const ci=$('#ccIn'), v=ci.value.trim(); if(!v||E.pend) return; ci.value=''; hideMenu(); ccSend(E,v,E.sel); E.sel=null; if(file) Ed.setSelectionRange(Ed.selectionEnd,Ed.selectionEnd); after(); }
function after(){ if(E.newConv) newConv(E); if(E.openFile){ const f=E.openFile; E.openFile=null; openFile(f); } if(E.ui==='model'){ E.ui=null; draw(); showMenu('model'); return; } draw(); const ci=$('#ccIn'); if(ci) ci.focus(); }
function altK(){ if(!file) return; const a=Ed.selectionStart, b=Ed.selectionEnd; const l1=Ed.value.slice(0,a).split('\n').length, l2=Math.max(l1,Ed.value.slice(0,b).split('\n').length-(b>a&&Ed.value[b-1]==='\n'?1:0));
  if(!E.open){ E.open=true; E.f.add('claude'); welcome(E); draw(); } E.f.add('altk'); const ci=$('#ccIn'); ci.value=(ci.value?ci.value+' ':'')+`@${file}${b>a?`#${l1}-${l2}`:''} `; E.sel=null; drawSel(); ci.focus(); }
function showMenu(kind){ const m=$('#ccMenu'); if(!m) return; menu=kind; let h='';
  if(kind==='slash'){ E.f.add('help'); const q=$('#ccIn').value.slice(1).toLowerCase(); const items=[...SLASH,...cmdList(E).map(c=>['/'+c,'comando del proyecto'])].filter(([c])=>c.slice(1).startsWith(q));
    h='<h5>Comandos</h5>'+items.map(([c,d])=>`<button type="button" data-cmd="${c}">${c}<small>${esc(d)}</small></button>`).join('')+(items.length?'':'<small style="color:#8a93b8;padding:4px">Sin coincidencias</small>'); }
  if(kind==='mode') h='<h5>Modo de permisos</h5>'+MODES.map((x,i)=>`<button type="button" data-mode="${i}">${['✋','✎','⏸','⚡'][i]} ${x}<small>${['pregunta antes de editar','edita sin preguntar','planifica sin tocar nada','un clasificador decide'][i]}</small></button>`).join('');
  if(kind==='model') h='<h5>Modelo</h5>'+['Haiku','Sonnet','Opus'].map(x=>`<button type="button" data-model="${x}">${x}${x===E.model?' ✓':''}<small>${{Haiku:'rápido',Sonnet:'equilibrado',Opus:'el más capaz'}[x]}</small></button>`).join('')+`<button type="button" data-think="1">Thinking<small>${E.thinking?'activado':'desactivado'}</small></button>`;
  if(kind==='hist'){ E.f.add('history'); h='<h5>Session history</h5>'+(E.sessions.length?E.sessions.map((s,i)=>`<button type="button" data-ses="${i}">${esc(s.title)}<small>retomar</small></button>`).join(''):'<small style="color:#8a93b8;padding:4px">No hay conversaciones anteriores</small>'); }
  m.innerHTML=h; m.hidden=false;
  m.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{ const ci=$('#ccIn'); ci.value=b.dataset.cmd+' '; hideMenu(); ci.focus(); });
  m.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ E.pm=+b.dataset.mode; if(E.pm===0) E.allowEdits=false; hideMenu(); draw(); });
  m.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>{ E.model=b.dataset.model; E.f.add('model:'+E.model); hideMenu(); draw(); });
  m.querySelectorAll('[data-think]').forEach(b=>b.onclick=()=>{ E.thinking=!E.thinking; E.f.add('thinking'); hideMenu(); draw(); });
  m.querySelectorAll('[data-ses]').forEach(b=>b.onclick=()=>{ const s=E.sessions.splice(+b.dataset.ses,1)[0]; if(E.chat.length) E.sessions.unshift({title:(E.chat.find(c=>c.u)||{u:'Conversación'}).u.slice(0,48),chat:E.chat,ctx:E.ctx}); E.chat=s.chat; E.ctx=s.ctx; E.task=null; E.pend=null; E.f.add('resume'); hideMenu(); draw(); }); }
function hideMenu(){ const m=$('#ccMenu'); if(m) m.hidden=true; menu=null; }

/* terminal */
function drawTerm(){ if(E.termClear){ E.term=''; E.termClear=false; } Out.innerHTML=E.term; $('#labPs').innerHTML=ps(); Term.scrollTop=Term.scrollHeight; }
In.addEventListener('keydown',e=>{
  if(e.key==='Enter'){ const v=In.value; In.value=''; E.term+=ps()+esc(v)+'\n'; if(v.trim()){ const o=termRun(E,v); if(o) E.term+=(/not found|No such|fatal|error|Error|FAILED/.test(o)&&!/ passed in/.test(o)?`<span class="e">${esc(o)}</span>`:esc(o))+'\n'; hpos=E.hist.length; } if(E.openFile){ const f=E.openFile; E.openFile=null; openFile(f); } draw(); return; }
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){ e.preventDefault(); const th=E.hist; hpos=Math.max(0,Math.min(th.length,hpos+(e.key==='ArrowUp'?-1:1))); In.value=th[hpos]||''; return; }
  if(e.key==='l'&&e.ctrlKey){ e.preventDefault(); E.term=''; drawTerm(); } });
Term.addEventListener('click',()=>{ if(!getSelection().toString()) In.focus(); });

/* editor */
Ed.addEventListener('input',()=>{ if(!dirty){ dirty=true; drawTab(); } });
Ed.addEventListener('keydown',e=>{ if(e.key==='s'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); save(); }
  else if(e.key==='Tab'&&!e.shiftKey){ e.preventDefault(); const p=Ed.selectionStart; Ed.value=Ed.value.slice(0,p)+'    '+Ed.value.slice(Ed.selectionEnd); Ed.selectionStart=Ed.selectionEnd=p+4; if(!dirty){ dirty=true; drawTab(); } }
  else if((e.key==='k'||e.key==='K')&&e.altKey){ e.preventDefault(); altK(); } });
['select','mouseup','keyup'].forEach(ev=>Ed.addEventListener(ev,selInfo));
$('#vsFiles').addEventListener('click',e=>{ const b=e.target.closest('[data-f]'); if(b) openFile(b.dataset.f); });
$('#vsNew').addEventListener('click',()=>{ const i=$('#vsNewIn'); i.hidden=false; i.value=''; i.focus(); });
$('#vsNewIn').addEventListener('keydown',e=>{ const i=e.target; if(e.key==='Escape'){ i.hidden=true; return; } if(e.key!=='Enter') return;
  const p=i.value.trim().replace(/^\.?\//,'').replace(/\\/g,'/'); i.hidden=true; if(!p||p.endsWith('/')) return; if(!(p in E.fs)) E.fs[p]=''; openFile(p); Ed.focus(); });
function togglePanel(){ if(!E.open){ E.open=true; E.f.add('claude'); if(!E.chat.length) welcome(E); draw(); } const ci=$('#ccIn'); if(ci) (document.activeElement===ci?Ed:ci).focus(); }
$('#vsStatus').addEventListener('click',togglePanel);
$('#lab').addEventListener('keydown',e=>{ if(e.key==='Escape'&&e.ctrlKey||e.key==='Escape'&&e.metaKey){ e.preventDefault(); togglePanel(); } });

function draw(){ drawFiles(); syncEd(); drawTab(); drawCc(); drawTerm(); $('#vsBranch').textContent='⎇ '+E.git.branch; }
function open(i){ cur=(i+EX.length)%EX.length; const s=EX[cur], id=s.id, spec=SPECS[id]||{};
  E=envs[id]||(envs[id]=fresh(id)); hpos=E.hist.length; file=E.file||null; dirty=false; Ed.value=file?E.fs[file]:'';
  const lv=LV[s.dataset.level]||LV[1];
  $('#labTitle').innerHTML=`<b>Ejercicio ${s.dataset.n}</b> · ${esc((s.dataset.title||'').replace(/^Ej \d+ · /,''))} <span class="pill ${lv[1]}">${lv[0]}</span>`;
  const c=s.cloneNode(true); c.querySelectorAll('details.sol,.lab-open,.kicker,.copy').forEach(x=>x.remove()); c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  const st=document.createElement('div'); st.className='ex'; st.append(...c.childNodes);
  const res=document.createElement('div'); res.id='labRes'; res.innerHTML=E.res;
  $('#labEx').replaceChildren(st,res); $('#labEx').scrollTop=0;
  $('#labNote').innerHTML=spec.note?'<b>Punto de partida.</b> '+spec.note:'';
  document.body.classList.add('lab-on'); $('#lab').hidden=false; history.replaceState(null,'','#lab-'+id);
  draw(); ($('#ccIn')||$('#vsStatus')).focus(); }
function close(){ if(cur<0) return; if(dirty) save(); E.file=file; $('#lab').hidden=true; document.body.classList.remove('lab-on'); const s=EX[cur]; history.replaceState(null,'','#'+s.id); s.scrollIntoView({block:'start'}); }
$('#labPrev').addEventListener('click',()=>{ if(dirty) save(); E.file=file; open(cur-1); }); $('#labNext').addEventListener('click',()=>{ if(dirty) save(); E.file=file; open(cur+1); }); $('#labClose').addEventListener('click',close);
// confirm() está bloqueado en la web publicada: se confirma pulsando dos veces
const rb=$('#labReset'), rbHtml=rb.innerHTML; let rbArm=0;
rb.addEventListener('click',()=>{ if(E.hist.length&&Date.now()-rbArm>4000){ rbArm=Date.now(); rb.textContent='¿Seguro? Pulsa otra vez'; setTimeout(()=>rb.innerHTML=rbHtml,4000); return; } rbArm=0; rb.innerHTML=rbHtml; delete envs[EX[cur].id]; open(cur); });
$('#labCheck').addEventListener('click',()=>evaluate(false)); $('#labSol').addEventListener('click',()=>evaluate(true));
document.addEventListener('keydown',e=>{ if($('#lab').hidden||['INPUT','TEXTAREA'].includes(e.target.tagName)) return; if(e.key==='Escape'&&!e.ctrlKey&&!e.metaKey) close(); },true);

function evaluate(showSol){ if(dirty) save(); const s=EX[cur], spec=SPECS[s.id]||{};
  const rs=(spec.checks||[]).map(([t,fn,h])=>{ let ok=false; try{ ok=!!fn(E); }catch(e){} return {t,ok,h}; });
  const n=rs.filter(r=>r.ok).length;
  let h=`<div class="lab-res${n===rs.length?' all':''}"><h3>${n===rs.length?'✓ ¡Todo correcto!':`${n} de ${rs.length} comprobaciones`}</h3>
   <ul class="lab-chk">${rs.map(r=>`<li class="${r.ok?'ok':'bad'}"><span aria-hidden="true">${r.ok?'✓':'✗'}</span><div>${esc(r.t)}${!r.ok&&r.h&&showSol?`<small>${esc(r.h)}</small>`:''}</div><span class="sr">${r.ok?'correcto':'pendiente'}</span></li>`).join('')}</ul>`;
  if(showSol){ h+='</div>'; const d=s.querySelector('details.sol').cloneNode(true); d.open=true; d.querySelectorAll('.copy').forEach(x=>x.remove()); h+=d.outerHTML; }
  else h+=(n<rs.length?`<p class="mut">¿Atascado? <b>Solución</b> muestra los pasos y una pista para cada comprobación pendiente.</p>`:'')+'</div>';
  E.res=h; const res=$('#labRes'); res.innerHTML=h; res.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); }
const m=location.hash.match(/^#lab-(e-.+)$/); if(m){ const k=EX.findIndex(s=>s.id===m[1]); if(k>=0) open(k); }
}

/* autocomprobación mínima del motor (consola) */
function selfTest(){ const E=makeEnv('e-bug'); termRun(E,'python -m pytest');
  ccSend(E,'arregla el bug de completar sin cambiar el test'); ccAnswer(E,'1','Allow'); ccAnswer(E,'1','Accept'); ccAnswer(E,'1','Allow');
  console.assert(FIX.test(E.fs['tareas.py'])&&E.f.has('claudeTested'),'lab: flujo de arreglo');
  const P=makeEnv('e-plan'); P.pm=2; ccSend(P,'añade prioridad a las tareas'); console.assert(P.f.has('plan')&&!/prioridad/.test(P.fs['tareas.py']),'lab: modo plan no edita'); ccAnswer(P,'1','Approve');
  console.assert(/prioridad/.test(P.fs['tareas.py']),'lab: plan aprobado aplica cambios'); }
try{ selfTest(); }catch(e){ console.error('lab selfTest',e); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initUI); else initUI();
})();

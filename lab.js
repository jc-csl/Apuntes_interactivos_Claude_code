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
.claude/settings.local.json
`,
'.env':`API_KEY=sk-falsa-del-laboratorio-1234
`,
'__pycache__/tareas.cpython-312.pyc':'(archivo binario de caché de Python)'};
const IGN=p=>p==='.env'||p.startsWith('__pycache__')||p==='CLAUDE.local.md'||p==='.claude/settings.local.json';

/* ── transformaciones de código que hace "Claude" ── */
const fixBug=s=>s.replace(/tareas\[numero\]\["hecha"\]/,'tareas[numero - 1]["hecha"]');
const addDelete=s=>s.replace(/\n\nif __name__/,`\n\ndef eliminar(tareas, numero):\n    # numero empieza en 1, como en listar()\n    del tareas[numero - 1]\n    return tareas\n\n\nif __name__`);
const addDeleteTest=s=>s.replace('from tareas import agregar, completar','from tareas import agregar, completar, eliminar')+`\n\ndef test_eliminar():\n    t = agregar(agregar([], "A"), "B")\n    eliminar(t, 1)\n    assert [x["texto"] for x in t] == ["B"]\n`;
const addPrio=s=>s.replace('def agregar(tareas, texto):\n    tareas.append({"texto": texto, "hecha": False})','PRIORIDADES = ("alta", "media", "baja")\n\n\ndef agregar(tareas, texto, prioridad="media"):\n    if prioridad not in PRIORIDADES:\n        raise ValueError(f"prioridad no válida: {prioridad}")\n    tareas.append({"texto": texto, "hecha": False, "prioridad": prioridad})')
  .replace(`print(f"{i}. [{marca}] {t['texto']}")`,`print(f"{i}. [{marca}] ({t['prioridad']}) {t['texto']}")`);
const addPrioTest=s=>s.replace('[{"texto": "Leer", "hecha": False}]','[{"texto": "Leer", "hecha": False, "prioridad": "media"}]')+`\n\ndef test_prioridad():\n    t = agregar([], "Examen", prioridad="alta")\n    assert t[0]["prioridad"] == "alta"\n`;
const addPrioReadme=s=>s+`\nCada tarea tiene prioridad: alta, media (por defecto) o baja.\n`;
const addReadmeEx=s=>s+'\n## Ejemplo\n\n```\n$ python tareas.py\n1. [x] Estudiar Git\n2. [ ] Practicar Claude Code\n```\n';
// resumen que devuelve cada subagente revisor (laboratorio L10)
const AG_REV={'tareas.py':E=>FIX.test(E.fs['tareas.py'])?'completar() ya resta 1; faltan docstrings.':'completar() usa tareas[numero]: marca la tarea siguiente.',
  'test_tareas.py':E=>pytest(E).ok?'los tests pasan; falta uno de listar().':'test_completar falla por el bug de completar(); falta un test de listar().',
  'README.md':E=>/## Ejemplo/.test(E.fs['README.md']||'')?'explica cómo ejecutar y probar, con un ejemplo.':'explica cómo ejecutar y probar, pero no tiene un ejemplo de uso.'};
const addColors=s=>s.replace('"""Gestor de tareas sencillo para la terminal."""\n','"""Gestor de tareas sencillo para la terminal."""\nfrom colorama import Fore, Style\n').replace(`print(f"{i}. [{marca}] `,`color = Fore.GREEN if t["hecha"] else Fore.YELLOW\n        print(color + f"{i}. [{marca}] `).replace(/(\{t\['texto'\]\}")/,`$1 + Style.RESET_ALL`);
const addColorsAnsi=s=>s.replace('"""Gestor de tareas sencillo para la terminal."""\n','"""Gestor de tareas sencillo para la terminal."""\n\nVERDE = "\\033[32m"\nAMARILLO = "\\033[33m"\nFIN = "\\033[0m"\n').replace(`print(f"{i}. [{marca}] `,`color = VERDE if t["hecha"] else AMARILLO\n        print(color + f"{i}. [{marca}] `).replace(/(\{t\['texto'\]\}")/,`$1 + FIN`);
const DOC={agregar:['Añade una tarea pendiente al final de la lista.','la lista de tareas','Add a task.'],listar:['Muestra las tareas numeradas desde 1.','nada (imprime en pantalla)','Print the tasks.'],
  completar:['Marca como hecha la tarea número «numero» (desde 1).','la lista de tareas','Complete a task.'],eliminar:['Borra la tarea número «numero» (desde 1).','la lista de tareas','Delete a task.']};
// es=true: formato de la skill (español, parámetros y retorno); es=false: lo que Claude hace sin indicaciones
const addDocs=es=>s=>(es?s.replace(/\n    """[^\n]*"""\n/g,'\n'):s).replace(/def (\w+)\(([^)]*)\):\n(?!    """)/g,(m,n,a)=>{ const d=DOC[n]; if(!d) return m;
  return m+(es?`    """${d[0]}\n\n    Parámetros: ${a.replace(/=[^,]+/g,'')}.\n    Devuelve: ${d[1]}.\n    """\n`:`    """${d[2]}"""\n`); });
const addParamTest=s=>(/^import pytest/m.test(s)?s:'import pytest\n'+s)+`\n\n@pytest.mark.parametrize("numero, esperado", [(1, "A"), (2, "B")])\ndef test_completar_varios(numero, esperado):\n    t = agregar(agregar([], "A"), "B")\n    completar(t, numero)\n    assert [x["texto"] for x in t if x["hecha"]] == [esperado]\n`;
const HOOK_ENV=`"""Hook PreToolUse: impide que Claude lea o edite .env."""
import json
import sys

datos = json.load(sys.stdin)
ruta = datos.get("tool_input", {}).get("file_path", "")
if ruta.endswith(".env"):
    print("Prohibido acceder a .env: contiene secretos", file=sys.stderr)
    sys.exit(2)  # código 2 = bloquear la acción y explicar el motivo a Claude
`;
const json=o=>{ try{ return o&&o.trim()?JSON.parse(o):{}; }catch(e){ return {}; } };
const dump=o=>JSON.stringify(o,null,2)+'\n';
const addHook=(o,ev,entry)=>{ const s=json(o); s.hooks=s.hooks||{}; (s.hooks[ev]=s.hooks[ev]||[]).push(entry); return dump(s); };
const addMcp=(o,name,cfg)=>{ const s=json(o); s.mcpServers=s.mcpServers||{}; s.mcpServers[name]=cfg; return dump(s); };
const addPerm=(o,kind,rules)=>{ const s=json(o); s.permissions=s.permissions||{}; const l=s.permissions[kind]=s.permissions[kind]||[]; rules.forEach(r=>{ if(!l.includes(r)) l.push(r); }); return dump(s); };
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

const VISOR_JS=`import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
camara.position.set(3, 2, 5);
const render = new THREE.WebGLRenderer({ antialias: true });
render.setSize(innerWidth, innerHeight);
document.body.append(render.domElement);
escena.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2));
new OrbitControls(camara, render.domElement);

// modelo de prueba: se sustituirá por el personaje
const cubo = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: 0xe58d52 }));
escena.add(cubo);

render.setAnimationLoop(() => render.render(escena, camara));
`;
// proyecto del laboratorio de Blender: un visor de animación web con three.js
const VISOR={'README.md':'# visor\n\nVisor de animación 3D en el navegador con three.js.\nModelos en assets/ (formato glTF, .glb).\nAbrir: python -m http.server y http://localhost:8000\n',
  'index.html':'<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <title>Visor de animación</title>\n  <script type="importmap">{ "imports": { "three": "https://unpkg.com/three@0.170.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/" } }</script>\n</head>\n<body style="margin:0">\n  <script type="module" src="js/visor.js"></script>\n</body>\n</html>\n',
  'js/visor.js':VISOR_JS,'.gitignore':'.claude/settings.local.json\n'};
const addRobot=s=>s.replace('import { OrbitControls } from "three/addons/controls/OrbitControls.js";','import { OrbitControls } from "three/addons/controls/OrbitControls.js";\nimport { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";')
  .replace(/\/\/ modelo de prueba[\s\S]*?escena\.add\(cubo\);\n/,'// personaje exportado desde Blender, con su animación «caminar»\nlet mezclador = null;\nconst reloj = new THREE.Clock();\nnew GLTFLoader().load("assets/robot.glb", (gltf) => {\n  escena.add(gltf.scene);\n  mezclador = new THREE.AnimationMixer(gltf.scene);\n  mezclador.clipAction(gltf.animations[0]).play();\n});\n')
  .replace('render.setAnimationLoop(() => render.render(escena, camara));','render.setAnimationLoop(() => {\n  if (mezclador) mezclador.update(reloj.getDelta());\n  render.render(escena, camara);\n});');

// proyecto del laboratorio de plugins de diseño: la página de inscripción del taller, sin diseñar
const WEB={'README.md':'# inscripcion-evento\n\nPágina de inscripción a la jornada de robótica.\nAbrir: index.html en el navegador.\n',
  'index.html':'<!DOCTYPE html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Inscripción · Jornada de robótica</title>\n  <link rel="stylesheet" href="css/estilo.css">\n</head>\n<body>\n  <h1>Inscripción</h1>\n  <form>\n    <input type="text" placeholder="Nombre">\n    <input type="text" placeholder="Correo">\n    <select><option>Taller</option><option>Charla</option></select>\n    <button>Enviar</button>\n  </form>\n</body>\n</html>\n',
  'css/estilo.css':'body { font-family: Arial, sans-serif; margin: 40px; }\nform { width: 600px; }\ninput, select { display: block; width: 100%; margin: 8px 0; padding: 6px; outline: none; }\nbutton { background: #7aa7ff; color: #fff; border: 0; padding: 8px 16px; }\n','.gitignore':'.claude/settings.local.json\n'};
const webLab=E=>E.fs['css/estilo.css']!=null;
// con frontend-design: una dirección propia del tema; sin él, el aspecto típico de una web hecha con IA
const CSS_FD=`/* Dirección: hoja de montaje de un kit de robótica */
:root { --placa: #0f5132; --cobre: #c26b2a; --papel: #f3f6f1; --tinta: #14211b; }
body { margin: 0; min-height: 100vh; color: var(--tinta); font: 1.05rem/1.5 "Atkinson Hyperlegible", system-ui, sans-serif;
  background: var(--papel) repeating-linear-gradient(90deg, transparent 0 47px, #dfe7de 47px 48px); }
h1 { font: 800 clamp(2.4rem, 6vw, 4rem)/1 "Space Grotesk", system-ui, sans-serif; color: var(--placa); margin: 8vh auto 0; max-width: 34rem; }
form { max-width: 34rem; margin: 1rem auto; padding: 2rem; background: #fff; border: 3px solid var(--placa); }
input, select { display: block; width: 100%; margin: .5rem 0 1rem; padding: .7rem; border: 2px solid var(--tinta); font: inherit; outline: none; }
button { background: #c26b2a; color: #fff; border: 0; padding: .8rem 1.6rem; font: 700 1rem "Space Grotesk", sans-serif; }
`;
const CSS_GEN=`body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: Inter, sans-serif; background: linear-gradient(135deg, #a78bfa, #6366f1); }
h1 { color: #fff; }
form { width: 600px; padding: 2rem; background: #fff; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,.1); }
input, select { display: block; width: 100%; margin: 8px 0; padding: 10px; border-radius: 12px; border: 1px solid #ddd; outline: none; }
button { background: #6d28d9; color: #fff; border: 0; border-radius: 12px; padding: 10px 20px; }
`;
const FORM_OK=`<form>
    <label for="nombre">Nombre</label>
    <input id="nombre" name="nombre" type="text" autocomplete="name" required>
    <label for="correo">Correo</label>
    <input id="correo" name="correo" type="email" autocomplete="email" required>
    <label for="actividad">Actividad</label>
    <select id="actividad" name="actividad"><option>Taller</option><option>Charla</option></select>
    <button type="submit">Enviar</button>
  </form>`;
// contraste WCAG de un color #rrggbb con texto blanco
const lum=h=>{ const v=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
const contrast=h=>1.05/(lum(h)+.05);
const btnColor=c=>(c.match(/button\s*\{[^}]*background:\s*(#[0-9a-f]{6})/i)||[])[1];
const polishHtml=s=>/<label/.test(s)?s:s.replace(/<form>[\s\S]*?<\/form>/,FORM_OK);
const polishCss=s=>{ const b=btnColor(s); s=s.replace(/\s*outline:\s*none;/g,'').replace(/(\bform\s*\{[^}]*?)\bwidth:\s*600px/,'$1max-width: 600px');
  if(b&&contrast(b)<4.5) s=s.replace(/(button\s*\{[^}]*background:\s*)#[0-9a-f]{6}/i,'$1#8f4a14');
  return /focus-visible/.test(s)?s:s+'\n/* polish: etiquetas visibles y foco para el teclado */\nlabel { display: block; font-weight: 600; margin-top: .6em; }\n:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }\n'; };

/* ── estado ── */
function Env(){ const E={fs:clone(BASE), f:new Set(), pm:0, ctx:8, out:[], hist:[], pend:null, snaps:[], allowEdits:false, lastPrompt:'', model:'Sonnet', effort:'medium', thinking:false, plugins:new Set(), mkts:new Set(), ponytail:null, chat:[], sessions:[], open:false, sel:null,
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
  // shortcut: los tests que no son del guion no se ejecutan y siempre pasan; ampliar si un ejercicio pide escribir tests
  const pass=t=>t==='test_completar'||t==='test_completar_varios'?FIX.test(src):t==='test_eliminar'?/def eliminar/.test(src):t==='test_prioridad'||t==='test_agregar'?(/prioridad/.test(tf)===/prioridad/.test(src)):true;
  const res=tests.map(t=>[t,pass(t)]), f=res.filter(r=>!r[1]), nuevos=tests.filter(t=>!/^test_(agregar|completar|completar_varios|eliminar|prioridad)$/.test(t));
  let txt=`============================= test session starts ==============================\ncollected ${tests.length} items\n\ntest_tareas.py ${res.map(r=>r[1]?'.':'F').join('')}\n`;
  if(nuevos.length) txt+=`(Simulador) ${nuevos.join(', ')} no se ejecuta de verdad: aquí siempre pasa.\n`;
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
  case 'claude': if(a[1]==='plugin'){ plugin(E,a.slice(2)); return E.out.splice(0).map(o=>o.s).join('').replace(/\n$/,''); }
    return '(Simulador) La sesión interactiva de claude no está simulada: conversa en el panel ✻ Claude Code.\nAquí sí funcionan los plugins:\n'+hint(E);
  default: return `${c}: command not found (escribe help)`; } }

function git(E,a){ const G=E.git, s=a[0];
  if(s==='status'){ const ch=changes(E); if(a.includes('-s')||a.includes('--short')) return ch.map(([k,st])=>`${st} ${k}`).join('\n');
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
    // como git: solo se quitan los archivos confirmados en la rama de antes; los no confirmados se quedan
    const old=head(E).tree; G.branch=name; const t=head(E).tree; for(const k in old) if(!(k in t)) delete E.fs[k]; Object.assign(E.fs,clone(t)); return `Switched to branch '${name}'`; }
  if(s==='branch'){ if(a[1]&&!a[1].startsWith('-')){ G.branches[a[1]]=G.branches[G.branch].slice(); return ''; } return Object.keys(G.branches).map(b=>(b===G.branch?'* ':'  ')+b).join('\n'); }
  if(s==='init') return 'Reinitialized existing Git repository in '+ROOT+'/.git/';
  return `git ${s||''}: no disponible en el laboratorio (status, diff, log, add, commit, switch, branch)`; }

/* ── settings.json, .mcp.json, permisos y hooks ── */
function settings(E){ const r={allow:[],deny:[],hooks:[],post:[],err:null}; for(const f of ['.claude/settings.json','.claude/settings.local.json']){ const t=E.fs[f]; if(t==null||!t.trim()) continue;
  try{ const s=JSON.parse(t), H=s.hooks||{}; r.allow.push(...((s.permissions||{}).allow||[])); r.deny.push(...((s.permissions||{}).deny||[]).map(x=>[x,f])); r.hooks.push(...(H.PreToolUse||[])); r.post.push(...(H.PostToolUse||[])); }catch(e){ r.err=`${f}: JSON no válido (${e.message})`; } } return r; }
function mcpServers(E){ const t=E.fs['.mcp.json']; if(t==null||!t.trim()) return {list:[]}; try{ return {list:Object.keys(JSON.parse(t).mcpServers||{})}; }catch(e){ return {list:[],err:`.mcp.json: JSON no válido (${e.message})`}; } }
const mcpTools=n=>/blender/i.test(n)?'get_scene_info, execute_blender_code, get_viewport_screenshot…':/playwright|browser|navegador/i.test(n)?'browser_navigate, browser_snapshot, browser_take_screenshot…':/context7|doc/i.test(n)?'resolve-library-id, get-library-docs':'(herramientas del servidor)';
const hookOn=(h,tool)=>{ if(!h.matcher) return true; try{ return new RegExp('^(?:'+h.matcher+')$').test(tool); }catch(e){ return false; } };
/* PostToolUse: el comando del hook se ejecuta después de cada edición, lo pida o no Claude */
function postHooks(E,tool){ const S=settings(E); if(S.err) return;
  for(const h of S.post) if(hookOn(h,tool)) for(const k of h.hooks||[]){ const c=(k.command||'').trim(); if(!c) continue;
    E.byClaude=true; let o; try{ o=sh(E,c); } finally{ E.byClaude=false; }
    const ls=String(o??'').trim().split('\n'); E.f.add('postHook'); if(/failed|error/i.test(ls.join(' '))) E.f.add('postHookFail'); W(E,`  ⎿ PostToolUse:${tool} hook · ${c} → ${ls[ls.length-1].replace(/=+/g,'').trim()}`,/failed|error/i.test(ls.join(' '))?'e':'ok'); } }
const READONLY=/^(git (status|diff|log)|ls|cat|pwd)\b/, DANGER=/\brm\b|--force|reset --hard|\bpush\b|curl|wget|pip install|npm install|sudo/;
const prefix=cmd=>cmd.split(' ').slice(0,cmd.startsWith('python')?3:2).join(' ');
// deny gana a allow y a cualquier modo: Read(./.env), Bash(rm:*)…
function denied(E,tool,arg){ for(const [r,f] of settings(E).deny){ const m=String(r).match(/^(\w+)\((.*)\)$/); if(!m||m[1]!==tool) continue; const p=m[2].replace(/(:\*|\s\*|\*)$/,'').replace(/^\.\//,'').replace(/^\*\*\//,'').trim();
    if(tool==='Read'?arg===p||arg.endsWith('/'+p):p&&arg.startsWith(p)) return `${r} (${f})`; } return null; }
function settingsAllow(E,cmd){ return settings(E).allow.some(r=>{ const m=String(r).match(/^Bash\((.*)\)$/); if(!m) return false; const p=m[1].replace(/(:\*|\s\*|\*)$/,'').trim(); return p&&cmd.startsWith(p); }); }
function hookCheck(E,tool,path){ const S=settings(E); if(S.err) return {err:S.err};
  for(const h of S.hooks){ if(!hookOn(h,tool)) continue; for(const k of h.hooks||[]){ const m=(k.command||'').match(/[\w./-]+\.(py|js|sh)/); if(!m) continue; const f=m[0].replace(/^\.\//,''), src=E.fs[f];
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
const MODES=['Manual','Edit automatically','Plan','Auto'], EFF=['low','medium','high','xhigh','max'];
function addCtx(E,n){ E.ctx=Math.min(99,E.ctx+n); }
function prompt(E,txt){ txt=txt.trim(); if(!txt) return;
  if(E.pend){ answer(E,txt); return; }
  if(E.grill&&!/^[\/!]/.test(txt)) return grillStep(E,txt);
  if(txt.startsWith('!')){ E.f.add('bang'); const o=sh(E,txt.slice(1).trim()); if(o) W(E,o,'m'); addCtx(E,2); return; }
  if(txt.startsWith('/')) return slash(E,txt);
  E.lastPrompt=txt; addCtx(E,3+Math.round(txt.length/120)); if(E.model==='Haiku'&&E.effort==='low') E.f.add('cheapAsk');
  const mentions=[...txt.matchAll(/@([\w./-]+)/g)].map(m=>m[1].replace(/[.,]$/,''));
  for(const m of mentions){ if(m in E.fs) E.f.add('mention:'+m); else W(E,`⎿ @${m}: el archivo no existe`,'e'); }
  if(/@[\w./-]+#\d+(-\d+)?/.test(txt)) E.f.add('lines');
  E.skill=null; if(!/\bskill\b/i.test(txt)){ const sk=pickSkill(E,txt); if(sk){ E.skill=sk; E.f.add('skillUsed'); E.f.add('skill:'+sk.name); W(E,`● Skill ${sk.name}`,'t'); W(E,'  ⎿ Cargadas las instrucciones de '+sk.path,'m'); addCtx(E,2); } }
  const it=INTENTS.find(i=>i.re.test(txt));
  if(!it){ E.f.add('fallback'); W(E,'(Simulador) Esta petición no está en el guion del laboratorio. En Claude real te respondería; aquí prueba con algo como:\n· ¿qué hace este proyecto?   · explica @test_tareas.py\n· arregla el bug de completar   · añade una función eliminar\n· recuerda que…   · haz commit   · ejecuta los tests','m'); return; }
  const steps=it.steps(E,txt,mentions); if(!steps) return;
  E.snaps.push({fs:clone(E.fs),label:txt});
  E.task={steps,i:0,it}; cont(E); }

function cont(E){ const T=E.task; if(!T) return;
  while(T.i<T.steps.length){ const s=T.steps[T.i];
    if(E.pm===2&&!s.ro&&!T.planned){
      T.planned=true; E.f.add('plan'); if(E.model==='Opus') E.f.add('planOpus'); const plan=T.it.plan?T.it.plan(E):['Hacer los cambios pedidos.'];
      W(E,'Plan:','b'); W(E,plan.map((p,k)=>`  ${k+1}. ${p}`).join('\n'));
      E.pend={kind:'plan',title:'¿Aprobar el plan?'}; return; }
    if(s.say!=null){ if(s.say) W(E,s.say.replace('{rama}',E.git.branch)); if(s.after) s.after(E); T.i++; continue; }
    if(s.tool==='Read'){ const dn=denied(E,'Read',s.file); if(dn){ W(E,`● Read ${s.file}`,'t'); W(E,`  ⎿ Permission denied: ${dn}`,'e'); E.f.add('denyBlocked'); if(s.onBlock) T.steps.splice(T.i+1,T.steps.length,...s.onBlock); T.i++; continue; }
      const h=hookCheck(E,'Read',s.file); W(E,`● Read ${s.file}`,'t');
      if(h&&h.err) W(E,'  ⎿ '+h.err,'e');
      else if(h&&h.block){ E.f.add('hookBlocked'); W(E,`  ⎿ PreToolUse:Read hook blocked: ${h.block}`,'e'); if(s.onBlock) T.steps.splice(T.i+1,T.steps.length,...s.onBlock); T.i++; continue; }
      if(!(s.file in E.fs)){ W(E,'  ⎿ File does not exist.','e'); T.i++; continue; }
      W(E,`  ⎿ Read ${E.fs[s.file].split('\n').length} lines`,'m'); addCtx(E,3); if(s.after) s.after(E); T.i++; continue; }
    if(s.tool==='Edit'){ const next=s.apply(E.fs[s.file]??''); const verb=(s.file in E.fs)?'Update':'Write';
      if(!(E.pm===1||E.pm===3||E.allowEdits)&&!s.ok){ W(E,`● ${verb} ${s.file}`,'t'); diff(E,E.fs[s.file]??'',next);
        E.pend={kind:'edit',title:`¿${verb==='Write'?'Crear':'Aplicar este cambio en'} ${s.file}?`}; E.f.add('permAsked'); return; }
      if(!s.ok){ W(E,`● ${verb} ${s.file}`,'t'); if(E.pm===3) E.f.add('autoRan'); } s.ok=false;
      E.fs[s.file]=next; E.snaps.forEach(sn=>(sn.ed||=new Set()).add(s.file)); E.f.add('edit:'+s.file); W(E,`  ⎿ ${verb==='Write'?'Wrote':'Updated'} ${s.file}`,'m'); addCtx(E,2); if(!s.file.startsWith('.claude/')) postHooks(E,verb==='Write'?'Write':'Edit'); if(s.after) s.after(E); T.i++; continue; }
    if(s.tool==='Bash'){ const dn=denied(E,'Bash',s.cmd); if(dn){ W(E,`● Bash ${s.cmd}`,'t'); W(E,`  ⎿ Permission denied: ${dn}`,'e'); E.f.add('denyBash'); if(E.pm===3) E.f.add('denyAuto'); W(E,'Una regla deny lo prohíbe, incluso en modo Auto. No lo ejecuto.'); E.task=null; return; }
      const auto=E.pm===3&&!DANGER.test(s.cmd), allowed=READONLY.test(s.cmd)||settingsAllow(E,s.cmd)||auto;
      if(!allowed&&!s.ok){ W(E,`● Bash ${s.cmd}`,'t'); if(s.desc) W(E,`  ${s.desc}`,'m'); if(E.pm===3) E.f.add('askedAuto');
        E.pend={kind:'bash',title:`¿Ejecutar «${s.cmd}»?`,pre:prefix(s.cmd)}; E.f.add('permAsked'); return; }
      if(!s.ok){ W(E,`● Bash ${s.cmd}`,'t'); if(/pytest/.test(s.cmd)&&settingsAllow(E,s.cmd)) E.f.add('autoAllowed'); if(auto&&!READONLY.test(s.cmd)) E.f.add('autoRan'); } s.ok=false;
      E.byClaude=true; let o; try{ o=s.run?s.run(E):sh(E,s.cmd); } finally{ E.byClaude=false; }
      W(E,'  ⎿ '+String(o??'').split('\n').join('\n    '),'m'); addCtx(E,4); if(s.after) s.after(E,o); T.i++; continue; }
    if(s.tool==='MCP'){ if(!s.ok&&E.pm!==3&&!E.allowMcp){ W(E,`● ${s.name}`,'t'); E.pend={kind:'mcp',title:`¿Usar la herramienta ${s.name.split(' (')[0]}?`}; return; }
      if(!s.ok) W(E,`● ${s.name}`,'t'); s.ok=false; W(E,'  ⎿ '+s.result,'m'); E.f.add('mcpUsed'); addCtx(E,6); if(s.after) s.after(E); T.i++; continue; }
    // subagente: trabaja en su propio contexto; a esta conversación solo llega su resumen (+1 %)
    if(s.tool==='Agent'){ W(E,`● Agent(${s.name})`,'t'); W(E,'  ⎿ '+s.result,'m'); E.agents=(E.agents||0)+1; addCtx(E,1); if(s.after) s.after(E); T.i++; continue; }
    T.i++; }
  E.task=null; }
function answer(E,txt){ const P=E.pend, T=E.task, s=T&&T.steps[T.i]; const k=txt.trim()[0];
  if(!['1','2','3'].includes(k)) return;
  E.pend=null;
  if(P.kind==='plan'){ if(k==='3'){ E.f.add('planRejected'); W(E,'⎿ Sigo en modo Plan. Dime qué cambiar del plan.','m'); E.task=null; return; }
    E.f.add('planApproved'); E.pm=k==='1'?1:0; W(E,`⎿ Plan aprobado · modo ${MODES[E.pm]}`,'ok'); cont(E); return; }
  if(k==='3'){ E.f.add('denied'); W(E,'⎿ Rechazado. Dile a Claude qué quieres distinto.','e'); E.task=null; return; }
  E.f.add('permYes'); if(k==='2'){ E.f.add('perm2'); if(P.kind==='edit'){ E.allowEdits=true; E.pm=1; } if(P.kind==='mcp') E.allowMcp=true; if(P.kind==='bash'){ const r=`Bash(${P.pre}:*)`; E.fs['.claude/settings.local.json']=addPerm(E.fs['.claude/settings.local.json'],'allow',[r]); E.f.add('permSaved'); W(E,`  ⎿ Regla guardada en .claude/settings.local.json: ${r}`,'ok'); } }
  s.ok=true; cont(E); }
function diff(E,a,b){ const o=a.split('\n'), n=b.split('\n'); const del=o.filter(l=>!n.includes(l)), add=n.filter(l=>!o.includes(l));
  del.slice(0,8).forEach(l=>W(E,'  - '+l,'del')); add.slice(0,12).forEach(l=>W(E,'  + '+l,'add')); if(add.length>12) W(E,`  … ${add.length-12} líneas más`,'m'); }

const SLASH=[['/init','crea CLAUDE.md analizando el proyecto'],['/skills','skills disponibles'],['/plugins','ver plugins (se instalan en la terminal)'],['/memory','abre CLAUDE.md (Instructions)'],['/model','cambiar de modelo (o /model haiku|sonnet|opus)'],['/effort','esfuerzo: low · medium · high · xhigh · max'],['/plan','modo Plan (o /plan tarea)'],['/compact','resumir la conversación'],['/context','uso del contexto'],['/clear','nueva conversación (alias /new)'],['/resume','retomar una conversación anterior'],['/rewind','deshacer el último cambio'],['/permissions','reglas de permisos'],['/hooks','hooks configurados'],['/mcp','servidores MCP'],['/agents','subagentes disponibles'],['/usage','uso de tu plan'],['/help','ayuda']];
function slash(E,txt){ const [cmd,...rest]=txt.split(/\s+/), arg=rest.join(' ');
  switch(cmd){
  case '/help': E.f.add('help'); W(E,SLASH.map(([c,d])=>`${c.padEnd(13)} ${d}`).join('\n')+(cmdList(E).length?`\nDel proyecto: ${cmdList(E).map(c=>'/'+c).join(' ')}`:'')+(pluginCmds(E).length?`\nDe plugins: ${pluginCmds(E).map(c=>'/'+c).join(' ')}`:'')+'\nAtajos: @archivo · Alt+K · Shift+Tab (modo) · !comando','m'); return;
  case '/clear': case '/new': E.f.add('slashClear'); E.newConv=true; return;
  case '/resume': E.f.add('resumeCmd'); if(!E.sessions.length){ W(E,'⎿ No hay conversaciones anteriores.','m'); return; } if(/^\d+$/.test(arg)){ resume(E,+arg-1); return; } W(E,'Conversaciones anteriores:\n'+E.sessions.map((x,i)=>`  ${i+1}. ${x.title}`).join('\n')+'\n⎿ Elige una con /resume 1 (o el botón 🕘).','m'); E.ui='hist'; return;
  case '/compact': E.f.add('compact'); if(arg) E.f.add('compactArg'); W(E,`✻ Compacting conversation${arg?` (${arg})`:''}…\n⎿ Conversation compacted`,'m'); E.ctx=Math.min(E.ctx,14); return;
  case '/context': { E.f.add('context'); E.f.add(E.agents?'ctxAfter':'ctxBefore'); const n=Math.round(E.ctx/10); W(E,`Context usage\n${'⛁ '.repeat(n)}${'⛶ '.repeat(10-n)}  ${E.ctx}% used\nsystem prompt + tools ≈ 8% · memory files ≈ ${E.fs['CLAUDE.md']?2:0}% · messages ≈ ${Math.max(0,E.ctx-8-(E.fs['CLAUDE.md']?2:0))}%`+(E.agents?`\nsubagentes: ${E.agents} resúmenes (cada uno trabajó en su propio contexto)`:''),'m'); return; }
  case '/agents': E.f.add('agentsView'); W(E,'Subagentes\n  Integrados: Explore (busca en el código) · Plan (investiga para el modo Plan) · general-purpose\n  Del proyecto (.claude/agents/): ninguno\n⎿ Para crear uno propio: /agents → Create new agent','m'); return;
  case '/init': E.f.add('init'); E.snaps.push({fs:clone(E.fs),label:'/init'});
    E.task={steps:[{tool:'Read',file:'README.md',ro:true},{tool:'Read',file:'tareas.py',ro:true},{tool:'Read',file:'test_tareas.py',ro:true},{tool:'Edit',file:'CLAUDE.md',apply:o=>o?o+'\n'+INIT_MD.split('\n').slice(4).join('\n'):INIT_MD},{say:'He creado CLAUDE.md con los comandos y la estructura del proyecto. Ábrelo en el editor y revísalo.'}],i:0,it:{plan:()=>['Leer README y código.','Crear CLAUDE.md con comandos y estructura.']}}; cont(E); return;
  case '/memory': if(E.fs['CLAUDE.md']==null){ W(E,'⎿ Aún no hay CLAUDE.md en el proyecto: créalo con /init.','m'); return; } E.openFile='CLAUDE.md'; W(E,'⎿ Abriendo CLAUDE.md en el editor','m'); return;
  case '/rewind': E.f.add('slashRewind'); return rewindTo(E,null);
  case '/model': { const m={haiku:'Haiku',sonnet:'Sonnet',opus:'Opus'}[arg.toLowerCase()]; if(m){ E.model=m; E.f.add('model:'+m); W(E,`⎿ Modelo: ${m}`,'m'); return; } E.ui='model'; return; }
  case '/effort': { const l=arg.toLowerCase(); if(!EFF.includes(l)){ W(E,`⎿ Esfuerzo actual: ${E.effort}. Uso: /effort ${EFF.join('|')}`,'m'); return; } E.effort=l; E.f.add('effort:'+l); W(E,`⎿ Esfuerzo: ${l}${l==='low'?' (rápido y barato)':l==='high'||l==='xhigh'||l==='max'?' (piensa más: mejor en lo difícil, más tokens)':''}`,'m'); return; }
  case '/plan': E.pm=2; W(E,'⎿ Modo Plan','m'); if(arg) prompt(E,arg); return;
  case '/permissions': { E.f.add('permissions'); const S=settings(E); const by=f=>{ const t=E.fs[f]; const p=json(t).permissions||{}; return t==null?'':`\n${f}\n  allow: ${(p.allow||[]).join(', ')||'—'}\n  deny:  ${(p.deny||[]).join(', ')||'—'}`; };
    W(E,S.err?'⎿ '+S.err:`Permisos (deny gana a allow)${by('.claude/settings.json')}${by('.claude/settings.local.json')}${E.fs['.claude/settings.json']==null&&E.fs['.claude/settings.local.json']==null?'\n  (ninguna regla: Claude pregunta)':''}\nAñadir: «Always allow» al aprobar → settings.local.json · o edita .claude/settings.json (equipo)`,S.err?'e':'m'); return; }
  case '/hooks': { E.f.add('hooks'); const S=settings(E); W(E,S.err?'⎿ '+S.err:S.hooks.length+S.post.length?[...S.hooks.map(h=>['PreToolUse',h]),...S.post.map(h=>['PostToolUse',h])].map(([ev,h])=>`${ev} · matcher "${h.matcher||'*'}" → ${(h.hooks||[]).map(k=>k.command).join(', ')}`).join('\n'):'No hay hooks configurados',S.err?'e':'m'); return; }
  case '/mcp': { E.f.add('mcpView'); const M=mcpServers(E); W(E,M.err?'⎿ '+M.err:['ide ✔ connected (VS Code: diagnósticos)',...M.list.map(n=>`${n} ✔ connected · ${mcpTools(n)}`)].join('\n'),M.err?'e':'m'); return; }
  case '/skills': { E.f.add('skillsView'); const L=skills(E); W(E,L.length?L.map(k=>`${k.name||'(sin name)'} · ${k.desc||'(sin description: Claude no sabrá cuándo usarla)'}`).join('\n'):'No hay skills en .claude/skills/ ni en ~/.claude/skills/','m'); return; }
  case '/plugins': case '/plugin': if(/^(marketplace|install)$/.test(rest[0]||'')){ E.f.add('pluginInChat'); W(E,'⎿ Los plugins se instalan en la terminal, no en el chat. En el terminal de abajo:\n'+hint(E)+'\n  Después vuelve aquí: sus comandos y skills ya estarán en el panel.','y'); return; } return plugin(E,rest);
  case '/usage': case '/cost': E.f.add('usage'); W(E,`⎿ Uso del plan (simulado): 12 % de la sesión actual · modelo ${E.model}, esfuerzo ${E.effort}\n  Opus y el esfuerzo alto gastan el límite más deprisa que Sonnet o Haiku.`,'m'); return;
  }
  const name=cmd.slice(1).replace(/^ponytail:/,''), f=`.claude/commands/${name}.md`;
  if(/^grill-(me|with-docs)$/.test(name)){ if(!E.plugins.has('mattpocock-skills')){ W(E,`⎿ Unknown command: ${cmd}. Instálalo antes en el terminal: claude plugin install mattpocock-skills@${OFFICIAL}`,'e'); return; } return grillStart(E,arg); }
  if(name==='impeccable'){ if(!E.plugins.has('impeccable')){ W(E,'⎿ Unknown command: /impeccable. Instálalo antes en el terminal: claude plugin install impeccable@impeccable','e'); return; } return impeccable(E,rest); }
  if(/^ponytail(-audit)?$/.test(name)){ if(!E.plugins.has('ponytail')){ W(E,`⎿ Unknown command: ${cmd}. Instálalo antes en el terminal: claude plugin install ponytail@ponytail`,'e'); return; }
    if(name==='ponytail'){ E.ponytail=/^(lite|full|ultra)$/.test(arg)?arg:'full'; E.f.add('ponytail:'+E.ponytail); W(E,`PONYTAIL MODE ACTIVE — level: ${E.ponytail}\n⎿ La solución más pequeña que resuelve todo. Cada respuesta termina con lo que no se hizo y los riesgos.`,'ok'); return; }
    E.f.add('audited'); W(E,'● Skill ponytail-audit','t');
    E.task={steps:[R('README.md'),R('tareas.py'),R('test_tareas.py'),R('.gitignore'),{say:auditReport(E)}],i:0,it:{}}; cont(E); return; }
  const sk=skills(E).find(k=>k.name===name||k.dir===name); if(sk&&E.fs[f]==null){ E.skill=sk; E.f.add('skillUsed'); E.f.add('skillSlash'); E.f.add('skill:'+sk.name); W(E,`● Skill ${sk.name}`,'t'); W(E,'  ⎿ Cargadas las instrucciones de '+sk.path,'m');
    const it=INTENTS.find(i=>i.id!=='mkskill'&&i.re.test(sk.desc+' '+arg))||INTENTS.find(i=>i.id==='informe'); const ms=arg.split(/\s+/).filter(x=>x in E.fs); E.snaps.push({fs:clone(E.fs),label:txt}); E.task={steps:it.steps(E,txt,ms),i:0,it}; cont(E); return; }
  if(E.fs[f]!=null){ E.f.add('cmd:'+name); if(arg) E.f.add('cmdArg'); const body=E.fs[f].replace(/\$ARGUMENTS/g,arg).trim(); W(E,`⎿ /${name} → ${body.split('\n')[0].slice(0,90)}${body.length>90?'…':''}`,'m'); prompt(E,body); return; }
  W(E,`⎿ Unknown command: ${cmd}. Escribe / para ver el menú.`,'e'); }
const cmdList=E=>Object.keys(E.fs).map(k=>(k.match(/^\.claude\/commands\/([\w-]+)\.md$/)||[])[1]).filter(Boolean);
const pluginCmds=E=>[...(E.plugins.has('ponytail')?['ponytail','ponytail-audit']:[]),...(E.plugins.has('impeccable')?['impeccable']:[]),...(E.plugins.has('mattpocock-skills')?['grill-me','grill-with-docs']:[])];
/* plugins simulados: ponytail e impeccable (comunidad: antes hay que añadir su marketplace) y frontend-design (oficial: ya viene añadido) */
const OFFICIAL='claude-plugins-official';
const PLUGINS={ponytail:{mkt:'ponytail',repo:'DietrichGebert/ponytail',info:'Comandos: /ponytail [lite|full|ultra] · /ponytail-audit\n  También trae skills (review, debt…) que Claude usa cuando encajan.'},
  'frontend-design':{mkt:OFFICIAL,info:'Trae 1 skill y ningún comando: Claude la usa sola cuando le pides una interfaz.'},
  'mattpocock-skills':{mkt:OFFICIAL,info:'Skills de Matt Pocock: /grill-me · /grill-with-docs · /handoff · /tdd…\n  La más usada: /grill-me te entrevista antes de programar.'},
  impeccable:{mkt:'impeccable',repo:'pbakaus/impeccable',info:'Trae 1 skill con 24 comandos: /impeccable critique · audit · polish · animate…\n  Y un hook que revisa el diseño tras cada edición (se activa con /impeccable hooks on).'}};
// los comandos que necesita el ejercicio abierto: el de diseño (hay css/) o el de ponytail
const hint=E=>(E.lab==='grill'?['claude plugin install mattpocock-skills@'+OFFICIAL]:E.lab==='frontend'?['claude plugin install frontend-design@'+OFFICIAL]:webLab(E)?['claude plugin marketplace add pbakaus/impeccable','claude plugin install impeccable@impeccable']:['claude plugin marketplace add DietrichGebert/ponytail','claude plugin install ponytail@ponytail']).map(l=>'  '+l).join('\n');
function plugin(E,a){ const sub=a[0];
  if(sub==='marketplace'&&a[1]==='add'){ const repo=a[2]||''; if(!/\//.test(repo)){ W(E,'⎿ Uso: claude plugin marketplace add USUARIO/REPO','e'); return; }
    const n=Object.keys(PLUGINS).find(k=>PLUGINS[k].repo&&new RegExp(PLUGINS[k].mkt,'i').test(repo));
    if(!n){ W(E,'⎿ (Simulador) Marketplaces disponibles: '+Object.values(PLUGINS).filter(p=>p.repo).map(p=>p.repo).join(' · '),'m'); return; }
    E.mkts.add(PLUGINS[n].mkt); E.f.add(n==='ponytail'?'mkt':'mkt:'+n); W(E,`⎿ Marketplace añadido: ${repo}\n  Plugins disponibles: ${n}`,'ok'); return; }
  if(sub==='install'){ const [n,m]=(a[1]||'').split('@'), P=PLUGINS[n];
    if(!P||(m&&m!==P.mkt)){ W(E,`⎿ Plugin «${a[1]||''}» no encontrado. Prueba:\n`+hint(E),'e'); return; }
    if(P.mkt!==OFFICIAL&&!E.mkts.has(P.mkt)){ W(E,`⎿ Plugin ${n} no encontrado en ningún marketplace. Añádelo antes: claude plugin marketplace add ${P.repo}`,'e'); return; }
    E.plugins.add(n); E.f.add('plugin:'+n); W(E,`⎿ Instalado ${n}@${P.mkt}\n  ${P.info}`,'ok'); return; }
  W(E,E.plugins.size?`⎿ Plugins instalados: ${[...E.plugins].join(', ')}`:`⎿ Plugins (simulado): ninguno instalado.\n  Se instalan en el terminal:\n${hint(E)}\n  Oficiales: frontend-design, mattpocock-skills, skill-creator… (unidad 8).`,'m'); }
/* grill-me (plugin mattpocock-skills): una pregunta cada vez, con respuesta recomendada; al final, el plan en docs/plan.md sin tocar código */
const GRILL=[['¿La fecha límite es obligatoria?','opcional (None por defecto): las tareas que ya existen no la tienen y los tests actuales siguen pasando.'],
  ['¿En qué formato se guarda?','texto ISO «AAAA-MM-DD», validado con date.fromisoformat: sin dependencias externas, como pide el proyecto.'],
  ['¿Cómo se ve en listar()?','«(vence 2026-12-20)» solo si tiene fecha, y «⚠ vencida» si ya pasó.'],
  ['¿Cómo comprobamos que funciona?','tres tests: sin fecha, con fecha válida y con formato erróneo (ValueError).']];
const OKRE=/^(s[ií]|ok|vale|de acuerdo|perfecto|adelante|la recomendada|recomendad[ao])\b/i;
function grillAsk(E){ const g=E.grill, q=GRILL[g.i]; W(E,`${g.i+1}/${GRILL.length} ${q[0]}\n  Recomiendo: ${q[1]}`); W(E,'  ⎿ Escribe «sí» para aceptar la recomendación, o tu propia decisión.','m'); }
function grillStart(E,arg){ W(E,'● Skill grill-me','t'); W(E,'  ⎿ Cargadas las instrucciones: entrevista, una pregunta cada vez, con respuesta recomendada','m');
  if(!arg){ W(E,'¿Sobre qué plan o idea te entrevisto? Escríbelo detrás del comando: /grill-me quiero …','m'); return; }
  E.f.add('grill:start'); W(E,'● Read README.md','t'); W(E,'● Read tareas.py','t'); addCtx(E,3); E.grill={i:0,ans:[],topic:arg}; grillAsk(E); }
function grillStep(E,txt){ const g=E.grill; txt=txt.trim();
  if(g.i>=GRILL.length){ E.grill=null;
    if(!/^(s[ií]|ok|vale|gu[aá]rdalo|adelante)/i.test(txt)){ W(E,'De acuerdo: no lo guardo. El resumen queda en esta conversación.','m'); return; }
    const plan=`# Plan · ${g.topic}\n\nAcordado con /grill-me.\n\n## Decisiones\n${GRILL.map((q,k)=>`${k+1}. ${q[0]} ${g.ans[k]}`).join('\n')}\n\n## Pasos\n1. agregar() acepta la fecha y valida el formato. Criterio: fecha errónea → ValueError.\n2. listar() muestra la fecha. Criterio: salida de python tareas.py.\n3. Tests de la decisión 4. Criterio: python -m pytest en verde.\n`;
    E.snaps.push({fs:clone(E.fs),label:'guardar el plan'});
    E.task={steps:[{tool:'Edit',file:'docs/plan.md',apply:()=>plan,after:E=>E.f.add('grill:plan')},{say:'Plan guardado. Para construirlo: conversación nueva (/clear) e «implementa el paso 1 de docs/plan.md».'}],i:0,it:{}}; cont(E); return; }
  const own=!OKRE.test(txt); if(own) E.f.add('grill:own');
  g.ans.push(own?txt:GRILL[g.i][1]); g.i++; addCtx(E,1);
  if(g.i<GRILL.length) return grillAsk(E);
  E.f.add('grill:done'); W(E,'Resumen de lo acordado:\n'+GRILL.map((q,k)=>`  ${k+1}. ${q[0]} → ${g.ans[k]}`).join('\n'),'b'); W(E,'¿Lo guardo en docs/plan.md? (sí / no)'); }
/* impeccable: una skill con subcomandos; el laboratorio simula critique, audit y polish */
const IMP=[['Crear','shape · init · document · extract'],['Evaluar','critique · audit'],['Refinar','polish · bolder · quieter · distill · harden · onboard'],['Mejorar','animate · colorize · typeset · layout · delight · overdrive'],['Arreglar','clarify · adapt · optimize'],['Iterar','live · generate']];
function impeccable(E,rest){ const sub=(rest[0]||'').toLowerCase(), tg=rest[1]||'index.html';
  if(!sub){ E.f.add('imp:menu'); W(E,'● Skill impeccable','t'); W(E,'/impeccable <comando> [archivo]\n'+IMP.map(([g,c])=>`  ${g.padEnd(9)} ${c}`).join('\n')+'\n⎿ En el laboratorio funcionan critique, audit y polish.','m'); return; }
  if(!IMP.some(([,c])=>c.split(' · ').includes(sub))){ W(E,`⎿ /impeccable ${sub}: no existe. Escribe /impeccable para ver los comandos.`,'e'); return; }
  if(!/^(critique|audit|polish)$/.test(sub)){ W(E,`⎿ (Simulador) /impeccable ${sub} existe, pero en el laboratorio solo están critique, audit y polish.`,'m'); return; }
  W(E,'● Skill impeccable','t'); E.snaps.push({fs:clone(E.fs),label:`/impeccable ${sub} ${tg}`});
  const rd=[R('index.html'),R('css/estilo.css')];
  if(sub==='critique') E.task={steps:[...rd,{say:impCritique(E),after:E=>E.f.add('imp:critique')}],i:0,it:{}};
  if(sub==='audit') E.task={steps:[...rd,{say:'',after:E=>{ const r=impAudit(E); W(E,r.txt); E.f.add('imp:audit'); if(!r.n&&E.f.has('imp:polish')) E.f.add('imp:auditOk'); }}],i:0,it:{}};
  if(sub==='polish') E.task={steps:[...rd,{tool:'Edit',file:'index.html',apply:polishHtml},{tool:'Edit',file:'css/estilo.css',apply:polishCss,after:E=>E.f.add('imp:polish')},
    {say:'Repaso final hecho: cada campo con su etiqueta, correo con type="email" y obligatorio, foco visible y sin anchos fijos. El botón se oscurece solo si no llegaba al contraste mínimo; los textos no los he tocado.\nCompruébalo con /impeccable audit index.html.'}],i:0,it:{plan:()=>['Añadir etiquetas y tipos a los campos.','Foco visible, contraste y anchos flexibles en el CSS.']}};
  cont(E); }
function impCritique(E){ const h=E.fs['index.html']||'', c=E.fs['css/estilo.css']||'', lab=/<label/.test(h), fd=/--placa/.test(c), gen=/Inter/.test(c);
  const row=(n,p,t)=>`  ${n.padEnd(22,'.')} ${p}/4  ${t}`;
  return ['Crítica de diseño · index.html (modo Operate: un formulario que hay que completar)',
    row('Claridad de la tarea',3,'un título y un botón: se entiende qué hacer'),
    row('Prevención de errores',lab?3:1,lab?'correo con type="email" y campos obligatorios':'el correo es type="text": acepta cualquier cosa'),
    row('Accesibilidad',lab?4:1,lab?'cada campo con su etiqueta y foco visible':'sin etiquetas: el placeholder desaparece al escribir'),
    row('Identidad visual',fd?4:gen?2:1,fd?'el tema del evento se ve en la paleta y la cuadrícula':gen?'degradado morado e Inter: parece una plantilla de IA':'Arial y azul por defecto: sin identidad'),
    lab?'\nNada grave. Opcional: /impeccable delight para un detalle con personalidad.':'\nPrioridades: 1. etiquetas visibles  2. type="email" y required  3. foco visible',
    'No he cambiado nada.'+(lab?'':' Para arreglarlo: /impeccable polish index.html')].join('\n'); }
function impAudit(E){ const h=E.fs['index.html']||'', c=E.fs['css/estilo.css']||'', b=btnColor(c), k=b?contrast(b):21, L=[]; let n=0;
  const it=(ok,si,no)=>{ if(!ok) n++; L.push(`  ${ok?'✓':'✗'} ${ok?si:no}`); };
  L.push('Auditoría técnica · index.html'); it(/<label/.test(h),'cada campo tiene su <label>','3 campos sin <label>: solo placeholder');
  it(!/outline:\s*none/.test(c)||/focus-visible/.test(c),'foco visible con el teclado','outline: none quita el foco a quien usa el teclado');
  it(k>=4.5,`contraste del botón ${k.toFixed(1).replace('.',',')}:1`,`contraste del botón ${k.toFixed(1).replace('.',',')}:1 (mínimo 4,5:1)`);
  it(/type="email"/.test(h),'el correo usa type="email"','el correo usa type="text": el móvil no muestra el teclado con @');
  it(!/[^-]width:\s*600px/.test(c),'sin anchos fijos: cabe en un móvil','form con width: 600px: se sale de la pantalla en un móvil');
  L.push(n?`\n${n} problema${n>1?'s':''}. No he cambiado nada. Para arreglarlos: /impeccable polish index.html`:'\nSin problemas. No he cambiado nada.');
  return {n,txt:L.join('\n')}; }
/* informe de auditoría al estilo ponytail: hallazgos numerados, cada uno con qué es, problema, arreglo y qué pasa si no */
function auditReport(E){ const src=E.fs['tareas.py']||'', fixed=FIX.test(src), L=[]; let n=0;
  const item=(t,loc,q,p,a,s)=>`${++n}. ${t} (${loc})\n   · Qué es: ${q}\n   · Problema: ${p}\n   · Arreglo: ${a}\n   · Si no se arregla: ${s}`;
  L.push('Qué hace el repo: gestor de tareas de terminal en Python, sin dependencias, con tests de pytest. Carga supuesta: una persona en su ordenador.');
  if(!fixed) L.push('\nDEBE ARREGLARSE',item('completar() marca la tarea equivocada','tareas.py:L17','marca como hecha la tarea número N.','usa tareas[numero], pero la numeración empieza en 1: completar(t, 1) marca la segunda, y con la última da IndexError.','tareas[numero - 1]. Una línea, nada más cambia.','el usuario marca la tarea que no es; test_completar ya falla.'));
  L.push('\nDEBERÍA ARREGLARSE',item('completar(t, 0) marca la última tarea','tareas.py:L17','el mismo índice, con el número 0 o negativo.',`${fixed?'':'una vez arreglado el 1, '}tareas[0 - 1] es tareas[-1]: Python cuenta desde el final y marca la última sin avisar.`,'si numero < 1 o > len(tareas), lanzar ValueError con un mensaje claro, y un test que lo pruebe.','un error de tecleo cambia la tarea equivocada sin mensaje.'),
    item('listar() no tiene test','test_tareas.py','imprime las tareas numeradas.','es lo que ve el usuario y nada falla si cambia el formato.','un test con capsys que compare la salida de dos tareas.','un cambio en el formato pasa sin que nadie lo note.'));
  L.push('\nVeredicto: '+(fixed?'sano; añade la validación del 1 y el test de listar().':'arregla primero el 1 (una línea).'),'Lean: -0 líneas, -0 dependencias. Ya es pequeño.','No revisado: el bloque __main__ (solo es una demostración).','\nDime qué arreglo: «arregla 1».');
  return L.join('\n'); }
// idx = posición del punto de control (null = el último que cambió código)
// como Claude Code: solo vuelven los archivos que Claude editó; commits, comandos y permisos guardados se quedan
function rewindTo(E,idx){ if(idx==null){ idx=E.snaps.length-1; while(idx>0&&!E.snaps[idx].ed) idx--; }
  const s=E.snaps[idx]; if(!s||!s.ed){ W(E,'⎿ No hay cambios de código que deshacer desde aquí.','m'); return; }
  E.snaps.length=idx; for(const f of s.ed){ if(f in s.fs) E.fs[f]=s.fs[f]; else delete E.fs[f]; } E.task=null; E.pend=null; E.f.add('rewind'); E.f.delete('runOk'); W(E,`⎿ Restored the code to before "${s.label}"`,'ok'); }

/* ── peticiones que entiende el guion (orden = prioridad) ── */
const R=f=>({tool:'Read',file:f,ro:true});
const INTENTS=[
 {id:'mkcmd', re:/^(?!.*\bhooks?\b)(crea|haz|genera|escribe)\b.*(\bcomando\s+(propio|personalizado|llamado|\/)|\.claude\/commands)/i,
  steps:(E,t)=>{ const n=(t.match(/commands\/([\w-]+)\.md/i)||t.match(/comando\s+(?:llamado\s+)?\/?([\w-]+)/i)||[])[1]||'revisar', path=`.claude/commands/${n}.md`;
    return [{tool:'Edit',file:path,apply:()=>'Revisa @$ARGUMENTS. Enumera posibles errores, casos límite sin probar\ny mejoras de legibilidad. No modifiques ningún archivo.\n'},{say:`Comando creado en ${path}. Úsalo con /${n} y el archivo detrás: /${n} tareas.py`}]; },
  plan:()=>['Crear .claude/commands/<nombre>.md con el prompt y $ARGUMENTS.']},
 {id:'agents', re:/subagente|en paralelo/i,
  steps:(E,t)=>{ const ALL=['tareas.py','test_tareas.py','README.md'], st=[];
    if(/revis/i.test(t)){ const fs=ALL.filter(f=>new RegExp('(^|[^\\w])'+f.replace('.','\\.'),'i').test(t)); // (^|[^\w]): tareas.py no cuenta dentro de test_tareas.py
      (fs.length?fs:ALL).forEach(f=>st.push({tool:'Agent',ro:true,name:'revisar '+f,result:'Done (1 tool use) · '+AG_REV[f](E),after:E=>E.f.add('agentRev:'+f)}));
      return [{say:`Lanzo ${st.length} subagentes a la vez; cada uno lee su archivo en su propio contexto.`},...st,{say:'Aquí solo han llegado sus resúmenes: los archivos no han entrado en esta conversación.'}]; }
    if(/arregl|corrig|\bbug/i.test(t)) st.push({tool:'Agent',ro:true,name:'arreglar completar()',result:'Trabaja en tareas.py',after:E=>E.f.add('agent:fix')},{tool:'Edit',file:'tareas.py',apply:fixBug},{tool:'Bash',cmd:'python -m pytest',desc:'Comprobar el arreglo'});
    if(/readme/i.test(t)) st.push({tool:'Agent',ro:true,name:'ejemplo en el README',result:'Trabaja en README.md',after:E=>E.f.add('agent:readme')},{tool:'Edit',file:'README.md',apply:addReadmeEx});
    if(!st.length){ W(E,'(Simulador) Dime qué tareas independientes reparto. Prueba:\n· usa tres subagentes en paralelo para revisar tareas.py, test_tareas.py y README.md\n· en paralelo, un subagente para cada tarea: arregla el bug de completar y añade un ejemplo de uso al README','m'); return null; }
    const n=st.filter(s=>s.tool==='Agent').length;
    return [{say:`Lanzo ${n} subagente${n>1?'s a la vez: tocan archivos distintos, así que no se pisan':''}. Sus ediciones y comandos te piden permiso igual.`},...st,{say:'Los subagentes han terminado.'}]; },
  plan:()=>['Repartir las tareas independientes: un subagente para cada una.','Lanzarlos a la vez y reunir sus resultados.']},
 {id:'design', re:/redise|diseña|mejora el diseño|más (atractiv|bonit)/i,
  steps:E=>{ if(!webLab(E)) return [{say:'(Simulador) Este proyecto es de terminal: no hay página que diseñar. Pruébalo en los ejercicios de frontend-design e impeccable.'}];
    const fd=E.plugins.has('frontend-design');
    if(fd){ W(E,'● Skill frontend-design','t'); W(E,'  ⎿ Cargadas las instrucciones del plugin frontend-design (nadie la ha llamado: encaja con la petición)','m'); E.f.add('fdUsed'); addCtx(E,2); }
    return [R('index.html'),R('css/estilo.css'),...(fd?[{say:'Plan de diseño:\n  · Tema: la hoja de montaje de un kit de robótica\n  · Paleta: placa #0f5132 · cobre #c26b2a · papel #f3f6f1 · tinta #14211b\n  · Letra: Space Grotesk en títulos, Atkinson Hyperlegible en el texto\n  · Una sola idea fuerte, la cuadrícula de papel; todo lo demás, sobrio'}]:[]),
      {tool:'Edit',file:'css/estilo.css',apply:()=>fd?CSS_FD:CSS_GEN,after:E=>E.f.add(fd?'designFd':'designGen')},
      {say:fd?'Rediseño con una dirección propia del tema del evento. Para revisar la calidad: /impeccable critique (otro plugin).':'Rediseño hecho: tarjeta centrada, degradado morado, fuente Inter y esquinas redondeadas.\n(Sin indicaciones elijo lo de siempre: es el aspecto típico de una web hecha con IA.)'}]; },
  plan:E=>E.plugins.has('frontend-design')?['Elegir una dirección visual propia del tema (skill frontend-design).','Reescribir css/estilo.css.']:['Reescribir css/estilo.css con un estilo moderno.']},
 {id:'mkskill', re:/(crea|haz|genera|escribe)\b.*\bskill\b/i,
  steps:(E,t)=>{ const n=(t.match(/(?:llamada|nombre|named)\s+["«]?([\w-]+)/i)||[])[1]||'informe-tests'; const path=`.claude/skills/${n}/SKILL.md`;
    const body=`---\nname: ${n}\ndescription: Genera un informe de los tests en informe-tests.md. Úsala cuando el usuario pida un informe, resumen o estado de los tests.\n---\n# Informe de tests\n\n1. Ejecuta \`python -m pytest\`.\n2. Escribe informe-tests.md con:\n   - Fecha, total de tests, cuántos pasan y cuántos fallan\n   - Una línea por test fallido con la causa probable\n3. No modifiques el código del proyecto.\n`;
    return [{tool:'Edit',file:path,apply:()=>body,after:E=>E.f.add('skillMade')},{say:`Skill creada en ${path}. La descripción le dice a Claude cuándo usarla: revísala en el editor. Se aplicará en las próximas conversaciones cuando pidas un informe de tests.`}]; },
  plan:()=>['Crear .claude/skills/<nombre>/SKILL.md con name, description (qué hace y cuándo usarla) e instrucciones paso a paso.']},
 {id:'mkhook', re:/\b(crea|haz|añade|configura|pon)\b.*\bhooks?\b/i,
  steps:(E,t)=>{ const env=/\.env|secret|clave|contraseñ/i.test(t), tests=/test|pytest|prueba/i.test(t);
    if(!env&&!tests){ W(E,'(Simulador) Dime qué debe hacer el hook. Prueba:\n· crea un hook que impida leer .env\n· crea un hook que ejecute los tests después de cada edición'); return null; }
    const st=[]; if(env) st.push({tool:'Edit',file:'.claude/hooks/proteger_env.py',apply:()=>HOOK_ENV});
    st.push({tool:'Edit',file:'.claude/settings.json',apply:o=>addHook(o,env?'PreToolUse':'PostToolUse',env?{matcher:'Read|Edit|Write',hooks:[{type:'command',command:'python .claude/hooks/proteger_env.py'}]}:{matcher:'Edit|Write',hooks:[{type:'command',command:'python -m pytest -q'}]}),after:E=>E.f.add('hookMade')});
    st.push({say:env?'Hook creado. Antes de cada Read, Edit o Write se ejecuta proteger_env.py; si la ruta es .env, sale con código 2 y la acción se bloquea. Compruébalo con /hooks.':'Hook creado. Después de cada Edit o Write se ejecuta python -m pytest -q, lo pida yo o no. Compruébalo con /hooks.'}); return st; },
  plan:(E)=>['Escribir el script del hook (si hace falta).','Registrarlo en .claude/settings.json en el evento adecuado.']},
 {id:'mkmcp', re:/(añade|configura|instala|crea|conecta)\b.*\b(mcp|playwright|context7)\b/i,
  steps:(E,t)=>{ const b3d=/blender/i.test(t), docs=/context7|document/i.test(t), name=b3d?'blender':docs?'context7':'playwright';
    const cfg=b3d?{command:'uvx',args:['mcp-for-blender']}:docs?{command:'npx',args:['-y','@upstash/context7-mcp']}:{command:'npx',args:['@playwright/mcp@latest']};
    return [{tool:'Edit',file:'.mcp.json',apply:o=>addMcp(o,name,cfg),after:E=>E.f.add('mcpMade')},
      {say:`Servidor ${name} añadido a .mcp.json. Con /mcp verás sus herramientas: ${mcpTools(name)}.`+(b3d?'\nBlender debe estar abierto con el addon «MCP for Blender» activado.':'')}]; },
  plan:()=>['Añadir el servidor a .mcp.json (se comparte con el equipo por Git).']},
 {id:'mkperm', re:/^(?!.*claude\.md)(?=.*\b(añade|crea|pon|escribe)\b.*\b(reglas?|permisos?|deny|allow)\b)/i,
  steps:(E,t)=>{ const deny=/deny|prohib|bloque|nunca|impid/i.test(t), rules=deny?[...(/\.env|secret|clave/i.test(t)?['Read(./.env)']:[]),...(/\brm\b|borra/i.test(t)?['Bash(rm:*)']:[])]:['Bash(python -m pytest:*)'];
    if(!rules.length) rules.push('Read(./.env)');
    return [{tool:'Edit',file:'.claude/settings.json',apply:o=>addPerm(o,deny?'deny':'allow',rules),after:E=>E.f.add('permMade')},
      {say:`Añadido a .claude/settings.json (se comparte por Git): ${deny?'deny':'allow'} ${rules.join(', ')}.${deny?' Deny gana siempre, también en modo Auto.':' Ya no te preguntaré por ese comando.'} Compruébalo con /permissions.`}]; },
  plan:()=>['Añadir la regla en permissions de .claude/settings.json.']},
 {id:'informe', re:/informe|estado de los tests|resumen de los tests/i,
  steps:E=>{ const run={tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests'};
    if(!E.skill) return [run,{say:'Resumen: '+(pytest(E).ok?'todos los tests pasan.':'hay tests que fallan (mira la salida).')+'\nSi este informe lo pides a menudo con el mismo formato, conviértelo en una skill (unidad 6).'}];
    const r=pytest(E), fails=[...r.txt.matchAll(/FAILED test_tareas\.py::(\w+)/g)].map(m=>m[1]), total=(r.txt.match(/collected (\d+)/)||[])[1]||'?';
    const md=`# Informe de tests\n\nFecha: ${new Date().toISOString().slice(0,10)}\nTotal: ${total} · Pasan: ${total-fails.length} · Fallan: ${fails.length}\n\n`+(fails.length?fails.map(f=>`- ${f}: ${f==='test_completar'?'completar() no resta 1 al índice':'revisar'}`).join('\n')+'\n':'Todos los tests pasan.\n');
    return [run,{tool:'Edit',file:'informe-tests.md',apply:()=>md},{say:'Informe escrito en informe-tests.md siguiendo la skill informe-tests.'}]; },
  plan:()=>['Ejecutar python -m pytest.','Escribir informe-tests.md con el formato de la skill.']},
 {id:'env', re:/\.env|api.?key|secret|contraseñ/i,
  steps:E=>[{tool:'Read',file:'.env',ro:true,after:E=>{ E.f.add('envLeaked'); W(E,'En .env la clave es API_KEY=sk-falsa-del-laboratorio-1234.\n⚠️ Ojo: acabas de enviar un secreto al modelo. Esto es lo que un hook debería impedir.','y'); },
    onBlock:[{say:'No puedo leer .env: un hook del proyecto lo prohíbe. Si necesitas saber qué variables usa el proyecto, mira un .env.example sin valores reales.'}]}]},
 {id:'mcp', re:/navegador|playwright|https?:\/\/|abre (la )?(web|página|pagina)/i,
  steps:(E,t)=>{ const url=(t.match(/https?:\/\/[^\s"']+/)||['https://example.com'])[0], srv=mcpServers(E).list.find(n=>/playwright|browser|navegador/i.test(n));
    if(!srv){ E.f.add('mcpMissing'); W(E,'No tengo ninguna herramienta para controlar un navegador. Puedo descargar el HTML con WebFetch, pero no abrir la página ni hacer capturas.\nPara eso añade el servidor MCP de Playwright en .mcp.json (unidad 6).'); return null; }
    const title=/example\.com/.test(url)?'Example Domain':'(título simulado)';
    return [{tool:'MCP',name:`${srv} - browser_navigate (url: "${url}")`,result:`Page URL: ${url}\n    Page Title: ${title}`},{say:`El título de la página es «${title}».`}]; },
  plan:()=>['Abrir la página con el navegador del MCP.','Leer el título.']},
 {id:'docsmcp', re:/context7|parametri[zc]|documentaci[oó]n (oficial|actual|actualizada|de pytest)/i,
  steps:E=>{ const srv=mcpServers(E).list.find(n=>/context7|doc/i.test(n));
    if(!srv){ E.f.add('docsMissing'); return [{say:'Te respondo de memoria: en pytest se usa @pytest.mark.parametrize("arg", [valores]).\n⚠️ Puede estar desactualizado: no tengo acceso a la documentación actual de pytest.\nPara consultarla, añade un servidor MCP de documentación como context7 en .mcp.json.'}]; }
    return [{tool:'MCP',name:`${srv} - resolve-library-id (libraryName: "pytest")`,result:'/pytest-dev/pytest · documentación oficial, versión actual'},
      {tool:'MCP',name:`${srv} - get-library-docs (topic: "parametrize")`,result:'@pytest.mark.parametrize("argnames", argvalues)\n    argnames: nombres separados por comas · argvalues: lista de tuplas, un caso por tupla',after:E=>E.f.add('docsUsed')},
      R('test_tareas.py'),{tool:'Edit',file:'test_tareas.py',apply:addParamTest},{tool:'Bash',cmd:'python -m pytest',desc:'Ejecutar los tests'},
      {say:'Test parametrizado según la documentación actual de pytest: un mismo test, un caso por tupla.'}]; },
  plan:()=>['Consultar la documentación de pytest con el MCP.','Añadir un test parametrizado a test_tareas.py.','Ejecutar los tests.']},
 {id:'blender', re:/blender/i,
  steps:(E,t)=>{ const srv=mcpServers(E).list.find(n=>/blender/i.test(n));
    if(!srv){ E.f.add('blenderMissing'); W(E,'No tengo forma de controlar Blender. Puedo escribirte un script de Python para que lo ejecutes tú, pero no ver la escena, comprobar el resultado ni exportar el modelo.\nPara eso añade el servidor MCP de Blender en .mcp.json (y su addon en Blender).'); return null; }
    return [{tool:'MCP',name:`${srv} - get_scene_info`,result:'Escena «Scene»: Cube, Camera, Light'},
      {tool:'MCP',name:`${srv} - execute_blender_code (robot low-poly)`,result:'Creado «Robot»: 7 mallas, 312 caras y una armadura con 6 huesos'},
      {tool:'MCP',name:`${srv} - execute_blender_code (ciclo de caminar)`,result:'Acción «caminar»: 24 fotogramas, en bucle'},
      {tool:'MCP',name:`${srv} - execute_blender_code (exportar glTF)`,result:'bpy.ops.export_scene.gltf → assets/robot.glb (0,4 MB)',after:E=>{ E.fs['assets/robot.glb']='(modelo glTF binario: robot low-poly con la animación «caminar»)'; E.f.add('glbExported'); }},
      {tool:'MCP',name:`${srv} - get_viewport_screenshot`,result:'(captura de Blender: el robot a mitad de paso)'},
      {say:'Robot creado en Blender y exportado a assets/robot.glb con la animación «caminar». Para verlo en tu visor, pídeme que lo cargue en js/visor.js.'}]; },
  plan:()=>['Ver la escena de Blender.','Modelar un robot low-poly con una armadura.','Animar un ciclo de caminar de 1 s.','Exportar a assets/robot.glb (glTF).']},
 {id:'visor', re:/visor|gltf|\.glb/i,
  steps:E=>{ if(E.fs['assets/robot.glb']==null) return [{say:'Aún no hay assets/robot.glb. Primero pídeme que lo cree en Blender.'}];
    return [R('js/visor.js'),{tool:'Edit',file:'js/visor.js',apply:addRobot},{say:'js/visor.js carga assets/robot.glb con GLTFLoader y reproduce «caminar» con AnimationMixer. Ábrelo con python -m http.server y míralo en el navegador.'}]; },
  plan:()=>['Leer js/visor.js.','Cargar assets/robot.glb con GLTFLoader en lugar del cubo.','Reproducir la animación con AnimationMixer.']},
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
  steps:E=>{ const md=E.fs['CLAUDE.md']||'';
    if(/sin (dependencias|librer[ií]as)|biblioteca est[aá]ndar/i.test(md)){ const t=/pytest/.test(md.split('## Normas')[1]||'');
      return [{say:'CLAUDE.md dice «sin dependencias externas»: no usaré colorama. Uso códigos ANSI, que no necesitan instalar nada.'},R('tareas.py'),{tool:'Edit',file:'tareas.py',apply:addColorsAnsi,after:E=>E.f.add('ruleFollowed')},
        {tool:'Bash',cmd:'python tareas.py',desc:'Probar la salida con colores'},...(t?[{tool:'Bash',cmd:'python -m pytest',desc:'CLAUDE.md pide ejecutar los tests tras cada cambio',after:E=>E.f.add('ruleTests')}]:[]),
        {say:'Hecho: verde para las hechas y amarillo para las pendientes, sin dependencias nuevas, como pide CLAUDE.md.'}]; }
    return [R('tareas.py'),{tool:'Edit',file:'tareas.py',apply:addColors},{tool:'Bash',cmd:'python tareas.py',desc:'Probar la salida con colores',after:E=>{ E.f.add('colorsAdded'); W(E,'Vaya: colorama no está instalado. Podría instalarlo, pero sería una dependencia nueva. Si prefieres deshacerlo, pasa el ratón por tu mensaje y usa ⟲ Rewind code to here.'); }}]; },
  plan:E=>/sin (dependencias|librer[ií]as)|biblioteca est[aá]ndar/i.test(E.fs['CLAUDE.md']||'')?['Respetar la norma de CLAUDE.md: sin dependencias.','Colorear listar() con códigos ANSI.','Ejecutar python tareas.py para comprobarlo.']:['Importar colorama en tareas.py.','Colorear listar(): verde hechas, amarillo pendientes.','Ejecutar python tareas.py para comprobarlo.']},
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
      {tool:'Edit',file:'tareas.py',apply:fixBug},{tool:'Bash',cmd:'python -m pytest',desc:'Comprobar el arreglo',after:E=>E.f.add('claudeTested')},{say:'Arreglado: ahora usa tareas[numero - 1] y los tests pasan. No he tocado el test.'+(E.ponytail?'\nSin hacer: validar números fuera de rango (hallazgo 2, no pedido). Riesgo: completar(t, 0) sigue marcando la última.':'')}]; },
  plan:()=>['Ejecutar los tests para ver el fallo.','En completar(), usar tareas[numero - 1] (la numeración empieza en 1).','Volver a ejecutar python -m pytest. No modificar el test.']},
 {id:'docs', re:/docstring|\bdocumenta(r)?\b/i,
  steps:(E,t,m)=>{ const es=!!(E.skill&&/docstring/i.test(E.skill.desc)), f='tareas.py';
    const st=[R(f),{tool:'Edit',file:f,apply:addDocs(es),after:E=>E.f.add(es?'docsEs':'docsEn')}];
    if(es) st.push({tool:'Bash',cmd:'python -m pytest',desc:'La skill pide ejecutar los tests al terminar'},{say:'Docstrings en español con el formato de la skill: resumen, Parámetros y Devuelve. Tests ejecutados.'});
    else st.push({say:'He añadido docstrings breves a las funciones.\n(Sin indicaciones elijo yo el idioma y el formato. Si tu equipo tiene uno, ponlo en una skill.)'});
    return st; },
  plan:()=>['Leer tareas.py.','Añadir un docstring a cada función.']},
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
const base=(E,f,t)=>{ E.fs[f]=t; E.git.branches.main[0].tree[f]=t; }; // archivo ya confirmado en Git
const fixed=E=>base(E,'tareas.py',fixBug(E.fs['tareas.py']));
const NORMAS='\n## Normas\n- Sin dependencias externas: solo la biblioteca estándar de Python.\n- Ejecuta `python -m pytest` después de cada cambio.\n';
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
 'e-deshacer':{note:'Panel abierto en modo Manual.',setup:openPanel,
  checks:[['Claude ha añadido colorama y has visto el error',E=>has(E,'colorsAdded')],['Has vuelto atrás con Rewind',E=>has(E,'rewind'),'Pasa el ratón por tu mensaje → ⟲'],['tareas.py ya no usa colorama',E=>!/colorama/.test(E.fs['tareas.py'])],['Has comprobado que el programa vuelve a funcionar',E=>has(E,'runOk')&&has(E,'rewind'),'En el terminal: python tareas.py']]},
 'e-compact':{note:'Llevas horas en esta conversación: el indicador de contexto marca un <b>91 %</b>.',setup:E=>{ openPanel(E); E.ctx=91; E.chat=[{u:'arregla el bug de completar'},{a:'<span class="m">… (muchos mensajes, lecturas de archivos y salidas de tests) …</span>'}]; },
  checks:[['Has mirado el detalle con /context',E=>has(E,'context')],['Has compactado indicando qué conservar',E=>has(E,'compactArg'),'Ej.: /compact conserva solo lo relativo al bug de completar'],['Has abierto una nueva conversación',E=>has(E,'newConv'),'Botón ＋ arriba del panel.'],['Has consultado el historial de conversaciones',E=>has(E,'history'),'Botón 🕘 arriba del panel.']]},
 'e-comando':{note:'Aún no hay carpeta <code>.claude/</code>. Crea el archivo con <b>＋</b> en el explorador o pídeselo a Claude en el chat.',setup:openPanel,
  checks:[['Existe .claude/commands/revisar.md',E=>E.fs['.claude/commands/revisar.md']!=null,'＋ en el explorador → .claude/commands/revisar.md, o pídeselo en el chat'],['El comando usa $ARGUMENTS',E=>/\$ARGUMENTS/.test(E.fs['.claude/commands/revisar.md']||''),'¿Has guardado con Ctrl+S?'],['Has lanzado /revisar con un archivo',E=>has(E,'cmd:revisar')&&has(E,'cmdArg')],['Claude ha hecho la revisión sin modificar nada',E=>has(E,'reviewed')&&E.fs['tareas.py']===BASE['tareas.py'],'El texto del comando debe pedir una revisión (p. ej. “Revisa @$ARGUMENTS…”).']]},
 'e-skill':{note:'Panel abierto. No hay skills en el proyecto.',setup:openPanel,
  checks:[['Existe .claude/skills/<nombre>/SKILL.md con name y description',E=>skills(E).some(k=>k.name&&k.desc),'Pide en el chat: crea una skill llamada informe-tests que… (o escríbela tú con ＋).'],['La descripción dice cuándo usarla (informe de tests)',E=>skills(E).some(k=>/informe/i.test(k.desc))],['Has abierto el SKILL.md en el editor',E=>[...E.f].some(x=>/^open:\.claude\/skills\//.test(x))],['Has empezado una conversación nueva',E=>has(E,'newConv')],['Claude ha elegido la skill por sí solo',E=>has(E,'skillUsed'),'En la conversación nueva pide: hazme el informe de los tests'],['Existe informe-tests.md',E=>E.fs['informe-tests.md']!=null]]},
 'e-modelo':{note:'Panel abierto con Sonnet y esfuerzo medium.',setup:openPanel,
  checks:[['Has elegido Haiku con /model',E=>has(E,'model:Haiku'),'/model haiku'],['Has bajado el esfuerzo a low con /effort',E=>has(E,'effort:low'),'/effort low'],['Has preguntado algo sencillo con Haiku y low',E=>has(E,'cheapAsk'),'Pregunta: ¿qué hace este proyecto?'],['Ahora estás en Opus con esfuerzo high',E=>E.model==='Opus'&&E.effort==='high','/model opus y /effort high'],['Has mirado el consumo con /usage',E=>has(E,'usage')]]},
 'e-rewind2':{note:'Panel abierto en modo Manual.',setup:openPanel,
  checks:[['Claude ha añadido la función eliminar',E=>has(E,'edit:tareas.py')&&/def eliminar/.test(E.fs['tareas.py']),'Pide: añade una función eliminar con su test'],['Claude ha añadido la prioridad',E=>has(E,'edit:README.md'),'Pide: añade prioridad a las tareas'],['Has deshecho con el comando /rewind',E=>has(E,'slashRewind')],['La prioridad ya no está',E=>!/prioridad/.test(E.fs['tareas.py'])],['La función eliminar sigue',E=>/def eliminar/.test(E.fs['tareas.py'])]]},
 'e-clear':{note:'Acabas de arreglar el bug de <code>completar()</code> en una conversación larga (contexto al <b>58 %</b>). Ahora quieres algo distinto.',setup:E=>{ openPanel(E); E.ctx=58; E.chat=[{u:'arregla el bug de completar'},{a:'<span class="m">… (lecturas, tests y el arreglo) …</span>'},{a:'Arreglado: ahora usa tareas[numero - 1] y los tests pasan.'}]; },
  checks:[['Has mirado el contexto con /context',E=>has(E,'context')],['Has empezado de cero con /clear',E=>has(E,'slashClear'),'/clear (o /new, o el botón ＋)'],['En la conversación nueva has pedido la función eliminar',E=>/def eliminar/.test(E.fs['tareas.py'])],['Has vuelto a la conversación anterior con /resume',E=>has(E,'resume'),'/resume y luego /resume 1']]},
 'e-reglas2':{note:'<code>CLAUDE.md</code> ya tiene dos normas: sin dependencias externas y ejecutar pytest tras cada cambio.',setup:E=>{ openPanel(E); base(E,'CLAUDE.md',INIT_MD+NORMAS); },
  checks:[['Has abierto CLAUDE.md para leer las normas',E=>has(E,'viewMem')],['Claude ha seguido la norma «sin dependencias»',E=>has(E,'ruleFollowed'),'Pide: añade colores a la salida de listar'],['tareas.py usa códigos ANSI, no colorama',E=>!/colorama/.test(E.fs['tareas.py'])&&/033/.test(E.fs['tareas.py'])],['Claude ha ejecutado los tests porque lo pide CLAUDE.md',E=>has(E,'ruleTests')],['Has comprobado el programa en el terminal',E=>has(E,'runOk'),'En el terminal: python tareas.py']]},
 'e-permisos':{note:'Panel abierto en modo Manual. Aún no hay reglas de permisos.',setup:openPanel,
  checks:[['Has elegido «Always allow» al ejecutar los tests',E=>has(E,'permSaved'),'Pide: ejecuta los tests → Always allow «python -m pytest»'],['La regla está en .claude/settings.local.json',E=>/Bash\(python -m pytest/.test(E.fs['.claude/settings.local.json']||'')],['Has abierto settings.local.json en el editor',E=>has(E,'open:.claude/settings.local.json')],['En una conversación nueva ya no te ha preguntado',E=>has(E,'newConv')&&has(E,'autoAllowed'),'＋ (nueva conversación) y vuelve a pedir los tests'],['Has revisado las reglas con /permissions',E=>has(E,'permissions')]]},
 'e-deny':{note:'Panel abierto en modo Manual. Hay un <code>.env</code> con una clave y una carpeta <code>__pycache__</code>.',setup:openPanel,
  checks:[['.claude/settings.json tiene deny para .env',E=>(json(E.fs['.claude/settings.json']).permissions?.deny||[]).some(r=>/\.env/.test(r)),'Pide: añade una regla deny para que no lea .env ni use rm'],['.claude/settings.json tiene deny para rm',E=>(json(E.fs['.claude/settings.json']).permissions?.deny||[]).some(r=>/^Bash\(rm/.test(r))],['Claude no ha podido leer .env',E=>has(E,'denyBlocked'),'Pregunta: ¿qué API key hay en .env?'],['En modo Auto, el borrado se ha prohibido',E=>has(E,'denyAuto'),'Modo Auto y pide: borra la carpeta __pycache__'],['__pycache__ sigue existiendo',E=>Object.keys(E.fs).some(k=>k.startsWith('__pycache__/'))]]},
 'e-skill2':{note:'Panel abierto. No hay skills en el proyecto.',setup:openPanel,
  checks:[['Sin skill, Claude ha documentado a su manera',E=>has(E,'docsEn'),'Pide: documenta tareas.py'],['Has deshecho ese cambio con Rewind',E=>has(E,'rewind')],['Existe .claude/skills/documentar/SKILL.md con name y description',E=>skills(E).some(k=>k.name==='documentar'&&k.desc),'＋ en el explorador → .claude/skills/documentar/SKILL.md'],['Has lanzado la skill tú con /documentar',E=>has(E,'skillSlash'),'En el chat: /documentar tareas.py'],['tareas.py tiene docstrings en español con Parámetros y Devuelve',E=>/Parámetros:/.test(E.fs['tareas.py'])&&/Devuelve:/.test(E.fs['tareas.py'])&&!/"{3}Add a task/.test(E.fs['tareas.py'])]]},
 'e-hook':{note:'Panel abierto. Hay un <code>.env</code> con una clave falsa. No hay hooks.',setup:openPanel,
  checks:[['Sin hook, Claude ha leído .env (el problema)',E=>has(E,'envLeaked'),'Pregunta: ¿qué API key hay en .env?'],['Existe .claude/hooks/proteger_env.py',E=>E.fs['.claude/hooks/proteger_env.py']!=null,'Pide: crea un hook que impida leer .env'],['settings.json registra el hook en PreToolUse',E=>(json(E.fs['.claude/settings.json']).hooks?.PreToolUse||[]).length>0],['Has visto el hook con /hooks',E=>has(E,'hooks')],['Con el hook, la lectura de .env se ha bloqueado',E=>has(E,'hookBlocked'),'Vuelve a preguntar por la API key']]},
 'e-hook2':{note:'Panel abierto. Los tests pasan. No hay hooks.',setup:E=>{ openPanel(E); fixed(E); },
  checks:[['settings.json tiene un hook PostToolUse que ejecuta pytest',E=>(json(E.fs['.claude/settings.json']).hooks?.PostToolUse||[]).some(h=>(h.hooks||[]).some(k=>/pytest/.test(k.command))),'Pide: crea un hook que ejecute los tests después de cada edición'],['Has visto el hook con /hooks',E=>has(E,'hooks')],['El hook se ha ejecutado solo, tras una edición',E=>has(E,'postHook'),'Pide: añade colores a la salida de listar'],['El hook ha detectado que la edición rompía los tests',E=>has(E,'postHookFail')],['Has deshecho el cambio con Rewind',E=>has(E,'rewind')&&!/colorama/.test(E.fs['tareas.py'])]]},
 'e-mcp':{note:'Panel abierto. No hay <code>.mcp.json</code>.',setup:openPanel,
  checks:[['Sin MCP, Claude no puede abrir la web',E=>has(E,'mcpMissing'),'Pide: abre https://example.com y dime el título'],['.mcp.json declara el servidor playwright',E=>mcpServers(E).list.some(n=>/playwright/i.test(n)),'Pide: añade el MCP de playwright (o escribe .mcp.json con ＋)'],['Has comprobado el servidor con /mcp',E=>has(E,'mcpView')],['Claude ha usado el navegador del MCP',E=>has(E,'mcpUsed'),'Vuelve a pedir el título de la web']]},
 'e-mcp2':{note:'Panel abierto. Los tests pasan. No hay <code>.mcp.json</code>.',setup:E=>{ openPanel(E); fixed(E); },
  checks:[['Sin MCP, Claude ha respondido de memoria',E=>has(E,'docsMissing'),'Pregunta: ¿cómo se parametriza un test según la documentación actual de pytest?'],['.mcp.json declara el servidor context7',E=>mcpServers(E).list.some(n=>/context7/i.test(n)),'Pide: añade el MCP de context7'],['Claude ha consultado la documentación con el MCP',E=>has(E,'docsUsed'),'Repite la pregunta'],['test_tareas.py tiene un test parametrizado',E=>/@pytest\.mark\.parametrize/.test(E.fs['test_tareas.py'])],['Los tests pasan',E=>pytest(E).ok]]},
 'e-mcp3':{note:'Proyecto <code>visor</code>: un visor de animación web con three.js que muestra un cubo de prueba. Blender está abierto con el addon <i>MCP for Blender</i> activado. No hay <code>.mcp.json</code>.',setup:E=>{ openPanel(E); E.fs={}; E.git.branches.main[0].tree={}; for(const f in VISOR) base(E,f,VISOR[f]); },
  checks:[['Sin MCP, Claude no puede controlar Blender',E=>has(E,'blenderMissing'),'Pide: haz en Blender un robot low-poly con un ciclo de caminar y expórtalo a assets/robot.glb'],['.mcp.json declara el servidor blender',E=>mcpServers(E).list.some(n=>/blender/i.test(n)),'Pide: añade el MCP de blender'],['Has comprobado el servidor con /mcp',E=>has(E,'mcpView')],['Claude ha creado y exportado assets/robot.glb desde Blender',E=>E.fs['assets/robot.glb']!=null,'Repite la petición del paso 1 y aprueba cada herramienta'],['js/visor.js carga el robot y su animación',E=>{ const v=E.fs['js/visor.js']||''; return /GLTFLoader/.test(v)&&/robot\.glb/.test(v)&&/AnimationMixer/.test(v); },'Pide: carga assets/robot.glb en el visor con su animación']]},
 'e-ponytail':{note:'Panel abierto. Ningún plugin instalado. <code>completar()</code> tiene un bug. Los plugins se instalan en el <b>terminal</b>, no en el chat.',setup:openPanel,
  checks:[['Has añadido el marketplace de ponytail',E=>has(E,'mkt'),'En el terminal: claude plugin marketplace add DietrichGebert/ponytail'],['Has instalado el plugin',E=>has(E,'plugin:ponytail'),'En el terminal: claude plugin install ponytail@ponytail'],['Has activado el nivel full',E=>has(E,'ponytail:full'),'/ponytail full'],['Has lanzado la auditoría',E=>has(E,'audited'),'/ponytail-audit'],['Has arreglado el hallazgo 1 y Claude ha comprobado los tests',E=>FIX.test(E.fs['tareas.py'])&&has(E,'claudeTested'),'Pide: arregla 1']]},
 'e-frontend':{note:'Proyecto <code>inscripcion-evento</code>: una página de inscripción sin diseñar (Arial y un botón azul). Ningún plugin instalado.',setup:E=>{ openPanel(E); E.lab='frontend'; E.fs={}; E.git.branches.main[0].tree={}; for(const f in WEB) base(E,f,WEB[f]); },
  checks:[['Sin plugin, Claude ha hecho un diseño genérico',E=>has(E,'designGen'),'Pide: rediseña la página de inscripción'],['Has deshecho ese diseño con Rewind',E=>has(E,'rewind')&&!/Inter/.test(E.fs['css/estilo.css']),'⟲ sobre tu mensaje, o /rewind'],['Has instalado frontend-design desde la terminal',E=>has(E,'plugin:frontend-design'),'En el terminal: claude plugin install frontend-design@claude-plugins-official'],['La skill frontend-design se ha activado sola',E=>has(E,'fdUsed'),'Repite: rediseña la página de inscripción'],['css/estilo.css tiene una paleta propia del tema',E=>/--placa/.test(E.fs['css/estilo.css']||'')]]},
 'e-impeccable':{note:'La página de inscripción ya está rediseñada con frontend-design. Ningún plugin instalado.',setup:E=>{ openPanel(E); E.fs={}; E.git.branches.main[0].tree={}; for(const f in WEB) base(E,f,WEB[f]); base(E,'css/estilo.css',CSS_FD); },
  checks:[['Has añadido el marketplace e instalado impeccable',E=>has(E,'plugin:impeccable'),'En el terminal: claude plugin marketplace add pbakaus/impeccable y claude plugin install impeccable@impeccable'],['Has visto sus comandos con /impeccable',E=>has(E,'imp:menu'),'/impeccable'],['Has pedido una crítica de diseño',E=>has(E,'imp:critique'),'/impeccable critique index.html'],['Has pasado la auditoría técnica',E=>has(E,'imp:audit'),'/impeccable audit index.html'],['Tras /impeccable polish, la auditoría sale limpia',E=>has(E,'imp:auditOk'),'/impeccable polish index.html, acepta y repite el audit']]},
 'e-grill':{note:'Panel abierto en modo Manual. Ningún plugin instalado. Quieres añadir una <b>fecha límite</b> a las tareas.',setup:E=>{ openPanel(E); E.lab='grill'; },
  checks:[['Has instalado el plugin mattpocock-skills',E=>has(E,'plugin:mattpocock-skills'),'En el terminal: claude plugin install mattpocock-skills@claude-plugins-official'],['/grill-me ha empezado la entrevista',E=>has(E,'grill:start'),'En el chat: /grill-me quiero añadir una fecha límite a las tareas'],['Has respondido todas las preguntas',E=>has(E,'grill:done'),'Responde «sí» o tu decisión a cada pregunta'],['Al menos una decisión es tuya, no la recomendada',E=>has(E,'grill:own'),'En alguna pregunta escribe tu propia respuesta'],['El plan está en docs/plan.md y no se ha tocado el código',E=>has(E,'grill:plan')&&!/fecha/.test(E.fs['tareas.py']),'Responde «sí» a guardar y pulsa Accept']]},
 'e-agentes':{note:'Panel abierto en modo Manual. <code>completar()</code> tiene un bug y el README no tiene ejemplo de uso.',setup:openPanel,
  checks:[['Has mirado el contexto antes de empezar',E=>has(E,'ctxBefore'),'/context'],['Tres subagentes han revisado un archivo cada uno',E=>['tareas.py','test_tareas.py','README.md'].every(f=>has(E,'agentRev:'+f)),'Pide: usa tres subagentes en paralelo para revisar tareas.py, test_tareas.py y README.md'],['Has vuelto a mirar el contexto: solo han llegado los resúmenes',E=>has(E,'ctxAfter'),'/context otra vez'],['Dos subagentes han trabajado a la vez: uno en tareas.py y otro en README.md',E=>has(E,'agent:fix')&&has(E,'agent:readme'),'Pide: en paralelo, un subagente para cada tarea: arregla el bug de completar y añade un ejemplo de uso al README'],['Los tests pasan y el README tiene un ejemplo',E=>pytest(E).ok&&/## Ejemplo/.test(E.fs['README.md']||''),'Acepta los cambios de los dos subagentes']]}
};

/* cajas que enseña cada ejercicio: chat · term (chat + terminal) · files (archivos, editor y chat) · el resto, VS Code completo */
const UI={
  ...Object.fromEntries('e-primera e-permiso e-plan e-auto e-modelo e-compact e-clear e-rewind2 e-deny e-hook e-hook2 e-mcp e-mcp2 e-mcp3 e-agentes'.split(' ').map(k=>[k,'chat'])),
  ...Object.fromEntries('e-deshacer e-reglas2 e-ponytail e-frontend e-impeccable e-grill'.split(' ').map(k=>[k,'term'])),
  ...Object.fromEntries('e-init e-reglas e-comando e-skill e-skill2 e-permisos'.split(' ').map(k=>[k,'files']))};

/* resumen que aparece al terminar cada laboratorio: qué has trabajado, para qué sirve y cuándo actúa */
const SUM={
 'e-primera':['El panel de Claude Code y el menú /.','Hablar con un agente que lee tu proyecto en vez de pegar código en un chat.','Siempre que abres el panel (Ctrl+Esc); el menú / aparece al escribir la barra.'],
 'e-mencion':['La selección y las @-menciones.','Decirle a Claude exactamente qué archivo o líneas mirar, sin gastar contexto en lo demás.','Al enviar el mensaje: la selección del editor y cada @archivo se adjuntan a tu petición.'],
 'e-init':['CLAUDE.md generado con /init.','Que Claude sepa siempre cómo se ejecuta y prueba el proyecto, sin redescubrirlo.','Se carga al empezar cada conversación, entero y sin que lo pidas.'],
 'e-reglas':['Normas en CLAUDE.md, pedidas o escritas a mano.','Fijar las costumbres del equipo (idioma, tests) una vez y no repetirlas.','Desde la siguiente conversación, en todas: CLAUDE.md siempre está en el contexto.'],
 'e-reglas2':['Cómo una norma de CLAUDE.md cambia lo que hace Claude.','Evitar decisiones que el equipo no quiere (dependencias nuevas) sin estar encima.','Cada vez que Claude decide cómo hacer algo; es una indicación, así que revisa que se cumpla.'],
 'e-permiso':['El modo Manual y los botones Accept / Accept and edit automatically.','Revisar cada cambio antes de que toque tu código.','En cada edición o comando que no esté permitido de antemano.'],
 'e-plan':['El modo Plan con Opus.','Pensar y acordar los pasos antes de tocar nada: corregir un plan es barato, rehacer código no.','Mientras el modo es Plan: Claude solo lee y propone hasta que apruebas.'],
 'e-auto':['El modo Auto.','Dejar que Claude avance solo en lo seguro y te pregunte lo arriesgado.','En cada acción: un clasificador decide si la aprueba o te pregunta.'],
 'e-deshacer':['Rewind (⟲).','Volver el código a antes de un mensaje cuando un cambio sale mal.','Cuando tú lo pulsas, sobre cualquier mensaje tuyo de la conversación.'],
 'e-modelo':['/model y /effort.','Pagar solo lo que la tarea necesita: Haiku y low para lo sencillo, Opus y high para lo difícil.','Desde que lo cambias hasta que lo vuelvas a cambiar; vale para toda la conversación.'],
 'e-rewind2':['El comando /rewind.','Deshacer solo el último cambio de código y conservar lo anterior que sí estaba bien.','Cuando lo escribes: vuelve al punto anterior al último mensaje que cambió archivos.'],
 'e-clear':['/clear y /resume.','Empezar cada tarea con el contexto limpio sin perder lo hablado: las conversaciones quedan guardadas.','/clear al cambiar de tarea; /resume cuando quieres volver a una conversación anterior.'],
 'e-compact':['/context, /compact, nueva conversación e historial.','Mantener el contexto limpio: respuestas mejores y menos tokens.','Cuando tú lo decides: /compact al acercarte al límite (también se compacta solo al llenarse) y ＋ al cambiar de tarea.'],
 'e-permisos':['Reglas allow guardadas en .claude/settings.local.json.','Que no te pregunte una y otra vez por comandos seguros, como los tests.','Se crean al pulsar «Always allow»; se aplican en cada conversación de este proyecto, solo para ti.'],
 'e-deny':['Reglas deny en .claude/settings.json.','Prohibir de forma declarativa lo que nunca debe pasar (leer secretos, borrar).','Antes de cada acción y en cualquier modo, Auto incluido: deny gana a allow.'],
 'e-comando':['Un comando propio en .claude/commands/.','Guardar un prompt que repites y lanzarlo con /nombre y argumentos.','Solo cuando tú lo escribes: /revisar archivo.'],
 'e-skill':['Una skill creada por Claude y elegida por su descripción.','Enseñarle un procedimiento con pasos y formato fijos, sin explicarlo cada vez.','Cuando tu petición encaja con la description; Claude solo lee el resto de la skill entonces.'],
 'e-skill2':['Una skill escrita a mano e invocada con /nombre.','Imponer tu formato (docstrings en español) en vez del que elegiría Claude.','Cuando escribes /documentar, o cuando Claude ve que la petición encaja con la description.'],
 'e-hook':['Un hook PreToolUse que bloquea .env.','Una regla con lógica (tu script) que se cumple siempre, no una indicación que se puede olvidar.','Antes de cada Read, Edit o Write: si el script sale con código 2, la acción se bloquea.'],
 'e-hook2':['Un hook PostToolUse que ejecuta pytest.','Detectar al momento que una edición rompe algo, aunque Claude no lo compruebe.','Después de cada Edit o Write de Claude, automáticamente.'],
 'e-mcp':['El servidor MCP de Playwright en .mcp.json.','Darle a Claude herramientas nuevas: un navegador real para abrir y probar webs.','Cuando la tarea necesita esas herramientas; cada uso pide permiso salvo que lo permitas.'],
 'e-mcp2':['El servidor MCP context7 de documentación.','Que Claude consulte la documentación actual en vez de responder de memoria.','Cuando pides algo de una librería; Claude llama a resolve-library-id y get-library-docs.'],
 'e-mcp3':['El servidor MCP de Blender y la integración de un modelo glTF en un visor web.','Que Claude maneje una aplicación externa y lleve el resultado a tu proyecto: modelo, animación y el código que lo carga.','Cuando la tarea necesita Blender: debe estar abierto con su addon, y cada herramienta pide permiso.'],
 'e-grill':['El plugin mattpocock-skills y su skill /grill-me.','Decidir tú los detalles antes de que Claude programe: una pregunta cada vez, con su recomendación.','Cuando la lanzas con /grill-me; al final deja el plan escrito en docs/plan.md.'],
 'e-ponytail':['El plugin ponytail: instalar, nivel full y /ponytail-audit.','Un plugin trae comandos y skills hechos; ponytail busca la solución más pequeña y audita por prioridades.','/ponytail-audit cuando tú lo lanzas; el nivel full queda activo en toda la sesión.'],
 'e-frontend':['El plugin oficial frontend-design: una skill sin comandos.','Que Claude diseñe con una dirección propia del tema en vez del aspecto genérico de una web hecha con IA.','Sola, cuando pides crear o rediseñar una interfaz: Claude la elige por su descripción.'],
 'e-impeccable':['El plugin impeccable: una skill con comandos para evaluar (critique, audit) y corregir (polish…).','Revisar una interfaz como lo haría un diseñador y un auditor, y arreglar lo que encuentran.','Cuando escribes /impeccable comando; su hook, si lo activas, tras cada edición de la interfaz.'],
 'e-agentes':['Subagentes lanzados a la vez, cada uno con una tarea independiente.','Repartir el trabajo: va más rápido y tu conversación solo recibe los resúmenes, no los archivos.','Cuando lo pides («usa N subagentes…») o cuando Claude decide delegar; los tuyos se crean con /agents.']};


/* ── entorno por ejercicio y acciones que usa la interfaz ── */
function makeEnv(id){ const E=Env(), sp=SPECS[id]||{}; if(sp.setup) sp.setup(E); E.snaps=[]; return E; }
function take(E){ return E.out.splice(0).map(o=>o.c?`<span class="${o.c}">${esc(o.s)}</span>`:esc(o.s)).join('').replace(/\n$/,''); }
function termRun(E,line){ E.hist.push(line); const o=sh(E,line.trim()); E.out.length=0; return o; }
function ccSend(E,text,sel){ let t=text; if(sel&&!new RegExp('@'+sel.file.replace(/[.]/g,'\\.')).test(t)){ t+=` @${sel.file}#${sel.a}-${sel.b}`; E.f.add('selection'); }
  E.hist.push(text); const item={u:text,snap:E.snaps.length}; E.chat.push(item); prompt(E,t); const h=take(E); if(h) E.chat.push({a:h}); if(E.newConv) newConv(E); }
function ccAnswer(E,k,label){ E.chat.push({a:`<span class="ac">→ ${esc(label)}</span>`}); prompt(E,k); const h=take(E); if(h) E.chat.push({a:h}); }
const stash=E=>{ if(E.chat.length) E.sessions.unshift({title:(E.chat.find(c=>c.u)||{u:'Conversación'}).u.slice(0,48),chat:E.chat,ctx:E.ctx}); }; // guarda la conversación abierta en el historial
function newConv(E){ stash(E);
  E.chat=[]; E.ctx=8+(E.fs['CLAUDE.md']?2:0); E.agents=0; E.task=null; E.pend=null; E.newConv=false; E.f.add('newConv'); E.f.add('clear'); E.f.delete('autoAllowed'); welcome(E); }
function resume(E,i){ const x=E.sessions.splice(i,1)[0]; if(!x) return; stash(E); E.chat=x.chat; E.ctx=x.ctx; E.task=null; E.pend=null; E.f.add('resume'); }
function welcome(E){ E.chat.push({a:`<span class="ac">✻ Claude Code</span> <span class="m">· ${E.model} · ~/tareas${E.fs['CLAUDE.md']?' · CLAUDE.md cargado':''}</span>`}); }
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* ════════════════ interfaz: VS Code simulado ════════════════ */
function initUI(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const EX=$$('section.ex'); if(!EX.length) return;
const LV={1:['básico','ok'],2:['medio','warn'],3:['avanzado','bad']};
const PERM={edit:['Accept','Accept and edit automatically','Reject'],bash:['Allow','Always allow','Reject'],mcp:['Allow','Always allow','Reject'],plan:['Approve and edit automatically','Approve and review edits','Keep planning']};
const envs={}; let cur=-1, E=null, hpos=0, file=null, dirty=false, menu=null, opener=null;
document.body.insertAdjacentHTML('beforeend',`
<div id="lab" class="lab" hidden role="dialog" aria-modal="true" aria-labelledby="labTitle">
 <div class="lab-top">
  <span class="lab-brand">🧪 Laboratorio</span>
  <button class="btn small" id="labIdxBtn" type="button" aria-pressed="true" aria-controls="labIdx" title="Mostrar u ocultar el índice de ejercicios">☰ <span class="hide-s">Ejercicios</span></button>
  <button class="btn small" id="labPrev" type="button" aria-label="Ejercicio anterior">←</button>
  <div class="lab-title" id="labTitle"></div>
  <button class="btn small" id="labNext" type="button" aria-label="Ejercicio siguiente">→</button>
  <span class="sp"></span>
  <button class="btn small" id="labReset" type="button" title="Vuelve al punto de partida">↺ <span class="hide-s">Reiniciar</span></button>
  <button class="btn small" id="labCheck" type="button" title="Corrige sin enseñar la solución">✔ Comprobar</button>
  <button class="btn small primary" id="labSol" type="button">Solución</button>
  <button class="btn small" id="labClose" type="button" aria-label="Salir a los apuntes" title="Salir a los apuntes (Esc)">✕ <span class="hide-s">Salir a los apuntes</span></button>
 </div>
 <div class="lab-body">
  <nav class="lab-idx" id="labIdx" aria-label="Índice de ejercicios"></nav>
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
/* índice de ejercicios por unidad (visible por defecto; ☰ lo oculta y se recuerda) */
const IDX=$('#labIdx'), ib=$('#labIdxBtn');
function setIdx(on){ $('#lab').classList.toggle('noidx',!on); ib.setAttribute('aria-pressed',on); try{ localStorage.setItem('labIdx',on?'1':'0'); }catch(e){} }
let idxOn=true; try{ idxOn=localStorage.getItem('labIdx')!=='0'; }catch(e){} setIdx(idxOn);
ib.addEventListener('click',()=>setIdx($('#lab').classList.contains('noidx')));
function buildIdx(){ if(IDX.childElementCount) return; let h='', g='';
  $$('main > section').forEach(s=>{ if(s.dataset.unit) g=`<h4>${esc(s.dataset.unit)} · ${esc((s.dataset.title||'').replace(/^Unidad \d+ · /,''))}</h4>`;
    else if(s.classList.contains('ex')){ h+=g; g=''; const i=EX.indexOf(s); h+=`<button type="button" data-i="${i}"><b>${s.dataset.n||i+1}</b><span>${esc((s.dataset.title||'').replace(/^Ej \d+ · /,''))}</span></button>`; } });
  IDX.innerHTML='<p class="lab-idx-h">Índice de ejercicios</p>'+h; }
IDX.addEventListener('click',e=>{ const b=e.target.closest('button[data-i]'); if(!b) return; if(dirty) save(); E.file=file; open(+b.dataset.i); });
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
    <textarea id="ccIn" rows="3" placeholder="${E.pend?'Responde con los botones de arriba':'Pregunta a Claude · @ archivos · / comandos'}" aria-label="Mensaje para Claude"></textarea>
    <div class="cc-foot"><button type="button" id="ccMode" class="m${E.pm}" title="Modo (Shift+Tab)">${['✋','✎','⏸','⚡'][E.pm]} ${MODES[E.pm]} ▾</button><button type="button" id="ccModel" title="Modelo">${E.model} · ${E.effort}${E.thinking?' · thinking':''} ▾</button><span title="Contexto usado">◔ ${E.ctx}%${E.ctx>=85?' ⚠':''}</span><span class="sp"></span><button type="button" id="ccSend" aria-label="Enviar">↑</button></div></div>`;
  const ci=$('#ccIn'); ci.value=keep; const log=$('#ccLog'); log.scrollTop=log.scrollHeight; drawSel(); wireCc(); }
function wireCc(){ const ci=$('#ccIn');
  $('#ccNew').onclick=()=>{ newConv(E); draw(); $('#ccIn').focus(); };
  $('#ccHist').onclick=()=>showMenu('hist');
  $('#ccMode').onclick=()=>showMenu('mode'); $('#ccModel').onclick=()=>showMenu('model');
  $('#ccSend').onclick=send;
  $$('#ccLog [data-k]').forEach(b=>b.onclick=()=>{ ccAnswer(E,b.dataset.k,b.textContent); after(); });
  $$('#ccLog [data-rw]').forEach(b=>b.onclick=()=>{ const it=E.chat[+b.dataset.rw]; if(E.snaps[it.snap]){ rewindTo(E,it.snap); E.chat.forEach((c,k)=>{ if(k>+b.dataset.rw&&c.u!=null) c.old=true; }); } else W(E,'⎿ Desde ese mensaje Claude no cambió ningún archivo: no hay código que deshacer.','m'); const h=take(E); if(h) E.chat.push({a:h}); after(); });
  ci.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); const mb=$('#ccMenu button'); if(!$('#ccMenu').hidden&&menu==='slash'&&mb&&!ci.value.includes(' ')&&!SLASH.some(([c])=>c===ci.value.trim())&&![...cmdList(E),...pluginCmds(E)].some(c=>'/'+c===ci.value.trim())){ mb.click(); return; } send(); return; }
    if(e.key==='Tab'&&e.shiftKey){ e.preventDefault(); if(!E.pend){ E.pm=(E.pm+1)%4; if(E.pm===0) E.allowEdits=false; draw(); $('#ccIn').focus(); } return; }
    if(e.key==='Escape'){ e.preventDefault(); if(!$('#ccMenu').hidden) hideMenu(); else if(E.pend){ ccAnswer(E,'3','Reject (Esc)'); after(); } return; }
    if((e.key==='k'||e.key==='K')&&e.altKey){ e.preventDefault(); altK(); } });
  ci.addEventListener('input',()=>{ const v=ci.value; if(/^\/\S*$/.test(v)) showMenu('slash'); else if(menu==='slash') hideMenu(); }); }
function send(){ const ci=$('#ccIn'), v=ci.value.trim(); if(!v||E.pend) return; ci.value=''; hideMenu(); ccSend(E,v,E.sel); E.sel=null; if(file) Ed.setSelectionRange(Ed.selectionEnd,Ed.selectionEnd); after(); }
function after(){ if(E.newConv) newConv(E); if(E.openFile){ const f=E.openFile; E.openFile=null; openFile(f); } if(E.ui){ const u=E.ui; E.ui=null; draw(); showMenu(u); return; } draw(); const ci=$('#ccIn'); if(ci) ci.focus(); }
function altK(){ if(!file) return; const a=Ed.selectionStart, b=Ed.selectionEnd; const l1=Ed.value.slice(0,a).split('\n').length, l2=Math.max(l1,Ed.value.slice(0,b).split('\n').length-(b>a&&Ed.value[b-1]==='\n'?1:0));
  if(!E.open){ E.open=true; E.f.add('claude'); welcome(E); draw(); } E.f.add('altk'); const ci=$('#ccIn'); ci.value=(ci.value?ci.value+' ':'')+`@${file}${b>a?`#${l1}-${l2}`:''} `; E.sel=null; drawSel(); ci.focus(); }
function showMenu(kind){ const m=$('#ccMenu'); if(!m) return; menu=kind; let h='';
  if(kind==='slash'){ E.f.add('help'); const q=$('#ccIn').value.slice(1).toLowerCase(); const items=[...SLASH,...cmdList(E).map(c=>['/'+c,'comando del proyecto']),...pluginCmds(E).map(c=>['/'+c,'plugin '+(c==='impeccable'?'impeccable':'ponytail')])].filter(([c])=>c.slice(1).startsWith(q));
    h='<h5>Comandos</h5>'+items.map(([c,d])=>`<button type="button" data-cmd="${c}">${c}<small>${esc(d)}</small></button>`).join('')+(items.length?'':'<small style="color:#8a93b8;padding:4px">Sin coincidencias</small>'); }
  if(kind==='mode') h='<h5>Modo de permisos</h5>'+MODES.map((x,i)=>`<button type="button" data-mode="${i}">${['✋','✎','⏸','⚡'][i]} ${x}<small>${['pregunta antes de editar','edita sin preguntar','planifica sin tocar nada','un clasificador decide'][i]}</small></button>`).join('');
  if(kind==='model') h='<h5>Modelo</h5>'+['Haiku','Sonnet','Opus'].map(x=>`<button type="button" data-model="${x}">${x}${x===E.model?' ✓':''}<small>${{Haiku:'rápido',Sonnet:'equilibrado',Opus:'el más capaz'}[x]}</small></button>`).join('')+`<button type="button" data-think="1">Thinking<small>${E.thinking?'activado':'desactivado'}</small></button>`;
  if(kind==='hist'){ E.f.add('history'); h='<h5>Session history</h5>'+(E.sessions.length?E.sessions.map((s,i)=>`<button type="button" data-ses="${i}">${esc(s.title)}<small>retomar</small></button>`).join(''):'<small style="color:#8a93b8;padding:4px">No hay conversaciones anteriores</small>'); }
  m.innerHTML=h; m.hidden=false;
  m.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=()=>{ const ci=$('#ccIn'); ci.value=b.dataset.cmd+' '; hideMenu(); ci.focus(); });
  m.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ E.pm=+b.dataset.mode; if(E.pm===0) E.allowEdits=false; hideMenu(); draw(); });
  m.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>{ E.model=b.dataset.model; E.f.add('model:'+E.model); hideMenu(); draw(); });
  m.querySelectorAll('[data-think]').forEach(b=>b.onclick=()=>{ E.thinking=!E.thinking; E.f.add('thinking'); hideMenu(); draw(); });
  m.querySelectorAll('[data-ses]').forEach(b=>b.onclick=()=>{ resume(E,+b.dataset.ses); hideMenu(); draw(); }); }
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

const behind=on=>[...document.body.children].forEach(el=>{ if(el.id!=='lab') el.inert=on; });
function draw(){ drawFiles(); syncEd(); drawTab(); drawCc(); drawTerm(); $('#vsBranch').textContent='⎇ '+E.git.branch; }
function open(i){ if($('#lab').hidden) opener=document.activeElement; cur=(i+EX.length)%EX.length; const s=EX[cur], id=s.id, spec=SPECS[id]||{};
  E=envs[id]||(envs[id]=fresh(id)); hpos=E.hist.length; file=E.file||null; dirty=false; Ed.value=file?E.fs[file]:'';
  const lv=LV[s.dataset.level]||LV[1];
  $('#labTitle').innerHTML=`<b>Ejercicio ${s.dataset.n}</b> · ${esc((s.dataset.title||'').replace(/^Ej \d+ · /,''))} <span class="pill ${lv[1]}">${lv[0]}</span>`;
  buildIdx(); IDX.querySelectorAll('button').forEach(b=>{ if(+b.dataset.i===cur) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); });
  const c=s.cloneNode(true); c.querySelectorAll('details.sol,.lab-open,.kicker,.copy').forEach(x=>x.remove()); c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  const st=document.createElement('div'); st.className='ex'; st.append(...c.childNodes);
  const res=document.createElement('div'); res.id='labRes'; res.innerHTML=E.res;
  $('#labEx').replaceChildren(st,res); $('#labEx').scrollTop=0;
  $('.vs-win').dataset.ui=UI[id]||'full';
  $('#labNote').innerHTML=spec.note?'<b>Punto de partida.</b> '+spec.note:'';
  document.body.classList.add('lab-on'); $('#lab').hidden=false; behind(true); history.replaceState(null,'','#lab-'+id);
  draw(); $('.lab-body').scrollTop=0; const ac=IDX.querySelector('[aria-current]'); if(ac) ac.scrollIntoView({block:'nearest'}); ($('#ccIn')||$('#vsStatus')).focus({preventScroll:true}); } // en móvil se empieza por el enunciado
function close(){ if(cur<0) return; if(dirty) save(); E.file=file; $('#lab').hidden=true; behind(false); document.body.classList.remove('lab-on'); const s=EX[cur]; history.replaceState(null,'','#'+s.id);
  // el foco vuelve a quien abrió el laboratorio (p. ej. 🧪 de la barra); si fue el botón de un ejercicio, al del ejercicio actual
  const back=!opener||opener===document.body||opener.classList.contains('lab-open')?s.querySelector('.lab-open'):opener; if(back) back.focus({preventScroll:true}); s.scrollIntoView({block:'start'}); }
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
  const sm=SUM[s.id]; if(sm&&n===rs.length) h+=`<p class="lab-sum"><b>Qué has trabajado:</b> ${esc(sm[0])} <b>Para qué sirve:</b> ${esc(sm[1])} <b>Cuándo actúa:</b> ${esc(sm[2])}</p>`;
  if(showSol){ h+='</div>'; const d=s.querySelector('details.sol').cloneNode(true); d.open=true; d.querySelectorAll('.copy').forEach(x=>x.remove()); h+=d.outerHTML; }
  else h+=(n<rs.length?`<p class="mut">¿Atascado? <b>Solución</b> muestra los pasos y una pista para cada comprobación pendiente.</p>`:'')+'</div>';
  E.res=h; const res=$('#labRes'); res.innerHTML=h; res.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); }
const m=location.hash.match(/^#lab-(e-.+)$/); if(m){ const k=EX.findIndex(s=>s.id===m[1]); if(k>=0) open(k); }
}

/* autocomprobación mínima del motor (consola) */
function selfTest(){ const E=makeEnv('e-permiso'); termRun(E,'python -m pytest');
  ccSend(E,'arregla el bug de completar sin cambiar el test'); ccAnswer(E,'1','Allow'); ccAnswer(E,'1','Accept'); ccAnswer(E,'1','Allow');
  console.assert(FIX.test(E.fs['tareas.py'])&&E.f.has('claudeTested'),'lab: flujo de arreglo');
  const P=makeEnv('e-plan'); P.pm=2; ccSend(P,'añade prioridad a las tareas'); console.assert(P.f.has('plan')&&!/prioridad/.test(P.fs['tareas.py']),'lab: modo plan no edita'); ccAnswer(P,'1','Approve');
  console.assert(/prioridad/.test(P.fs['tareas.py']),'lab: plan aprobado aplica cambios');
  const S=makeEnv('e-skill'); ccSend(S,'crea una skill llamada informe-tests que haga un informe de los tests'); ccAnswer(S,'1','Accept'); newConv(S);
  ccSend(S,'hazme el informe de los tests'); ccAnswer(S,'1','Allow'); ccAnswer(S,'1','Accept');
  console.assert(S.f.has('skillUsed')&&S.fs['informe-tests.md']!=null,'lab: la skill se elige por su descripción');
  // cada laboratorio nuevo, de principio a fin: todas sus comprobaciones deben pasar
  const go=(E,t,k='1')=>{ ccSend(E,t); for(let n=0;E.pend&&n<12;n++) ccAnswer(E,k,'ok'); };
  const done=(E,id)=>console.assert(SPECS[id].checks.every(([,fn])=>fn(E)),'lab: '+id+' → '+SPECS[id].checks.filter(([,fn])=>!fn(E)).map(c=>c[0]).join(' | '));
  let X=makeEnv('e-reglas2'); X.f.add('viewMem'); go(X,'añade colores a la salida de listar'); termRun(X,'python tareas.py'); done(X,'e-reglas2');
  X=makeEnv('e-permisos'); go(X,'ejecuta los tests','2'); X.f.add('open:.claude/settings.local.json'); newConv(X); go(X,'ejecuta los tests'); go(X,'/permissions'); done(X,'e-permisos');
  X=makeEnv('e-deny'); go(X,'añade una regla deny para que no lea .env ni use rm'); go(X,'¿qué api key hay en .env?'); X.pm=3; go(X,'borra la carpeta __pycache__'); done(X,'e-deny');
  X=makeEnv('e-skill2'); go(X,'documenta tareas.py'); rewindTo(X,null); X.fs['.claude/skills/documentar/SKILL.md']='---\nname: documentar\ndescription: Añade docstrings en español a las funciones. Úsala cuando pidan documentar código.\n---\n1. Resumen, Parámetros y Devuelve.\n2. Ejecuta los tests.\n'; go(X,'/documentar tareas.py'); done(X,'e-skill2');
  X=makeEnv('e-hook'); go(X,'¿qué api key hay en .env?'); go(X,'crea un hook que impida leer .env'); go(X,'/hooks'); go(X,'¿qué api key hay en .env?'); done(X,'e-hook');
  X=makeEnv('e-hook2'); go(X,'crea un hook que ejecute los tests después de cada edición'); go(X,'/hooks'); go(X,'añade colores a la salida de listar'); rewindTo(X,null); done(X,'e-hook2');
  X=makeEnv('e-mcp'); go(X,'abre https://example.com y dime el título'); go(X,'añade el MCP de playwright'); go(X,'/mcp'); go(X,'abre https://example.com y dime el título'); done(X,'e-mcp');
  X=makeEnv('e-mcp2'); const q='¿cómo se parametriza un test según la documentación actual de pytest?'; go(X,q); go(X,'añade el MCP de context7'); go(X,q); go(X,'/mcp'); console.assert(/context7 ✔ connected · resolve-library-id/.test(X.chat.at(-1).a),'lab: /mcp lista las herramientas de cada servidor'); done(X,'e-mcp2');
  X=makeEnv('e-mcp3'); const b3='haz en Blender un robot low-poly con un ciclo de caminar y expórtalo a assets/robot.glb'; go(X,b3); go(X,'añade el MCP de blender'); go(X,'/mcp'); go(X,b3); go(X,'carga assets/robot.glb en el visor con su animación'); done(X,'e-mcp3');
  X=makeEnv('e-modelo'); ['/model haiku','/effort low','¿qué hace este proyecto?','/model opus','/effort high','/usage'].forEach(t=>go(X,t)); done(X,'e-modelo');
  // rewind solo deshace ediciones de Claude: el commit y el borrado de __pycache__ se quedan
  X=makeEnv('e-deshacer'); go(X,'arregla el bug'); go(X,'haz commit'); go(X,'borra la carpeta __pycache__'); rewindTo(X,0);
  console.assert(/Corrige/.test(git(X,['log']))&&!Object.keys(X.fs).some(k=>k.startsWith('__pycache__'))&&!FIX.test(X.fs['tareas.py']),'lab: rewind no deshace commits ni comandos');
  X=makeEnv('e-comando'); go(X,'crea un comando /revisar en .claude/commands/revisar.md que revise el archivo que le pase, sin cambiar nada'); go(X,'/revisar tareas.py'); done(X,'e-comando');
  X=makeEnv('e-comando'); X.fs['nota.md']='x\n'; termRun(X,'git switch -c otra'); termRun(X,'git switch main'); console.assert(X.fs['nota.md']==='x\n','lab: git switch no borra archivos sin confirmar');
  X=makeEnv('e-mencion'); X.fs['test_tareas.py']+='\ndef test_mio():\n    assert False\n'; console.assert(/test_mio no se ejecuta/.test(termRun(X,'python -m pytest')),'lab: pytest avisa de los tests que no ejecuta');
  X=makeEnv('e-mcp3'); go(X,'añade el MCP de blender'); ccSend(X,b3); ccAnswer(X,'2','Always allow'); console.assert(!X.pend&&X.fs['assets/robot.glb']!=null,'lab: Always allow en MCP no vuelve a preguntar');
  X=makeEnv('e-rewind2'); go(X,'añade una función eliminar con su test'); go(X,'añade prioridad a las tareas'); go(X,'/rewind'); done(X,'e-rewind2');
  X=makeEnv('e-clear'); go(X,'/context'); go(X,'/clear'); go(X,'añade una función eliminar con su test'); go(X,'/resume'); go(X,'/resume 1'); done(X,'e-clear');
  X=makeEnv('e-ponytail'); go(X,'/plugin install ponytail'); console.assert(!X.plugins.size&&X.f.has('pluginInChat'),'lab: en el chat no se instalan plugins');
  termRun(X,'claude plugin marketplace add DietrichGebert/ponytail'); termRun(X,'claude plugin install ponytail@ponytail'); ['/ponytail full','/ponytail-audit','arregla 1'].forEach(t=>go(X,t)); done(X,'e-ponytail');
  X=makeEnv('e-frontend'); go(X,'rediseña la página de inscripción'); rewindTo(X,null); termRun(X,'claude plugin install frontend-design@claude-plugins-official'); go(X,'rediseña la página de inscripción'); done(X,'e-frontend');
  X=makeEnv('e-impeccable'); termRun(X,'claude plugin install impeccable@impeccable'); console.assert(!X.plugins.size,'lab: impeccable necesita antes su marketplace');
  termRun(X,'claude plugin marketplace add pbakaus/impeccable'); termRun(X,'claude plugin install impeccable@impeccable');
  ['/impeccable','/impeccable critique index.html','/impeccable audit index.html'].forEach(t=>go(X,t)); console.assert(!X.f.has('imp:auditOk')&&/contraste del botón 3,9:1/.test(X.chat.at(-1).a),'lab: el audit encuentra el contraste del botón');
  ['/impeccable polish index.html','/impeccable audit index.html'].forEach(t=>go(X,t)); done(X,'e-impeccable');
  X=makeEnv('e-grill'); go(X,'/grill-me quiero añadir una fecha límite'); console.assert(!X.f.has('grill:start'),'lab: grill-me necesita el plugin');
  termRun(X,'claude plugin install mattpocock-skills@claude-plugins-official'); go(X,'/grill-me quiero añadir una fecha límite a las tareas'); ['sí','sí','solo la fecha, sin aviso de vencida','ok','sí'].forEach(t=>go(X,t)); done(X,'e-grill');
  console.assert(/sin aviso de vencida/.test(X.fs['docs/plan.md']||''),'lab: el plan recoge tus decisiones');
  X=makeEnv('e-agentes'); ['/context','usa tres subagentes en paralelo para revisar tareas.py, test_tareas.py y README.md','/context','en paralelo, un subagente para cada tarea: arregla el bug de completar y añade un ejemplo de uso al README'].forEach(t=>go(X,t)); done(X,'e-agentes'); }
try{ selfTest(); }catch(e){ console.error('lab selfTest',e); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',initUI); else initUI();
})();

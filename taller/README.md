# Taller: un proyecto nuevo con Claude Code

Material de la [unidad 13](https://jc-csl.github.io/Apuntes_interactivos_Claude_code/#u13): crear unos **apuntes interactivos de Ansible** desde una carpeta vacía.

| Carpeta | Qué es | Qué haces con ella |
|---|---|---|
| [proyecto-nuevo/](proyecto-nuevo/) | Skill **personal** `/proyecto-nuevo`, con sus plantillas. Lee tus documentos, pregunta lo que falta y escribe CLAUDE.md y el plan. | En el taller se crea pegando un texto en el chat (paso 2). También puedes copiar esta carpeta a `~/.claude/skills/`. |
| [ejemplo-ansible/](ejemplo-ansible/) | `README.md` y `docs/requisitos.md` de los apuntes de Ansible. | Los copias en tu carpeta en el paso 6, antes de `/proyecto-nuevo`. |

## Copiar el README y los requisitos (paso 6)

Desde la carpeta de tu proyecto.

**PowerShell (Windows)**

```powershell
$u="https://raw.githubusercontent.com/jc-csl/Apuntes_interactivos_Claude_code/main/taller/ejemplo-ansible"
mkdir docs
curl.exe -o README.md "$u/README.md"
curl.exe -o docs/requisitos.md "$u/docs/requisitos.md"
```

**Bash (Linux, macOS, WSL)**

```bash
u=https://raw.githubusercontent.com/jc-csl/Apuntes_interactivos_Claude_code/main/taller/ejemplo-ansible
mkdir -p docs
curl -o README.md $u/README.md
curl -o docs/requisitos.md $u/docs/requisitos.md
```

## Otra forma de instalar la skill: copiar la carpeta

```bash
git clone https://github.com/jc-csl/Apuntes_interactivos_Claude_code.git ~/apuntes-claude
mkdir -p ~/.claude/skills
cp -r ~/apuntes-claude/taller/proyecto-nuevo ~/.claude/skills/
```

Comprueba en una conversación nueva de Claude Code: `/skills` debe listar **proyecto-nuevo**.

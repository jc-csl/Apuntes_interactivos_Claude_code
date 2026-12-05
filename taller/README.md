# Taller: un proyecto nuevo con Claude Code

Material de la [unidad 13](https://jc-csl.github.io/Apuntes_interactivos_Claude_code/#u13): crear desde cero unos **apuntes interactivos de Ansible**.

| Carpeta | Qué es | Qué haces con ella |
|---|---|---|
| [proyecto-nuevo/](proyecto-nuevo/) | Skill **personal** `/proyecto-nuevo`: te entrevista y escribe README, requisitos, CLAUDE.md y plan. Trae sus plantillas. | La copias **una vez** a `~/.claude/skills/` y vale para todos tus proyectos. |
| [ejemplo-ansible/](ejemplo-ansible/) | El proyecto Ansible ya documentado: el resultado que buscamos, con la skill del proyecto `/nuevo-tema`. | Compara con lo que genera Claude. Si vas justo de tiempo, copia sus archivos. |

## Instalar la skill (una vez por equipo)

**PowerShell (Windows)**

```powershell
git clone https://github.com/jc-csl/Apuntes_interactivos_Claude_code.git $HOME\apuntes-claude
New-Item -ItemType Directory -Force $HOME\.claude\skills | Out-Null
Copy-Item -Recurse -Force $HOME\apuntes-claude\taller\proyecto-nuevo $HOME\.claude\skills\
```

**Bash (Linux, macOS, Git Bash, Codespaces)**

```bash
git clone https://github.com/jc-csl/Apuntes_interactivos_Claude_code.git ~/apuntes-claude
mkdir -p ~/.claude/skills
cp -r ~/apuntes-claude/taller/proyecto-nuevo ~/.claude/skills/
```

Comprueba en una conversación nueva de Claude Code: `/skills` debe listar **proyecto-nuevo**.

## Plan B: copiar el ejemplo ya hecho

Desde la carpeta de tu proyecto:

```bash
cp -r ~/apuntes-claude/taller/ejemplo-ansible/. .                  # Bash
```

```powershell
Copy-Item -Recurse -Force $HOME\apuntes-claude\taller\ejemplo-ansible\* . ; Copy-Item -Recurse -Force $HOME\apuntes-claude\taller\ejemplo-ansible\.claude .   # PowerShell
```

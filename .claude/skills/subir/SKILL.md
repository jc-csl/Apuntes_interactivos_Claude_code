---
name: subir
description: Guarda los cambios y actualiza el repositorio remoto de GitHub
  (commit, fusión con lo que haya en GitHub y push). Úsala cuando pidan subir, publicar,
  actualizar GitHub o hacer push.
argument-hint: "[mensaje de commit opcional]"
---
Actualiza GitHub con los cambios locales. Responde en español.

1. **Mira el estado**: `git status --short`, `git branch --show-current`
   y `git remote -v`. Si no hay remoto `origin`, para y explica cómo añadirlo.
2. **Resume los cambios** en 2–4 líneas (`git diff --stat` y lo esencial del diff).
   No incluyas archivos con secretos (`.env`, claves, credenciales): avisa y déjalos fuera.
3. **Propón el mensaje de commit** en español, corto, en la línea de los commits
   anteriores (`git log --oneline -5`). Si me pasan un mensaje ($ARGUMENTS), úsalo.
4. **Espera mi visto bueno** antes de hacer nada que cambie el repositorio.
5. **Commit**: `git add` de los archivos del cambio y `git commit`.
   Si no hay nada que confirmar, sáltate este paso.
6. **Compara con GitHub**: `git fetch origin` y
   `git rev-list --left-right --count HEAD...origin/<rama>` (local · remoto).
   - Remoto en 0: no hay nada nuevo en GitHub, sigue al paso 7.
   - Remoto por delante: dime cuántos commits y cuáles (`git log --oneline HEAD..origin/<rama>`)
     y fusiónalos con `git merge --no-edit origin/<rama>`.
   - Si la fusión da conflictos, para, enséñame los archivos y las partes en conflicto
     y no los resuelvas sin preguntar. Para cancelar: `git merge --abort`.
7. **Sube**: `git push`. Si la rama no tiene upstream, `git push -u origin <rama>`.
8. **Comprueba**: `git status` debe decir que la rama está al día con `origin`.
   Termina con el último commit y el enlace al repositorio.

Nunca uses `--force`, `reset --hard` ni `--no-verify`.

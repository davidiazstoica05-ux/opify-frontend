# Apellidos obligatorios y pantalla de detalle de usuario

- Autor: David (`davidiazstoica05-ux`)
- Fecha: 2026-12-19
- Herramienta: Claude Code (exportación de la conversación; las salidas de las herramientas se omiten)

---

## 🧑 David

Toma el rol de un experto en Java. 
Busca todos las partes del codigo donde apellidos esta tratado como opcional y pasalo a obligatorio

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos; ls; grep -rniE 'apellido' . --exclude-dir={node_modules,target,build,dist,.angular,.git,.dart_tool} -I | cut -c1-220`

</details>

## 🤖 Claude

Editar el perfil ya exige apellidos. Siguen siendo opcionales en el registro, en el CRUD de usuarios del admin, en la entidad y en el front, así que reviso esos archivos.

<details><summary>Acciones de la IA (4)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend; B=src/main/java/com/salesianostriana/dam/opify; cat $B/dto/auth/RegisterRequest.java $B/dto/usuario/UsuarioRequest.java $B/model/Usuario.jav`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app; cat core/models/auth.ts core/models/usuario.ts pages/registro/registro.{ts,html,spec.ts} pages/admin/formulario-usuario/formulario-u`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend; cat src/main/resources/*.properties; grep -n apellido -i src/main/resources/carga-inicial.json; grep -rn 'carga-inicial' src/main; sed -n 1,`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java; grep -rnE -A4 'Usuario\.builder\(\)' . | grep -vE 'DataSeed|UsuarioService|AuthService'; grep -rn 'nombre(' . | grep -i admin`

</details>

## 🤖 Claude

Además, `CargaInicial` y `CargaDemo` crean usuarios sin apellidos. Si la columna pasa a ser obligatoria sin corregirlos, el arranque en producción fallaría.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/config; sed -n 100,135p CargaDemo.java; grep -n -B3 -A3 'crearUsuario\|usuario(' CargaDemo.java `
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/optify-backend/src/main/java/com/salesianostriana/dam/opify/config; grep -n 'crearSiNoExiste(' CargaDemo.java`

</details>

## 🤖 Claude

Ahora aplico los cambios en el back, el front, los tests y la documentación.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos && cat > /tmp/claude-1000/s/880817620047/scratchpad/ap.py <<'EOF' ⏎ def sub(f, a, b): ⏎     s = open(f, encoding='utf-8', newline='').read() ⏎     assert s.`

</details>

## 🤖 Claude

El back pasa. En el front quedan dos specs que no envían apellidos o los ponen a `null`, así que los actualizo.

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app; sed -n 75,95p core/auth/auth-service.spec.ts; sed -i '44s/apellidos: null,/apellidos: '\''García'\'',/' pages/admin/panel-admin/pane`

</details>

## 🤖 Claude

`apellidos` ya es obligatorio en todo el código. Los tests del back pasan, y los del front también (85 de 85).

**Back**
- El registro y el alta y edición de usuarios por el admin llevan `@NotBlank`. Editar el perfil ya lo tenía.
- La columna de `Usuario` es `nullable = false`.
- `UsuarioService` ya no convierte los apellidos vacíos en `null`; he quitado el método `limpiar`.
- He actualizado `docs/API.md` y los tests, y añadido uno para el registro sin apellidos.

**Front**
- Los formularios de registro y de usuario del admin exigen el campo, y he quitado el «(opcional)».
- En los modelos, `apellidos` pasa a ser `string` en las peticiones y en la respuesta.
- He adaptado los specs y añadido el test «exige los apellidos».

**Datos iniciales**
`CargaInicial` y `CargaDemo` creaban usuarios sin apellidos, así que habrían fallado al arrancar. Les he puesto valores que me he inventado; cámbialos si quieres otros:

| Usuario | Apellidos |
|---|---|
| admin | Opify |
| user | Demo |
| lucia | García |

**Si ya tienes una base de datos en producción**, Hibernate con `ddl-auto=update` no añade el `NOT NULL` a una columna existente, y los usuarios sin apellidos seguirán a `null`. Puedes arreglarlo así, sustituyendo `'-'` por lo que prefieras:

```sql
UPDATE usuario SET apellidos = '-' WHERE apellidos IS NULL OR trim(apellidos) = '';
ALTER TABLE usuario ALTER COLUMN apellidos SET NOT NULL;
```

En desarrollo no tienes que hacer nada, porque H2 se crea de cero en cada arranque.

El cambio toca el registro y el panel de admin, así que conviene que avises al equipo si esas partes son de otros compañeros.

## 🧑 David

La pantalla de detalle usuario hazlo exactamente igual que la A15

<details><summary>Acciones de la IA (6)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos; grep -rhoE 'https://(www\.)?figma\.com/[^ )"`>]+' . --exclude-dir={node_modules,target,dist,.angular} | sort | uniq -c; grep -rn 'A15' . --exclude-dir={nod`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos; grep -rnE 'figma\.com|fileKey|figma' -i . --exclude-dir={node_modules,target,dist,.angular} | grep -iE 'figma\.com|fileKey|design/' | cut -c1-260 | head -3`
- **Bash** `grep -rhoE 'figma\.com/(design|file|make|proto)/[A-Za-z0-9]{10,}[^ "\\)]*' ~/.claude/projects/*repo-proyectos* 2>/dev/null | sort | uniq -c | head`
- **ToolSearch** 
- **Skill** 
- **mcp__claude_ai_Figma__create_session** 

</details>

## 🤖 Claude

Ya tengo el archivo del Figma; ahora busco en él la pantalla A15.

<details><summary>Acciones de la IA (3)</summary>

- **mcp__claude_ai_Figma__get_metadata** 
- **Bash** `f=/home/daviddiaz/.claude/projects/-home-daviddiaz-Proyectos-repo-proyectos/f581e696-eb3b-4a22-bf0d-3c2a79f8469e/tool-results/mcp-claude_ai_Figma-get_metadata-zfvlcqnhuvql.txt; jq -r '.[].text' $f | g`
- **mcp__claude_ai_Figma__get_design_context** 

</details>

## 🤖 Claude

El diseño muestra KPIs y una tabla de realizaciones que la pantalla actual no tiene. Miro qué datos da el back y qué componentes del front puedo reutilizar.

<details><summary>Acciones de la IA (9)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos; grep -niE 'realizacion|/admin/' optify-backend/docs/API.md | cut -c1-300; B=optify-backend/src/main/java/com/salesianostriana/dam/opify; ls $B/controller $`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos; B=optify-backend/src/main/java/com/salesianostriana/dam/opify; ls $B/controller $B/dto/realizacion $B/dto/admin 2>/dev/null; cat $B/dto/realizacion/Realiza`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src; ls app/shared app/core/services app/pages/admin/*/ styles; cat app/core/models/realizacion.ts app/pages/admin/panel-admin/panel-admin.{t`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src; cat styles/_tokens.scss; sed -n 150,330p styles.scss`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app; cat core/services/historial-realizaciones.ts core/services/realizaciones.ts core/services/usuarios.ts pages/admin/realizaciones-admi`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app; cat pages/admin/realizaciones-admin/*.{ts,html} shared/paginador/*.{ts,html} core/services/usuarios.ts; grep -rn 'interface PageResp`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos; B=optify-backend/src/main/java/com/salesianostriana/dam/opify; cat $B/controller/RealizacionHistorialController.java; cat $B/service/*Historial*.java; cd o`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos/opify-frontend/src/app; cat pages/user/resultado/resultado.{ts,html}; grep -n -B8 -A6 "path: 'admin'\|path: 'app'\|canActivate" app.routes.ts | head -60`
- **Bash** `cat > pages/admin/detalle-usuario/detalle-usuario.ts <<'EOF' ⏎ import { DatePipe, DecimalPipe, registerLocaleData } from '@angular/common'; ⏎ import localeEs from '@angular/common/locales/es'; ⏎ impor`

</details>

## 🤖 Claude

La pantalla de detalle de usuario ya sigue el diseño A15 del Figma. Los tests pasan (86 de 86) y el build compila, pero **no la he visto en un navegador**, así que no la he comparado visualmente con el Figma.

**Lo que tiene ahora**
- La cabecera, con la ruta «Usuarios / Detalle», el nombre, «@usuario · email» y los botones Eliminar y Editar.
- La tarjeta «Datos de la cuenta» a la izquierda, con los ocho campos.
- Los tres indicadores: realizaciones, nota media y tiempo total.
- La tabla de realizaciones, con la nota en verde o rojo y el botón del ojo.

**Decisiones que he tomado porque el diseño no las define**
- La nota media y el tiempo total cuentan solo los tests finalizados.
- La nota sale en verde a partir de 5.
- Un test en curso aparece como «En curso» y sin botón del ojo.
- Si hay más de 10 realizaciones, aparece el paginador.

**Cambios fuera de esta pantalla**
- Para que el ojo funcione, he añadido la ruta `/admin/realizaciones/:id`, que reutiliza la pantalla de corrección del usuario.
- En esa pantalla, el admin ve «Volver a usuarios» y «(respuesta marcada)» en lugar de «Volver al catálogo» y «(tu respuesta)».

**Lo que no he tocado**
El menú lateral y los márgenes de la página son comunes a toda la app. Puede que no coincidan al píxel con el Figma; por ejemplo, el margen lateral es de 48 px y en el diseño es de 40.

## 🧑 David

genera los commits de cada uno y pushu

<details><summary>Acciones de la IA (1)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos; for r in optify-backend opify-frontend; do echo "== $r"; git -C $r status -sb; git -C $r diff --stat; git -C $r log --oneline -6; git -C $r remote -v; git `

</details>

## 🤖 Claude

Hago un commit por cambio y por repo (apellidos en los dos, A15 solo en el front), en la rama actual `feature/HU-09-gestion-usuarios`.

<details><summary>Acciones de la IA (2)</summary>

- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos ⏎ T='Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>' ⏎ git -C optify-backend commit -q -m "feat: apellidos obligatorio en registro, alta y edició`
- **Bash** `cd /home/daviddiaz/Proyectos/repo-proyectos ⏎ T='Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>' ⏎ git -C optify-backend commit -q -m "feat: apellidos obligatorio en registro, alta y edició`

</details>

## 🤖 Claude

He hecho los commits y los he subido a `feature/HU-09-gestion-usuarios` en los dos repos.

| Repo | Commit | Mensaje |
|---|---|---|
| Back | `cc174b7` | feat: apellidos obligatorio en registro, alta y edición de usuarios |
| Front | `88d95c4` | feat: apellidos obligatorio en registro y formulario de usuario |
| Front | `c1626d4` | feat: A15 detalle de usuario como en el Figma, con cifras y realizaciones |

No he abierto ningún pull request. El commit de A15 incluye la ruta nueva del admin y el cambio en la pantalla de corrección, así que conviene mencionarlo cuando lo abras.

# 7 · Forma de trabajar

El código es la mitad del proyecto. La otra mitad es cómo se decide, se comprueba y se deja escrito. Así se trabajó en este repositorio.

## 7.1 · Dónde se deja escrito

- **`README.md`: cómo se usa.** Los comandos, cómo editar el contenido, cómo se publica, lo pendiente y los créditos.
- **`CLAUDE.md`: cómo se escribe el código.** Reglas de estilo y de mensajes de commit. Lo leen las personas y también los asistentes de IA que trabajan en el repo. Si una regla cambia, se cambia aquí.
- **El historial de Git: por qué se hizo así.** Cada commit explica en su cuerpo qué cambia y por qué. Cuando alguien pregunta "¿por qué se hizo así?", la respuesta está en `git log` o `git blame`.

Dos decisiones del proyecto, con su motivo:

| Decisión | Motivo |
|---|---|
| En la app, los enlaces internos terminan en `index.html`. | Capacitor sirve el `index.html` de la raíz para rutas sin extensión. Es el arreglo más pequeño y no toca la web. |
| Los enlaces externos se abren en el navegador del sistema, sin `@capacitor/browser`. | Capacitor ya lo hace solo en Android e iOS: una dependencia menos. |

## 7.2 · Pasos pequeños

- Un cambio = una idea. Antes de hacerlo, explícalo en una frase sencilla.
- Commits pequeños con un mensaje que diga **qué** y **por qué**. Si añades una dependencia, explica en el commit por qué hace falta.
- Lo que no entra en la fase actual no se "deja preparado": se anota como pendiente.
- Lo que no puedes verificar no se publica. Ejemplo: si un dato no se puede comprobar o descargar, la página muestra un aviso en vez de una cifra inventada.

## 7.3 · Verificar antes de dar algo por hecho

Los tests automáticos (`tests/`) cubren `src/lib` y los componentes con lógica. GitHub Actions los pasa en cada pull request (`.github/workflows/ci.yml`). Lo demás se verifica a mano:

1. `npm run check`: 0 errores.
2. `npm test`: todos en verde. Si arreglas un fallo, primero escribe el test que lo reproduce.
3. `npm run build`: la web compila. Mira los avisos.
4. `npm run check:csp`: nada de lo construido lo bloquea la Content-Security-Policy (un script o estilo en línea sin su hash).
5. Abre el resultado (`npm run preview`) y míralo de verdad: escritorio y móvil, modo claro y oscuro, los 5 idiomas.
   Si tocas la barra superior, prueba sus menús en móvil (no hay tests de navegador): Escape y pulsar fuera cierran el menú; con un grupo abierto, Escape cierra solo el grupo y la segunda vez el menú.
6. Si el cambio toca la app: `npm run app:build`, `npm run check:app-links` (cada enlace interno lleva a un archivo) y prueba en modo avión.
7. Si el cambio toca a la web y a la app (enlaces, `<head>`, CSS de la barra), comprueba las dos.
8. Después de publicar, abre la web publicada. Un workflow en verde no garantiza que la web esté bien (capítulo 5).

Cuando no puedas probar algo (por ejemplo, iOS sin Mac), dilo y anótalo como pendiente. "Debería funcionar" no es una verificación.

## 7.4 · Leer el código de las herramientas

Dos de los problemas más serios del proyecto se resolvieron leyendo código ajeno, no adivinando:

- El bucle de la app: leyendo cómo sirve Capacitor las rutas (`node_modules/@capacitor/android/…/WebViewLocalServer.java`).
- Los enlaces externos: leyendo cómo los trata Capacitor, se vio que no hacía falta ningún plugin.

Cuando una herramienta se comporta raro, busca su código en `node_modules/` antes de añadir parches.

## 7.5 · Lista final para un proyecto como este

- [ ] Astro estático (`output: 'static'`, `trailingSlash: 'always'`), `npm run check` limpio.
- [ ] Idiomas en `ui.ts`, que también lee `astro.config.mjs`, con prefijo para todos.
- [ ] Contenido en una colección con esquema y `key` común entre idiomas.
- [ ] Textos de interfaz tipados contra el idioma principal.
- [ ] Todos los enlaces internos con funciones; archivos de `public/` con `asset()`.
- [ ] Fuentes e imágenes locales; ningún recurso de otra web.
- [ ] Workflow de GitHub Pages, Pages activado, ruta base correcta (¡mayúsculas!), `noindex` en la vista previa.
- [ ] Capacitor con `webDir: 'dist'`, build de app con `--mode app`, enlaces a `index.html`.
- [ ] Icono y splash generados desde SVG; márgenes `safe-area` para la muesca.
- [ ] Probado en modo avión en un teléfono real.
- [ ] `README.md` y `CLAUDE.md` al día; cada decisión explicada en su commit.

## Ejercicio final

Añade un idioma nuevo (por ejemplo, portugués) a tu proyecto siguiendo el capítulo 3, y explica la decisión en el cuerpo del commit.

**Comprobación:** `npm run check` y `npm test` sin errores, el selector de idioma muestra "PT", todas las páginas existen en `/pt/…`, la web publicada y la app sin conexión las muestran, y el commit dice qué cambia y por qué.

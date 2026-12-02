# CMS-Frontend · SolusBlog

Parte de **interfaz** del proyecto SolusBlog (CMS en Python + blog técnico de soluciones a errores de Windows).
El backend (API en FastAPI, base de datos, generación y despliegue) vive en el repositorio
[Proyecto_CMS](https://github.com/crisrojasVS/Proyecto_CMS).

## Contenido

| Carpeta | Qué es |
|---|---|
| `frontend/admin/` | Panel de administración en HTML, CSS y JavaScript plano: acceso con clave, dashboard, publicaciones, editor Markdown, generar y subir, modal de borrado. |
| `astro-site/` | Sitio público con **Astro**: landing personal, blog SolusBlog con buscador por código de error, guías con comentarios, categorías y registro/login de usuarios. |

## Requisitos

- Node.js 20+ y npm (para el sitio Astro).
- La API del CMS en ejecución (el panel y el sitio la consumen por `/api/...`).

## Sitio público (Astro)

```bash
cd astro-site
npm install
npm run build        # genera dist/
```

El contenido de las guías se lee de `astro-site/src/data/site.json`, que **genera el CMS** al publicar (en este repositorio solo hay un archivo vacío de ejemplo).
Variables opcionales de build: `ASTRO_BASE`, `ASTRO_OUT`, `PUBLIC_API_URL`, `PUBLIC_METRICS_URL`, `PUBLIC_BEACON_KEY`.

## Panel de administración

Son archivos estáticos. El CMS los sirve en `/admin/` y usa la cabecera `X-Admin-Key` para autenticar. Incluye una copia local de `markdown-it` para la vista previa del editor.

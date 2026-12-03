# SolusBlog · Frontend

Interfaz del CMS SolusBlog (guías para errores de Windows 11), hecha con React, Vite y TypeScript.
Solo habla con la API del CMS. El backend está en [crisrojasVS/CMS](https://github.com/crisrojasVS/CMS).

## Qué incluye

| Quién | Pantallas |
|---|---|
| Cualquiera | Guías, detalle de guía, inicio de sesión y registro |
| Usuario | Mis publicaciones, escribir y comentar |
| Administrador | Dashboard con analíticas, publicaciones, editor, generar y subir, pendientes, comentarios, usuarios y landing |

El sitio público (Astro) no está aquí: lo genera el backend y se sube con el botón **Subir**.

## Correr en tu PC

Necesitas Node.js 22 o superior y la API del CMS corriendo en el puerto 8000.

```powershell
npm install
```

```powershell
npm run dev
```

Abre <http://localhost:5173>. Si la API está en otra dirección, copia `.env.example` como `.env`
y cambia `VITE_API_URL`.

## Vercel

1. Importa este repositorio (Framework: **Vite**).
2. Agrega la variable `VITE_API_URL` con la dirección HTTPS de la API, sin `/api` ni `/` final.
3. En el backend, pon la URL del panel en `APP_URL` y `CORS_ORIGINS`.

Las direcciones del despliegue actual están en [DEPLOY.md](DEPLOY.md).

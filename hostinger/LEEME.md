# Fogo e Leña en Hostinger (app + sincronización)

Todo queda en tu dominio, con https: la app instalable y el servicio que sincroniza celulares, cocina, bar y caja.

## Qué necesitas
Un hosting con **PHP 8+ y MySQL** (los planes Premium/Business de "Web hosting" lo traen). Un VPS también sirve.

## Pasos (≈15 min)
1. **Base de datos**: hPanel → *Bases de datos → Administración MySQL* → crea una base y un usuario. Anota **nombre, usuario y clave**.
2. **Sube la app**: *Administrador de archivos → public_html* → sube `fogo-e-lena-sitio.zip` y *Extraer* ahí mismo (que `index.html` quede dentro de `public_html`).
3. **Sube el servicio**: crea la carpeta `public_html/api` y copia dentro `kv.php`, `config.sample.php` y `.htaccess` (la carpeta `api` de este paquete).
4. **Configura**: en `public_html/api`, renombra `config.sample.php` → `config.php` y complétalo (base, usuario, clave y una `api_key` larga inventada por ti).
5. **Conecta la app**: abre `public_html/config.json` y déjalo así (con tu dominio y la misma `api_key`):
   ```json
   { "backend": "php", "url": "https://TU-DOMINIO.cl/api/kv.php", "key": "LA-MISMA-api_key" }
   ```
6. **Prueba**: abre `https://TU-DOMINIO.cl/api/kv.php?ping=1` → debe responder `{"ok":true,...,"config":true}`. Luego abre la app: arriba aparece el punto **● En línea**.
7. En cada celular/tablet/PC abre `https://TU-DOMINIO.cl` e **Instala** la app.

## Notas
- La primera vez que un aparato se conecta con la nube vacía, sube sus datos (incluidos los de ejemplo). Después, usa *Panel propietaria → Borrar datos de ejemplo*.
- Sin internet la app sigue funcionando y sube los cambios al volver.
- La `api_key` está también en `config.json`, que es público: frena a curiosos, **no es seguridad fuerte**. Antes de operar con datos sensibles conviene agregar login real.
- Si cambias de servidor (Supabase ↔ Hostinger), cada aparato parte de cero y baja lo que haya en el nuevo.
- Copias de seguridad: hPanel → Bases de datos → *phpMyAdmin → Exportar* la tabla `kv`.

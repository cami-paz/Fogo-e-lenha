# Fogo e Leña

Sistema de operación para restaurantes: **garzones (móvil), cocina, bar, caja, inventario, recetas, combos, gastos/sueldos, reportes de utilidad y usuarios con permisos por vista**.
React 18 + Vite + Tailwind + React Router. Los datos de esta versión demo viven en el navegador (localStorage).

## Entrar
**Propietaria:** `cami` · PIN `9999` (cámbialo en Usuarios). **Administrador:** `admin` · `1234`. Otras cuentas demo en el login ("Ver cuentas de demostración"): ana/1111 (garzón), cocina/3333, bar/4444, caja/5555, bodega/6666.

## Instalar como app (celular y computador)
Es una **PWA**: una vez publicada en una dirección https, se instala desde el navegador y funciona también sin internet.
- **Android (Chrome):** botón **Instalar** de la app, o menú ⋮ → Instalar app.
- **iPhone (Safari):** Compartir → Añadir a pantalla de inicio.
- **Computador (Chrome/Edge):** ícono ⊕ en la barra de direcciones.

## Qué trae
- **Mesas**: estado en vivo (libre, ocupada, listo, cuenta), filtros y **juntar mesas** (varias mesas = un menú, un pedido y una cuenta; al pagar se separan solas).
- **Pedido**: comensales, notas por plato, alerta de **duplicado** ("¿nuevo o recordatorio?") con botón **⚡ Apurar** que avisa a cocina/bar.
- **Cocina y bar**: lotes por producto, colores por tiempo de espera, notas y avisos de apurar.
- **Cuenta y pago**: cualquier garzón abre la mesa, ve el total, cobra y termina en **"Pago finalizado"** con comprobante imprimible (80 mm). Propina y dividir cuenta.
- **Cancelar / cambiar**: en cada mesa, cada producto tiene los botones *Cambiar* y *Cancelar* (con motivo y confirmación), más *Cancelar pedido completo*. Cocina/bar reciben un aviso rojo; lo no iniciado vuelve al inventario; las cancelaciones salen en Reportes.
- **Juntar mesas**: tocando las mesas en pantalla o acercando el celular al tag NFC de cada una (Chrome en Android).
- **Código de barras**: cada producto del menú puede tener un código; en Caja (y en Mesa) se escanea con lector USB/Bluetooth ("teclea" el código y envía Enter) o con la **cámara** del celular (Chrome Android usa el lector del sistema; en otros navegadores, ZXing). La cámara pide https.
- **Preparado**: cuando cancelan algo que cocina/bar ya hizo, ellos eligen *Entendido* (se cierra) o *Preparado* (queda 20 min disponible y sale ya listo si otra mesa pide lo mismo).
- **Zonas y cocinas**: restaurante, terraza y gelatería; cada zona va a su cocina (restaurante+terraza → Cocina restaurante, gelatería → Cocina gelatería). Se configura en `#/mesas-nfc`.
- **Buffet por peso**: peso × precio por kilo (con tara); el precio lo edita la administración. El peso se digita (la balanza directa queda para la siguiente etapa).
- **Panel de propietaria** (`#/propietario`): activa o apaga módulos (p. ej. Inventario) para el administrador. Solo la propietaria lo ve.
- **Caja**: venta rápida, cobro de cuentas, cierre del día. **Reportes**: ventas, utilidad, ticket por comensal, tiempos de cocina/bar, rotación de mesa.
- **Usuarios, roles y permisos por vista**, **menú y recetas**, **combos**, **inventario**, **gastos y sueldos**.

## Rutas
| Ruta | Vista |
|---|---|
| `#/mesas` · `#/mesa/5` · `#/listos` | Garzón (móvil) |
| `#/cocina` · `#/bar` · `#/caja` · `#/inventario` | Operación |
| `#/reportes` · `#/gastos` · `#/menu` · `#/combos` | Gestión |
| `#/mesas-nfc` | Links, QR y grabado de etiquetas NFC |
| `#/usuarios` · `#/roles` | Administrador |
| `#/propietario` | Solo propietaria |

## NFC: abrir directo la mesa
Cada mesa tiene un link: `https://TU-DOMINIO/#/mesa/5`. Se graba en una etiqueta NFC (NTAG213/215).
- Garzón con sesión → se abre su pedido de esa mesa.
- Sin sesión → pide login y después lo deja en **esa misma mesa**. "Mantener sesión en este dispositivo" evita volver a loguearse.
- Si el usuario no tiene la vista Garzón, ve "No tienes acceso".

Pasos: publica la app → en **Mesas y NFC** guarda la dirección final → graba cada etiqueta (botón "Grabar NFC" en Chrome Android, o la app gratuita *NFC Tools* → Escribir → URL) → prueba acercando el celular. **No cambies el dominio después de grabar** o habrá que regrabar todo. Sirve también el QR como respaldo.

## Desarrollo
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera dist/
```

## Publicar en GitHub Pages
**Opción A (recomendada, con computador):** crea el repo `fogo-e-lena`, sube este proyecto, Settings → Pages → Source **GitHub Actions**. Cada push a `main` publica en `https://TU-USUARIO.github.io/fogo-e-lena/`.

**Opción B (solo celular):** crea el repo, "Add file → Upload files", sube **los archivos del `fogo-e-lena-sitio.zip` ya descomprimidos** (son pocos y sin carpetas), y en Settings → Pages elige Source **Deploy from a branch** → `main` / `(root)`.

## Sincronización entre aparatos
La app lee `config.json` (junto a `index.html`) al abrir, así que el servidor se cambia sin recompilar:
- **Hostinger (PHP + MySQL):** guía paso a paso en `hostinger/LEEME.md` (`hostinger/api/kv.php`).
- **Supabase:** ejecutar `supabase/setup.sql` y poner `{ "backend": "supabase", "url": "https://xxxx.supabase.co", "key": "anon-key" }`.
- Sin configuración la app funciona solo en el aparato.

Arriba aparece un punto de estado (En línea / Sin internet / Sin nube). Cada pedido es una fila; si cocina y celular tocan el mismo pedido a la vez se mezclan las líneas (gana el estado más avanzado y lo cancelado queda cancelado). Sin internet sigue funcionando y sube los cambios al volver. Consulta cada 3 s con la app abierta. **Sin seguridad real todavía:** la clave del servicio viaja en `config.json` (público).

## Límites de la versión demo
- **Seguridad:** falta login real (Supabase Auth) y permisos en la base antes de operar con datos reales.
- Los PIN se guardan en el navegador: es solo demo, no es seguridad real.

- **Impresora y balanza:** hoy se imprime con el diálogo del navegador (ticket 80 mm); conexión directa a la impresora térmica y a la balanza queda para la siguiente etapa. Pendiente también: mapa de mesas y menú por zona.
- **Aviso de Android "Play Protect":** puede aparecer al instalar la PWA desde Chrome; usa *Añadir a pantalla de inicio* / *Crear acceso directo*.

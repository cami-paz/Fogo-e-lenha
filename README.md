# Fogo e Leña

Sistema de operación para restaurantes: **garzones (móvil), cocina, bar, caja, inventario, recetas, combos, gastos/sueldos, reportes de utilidad y usuarios con permisos por vista**.
React 18 + Vite + Tailwind + React Router. Los datos de esta versión demo viven en el navegador (localStorage).

## Entrar
Usuario `admin` · PIN `1234` (super administrador). Otras cuentas demo en el login ("Ver cuentas de demostración"): ana/1111 (garzón), cocina/3333, bar/4444, caja/5555, bodega/6666.

## Instalar como app (celular y computador)
Es una **PWA**: una vez publicada en una dirección https, se instala desde el navegador y funciona también sin internet.
- **Android (Chrome):** botón **Instalar** de la app, o menú ⋮ → Instalar app.
- **iPhone (Safari):** Compartir → Añadir a pantalla de inicio.
- **Computador (Chrome/Edge):** ícono ⊕ en la barra de direcciones.

## Qué trae
- **Mesas**: estado en vivo (libre, ocupada, listo, cuenta), filtros y **juntar mesas** (varias mesas = un menú, un pedido y una cuenta; al pagar se separan solas).
- **Pedido**: comensales, notas por plato, alerta de **duplicado** ("¿nuevo o recordatorio?") con botón **⚡ Apurar** que avisa a cocina/bar.
- **Cocina y bar**: lotes por producto, colores por tiempo de espera, notas y avisos de apurar.
- **Caja**: venta rápida, cobro de cuentas, cierre del día. **Reportes**: ventas, utilidad, ticket por comensal, tiempos de cocina/bar, rotación de mesa.
- **Usuarios, roles y permisos por vista**, **menú y recetas**, **combos**, **inventario**, **gastos y sueldos**.

## Rutas
| Ruta | Vista |
|---|---|
| `#/mesas` · `#/mesa/5` · `#/listos` | Garzón (móvil) |
| `#/cocina` · `#/bar` · `#/caja` · `#/inventario` | Operación |
| `#/reportes` · `#/gastos` · `#/menu` · `#/combos` | Gestión |
| `#/mesas-nfc` | Links, QR y grabado de etiquetas NFC |
| `#/usuarios` · `#/roles` | Solo super administrador |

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

## Límites de la versión demo
- **Datos por dispositivo:** garzón y cocina en aparatos distintos **no** se sincronizan todavía (sí entre pestañas del mismo aparato). Para usarlo de verdad en un local falta el siguiente paso: una base de datos en tiempo real (p. ej. Supabase), con modo sin conexión.
- Los PIN se guardan en el navegador: es solo demo, no es seguridad real.

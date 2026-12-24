# GeoReporte

Aplicación de incidencias urbanas para Android e iOS con Expo 58, React Native y TypeScript. Sin mapa ni servicios de dirección o clima. Los reportes no se envían a la municipalidad.

## Preparación

1. Usa Node 24 LTS y npm. En este equipo está instalada la versión 24.19 mediante nvm. Si no está activa, ejecuta `nvm use 24.19`. En PowerShell, si npm tiene problemas con el certificado del registro, ejecuta `$env:NODE_USE_SYSTEM_CA="1"` en esa terminal.
2. En Supabase, abre Authentication y comprueba que el proveedor Email y el registro de cuentas estén habilitados. No necesitas ejecutar SQL ni crear tablas.
3. Copia `.env.example` a `.env` con `Copy-Item .env.example .env`. Completa EXPO_PUBLIC_SUPABASE_URL con la URL HTTPS del proyecto, sin /rest/v1, y EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY con la clave publicable sb_publishable_... del mismo proyecto. Nunca uses la clave secreta ni service_role. Reinicia Metro tras configurar el archivo.
4. Ejecuta `npm install`. Inicia Pixel_8 desde Device Manager de Android Studio y comprueba que tenga internet. Ejecuta `npm run android`. Si el emulador no alcanza Metro por la red local, usa `npx expo start --localhost --android`. Usa Expo Go compatible con SDK 58. Para iOS usa Expo Go en iPhone o el simulador de Xcode en macOS.
5. Pulsa Crear cuenta e indica un correo y una clave de al menos 8 caracteres. Si Supabase solicita confirmar el correo, abre el enlace recibido y vuelve a la app para ingresar. Si el registro devuelve una sesión activa, entrarás directamente.

## Prueba en Pixel_8

- En los ajustes del AVD selecciona una cámara trasera virtual. En Extended Controls > Location envía un punto simulado. Concede permisos de cámara y ubicación precisa cuando se soliciten.
- Abre Nuevo. Prueba guardar en blanco. Completa título, descripción, categoría, prioridad y estado. Toma una foto o elígela de la galería. Verifica coordenadas y precisión. Sin foto ni ubicación no se guarda. Ante permisos denegados abre Ajustes, habilítalos y reintenta.
- Guarda, busca el título, filtra por estado y categoría, abre la ficha y cambia el estado. Comprueba los totales en Resumen y los accesos rápidos del menú.
- Sin cerrar la aplicación, corta tanto datos móviles como Wi-Fi. Edita un reporte y desliza la lista hacia abajo para releer SQLite. Recupera la conexión antes de cerrar sesión. Crea otra cuenta y verifica que su lista esté vacía. Regresa a la primera y comprueba la persistencia. Cancela y luego confirma el borrado.
- Para el video captura la ejecución real en el emulador. El guion está fuera del proyecto. No se implementa la parte D.

## Alcance y pruebas

La sesión vive en memoria. Tras reiniciar la app se necesita internet para ingresar. Supabase Auth gestiona las cuentas. SQLite separa los reportes por el identificador que devuelve la sesión. Las fotos comprimidas se guardan como texto base64 con el reporte. La lista se carga en memoria y se orienta a volúmenes pequeños. Borrar los datos de la app puede eliminar los reportes. No hay respaldo remoto ni sincronización.

- `npm run check` valida TypeScript.
- `npm test` comprueba las consultas con SQLite en memoria mediante Node 24 y el bloqueo de acceso sin configuración. No conecta con Supabase.
- `npx expo export --platform ios` genera el paquete JavaScript de iOS. La ejecución nativa requiere un dispositivo o simulador compatible.

Para entregar el código incluye los archivos fuente, package.json, package-lock.json, app.json, tsconfig.json, README.md, auth.ts, .gitignore y .env.example. Excluye .env, node_modules, .expo, .angular, www, dist, .gradle y carpetas de compilación.

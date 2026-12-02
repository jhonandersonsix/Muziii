# Versión 3 · sala en vivo · 21 de noviembre de 2026

- **Sala en vivo:** código de 4 letras + QR. Los alumnos entran desde el celular (`sala.html`), ven qué suena con su barra de avance, piden canciones (máximo 3 esperando), votan una vez por canción y mandan reacciones (🔥 😍 💃 👏 😂 🎉).
- **En la pantalla del profe:** quién está conectado (con su inicial), avisos de lo que pasa, reacciones que flotan por la pantalla y la hacen "latir" cuando llueven, y la sala se recupera sola si recargas.
- **Proyector:** muestra el código de la sala, las próximas 3 canciones con quién las puso y sus votos, y la actividad en vivo.
- **Fluidez:** la cola ya no se vuelve a dibujar entera en cada cambio. Las filas se deslizan a su nuevo lugar cuando cambian los votos, las nuevas entran deslizándose con un brillo, el contador de votos salta y el título de la canción nueva entra con un pequeño salto.
- **Votos:** total = votos desde la compu + un voto por alumno de la sala.
- Archivos nuevos: `sala.html`, `js/sala.js`, `js/services/room.js`, `js/services/transport.js`, `js/ui/live.js`, `css/live.css`, `css/sala.css`, `firebase-rules.json`.

# Cambios · 21 de noviembre de 2026

Arreglos de la auditoría (15 errores):

1. El cartel "Muzi está en silencio" ya no tapa el video mientras suena (`css/base.css`: `[hidden]` siempre oculta).
2. Si una canción (o todas) no se puede reproducir fuera de YouTube, se marca con ⚠ y Muzi pasa a la siguiente; si no queda ninguna, se detiene con un aviso en vez de reintentar sin fin.
3. Cuando la cola termina y alguien agrega una canción, empieza a sonar sola. Play después del final sigue con la nueva, no repite la última.
4. Aleatorio sin repetir termina cuando ya sonaron todas.
5. "Anterior" vuelve a la canción que de verdad sonó antes (también en aleatorio), y "Siguiente" ya no se salta la que dejaste.
6. El volumen se puede cambiar durante una mezcla.
7. Los atajos ignoran Ctrl/Cmd/Alt (Ctrl+P imprime, no abre el proyector) y Espacio sobre un botón activa ese botón.
8. "Sigue en la cola" y el "Sigue" del proyector muestran lo que de verdad va a sonar, también en aleatorio y con votos.
9. "🔥 Más votadas suenan primero" ahora es un modo que se prende y apaga, independiente del filtro. Hay una pausa de 2 s entre votos a la misma canción para que no se inflen con clics seguidos.
10. Celular: tocar una canción la reproduce; mantenerla presionada medio segundo permite arrastrarla para reordenar.
11. Al recargar la página se recuerda qué sonaba y qué ya sonó; play retoma esa canción.
12. Buscar o filtrar sin resultados muestra un mensaje.
13. Mientras se lee una playlist aparece un aviso con indicador de carga.
14. Botones de al menos 40 px en pantallas táctiles.
15. Quitar una canción o vaciar la cola tiene "Deshacer" durante 5 s.

## Versión 4 · Logo "MuZiii" vivo

- Nuevo logo **MuZiii** (M y Z menta, u amarilla, tres "i" rosa, amarilla y azul, borde blanco tipo sticker y sombra 3D). Está dibujado en código (SVG), así que se ve nítido en cualquier tamaño y no depende de fuentes.
- Aparece en: la intro, el menú lateral, el modo proyector y la pantalla del alumno (sala.html). También cambió el ícono de la pestaña (las tres "i").
- Animación e interacción (`js/ui/logo.js` + `css/logo.css`):
  - **Intro:** las letras caen una tras otra con rebote.
  - **Las tres "i" son un ecualizador:** bailan al ritmo cuando hay música y respiran suave en pausa.
  - **Sombra 3D que sigue al mouse** (en celular, a la inclinación del teléfono). El logo se gira un poco hacia donde está el cursor.
  - **Pasar el mouse por una letra** la hace saltar. **Tocar una letra** suena como un xilófono (cada letra es una nota).
  - **Clic en el logo:** ola de saltos y confeti. En el menú ya no recarga la página (antes cortaba la música): vuelve arriba.
  - Respeta "reducir movimiento" del sistema y se detiene cuando no está a la vista (no gasta batería).
- La intro dura 2,3 s (antes 1,5 s) para que se vea la caída del logo. Un toque la salta.

## Versión 6 · Logo MUZiii definitivo (solo el logo; la interfaz no cambia)

- Logo nuevo según la propuesta V1: M y Z turquesa, U blanca, tres "i" amarilla, rosa y blanca, con sombra 3D azul marino.
- Mantiene toda la animación de la versión 4: caída en la intro, "i" que bailan como ecualizador con la música, sombra 3D que sigue al mouse (o la inclinación del celular), letras que saltan y suenan al tocarlas, y ola + confeti al hacer clic.
- Ícono de la pestaña con las tres "i" en los nuevos colores.
- El resto de la interfaz (colores, tipografías, paneles) queda igual que antes.

## Versión 7 · Auditoría: orden de reproducción, filtros, QR y proyector

**Lo que pediste**
- **El orden ahora se respeta siempre.**
  - Sin votos: suena en el orden de la cola. Si tocas una del medio, después siguen las que vienen y luego las que quedaron atrás sin sonar (antes se saltaban).
  - Con "🔥 Más votadas suenan primero": la mezcla automática va a la que tiene más votos. Si empatan, desempatan las reacciones que recibió (😍💃👏…) y luego el orden de la cola.
  - "Ya sonaron" y "Por sonar" ya no se borran antes de tiempo (antes se reiniciaban al empezar la última canción).
- **Filtros ordenados y reales:** Todas · Por sonar · Ya sonaron · ❤ Me gusta, cada uno con su número.
  - "Por sonar" muestra las canciones exactamente en el orden en que van a sonar.
  - "Ya sonaron" muestra la más reciente arriba.
  - El número de cada fila es su turno (la siguiente lleva un 1 amarillo); las que ya sonaron llevan ✓.
  - "Más votadas suenan primero" ahora es un interruptor aparte: cambia el orden, no filtra.
- **QR grande:** botón "🔍 Mostrar QR en grande" (o clic en el QR, o tecla Q). Ocupa casi toda la pantalla con el código de la sala y los pasos. Se cierra con Esc o la ✕. El QR del panel y del proyector también son más grandes, y ahora se ven nítidos.
- **Proyector:** el título empieza debajo del logo y se achica si es largo (hasta 4-5 líneas), así que ya no choca con el logo. Probado en 1920×1080, 1366×768 y 1024×768.

**Otros errores que encontré y corregí**
- El botón con el ícono de onda era "Mezclar ya", pero no tenía texto. Ahora dice "Mezclar ya" y al pasar el mouse muestra cuál viene.
- Los títulos se limpian: sin "(Official Video)", "[Visualizer]", "(Letra)"… (se mantiene "feat.").
- Activar aleatorio con "Más votadas" encendido ahora avisa que mandan los votos.
- En celular y tablet, los botones miden al menos 44 px (más fáciles de tocar).
- El confeti ya no pasa por encima del QR grande.
- El filtro activo se ve bien desde que abres la página.

**Pruebas**: 26 pruebas automáticas con un YouTube simulado (orden, vueltas, votos, mezcla automática, filtros, QR y proyector en 3 tamaños de pantalla): todas pasan.

## Versión 8 · Intro de apertura súper dinámica

- **Montaje tipo videoclip:** al abrir, 7 tarjetas de colores cambian al ritmo (PIDE · VOTA · REACCIONA · MEZCLA · EN VIVO · SUENA · TU CLASE). Si ya hay canciones en la cola, aparecen sus portadas.
- **Logo gigante:** las tarjetas salen volando y cae el logo MUZiii enorme, con la frase "La playlist la ponen ustedes.".
- **Cursor propio:** un botón "▶ Entrar" sigue al mouse; sobre el logo cambia a "¡Tócame!" (el logo salta y suena).
- **Todo se inclina con el mouse** (efecto 3D), y hay un contador 00→100, la hora en vivo y "Clase en vivo".
- **Entrada:** con un clic (o Enter) la app se abre en un círculo que nace donde hiciste clic, y sus partes entran una tras otra.
- La primera vez dura unos 4 segundos; si recargas la página en la misma sesión, la intro es corta (1,7 s).
- En celular no hay cursor (se toca para entrar) y las tarjetas se adaptan. Si el equipo pide "menos movimiento", no aparece.

## v9 · Movimiento en toda la app (sin sonido de fondo)

Inspirado en el estilo de uncommondesign.group, pero con la línea gráfica de Muziii.

- **Cursor propio** (solo en computadora): un punto y una etiqueta que cambia según lo que señalas:
  "▶ Reproducir" en la cola, "🔥 Votar", "❤ Me gusta", "Mezclar ⏭", "🔍 Ampliar" en el QR, "Filtrar"…
  En los campos de texto vuelve el cursor normal. En celular y en modo proyector no aparece.
- **Scroll suave** con inercia en la columna central.
- **Portada que reacciona al scroll**: el título sube y se achica, la portada gira y se hace pequeña.
- **Cinta de palabras** (Pide · Vota · Reacciona · Mezcla…) en dos franjas inclinadas; corre sola,
  se acelera cuando haces scroll y cuando la música está sonando sigue el ritmo.
- **Títulos que entran palabra por palabra** y bloques que aparecen suavemente al llegar a ellos.
- **Vista previa flotante**: al pasar el mouse por una canción de la cola aparece su miniatura y título.
- **La lista se inclina un poquito** según la velocidad del scroll.
- **Etiqueta de sección y reloj** en la esquina de la portada (/Inicio, /Agregar, /La cola · LIMA 20:58).
- **Barrida de color** bajo la barra de botones al saltar con el menú.
- Con "reducir movimiento" activado en el sistema, todo esto se apaga.

Archivos nuevos: `js/ui/motion.js`, `css/motion.css`. Probado: 26 de 26 pruebas de reproducción bien.

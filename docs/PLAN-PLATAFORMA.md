# De colección de mundos a plataforma

Todo funciona sin servidor ni cuentas: los datos viven en el dispositivo (`localStorage`, siempre con try/catch) y se comparten con códigos de texto. No se pide correo, cédula, fecha de nacimiento ni foto. El nombre es opcional y se sugiere usar un apodo.

## Rutas nuevas (hash simple)
| hash | vista | archivo |
|---|---|---|
| `#ruta` | Mi ruta | `js/ui/ruta.js` |
| `#examen` | Evaluación | `js/ui/examen.js` |
| `#docentes` | Docentes | `js/ui/docentes.js` |
| `#perfil` | Perfiles | `js/ui/perfil.js` |

Lógica pura y probada en `js/modelos/aula.js` + `tests/aula.test.mjs` (sin DOM).

## 1. Perfiles (`#perfil`)
Varios estudiantes en un mismo dispositivo: apodo (1–24 caracteres), grado (1–12) y un color o figura. Cambiar de perfil cambia todo el progreso. El progreso que ya existe se conserva y pasa al primer perfil sin perder nada. Borrar un perfil pide confirmación dentro de la página (no `confirm()`). Botón «Copiar respaldo» y «Restaurar respaldo» con un código de texto.

## 2. Mi ruta (`#ruta`)
Camino ordenado del grado del perfil, construido desde `GRADOS`: cada tema con sus mundos, en el nivel que corresponde a la etapa (primaria, premedia, media; si ese nivel no existe, el más cercano). Muestra: siguiente paso recomendado en grande («Continúa aquí»), temas completados, en curso y por empezar, porcentaje del grado, y retos logrados. Un tema se completa cuando un mundo suyo tiene `fin` en ese nivel. Diseño visual de sendero, no una tabla.

## 3. Evaluación (`#examen`)
- Banco: todas las preguntas `quiz` de los mundos del grado, en su nivel. Se eligen 10 al azar repartidas entre temas distintos, con las opciones barajadas y semilla guardada.
- Modo práctica (explica al instante) y modo examen (sin ayudas, resultado al final, con repaso de cada error y enlace al mundo que lo explica).
- Nota en la escala panameña de 1.0 a 5.0, mínimo para aprobar 3.0: nota = 1 + 4·aciertos/total, con un decimal. Aclara que es orientativa.
- Historial de intentos por perfil (fecha, grado, nota). Fortalezas y temas por repasar.

## 4. Docentes (`#docentes`)
- **Armar una tarea:** título, grado, de 1 a 8 mundos con su nivel, y opcionalmente una evaluación de 5 o 10 preguntas con semilla fija (todos reciben las mismas). Genera un **código de tarea** corto de copiar y pegar.
- **Recibir una tarea** (estudiante): pegar el código en Mi ruta; aparece como tarjeta «Tarea» con su avance. Al terminar genera un **código de entrega** con apodo, mundos terminados, retos, aciertos y nota.
- **Revisar entregas:** el docente pega uno o varios códigos; ve una tabla por estudiante, promedio del grupo y preguntas con más errores; botón «Copiar tabla» (texto separado por tabuladores para pegar en una hoja de cálculo). Las entregas se guardan en su dispositivo.
- **Guía por mundo:** buscador por grado y materia con la ficha `docente` de cada mundo (pregunta, actividad, materiales, evaluación).
- Honestidad: el código lleva una suma de verificación que detecta errores de copiado, **no** impide hacer trampa; dilo en la página.

Códigos: JSON compacto → base64url con prefijo (`IST-T1.` tarea, `IST-E1.` entrega, `IST-R1.` respaldo) y suma de verificación (FNV-1a de 32 bits). Al leerlos: validar prefijo, versión, tipos, longitudes y que los mundos existan; nunca insertar texto ajeno como HTML (usa `textContent` o `h()`); un código inválido da un mensaje claro en español. Límite de 20 000 caracteres.

## 5. Navegación
Barra del sitio: Inicio · Mi ruta · Evaluación · Por grado · Docentes, más perfil y sonido. En móvil, barra inferior con iconos y texto. El inicio muestra «Continúa donde quedaste» si hay avance, y un buscador de mundos por palabra con filtro por materia y nivel (sin acentos ni mayúsculas).

## Diseño
Mismo lenguaje de `css/app.css` (fondo tinta, marfil, Young Serif para títulos, Figtree para texto, rojo para la acción principal, color de materia como acento). Nada de paneles genéricos tipo tablero de oficina. Objetivos táctiles de 44 px, foco visible, lector de pantalla, 360 px de ancho sin desbordes, `prefers-reduced-motion`. El texto es de tú, claro y en español de Panamá.

## Restricciones del marco
La página también corre en un marco aislado: sin `alert/confirm/prompt`, sin descargas ni impresión, `localStorage` puede fallar (la app sigue funcionando en memoria y lo avisa una vez), y el portapapeles solo con clic y capturando el rechazo (deja el texto seleccionable).

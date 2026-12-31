# Plan de trabajo de Istmo

Istmo es una plataforma web de ciencias para el currículo de Panamá (1.º a 12.º): mundos 3D en tiempo real, con narración, sonido, retos y modelos científicos verificables. Funciona sin compilación (módulos ES), sin servidor propio y sin internet una vez copiada.

**Reparto:** Opus planifica y revisa · Sonnet programa · Opus escribe el contenido pedagógico y el currículo.

## Vara de calidad
Las referencias son cortometrajes fotográficos hechos en Blender. Aquí se busca ese cuidado, pero en vivo y manipulable: luz cálida con dirección clara, materiales con detalle procedural, profundidad de campo, polvo en el aire, objetos reconocibles y un sujeto protagonista que ocupa 45–70 % del encuadre. Nada de figuras primitivas sueltas sobre negro. Mira `js/mundos/bosque.js`, `celula.js`, `adn.js`, `corazon.js` y `reacciones.js`: ese es el nivel mínimo.

## Contrato de un mundo (`js/mundos/<id>.js`)
```js
export function crear({ THREE, escena, camara, esc, audio, datos, avisar, refrescar }) { return { ... } }
export async function precargar(base) {}   // opcional: fetch(base + 'x.json'); su resultado llega como `datos`
```
Devuelve:
- `ambiente`: nombre en `audio.ambiente` (bosque, fluido, molecular, corazon, espacio, laboratorio, estadio, agua, canal, electrico, volcan).
- `camaras`: `{ inicio:{pos,mira,fov}, ... }`. `esc.ir()` vuela entre ellas.
- `valores`: objeto vivo con el valor de cada control por id.
- `controles`: `{id,t:'r',n,min,max,paso,u,d,pct}` rango · `{id,t:'o',n,op:[[valor,etiqueta]]}` opciones · `{id,t:'s',n}` interruptor · `{id,t:'b',n,pri,chico}` botón. Puede ser un getter.
- `poner(id,valor)`: aplica un cambio. Devuelve `true` si la interfaz debe redibujar los controles.
- `lecturas()`: `[[etiqueta, texto], ...]` con unidades SI, de 3 a 6 filas. Se consulta ~6 veces por segundo.
- `estado()`: objeto plano que leen los retos. **Debe incluir exactamente las claves de la tabla de abajo**, además de los valores.
- `puntos`: `{id,n,p:[x,y,z] | ()=>[...],cam}`: rótulos sobre la escena. Al tocarlos vuela a `camaras[cam]` y se lee su ficha.
- `grafica` opcional: `{titulo, leyenda:[[n,color]], dibujar(g,w,h)}` en un lienzo 2D de fondo oscuro.
- `tick(dt,t)`; `tocar(ray)` (devuelve un id de punto o nada); `presionar(ray)` (devuelve true si captura el arrastre), `mover(ray)`, `soltar(ray)`, `sobre(ray)`; `foco()`; `alIr(camara)`; `camaraPropia(camara,dt)`; `destruir()`.
- `avisar(texto, segundos=4)` muestra un mensaje breve. `refrescar()` redibuja controles y lecturas.

Reglas: la física y la química viven en `js/modelos/` (ya escritas y probadas): **no las dupliques ni las cambies**; si falta algo, agrega una función nueva con su prueba en `tests/`. Sin imágenes ni librerías externas. Sin asignar memoria por cuadro en bucles grandes. Máximo ~450 mil triángulos. Todo texto visible en español de Panamá, con tuteo. Las utilidades están en `js/motor/util.js`, `cielo.js`, `laboratorio.js`: léelas antes de empezar. `pow()` en GLSL siempre con base no negativa. Comentarios breves y solo donde aporten.

## Mundos que faltan: claves obligatorias
| id | controles | estado() | cámaras además de inicio | puntos |
|---|---|---|---|---|
| atomo | p, n, e (rangos 0–20, 0–28, 0–20), vista (o: 'nube','capas'), estable (b) | p,n,e,carga,simbolo,estable(bool),capas(array),vista | nucleo, nube, tabla | nucleo, nube, tabla |
| materia | T (r, 20–400 K), L (r volumen: altura del pistón 5–14), ver (o: 'velocidad','argon') | T,Tm(K),fase('sólido','líquido','mezcla','gas'),P(MPa),V(rel.),L | cerca, piston | particulas, piston, placa |
| ph | acido (o:'fuerte','debil'), indicador (o:'fenolftaleina','azul','repollo'), caudal (r 0–1 mL/s), abrir (s), reiniciar (b) | Vb,pH,acido,indicador,equivalencia(bool: \|Vb−25\|≤0.3),pasado(bool: Vb>25.3) | matraz, bureta | bureta, matraz, menisco |
| futbol | F (r 400–1600 N), h (r −1..1 punto de impacto lateral), k (r −1..1 vertical), az (r −20..20°), el (r 5..40°), aire (s), camara (o:'tirador','lateral','balon'), patear (b pri) | F,h,k,az,el,aire,resultado(''/'gol'/'atajada'/'barrera'/'fuera'/'poste'),goles,tiros,desvio(m),vmax(km/h),rpm,golCurvo(bool),golSinAire(bool) | balon, porteria, lateral | balon, barrera, porteria |
| ondas | modo (o:'libre','dos','rendijas','pared'), f (r 1–6 Hz), amp (r 0–1), sep (r separación), sonido (s), limpiar (b) | modo,f,lambda(cm),v(cm/s),sep,toques,maximos(número de máximos teóricos) | cenital, ras | fuente, rendijas, pantalla |
| circuito | V (r 0–12 V), montaje (o:'serie','paralelo'), R1,R2,R3 (r 5–100 Ω), sw (s) | V,montaje,R1..R3,sw,I(A total),Req,P(W),b1,b2,b3(bool bombilla puesta),I1..I3 | bateria, bombillas | bateria, interruptor, bombilla, cable |
| esclusas | carga (r 10–65 mil t), subir (b pri "Siguiente paso"), auto (s), valvula (r 0–1 apertura) | carga,etapa(0–3 cámara; 4 = lago),altura(m sobre el mar),calado(m),niveles(array),igualando(bool),pasos,encallado(bool: calado>12.04) | barco, compuerta, lago | barco, compuerta, valvula, lago |
| solar | vista (o:'sistema','tierra','luna'), dia (r 1–365), incl (r 0–45°), ritmo (r 0–1 velocidad), real (s tamaños comparables) | vista,dia,incl,hPanama,h60(horas de luz a 9° y 60° N),fase(nombre),planeta(último tocado) | tierra, luna, sol y una por planeta: mercurio…neptuno | sol y 8 planetas |
| istmo | ma (r −20..0 millones de años), nivel (s mostrar corrientes), corte (s), sismo (b), erupcion (b) | ma,cerrado(bool: ma>−2.8),sismos,erupciones,corte | volcan, placas, costa | subduccion, volcan, corrientes, puente |

### Notas científicas y visuales
- **atomo:** usa `ELEM, configuracion, capas, zef`. Núcleo compacto con temblor. Nube = puntos muestreados de |R(r)|²r² con Zef de Slater y |cosθ|² en los p; radio dibujado comprimido (raíz). Modo capas: anillos con electrones en órbita. Tabla de los 20 primeros elementos como fichas 3D al fondo, tocables. "estable" carga el isótopo más abundante, neutro.
- **materia:** usa la clase `Moleculas` (argón, ε/k=119,8 K; P0=41,9 MPa). 4–6 pasos por cuadro. Sobre la mesa de `laboratorio.js`: caja de vidrio con pistón metálico que se arrastra, placa que brilla según T, manómetro. Fase: sólido si Tm<84 K; si no, por energía potencial media U (< −3 líquido, < −0,9 mezcla, resto gas). Compara P medida con P ideal.
- **ph:** `pH, INDIC`. Sobre `laboratorio.js`: soporte universal, bureta graduada con nivel real, erlenmeyer con agitador girando, gotas y una mancha de color local que se disipa. Gráfica: curva pH–volumen que se dibuja sola.
- **futbol:** estadio nocturno con césped (hierba 3D cerca, franjas), torres de luz, gradas con público como destellos, portería con red que se deforma, barrera de 4–5 muñecos de entrenamiento a 9,15 m, portero que se lanza con retardo de reacción de 0,28 s. Tiro a 23 m; portería 7,32 × 2,44 m. Balón cosido de 32 paneles. Al pie, vista del balón con el punto de impacto. Usa `patada, pasoBalon` con dt ≤ 2 ms. Estelas: la real y, en gris, la misma patada sin aire. Flechas de peso, arrastre y Magnus. Deformación al golpe y cámara lenta en el impacto. `h>0` golpea el lado derecho y curva a la izquierda. Verifica con un barrido que haya goles curvos alcanzables rodeando la barrera y deja como valores iniciales un tiro que NO sea gol.
- **ondas:** ecuación de onda en GPU (≥384², dos texturas float, esquema de salto, absorción en bordes, CFL < 0,5). Cubeta de vidrio con agua, cáusticas en el fondo, tocable para soltar gotas. v fija ≈ 24 cm/s; λ=v/f. Barrera con dos rendijas y pantalla que integra intensidad.
- **circuito:** `resolverCircuito`. Mesa de laboratorio, batería de 9 V reconocible, cables curvos, tres bombillas de vidrio con filamento que brilla según su potencia, interruptor de palanca. Tocar una bombilla la afloja (R infinita). Electrones que avanzan proporcional a I (exagerado; dilo en avisar la primera vez).
- **esclusas:** `igualar, calado, fuerzaCompuerta, ESCLUSA`. Esclusas de Gatún: 3 cámaras, 26 m en total, 304,8 × 33,53 m; calado máximo Panamax 12,04 m. Barco portacontenedores, compuertas de inglete, locomotoras ("mulas"), agua con reflejos, colinas verdes, faro. Una compuerta solo abre con niveles iguales. Agua dulce, sin bombas: por gravedad.
- **solar:** `kepler, periodo, horasLuz`. Elementos orbitales reales (a, e, periodo). Continentes desde `js/datos/tierra-110m.json` (TopoJSON: decodificar a mano y dibujar en un lienzo). Sol con granulación, planetas con shader propio, anillos de Saturno, Vía Láctea tenue. Vista tierra: eje, terminador y Panamá marcado. Vista luna: fases a escala didáctica.
- **istmo:** bloque de terreno en corte (mar, corteza, manto incandescente). Hace 20 Ma islas volcánicas; el istmo se cierra ~2,8 Ma. La placa subduce bajo el arco. Corrientes marinas que cruzan y luego se desvían. Animales que cruzan (gonfoterio y perezoso, siluetas 3D sencillas). Sismo: ondas P y S con sus velocidades en proporción (~1,73:1). Volcán tipo Barú con penacho y lava.

## Verificación
Servidor en `localhost:5173`. `node herramientas/foto.mjs <dir> mundo[:camara[:segundos[:js]]]` captura el mundo (en `js` hay `mundo` y `esc`). Mira la imagen con Read, corrige y repite hasta estar a la altura. Usa `TAM=960x540` y como máximo 2 capturas a la vez: el equipo tiene 4 núcleos compartidos. Cero errores de consola. No hagas commits.

## Interfaz (`index.html`, `css/app.css`, `js/main.js`)
Ver la sección en el encargo del agente. Contenido desde `js/datos/lecciones.js` y `js/datos/curriculo.js`.

## Revisión final (Opus)
1. Corrección científica contra modelos y fuentes. 2. Cada mundo: captura, consola, controles, retos alcanzables. 3. Interfaz en móvil, teclado y lector de pantalla. 4. Audio: transcripción automática de cada narración contra su guion. 5. Rendimiento. 6. Publicación.

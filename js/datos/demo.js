// Recorridos para presentar Istmo en un colegio. Cada parada: mundo, qué decir, qué hacer y minutos. Las primeras son las imprescindibles.
const p = (id, decir, hacer, min = 2) => ({ id, decir, hacer, min });
export const DEMO = {
  primaria: { n: 'Primaria', lema: 'Asombro primero, explicación después', paradas: [
    p('reacciones', 'Con dos moléculas de hidrógeno y una de oxígeno fabricamos agua. ¿Quién quiere encender la chispa?', 'Nivel Premedia, paso 2: agrega H₂ dos veces y O₂ una vez, y enciende la chispa.'),
    p('crias', 'Una tortuga acaba de poner sus huevos en una playa de Panamá. Vamos a ayudar a las crías a llegar al mar.', 'Mueve el tiempo hasta la carrera al mar. Luego enciende las luces y pregunta qué cambió.', 3),
    p('futbol', '¿Por qué un balón puede doblar en el aire? Un estudiante patea y el resto apuesta.', 'Abre la pista y mete un gol. Después golpea el balón de lado.', 3),
    p('esclusas', 'Miles de toneladas suben veintiséis metros sin una sola bomba. Así funciona nuestro Canal.', 'Pulsa «Siguiente paso» hasta que el barco entre a la primera cámara.', 3),
    p('metamorfosis', 'Estos huevos son de la rana de ojos rojos. Se acerca una serpiente. ¿Qué harían ustedes?', 'Avanza los días a 0.12 y pulsa «Serpiente». Después llega hasta la rana adulta.', 2),
    p('volcan', '¿Lava o ceniza? Ustedes deciden cómo despierta este volcán.', 'Provoca una erupción con poca sílice. Después sube sílice, gas y presión, y repite.', 2),
    p('arrecife', 'Este arrecife está vivo. Veamos qué pasa si el mar se calienta.', 'Sube la temperatura a 32 grados y avanza los días hasta que se ponga blanco.', 2),
    p('reciclaje', 'Una playa necesita ayuda. ¿Quién tiene mejor puntería?', 'Que pasen tres estudiantes a lanzar objetos a su contenedor. Cierra adelantando cien años.', 2),
    p('flor', 'De una flor de papo a una planta nueva, en menos de un minuto.', 'Pulsa «Polinizar» y avanza los días hasta el final.', 2),
    p('sonido', 'Todo sonido es algo que tiembla. Escuchen y miren el aire.', 'Toca la guitarra, acorta la cuerda y vuelve a tocar. Cierra con la campana de vacío.', 3) ] },
  premedia: { n: 'Premedia', lema: 'Panamá explicada con ciencia', paradas: [
    p('istmo', 'Hace veinte millones de años, aquí había mar. Vamos a ver nacer el país.', 'Lleva el tiempo de −20 a 0 y provoca un sismo.'),
    p('digestion', 'Sigamos un bocado de arroz con pollo por dentro del cuerpo.', 'Avanza órgano por órgano y detente en las vellosidades.', 3),
    p('rayo', '¿A qué distancia cayó ese rayo? Se puede saber contando.', 'Sube la carga a 20, espera el rayo y cuenta los segundos hasta el trueno.'),
    p('reacciones', 'Nada se pierde: contemos los átomos antes y después.', 'Forma agua y luego combina sodio con cloro. Pregunta qué se formó.', 3),
    p('defensa', 'Una infección, una vacuna y dos resultados distintos.', 'Reinicia, vacuna, espera unos días e infecta. Compara las curvas.', 3),
    p('huracan', 'Vamos a fabricar un huracán desde el espacio.', 'Calienta el mar a 30 grados y avanza los días. Después acerca la latitud al ecuador y mira cómo se deshace.', 2),
    p('sismo', '¿Aguantará este edificio? Voten antes de sacudirlo.', 'Inicia el sismo sobre relleno. Luego cambia a roca, agrega refuerzo y repite.', 2),
    p('cohete', 'Tres leyes de Newton en un solo despegue.', 'Lanza en la Tierra y repite en la Luna.', 3),
    p('gota', 'El agua del Canal y la del grifo hacen el mismo viaje.', 'Sigue a la gota y baja la cobertura del bosque.', 2) ] },
  media: { n: 'Bachillerato', lema: 'Modelos reales, no animaciones', paradas: [
    p('atomo', 'Los electrones no giran como planetas. Esto es lo que dice la mecánica cuántica.', 'Elige «Nube cuántica». Después construye sodio en «Capas». Quita un electrón y léelo como ion.'),
    p('relatividad', 'Este anillo no es un dibujo: es luz que la gravedad dobló.', 'Cambia al modo agujero y acércate. Compara los dos relojes.', 2),
    p('futbol', 'El efecto Magnus calculado dos mil veces por segundo… y se puede meter gol.', 'Usa la pista del gol curvo y repite sin aire para comparar las trayectorias.', 3),
    p('biotec', 'Así se fabrica la insulina que usan millones de personas.', 'Corta, pega, introduce y cultiva. Repite con la enzima equivocada.', 3),
    p('ondas', 'Este patrón no está dibujado: la tarjeta gráfica resuelve la ecuación de onda en vivo.', 'Elige dos rendijas y cambia la frecuencia.', 2),
    p('equilibrio', 'Le Châtelier con color: calienten y predigan qué pasará.', 'Pide una predicción antes de subir la temperatura a 355 kelvin.', 3),
    p('origen', 'Del polvo a los planetas, con el momento angular a la vista.', 'Avanza el tiempo hasta 60 millones de años y provoca el gran impacto.', 2),
    p('cariotipo', 'Cuarenta y seis piezas que cuentan parte de una historia, no toda.', 'Ordena el caso de trisomía 21 y conversa sobre el lenguaje respetuoso.', 3),
    p('nucleo', 'El azar más puntual de la naturaleza.', 'Deja correr el decaimiento y pasa al reactor.', 2) ] }
};
export const DURACIONES = [5, 10, 20];
/** Elige paradas en orden mientras quepan en los minutos disponibles (se reserva uno para abrir y cerrar). */
export function armarDemo(nivel, minutos) { const r = []; let t = 1; for (const x of DEMO[nivel].paradas) if (t + x.min <= minutos) { r.push(x); t += x.min; } return { paradas: r, minutos: t }; }

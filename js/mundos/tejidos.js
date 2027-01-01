// Tejidos: un microscopio de latón, el campo del ocular (histología calculada punto por punto, con profundidad de campo) y un bloque de piel.
import { azar, ruido, fbm, unir, matriz, instancias, lienzo, lim, mez, suave, fmt, organico, detallar, GLSL_RUIDO } from '../motor/util.js';
import { polvo } from '../motor/cielo.js';
import { laboratorio, vidrio, torno } from '../motor/laboratorio.js';
import { TEJIDOS, ORDEN, campo, objetivo, focoCorrecto, nitido, desenfoque, barra } from '../modelos/tejidos.js';
import { GLSL_TEJIDOS } from './tejidos-shader.js';

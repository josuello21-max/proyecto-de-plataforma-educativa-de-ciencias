// Revisa cada mundo contra sus lecciones: cámaras, controles, fichas y que cada reto se pueda lograr. node herramientas/retos.mjs [mundo...]
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { MUNDOS } from '../js/datos/lecciones.js';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const AV = Array(5).fill(['avanzar']);
const SOL = {
  'metamorfosis-primaria-1': [['dias', .12], ['serpiente', 1], 3], 'metamorfosis-primaria-2': [['dias', .95], 2], 'metamorfosis-primaria-3': [['dias', .95], 2],
  'mitosis-premedia-1': [['fase', .42], 1], 'mitosis-premedia-2': [['dividir', 1], 26], 'mitosis-media-0': [['fase', .6], 1], 'mitosis-media-1': [['control', false], ['dividir', 1], 26], 'mitosis-media-2': [['fase', 1], 2],
  'cristales-premedia-0': [['crecer', 1], 9], 'cristales-premedia-1': [['sustancia', 'diamante'], 1], 'cristales-premedia-2': [['T', 300], 2], 'cristales-media-0': [['golpe', 1], 3], 'cristales-media-1': [['golpe', 1], 3], 'cristales-media-2': [['T', 1200], 2],
  'calorimetro-media-0': [['mezclar', 1], 6], 'calorimetro-media-1': [['mezclar', 1], 5], 'calorimetro-media-2': [['agua', 400], ['mezclar', 1], 5], 'calorimetro-media-3': [['catalizador', true], 1],
  'orbita-media-0': [['lanzar', 1], 5], 'orbita-media-1': [['v', 7.67], ['lanzar', 1], 16], 'orbita-media-2': [['v', 11.2], ['lanzar', 1], 7], 'orbita-media-3': [['v', 3.07], ['lanzar', 1], 16],
  'rampa-premedia-0': [['angulo', 30], ['soltar', 1], 4], 'rampa-premedia-1': [['angulo', 40], ['soltar', 1], 4], 'rampa-media-0': [['angulo', 45], 1], 'rampa-media-1': [['angulo', 7], ['soltar', 1], 5], 'rampa-media-2': [['angulo', 50], ['soltar', 1], 4],
  'energia-primaria-1': [['hidro', 1], ['solar', 1], ['eolica', 1], 2], 'energia-primaria-2': [['termica', 0], ['hidro', 1], ['solar', 1], ['eolica', 1], 2], 'energia-premedia-0': [['viento', 25], 1], 'energia-premedia-1': [['lluvia', .1], ['termica', 1], ['solar', 1], 2], 'energia-premedia-2': [['termica', 1], ['hidro', 1], 2],
  'poblaciones-premedia-0': [['anios', 25], 1], 'poblaciones-premedia-1': [['anios', 35], 1], 'poblaciones-media-0': [['anios', 40], 1], 'poblaciones-media-1': [['anios', 40], 1], 'poblaciones-media-2': [['caza', 1], ['anios', 30], 1],
  'submarino-primaria-0': [['objeto', 'hierro'], ['soltar', 1], 4], 'submarino-primaria-1': [['soltar', 1], 8], 'submarino-primaria-2': [['lastre', 1], ['soltar', 1], 8], 'submarino-media-0': [['soltar', 1], 4], 'submarino-media-1': [['lastre', .66], ['soltar', 1], 7], 'submarino-media-2': [['liquido', 'agua de mar'], ['soltar', 1], 8],
  'globo-media-0': [['quemar', 1], ['quemar', 1], ['quemar', 1], ['quemar', 1], 6], 'globo-media-1': [['T', 440], 1], 'globo-media-2': [['P', 2], 1], 'globo-media-3': [['T', 410], 1],
  'volcan-primaria-1': [['presion', .7], ['erupcionar', 1], 2], 'volcan-premedia-0': [['silice', 72], 1], 'volcan-premedia-1': [['silice', 70], ['gas', .8], ['presion', .8], ['erupcionar', 1], 2],
  'huracan-premedia-0': [['tmar', 29], 1], 'huracan-premedia-1': [['lat', 2], 1],
  'fosiles-primaria-0': [['excavar', 1], ['excavar', 1], ['excavar', 1], ['excavar', 1], ['excavar', 1], ['excavar', 1], 3], 'fosiles-primaria-2': [['profundidad', 2], 1, ['armar', 1], 3], 'fosiles-premedia-0': [['profundidad', 4], 2],
  'manglar-primaria-0': [['marea', .9], 1], 'manglar-primaria-2': [['tormenta', 1], 9, ['tala', 1], ['tormenta', 1], 9], 'manglar-premedia-1': [['tala', .7], 1], 'manglar-premedia-2': [['tormenta', 1], 9],
  'plato-primaria-0': [['arroz', 1], ['pollo', 1], ['ensalada', 1], 2], 'plato-primaria-1': [['agua', 1], ['fruta', 1], 2], 'plato-primaria-2': [['agua', 1], ['agua', 1], 1],
  'reciclaje-primaria-0': null, 'reciclaje-primaria-1': [['anios', 150], 1],
  'estrellas-premedia-0': [['tiempo', .3], 2], 'estrellas-premedia-1': [['masa', 20], 2], 'estrellas-media-0': [['masa', 10], 2], 'estrellas-media-1': [['explotar', 1], 3], 'estrellas-media-2': [['masa', 30], ['tiempo', 1], 3],
  'relatividad-media-0': [['v', .9], 1], 'relatividad-media-1': [['viajar', 1], 20], 'relatividad-media-2': [['dist', 1.6], 2],
  'microbios-primaria-2': [['jabon', true], ['segundos', 30], ['lavar', 1], 10], 'microbios-premedia-1': [['horas', 14], 1], 'microbios-premedia-2': [['antibiotico', true], ['horas', 24], 2],
  'sismo-premedia-0': [['iniciar', 1], 40], 'sismo-premedia-1': [['dist', 140], 1], 'sismo-premedia-2': [['suelo', 'roca'], ['refuerzo', true], ['altura', 12], ['iniciar', 1], 40],
  'choques-premedia-0': [['lanzar', 1], 6], 'choques-premedia-1': [['casco', true], ['lanzar', 1], 6], 'choques-media-0': [['lanzar', 1], 6], 'choques-media-1': [['e', 0], ['lanzar', 1], 6],
  'motor-media-0': [['rpm', 3000], 7], 'motor-media-1': [['Tc', 800], 1], 'motor-media-2': [['modo', 'refrigerador'], 1],
  'fotoelectrico-media-0': [['lambda', 450], 1], 'fotoelectrico-media-1': [['lambda', 260], 1], 'fotoelectrico-media-2': [['freno', 1.9], 2],
  'polimeros-media-0': [['n', 24], 2], 'polimeros-media-1': [['T', 190], 2], 'polimeros-media-2': [['entrecruzar', .3], 1],
  'fotosintesis-primaria-1': [['luz', 0], 3], 'fotosintesis-primaria-2': [['agua', .1], 2], 'fotosintesis-media-0': [['co2', 1200], ['luz', .3], 2], 'fotosintesis-media-1': [['color', 'verde'], 1],
  'arrecife-primaria-2': [['T', 32], ['dias', 25], 2], 'arrecife-media-0': [['T', 32], ['dias', 25], 2], 'arrecife-media-1': [['peces', .1], ['dias', 90], 2],
  'pila-premedia-1': [['puente', true], ['cerrar', true], 1], 'pila-premedia-2': [['pintura', true], 1], 'pila-media-0': [['tiempo', 40], 1], 'pila-media-1': [['anodo', 'Mg'], 1], 'pila-media-2': [['anodo', 'Cu'], ['catodo', 'Zn'], 1],
  'mezclas-primaria-0': [['separar'], 8], 'mezclas-primaria-1': [['separar'], 10], 'mezclas-primaria-2': [['separar'], 30], 'mezclas-media-1': [['separar'], 30], 'mezclas-media-2': [['separar'], 16],
  'sentidos-primaria-0': [['luz', .1], 2], 'sentidos-primaria-2': [['vol', 100], 1], 'sentidos-media-0': [['dist', .2], 1], 'sentidos-media-1': [['lentes', 'divergente'], 2], 'sentidos-media-2': [['f', 100], 1],
  'nucleo-media-0': [['tiempo', 1.1], 1], 'nucleo-media-1': [['tiempo', 2.2], 1], 'nucleo-media-2': [['rad', 'gamma'], ['blindaje', 'plomo'], 1], 'nucleo-media-3': [['moderar', .5], 1],
  'sombras-primaria-0': [['dia', .1], 2], 'sombras-primaria-1': [['dia', 14.6], ['nodo', 1], 2], 'sombras-primaria-2': [['lugar', 'Colón'], 1], 'sombras-media-0': [['nodo', 1], 2], 'sombras-media-1': [['dia', 14.7], 1],
  'gota-primaria-1': [25, ['llover'], 3], 'gota-primaria-2': [60], 'gota-premedia-1': [['bosque', .05], 2],
  'cohete-premedia-0': [['lanzar'], 4], 'cohete-premedia-1': [['masa', 2], ['empuje', 60], 1], 'cohete-media-0': [['lanzar'], 18], 'cohete-media-1': [['lanzar'], 18], 'cohete-media-2': [['lanzar'], 5],
  'sonido-primaria-0': [['golpe'], 1], 'sonido-primaria-1': [['golpe'], 1, ['largo', .5], ['golpe'], 1, ['largo', .35], ['golpe'], 1], 'sonido-primaria-2': [['vaso', true], 4], 'sonido-media-0': [['armonico', 3], 1], 'sonido-media-1': [['tension', 140], 1], 'sonido-media-2': [['vel', 30], 1],
  'crias-primaria-0': [['tiempo', .7], 2], 'crias-primaria-1': [['tiempo', 1], 2], 'crias-primaria-2': [['tiempo', .7], 2], 'crias-premedia-0': [['temp', 33], 2], 'crias-premedia-1': [['luces', true], 2], 'crias-premedia-2': [['tiempo', 1], 2, ['animal', 'rana'], ['tiempo', 1], 2],
  'materiales-primaria-1': [['material', 'arcilla'], ['fuerza', 30], ['estirar'], 5, ['soltar'], 4], 'materiales-primaria-2': [['material', 'vidrio'], 2], 'materiales-media-0': ['acero', 'madera', 'hule'].flatMap(m => [['material', m], ['estirar'], 4, ['soltar'], 2]), 'materiales-media-1': [['fuerza', 100], ['estirar'], 6],
  'hormonas-premedia-1': [['comer'], 38], 'hormonas-premedia-2': [['edad', 12], 1], 'hormonas-media-0': [['comer'], 9], 'hormonas-media-1': [['susto'], .6], 'hormonas-media-2': [['dormir', true], 10],
  'ciclo-premedia-1': [['dia', 14], 1], 'ciclo-media-0': [['dia', 13], 1], 'ciclo-media-1': [['vih', 'condon'], 1], 'ciclo-media-2': [['vih', 'tratamiento'], 1],
  'tejidos-premedia-1': [['enfoque', .5], 2], 'tejidos-premedia-2': [['tejido', 'muscular'], 2], 'tejidos-media-0': [['tincion', false], 1], 'tejidos-media-1': [['aumento', 100], ['enfoque', .5], 2, ['tejido', 'epitelial'], 2, ['tejido', 'conectivo'], 2, ['tejido', 'nervioso'], 2], 'tejidos-media-2': [['aumento', 400], ['enfoque', .58], 2],
  'cariotipo-media-0': [['ordenar'], 8], 'cariotipo-media-1': [['ordenar'], 8], 'cariotipo-media-2': [['separar'], 2], 'cariotipo-media-3': [['caso', '45X'], ['ordenar'], 8, ['caso', '47XXY'], ['ordenar'], 8],
  'sopa-premedia-1': [['dias', 6], 1], 'sopa-premedia-2': [['grasas', .6], 2], 'sopa-media-0': [['dias', 7], 1], 'sopa-media-1': [['grasas', .9], 12],
  'iman-primaria-2': [['vel', 2.5], ['vueltas', 200], 2], 'iman-media-0': [['nucleo', true], 1], 'iman-media-1': [['I', -2], 1], 'iman-media-2': [['vel', 3], ['vueltas', 300], 2],
  'equilibrio-media-0': [18], 'equilibrio-media-1': [['T', 355], 6], 'equilibrio-media-2': [['catalizador', true], 4],
  'movimiento-primaria-0': [['flexionar'], 5, ['flexionar'], 5, ['flexionar'], 5], 'movimiento-primaria-1': [['animal', 'ave'], 1], 'movimiento-media-0': [['carga', 10], 1], 'movimiento-media-1': [['insercion', 7], 1], 'movimiento-media-2': [['animal', 'ave'], 1, ['animal', 'rana'], 1],
  'embrion-premedia-0': [['fecundar'], 3], 'embrion-premedia-1': [['semana', 6], 1], 'embrion-premedia-2': [['semana', 39], 1], 'embrion-media-0': [['fecundar'], 3], 'embrion-media-1': [['semana', 7], 1], 'embrion-media-2': [['semana', 26], 1],
  'fermento-primaria-1': [['T', 35], ['tiempo', 90], 1], 'fermento-media-0': [['oxigeno', false], 1], 'fermento-media-1': [['tiempo', 60], 1], 'fermento-media-2': [['T', 55], 1],
  'biotec-premedia-1': [['cortar'], 4, ['pegar'], 4], 'biotec-premedia-2': [['introducir'], 4, ['cultivar'], 9], 'biotec-media-0': [['cortar'], 2], 'biotec-media-1': [['cortar'], 2],
  'arbol-primaria-1': null, 'arbol-media-0': [['tiempo', -3000], 1], 'arbol-media-1': null, 'arbol-media-2': null,
  'clima-premedia-1': [['co2', 560], 10], 'clima-premedia-2': [['anio', 2100], 2], 'clima-media-0': [['co2', 560], 2], 'clima-media-1': [['albedo', .22], 2], 'clima-media-2': [['escenario', 'bajo'], 2],
  'compuestos-media-0': [['armar'], 1], 'compuestos-media-1': [['x', 2], ['y', 3], 1], 'compuestos-media-2': ['Na', 'K', 'Al', 'Ca', 'Mg', 'Fe3'].flatMap(c => [['cation', c], ['anion', 'O'], ['x', { Na: 2, K: 2, Al: 2, Fe3: 2 }[c] ?? 1], ['y', { Al: 3, Fe3: 3 }[c] ?? 1], ['armar']]), 'compuestos-premedia-1': [['molecula', 'NH3'], 1], 'compuestos-premedia-2': [['molecula', 'CH4'], 1],
  'carbono-media-0': [['agregarC'], ['agregarC'], ['agregarC'], 1], 'carbono-media-1': [['enlace', 3], 1], 'carbono-media-2': [['grupo', 'OH'], 1],
  'respirar-primaria-2': [['act', .8], 3], 'respirar-media-1': [['altitud', 5000], 25], 'respirar-media-2': [15, ['aguantar', true], 25],
  'rinon-primaria-1': [25, ['vaciar'], 1], 'rinon-primaria-2': [['agua', 4], 2], 'rinon-media-1': [['agua', .5], 2], 'rinon-media-2': [['agua', .5], ['calor', .5], 2],
  'origen-premedia-1': [['tiempo', 45], 1], 'origen-premedia-2': [['tiempo', 60], 1], 'origen-media-1': [['masa', 1.5], 1], 'origen-media-2': [['choque'], 5],
  'giro-media-0': [['empujar'], 1], 'giro-media-1': [['empujar'], ['empujar'], 2, ['brazos', 0], 3], 'giro-media-2': [['rampa'], 5],
  'seleccion-primaria-0': null, 'seleccion-primaria-2': Array(6).fill(['generacion']), 'seleccion-media-0': Array(18).fill(['generacion']), 'seleccion-media-2': [['presion', 0], ...Array(6).fill(['generacion'])],
  'flor-primaria-1': [['polinizar'], 4], 'flor-primaria-2': [['dia', 120], 2], 'flor-premedia-0': [['esqueje'], ['esqueje'], 1], 'flor-premedia-1': [['polinizar'], 4], 'flor-premedia-2': [['dia', 75], 2],
  'disolucion-primaria-0': [['agregar'], ['agitar', true], 12], 'disolucion-primaria-1': [['agregar'], ['agitar', true], 4], 'disolucion-primaria-2': [['T', 80], ['agregar'], ['agitar', true], 12], 'disolucion-media-0': [['agregar'], 8], 'disolucion-media-1': [...Array(5).fill(['agregar']), 25], 'disolucion-media-2': [['soluto', 'azucar'], ['agregar'], 10],
  'rocas-primaria-0': [['enfriar'], 2], 'rocas-primaria-1': [['erosionar'], 2], 'rocas-primaria-2': [['compactar'], 2], 'rocas-premedia-0': [['enfriar'], 2], 'rocas-premedia-1': [['presion'], 2], 'rocas-premedia-2': [['fundir'], ['enfriar'], ['erosionar'], ['compactar'], ['presion'], ['fundir'], 2],
  'neurona-primaria-1': [['lento', .2], ['disparar'], 8], 'neurona-media-0': [['lento', .2], ['disparar'], 4], 'neurona-media-1': [['disparar'], 4], 'neurona-media-2': [['mielina', false], 1],
  'herencia-premedia-1': [['cien'], 1], 'herencia-premedia-2': [['madre', 'Aa'], ['padre', 'Aa'], ...Array(8).fill(['cien']), 1], 'herencia-media-0': [['fase', 1], 1], 'herencia-media-1': [['fase', 1], 1], 'herencia-media-2': [['madre', 'Xx'], ['padre', 'XY'], ['cien'], 1],
  'maquinas-primaria-1': [['brazo', 3], ['aplicar'], 12], 'maquinas-primaria-2': [['aplicar'], 14], 'maquinas-media-0': [['poleas', 5], ['aplicar'], 26], 'maquinas-media-1': [['poleas', 6], 1], 'maquinas-media-2': [['roce', .3], ['aplicar'], 14],
  'rayo-premedia-1': [['carga', 20], 7], 'rayo-premedia-2': [['dist', 3.5], 1], 'rayo-media-0': [['q2', -2]], 'rayo-media-1': [['r', .3]], 'rayo-media-2': [['carga', 20], 7],
  'luz-premedia-0': [['ang', 60]], 'luz-media-1': [['ang', 50]], 'luz-media-2': [['d', 6]],
  'pendulo-premedia-1': [['cronometro'], 14], 'pendulo-premedia-2': [['cronometro'], 14, ['L', 1.5], ['soltar'], ['cronometro'], 14, ['m', 1.5], ['soltar'], ['cronometro'], 14], 'pendulo-media-1': [['A', 70], ['soltar'], ['cronometro'], 14], 'pendulo-media-2': [['cronometro'], 14],
  'digestion-primaria-1': [['avanzar'], ['avanzar']], 'digestion-primaria-2': [['comida', 'arroz'], ...AV], 'digestion-media-0': [['avanzar'], ['avanzar']], 'digestion-media-1': [['comida', 'pollo'], ...AV], 'digestion-media-2': [['comida', 'arroz'], ['enzimas', false], ...AV.slice(1)],
  'defensa-premedia-0': [['infectar'], 1], 'defensa-premedia-1': [['ritmo', 4], ['infectar'], 6], 'defensa-premedia-2': [['ritmo', 4], ['infectar'], 6, ['infectar'], 1], 'defensa-media-0': [['ritmo', 4], ['infectar'], 4], 'defensa-media-1': [['ritmo', 4], ['vacunar'], 4, ['infectar'], 6], // acciones que resuelven cada reto, en orden: [control, valor] o segundos de espera
  'bosque-primaria-2': [['tala', .9], 60], 'bosque-media-1': [['caza', .5], 60], 'bosque-media-2': [['caza', 0], ['tala', 0], 90],
  'celula-primaria-1': [['ir', 'mitocondria']], 'celula-primaria-2': [['tipo', 'vegetal'], ['ir', 'cloroplasto']], 'celula-premedia-1': [['ir', 'golgi']], 'celula-media-0': [['medio', 800], 8], 'celula-media-1': [['medio', 850], 8],
  'adn-premedia-1': [['abrir', 1], ['copiar', true], 4], 'adn-premedia-2': [['hoz'], 2], 'adn-media-1': null, 'adn-media-2': [['hoz'], 2],
  'corazon-primaria-2': [['act', .9], 12], 'corazon-premedia-1': [['lento', .25], 1], 'corazon-media-1': [['act', .9], 12],
  'reacciones-premedia-1': [['+H2'], ['+H2'], ['+O2'], ['chispa'], 9], 'reacciones-premedia-2': [['+Na'], ['+Na'], ['+Cl2'], ['chispa'], 9], 'reacciones-media-0': [['+CH4'], ['+O2'], ['+O2'], ['chispa'], 9], 'reacciones-media-1': [['+H2'], ['+H2'], ['+O2'], ['+O2'], ['chispa'], 9], 'reacciones-media-2': [['+N2'], ['+H2'], ['+H2'], ['+H2'], ['chispa'], 9],
  'atomo-premedia-1': [['p', 8], ['n', 8], ['e', 8]], 'atomo-media-0': [['n', 8]], 'atomo-media-1': [['e', 10]],
  'materia-primaria-1': [['T', 350], 25], 'materia-primaria-2': [['T', 60], 30], 'materia-premedia-1': [['T', 92], 30], 'materia-media-0': [['L', 6], 8],
  'ph-media-1': [['caudal', 1], ['abrir', true], 24.9, ['abrir', false], 2], 'ph-media-2': [['caudal', 1], ['abrir', true], 24.9, ['abrir', false], 2],
  'ondas-premedia-0': null, 'ondas-premedia-1': [['f', 5], 1], 'ondas-media-1': [['sep', 'max'], ['f', 6], 1],
  'circuito-premedia-0': [['sw', true]], 'circuito-premedia-1': null, 'circuito-premedia-2': null, 'circuito-media-0': [['R1', 10], ['R2', 10], ['R3', 10], 1], 'circuito-media-2': [['montaje', 'paralelo']],
  'esclusas-primaria-1': [['auto', true], 160], 'esclusas-primaria-2': [['carga', 55], 1], 'esclusas-media-0': [['carga', 60], 1], 'esclusas-media-1': [['auto', true], 160],
  'solar-primaria-0': [['ir', 'jupiter']], 'solar-primaria-2': 'dias', 'solar-premedia-1': [['incl', 0], 1], 'solar-premedia-2': [['dia', 355], 1],
  'istmo-primaria-0': [['ma', 0], 3], 'istmo-primaria-2': [['sismo'], 2], 'istmo-premedia-1': [['ma', -1], 3],
  'futbol-primaria-1': [['F', 800], ['az', -8], ['el', 20], ['patear'], 5], 'futbol-primaria-2': [['h', .7], ['patear'], 5], 'futbol-media-1': [['F', 1000], ['h', .7], ['az', 7.5], ['el', 19], ['patear'], 5], 'futbol-media-2': [['aire', false], ['F', 700], ['az', -8], ['el', 24], ['patear'], 5] };
const pedidos = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let mal = 0;
for (const M of MUNDOS.filter(m => !pedidos.length || pedidos.includes(m.id))) {
  const p = await b.newPage({ viewport: { width: 320, height: 200 } }), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', q => q.type() === 'error' && err.push(q.text().slice(0, 300)));
  await p.goto(`http://localhost:${process.env.PORT || 5173}/herramientas/probador.html#${M.id}`); await p.waitForFunction('window.listo||window.fallo', null, { timeout: 60000 });
  const r = await p.evaluate(async ([id, SOL]) => {
    const { mundo, esc } = window, { MUNDOS } = await import('/js/datos/lecciones.js'), M = MUNDOS.find(m => m.id === id), out = [], ctr = () => mundo.controles, ids = () => ctr().map(c => c.id);
    const pasa = s => { for (let i = 0; i < s * 30; i++) { esc.t += 1 / 30; mundo.tick?.(1 / 30, esc.t); } }, ir = c => { const q = mundo.puntos.find(x => x.id === c); mundo.visto?.(c); esc.ir(mundo.camaras[q?.cam ?? c]); };
    const hacer = async l => { for (const a of l) { if (typeof a === 'number') pasa(a); else if (a[0] === 'ir') { ir(a[1]); pasa(.3); } else mundo.poner(a[0], a[1] === 'max' ? ctr().find(c => c.id === a[0]).max : a[1]); await new Promise(r => setTimeout(r)); } };
    for (const q of mundo.puntos) { if (!M.fichas[q.id]) out.push('punto sin ficha: ' + q.id); if (q.cam && !mundo.camaras[q.cam]) out.push('punto con cámara inexistente ' + q.id); } 
    for (const N of M.niveles) for (const [i, P] of N.pasos.entries()) {
      const k = `${id}-${N.id}-${i}`; if (!mundo.camaras[P.cam]) out.push(k + ' cámara ' + P.cam);
      for (const [c, v] of Object.entries(P.set ?? {})) { const d = ctr().find(x => x.id === c); if (!d && !(c in mundo.valores)) out.push(k + ' control ' + c); if (d?.op && !d.op.some(o => o[0] === v)) out.push(k + ' opción ' + v); mundo.poner(c, v); } ir(P.cam); pasa(1);
      if (!P.reto) continue; const s = SOL[k]; if (s === undefined) { out.push(k + ' reto sin solución escrita'); continue; } const ok = () => { try { return P.reto.ok(mundo.estado()); } catch (e) { out.push(k + ' ' + e.message); } };
      if (s === null) { out.push('(manual) ' + k); continue; } const antes = ok();
      if (Array.isArray(s)) await hacer(s);
      else if (s === 'dias') for (let d = 1; d < 40 && !ok(); d++) await hacer([['dia', d], .1]);
      
      const fin = ok(); if (antes) out.push('(ya cumplido al entrar) ' + k); if (!fin) out.push('NO LOGRADO ' + k + ' ' + JSON.stringify(mundo.estado()).slice(0, 260));
    } return out; }, [M.id, SOL]);
  for (const x of [...r, ...err]) if (!x.startsWith('(')) mal++; console.log(M.id, [...r, ...err].join('\n   ') || 'bien'); await p.close();
}
await b.close(); process.exit(mal ? 1 : 0);

# Repaso gráfico de los 81 mundos

El motor ya aporta oclusión ambiental, sombras con penumbra, nitidez, copas y palmas de hojas (`js/motor/vegetacion.js`) y un laboratorio nuevo (`js/motor/laboratorio.js`). Este repaso mejora **lo que peor se vea en cada mundo**, sin cambiar su ciencia ni su comportamiento.

## Qué buscar, en orden
1. **Errores visibles:** piezas sueltas o que atraviesan otras, textos tapados, cortados o borrosos, objetos que flotan, costuras, parpadeos.
2. **Siluetas pobres:** esferas, cilindros y cajas sin detalle; personas y animales con extremidades tubulares; arbustos, rocas y hierba facetados. Más segmentos donde se ve el borde, biseles, formas continuas con `mallaSDF`, perfiles con `torno`.
3. **Materiales planos:** color uniforme, plástico en lugar de piel, piedra, metal, vidrio, tela o agua. Usar `detallar`, `MeshPhysicalMaterial` (barniz, tornasol, brillo de tela) y `vidrio()`.
4. **Composición y luz:** sujeto principal claro, contraluz que lo separe del fondo, fondo con profundidad, encuadre inicial que luzca también en vertical.
5. **Movimiento:** suavizar entradas bruscas y dar vida discreta.

## Reglas
- No cambiar `estado()`, controles, cámaras (nombres), puntos, modelos, lecciones ni textos científicos. Se puede afinar la posición de una cámara.
- Máximo 450 mil triángulos contando sombras y, como mucho, 20 % más que antes. Nada de texturas externas ni dependencias.
- Cada cambio se compara con su captura anterior: si no es claramente mejor, se descarta.
- Cuidar el rendimiento: instancias, una sola luz con sombras, transparencias con moderación.
- Cuidado con `vegetacion.js`, `laboratorio.js`, `util.js` y `escena.js`: son compartidos y no se tocan en este repaso.

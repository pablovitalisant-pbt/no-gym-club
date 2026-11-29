# Videos de ejercicios con IA (Flow + Vibes)

Objetivo: gifs/videos fotorrealistas que muestren cada ejercicio bien hecho, con la misma persona y el mismo estudio en todo el catalogo.
Fuentes del metodo (medido en otros ICM de Pablo): icm-contenido `_aprendizajes/CALIBRACION.md` hallazgos 25, 26, 27, 29, 30; icm-cine `_estudio/motores/flow.md`; icm-remedios-caseros `etapas/06_imagenes` y `etapas/07_animacion`.

## La tecnica (una sola instruccion en Flow, personaje consistente)
1. Proyecto de Flow NUEVO y VACIO por tanda (si no, la descarga trae sufijos _2/_3 y se descarta la tanda). Aspecto 9:16, x1, modelo Nano Banana Pro.
2. Un solo envio con todo el texto de `flow-tanda-01.txt`, en este orden: (a) instruccion de consistencia (una imagen por escena, en orden, la primera como referencia de la persona), (b) pedido de titulo (cada imagen titulada solo con su codigo, E1A, E1B...), (c) bloque fijo de persona/estilo/camara, (d) una escena por ejercicio y posicion. Texto en ingles (Flow reescribe y traduce; hallazgo 27).
3. Por que funciona: el agente de Flow toma la primera imagen como referencia visual de la persona (hallazgo 25: 6 de 6 consistentes). Sin la instruccion explicita, a 18 escenas personaje, ropa y fondo derivan (hallazgo 29). Ojo: el efecto de la instruccion textual sola a mas de 6 escenas NO esta medido (la constante nacio sin usarse; BUGS.md 009 de icm-contenido). Este piloto lo mide con 10 imagenes.
4. Plan B medido (hallazgo 30, 15/18 a la primera): crear un Personaje de Flow desde la primera imagen buena y generar una imagen por mensaje con el Personaje adjunto desde el selector "+" (escribir @nombre a mano no sirve).
5. Nada lateralizado en la persona (relojes, aros, tatuajes): la lateralidad no se conserva entre imagenes.
6. La ropa es la palanca barata de consistencia: vestuario fijo y simple.

## Pipeline por ejercicio
1. Dos cuadros: A (posicion de inicio del ejercicio) y B (el extremo: abajo en la flexion, arriba en la remada, etc.). A se anima; B es la referencia para revisar que el clip llegue a la posicion correcta.
2. Vibes (extension Vibes Automation, modo Marco a Video, calidad 720p, bajar las 4 variantes): se anima A con el prompt de `prompts-animacion.txt`. Cada clip dura 5,2 s sin audio y el final tiende a desordenarse: se usa solo el tramo inicial (una repeticion lenta).
3. Revision obligatoria (`revision.md`): cuadros cada 0,25 s a tamano suficiente para contar dedos, contra las instrucciones reales del ejercicio. Se elige la primera variante que pasa.
4. Salida: gif/mp4 en bucle, recortado a la zona del cuerpo, comprimido. Subida a Supabase Storage y `exercises.gif_url` (slice pBravoT aparte, con aprobacion de Pablo; la base es compartida).

## Reglas de seguridad
- Un gif con tecnica incorrecta puede lesionar. Ningun clip entra a la app sin revision visual de Pablo contra `revision.md`.
- Si el movimiento sale mal 3 veces: se reescribe el prompt mas simple; si sigue mal, ese ejercicio no lleva video (se mantiene el placeholder).

## Operan
- Pablo (a mano): pegar en Flow, lanzar el lote en Vibes, dejar los archivos en la carpeta indicada.
- El agente: preparar textos, recibir, recortar, revisar cuadros y proponer variante.
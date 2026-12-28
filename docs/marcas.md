# Marcas: darle personalidad a un artículo

Un artículo se marca como un cuaderno propio: con prisa, con dudas y con cariño por algunas
frases. Cada marca **dice algo**. Si al quitarla no se pierde nada, sobra.

El dibujo no se elige. Cada marca tiene cinco versiones o más, y el sitio las reparte sin
repetir hasta gastarlas; además, el pulso tuerce cada trazo. Los diseños viven en
`src/lib/ink.ts`.

## Qué significa cada una

| Quiero decir | Marca | Se escribe |
|---|---|---|
| Esto no era, o esta idea la descarto | Tachar | `~~grandes cambios~~` |
| Esta palabra cuadra mejor que la otra | Corregir | `~~peor~~ <ins>mejor</ins>` |
| Esta frase sostiene el párrafo | Subrayar | `<em data-annotate="underline">frase</em>` |
| Este nombre o concepto hay que recordarlo | Resaltar | `<mark>concepto</mark>` |
| Esta palabra decide todo | Encerrar | `<strong data-annotate="circle">palabra</strong>` |
| Esto lo digo en voz baja | Paréntesis | `<span data-annotate="paren">aunque sea mal</span>` |
| Se me ocurrió después de escribirlo | Notica encima | `<ruby>empezar<rt>¡hoy!</rt></ruby>` |
| Me acordé de algo mío al leerlo | Apunte al margen | `<aside>me pasa cada enero</aside>`, después del párrafo |

Abrazar un párrafo entero, porque es una sola idea que va junta. Las líneas vacías hacen falta:

```markdown
<div data-annotate="bracket">

El párrafo completo.

</div>
```

Un dibujo va al principio del párrafo que lo inspira: `<i data-doodle="stairs"></i>El texto…`

| Dibujo | Para |
|---|---|
| `arrow` | avanzar, volver, señalar |
| `stairs` | progreso poco a poco |
| `sprout` | lo que crece despacio |
| `bulb` | una idea que conviene guardar |
| `star` | no olvidar |
| `bang` | cuidado aquí |
| `clock` | tiempo, descansos |
| `eye` | mirar, darse cuenta |
| `heart` | querer |
| `question` | la duda, no saber qué viene |
| `pencil` | escribir |
| `tangle` | no saber cómo decirlo, el caos de pensar |

Un nombre mal escrito detiene el build y muestra los que existen.

## Cómo marcar un artículo

1. **Léelo entero sin marcar.** Escribe en una frase qué quiere dejar.
2. **Busca las señales:**
   - «no es esto, es aquello» → tacha *esto* y subraya *aquello*;
   - una frase que repetirías en voz alta → subraya;
   - un nombre que el lector buscará después → resalta;
   - un párrafo que resume el artículo → abrázalo;
   - una emoción o una imagen clara → un dibujo.
3. **Quita la mitad.** Hasta 8 marcas y 3 dibujos por artículo, y nunca dos marcas en la misma
   frase, salvo que una responda a la otra (tachado y su reemplazo).
4. **Comprueba el sentido.** Lee solo lo marcado, en orden: debe contar el artículo.
5. **Míralo en un teléfono.** Si la vista salta de marca en marca, sobran.

## Cómo encontrar los apuntes

Un apunte es lo que Luis diría en voz alta y no cabe en el párrafo. No se inventa: se pregunta.

1. **Una frase por texto.** ¿Qué quiere dejar? Todo apunte la acerca; si se va por otro lado, sobra.
2. **Buscar los huecos** al leer:
   - una frase que podría firmar cualquiera → «¿cuándo te pasó a ti?»;
   - un salto («pasaron muchas cosas») → «¿qué recuerdas de ahí?»;
   - una palabra con peso («gracias», «maestros») → «¿en quién piensas?».
3. **Preguntar como mucho tres cosas**, y que responda hablando, sin ordenar.
4. **Quedarse con sus palabras.** De la respuesta sale una frase de hasta seis palabras, tal como
   la dijo. Lo que explica de más se queda fuera: se interioriza, no se aclara.
5. **Elegir la forma:** corrige una palabra → `<ins>`; cabe encima → `<ruby>`; comenta el párrafo
   → `<aside>`. Uno o dos por texto.

Ejemplo, en «Sobre mí»: a «¿quiénes son tus maestros?» respondió «todos han aportado algo». Eso
va al margen; los nombres, no.

## Límites

- Las marcas nunca cambian las ideas ni las palabras. Un apunte o una corrección es texto nuevo:
  lo escribe Luis.
- No se tacha un dato, un nombre ni una cita ajena.
- Tachar no oculta: el lector y el lector de pantalla siguen leyendo la palabra.
- Ortografía y tildes, antes que las marcas (skill `mi-voz`).

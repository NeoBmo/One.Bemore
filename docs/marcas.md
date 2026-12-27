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

## Límites

- Las marcas nunca cambian las ideas ni las palabras. Un apunte o una corrección es texto nuevo:
  lo escribe Luis.
- No se tacha un dato, un nombre ni una cita ajena.
- Tachar no oculta: el lector y el lector de pantalla siguen leyendo la palabra.
- Ortografía y tildes, antes que las marcas (skill `mi-voz`).

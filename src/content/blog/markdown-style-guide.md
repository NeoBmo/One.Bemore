---
title: 'Introducción a Markdown'
description: 'Lo básico para dar forma a un texto con unos pocos símbolos.'
pubDate: 'Nov 02 2023'
type: ensenanza
series: Markdown
order: 1
---

<i data-doodle="pencil"></i>Markdown es una forma de escribir texto con formato usando símbolos del teclado. Lo publicó John Gruber en 2004, con ayuda de Aaron Swartz, y la idea era simple: que el texto <mark>se lea bien incluso sin convertirlo</mark>.

Este blog está escrito así. Esta página empezó siendo una plantilla; la ajusté, la simplifiqué y la uso para experimentar.

En cada parte verás primero lo que se escribe y después cómo queda.

## Títulos

Se escriben con `#` y un espacio. <em data-annotate="underline">Cuantos más pongas, más pequeño el título</em>. Hay seis niveles.

```markdown
# El título de la página
## Una sección
### Una parte de esa sección
```

## Párrafos

Una línea en blanco separa dos párrafos. Para bajar de línea sin empezar otro párrafo, deja <strong data-annotate="circle">dos espacios</strong> al final.

```markdown
Este es un párrafo.

Este es otro, y aquí termina la línea.  
Esta sigue en el mismo párrafo.
```

Este es un párrafo.

Este es otro, y aquí termina la línea.  
Esta sigue en el mismo párrafo.

## Dar énfasis

```markdown
**negrita**, _cursiva_,
~~tachado~~ y `código`
```

**negrita**, _cursiva_,
~~tachado~~ y `código`

## Listas

Con números si el orden importa; con guiones si no. Para meter una lista dentro de otra, alinéala con el texto de arriba.

```markdown
1. Abrir el cuaderno
2. Escribir
   - una idea
   - una duda
3. Volver a leer
```

1. Abrir el cuaderno
2. Escribir
   - una idea
   - una duda
3. Volver a leer

## Citas

```markdown
> Esto lo dijo otra persona.
```

> Esto lo dijo otra persona.

## Enlaces e imágenes

Son casi iguales: la imagen lleva un `!` delante. Entre corchetes va el texto; en la imagen, ese texto la describe para quien no puede verla.

```markdown
[Volver al archivo](/blog/)

![Un cuaderno abierto](./cuaderno.jpg)
```

[Volver al archivo](/blog/)

## Tablas

Las barras separan columnas, y los guiones separan el encabezado del resto.

```markdown
| Símbolo | Para qué |
| ------- | -------- |
| `#`     | títulos  |
| `>`     | citas    |
```

| Símbolo | Para qué |
| ------- | -------- |
| `#`     | títulos  |
| `>`     | citas    |

## Código

Dentro de una frase, un acento grave a cada lado. Para varias líneas, tres acentos graves antes y después; junto a los primeros va el nombre del lenguaje, y así sale con colores.

````markdown
```js
const saludo = 'hola';
```
````

```js
const saludo = 'hola';
```

## Una línea para separar

Tres guiones, con una línea en blanco antes. Sin ella, la frase de arriba se convierte en título.

```markdown
Aquí termina una idea.

---

Aquí empieza otra.
```

## Para seguir

<i data-doodle="bulb"></i>El tachado y las tablas llegaron después del Markdown original, así que algún sitio puede no reconocerlos. Todo lo demás funciona casi en cualquier parte.

Puedes leer [la página original de John Gruber](https://daringfireball.net/projects/markdown/) o la [Markdown Guide](https://www.markdownguide.org/), las dos en inglés.

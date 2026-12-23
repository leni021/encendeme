# encendeme

**Una terraza de Año Nuevo en 3D: tus amigos te dejan cohetes con un mensaje adentro, y a las 00:00 del 1 de enero explotan y se leen.**

### [Probala en encendeme.pages.dev](https://encendeme.pages.dev)

![Dejame un cohete](web/portada.jpg)

|        Armás tu terraza        |              La personalizás               |                Te dejan un cohete                |          A las 00:00 explota           |
| :----------------------------: | :----------------------------------------: | :----------------------------------------------: | :------------------------------------: |
| ![Inicio](capturas/inicio.jpg) | ![Personalizar](capturas/personalizar.jpg) | ![Dejar un cohete](capturas/dejar-un-cohete.jpg) | ![Medianoche](capturas/medianoche.jpg) |

## La idea

Cohetes de luz, en la pantalla y sin ruido: cada uno lleva un mensaje de alguien que te quiere.

1. Ponés tu nombre y elegís cómo es tu terraza. No hay que crear una cuenta.
2. Compartís tu link en una historia o por WhatsApp.
3. Tus amigos te escriben y eligen la forma y el color de la explosión.
4. A la medianoche de tu ciudad encendés la mecha y leés los mensajes uno por uno.

## Qué tiene

- **Escena 3D armada por código**, sin modelos descargados: 8 lugares (entre ellos, tres casas de barrio), 6 opciones para personalizar y un cartel con tu nombre.
- **12 cohetes y 10 colores**: cada uno explota distinto, desde una palmera hasta dos copas que brindan o el 2027 escrito en el cielo.
- **Foto lista para compartir**: se genera en el celular. En el estado de WhatsApp sale con el link escrito abajo; en Instagram copia el link y explica cómo pegarlo con el sticker. Si la persona entró desde el navegador de Instagram o desde la compu, le ofrece otro camino (abrir en Chrome o Safari, o seguir en el celular con un QR).
- **Vista previa con nombre**: al pegar el link en WhatsApp aparece "Dejale un cohete a Leni".
- **4 idiomas** (español rioplatense, español neutro, inglés y portugués) que se detectan solos.
- **Liviana**: unos 290 KB en la primera visita, 3D incluido. Si el equipo no soporta 3D, muestra una versión en 2D.

## Cómo está hecha

| Parte                                     | Con qué                                               |
| ----------------------------------------- | ----------------------------------------------------- |
| Página                                    | HTML, CSS y JavaScript, sin frameworks ni compilación |
| 3D                                        | Three.js, recortado a lo que usa la página            |
| Fuegos artificiales y foto para historias | Canvas 2D                                             |
| Base de datos                             | Supabase (Postgres)                                   |
| Publicación y vista previa de links       | Cloudflare Pages y un Worker                          |
| Pruebas                                   | Node, PGlite (Postgres en memoria) y Playwright       |

### Los mensajes sellados

La regla de no leer antes de tiempo se cumple en la base de datos, no en la pantalla:

- Las tablas están cerradas. La página solo puede llamar a unas pocas funciones ([`supabase/esquema.sql`](supabase/esquema.sql)).
- Hasta la medianoche, la función que usa el dueño devuelve quién le escribió y el mensaje vacío.
- El código para entrar se guarda como hash SHA-256. No se piden mail ni teléfono.
- Hay topes de uso por hora para frenar el spam. La dirección IP se guarda como hash, nunca tal cual.

La clave que aparece en `web/config.js` es la pública de Supabase: solo sirve para llamar a esas funciones.

## Estructura

```
web/          la página
  app.js        pantallas
  escena.js     escena 3D: cartel, cámara y luces
  lugares.js    edificio, torre, casona, refugio y muelle
  casas.js      las tres casas de barrio
  juguetes.js   los doce cohetes
  explosiones.js cómo explota cada uno
  motor.js      cielo, lanzamientos y foto para historias
  compartir.js  menú de compartir, QR y descargas
  textos.js     los cuatro idiomas
  _worker.js    vista previa de links en Cloudflare
supabase/     tablas, permisos, funciones y métricas de uso
pruebas/      base de datos y recorrido completo en un Chrome real
```

## Probarla en tu compu

Necesitás Node 20 o más nuevo.

```bash
npm install
npm start   # http://localhost:5173, con datos de ejemplo
npm test    # usa el Chrome que tengas instalado
```

## Licencias de terceros

[Three.js](licencias/three.txt) y qrcode-generator (MIT). Tipografías [Dela Gothic One](licencias/dela-gothic-one.txt) y [Hanken Grotesk](licencias/hanken-grotesk.txt) (SIL Open Font License).

---

Hecha por **Lenning Hidalgo Ramos** · [GitHub](https://github.com/leni021) · [LinkedIn](https://www.linkedin.com/in/lenning-hidalgo-ramos-916665216) · [X](https://x.com/lenningdev) · [hidalgosoluciones.dev](https://hidalgosoluciones.dev)

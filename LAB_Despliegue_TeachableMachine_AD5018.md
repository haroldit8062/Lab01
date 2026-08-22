# LAB — De modelo a producto: despliegue de un clasificador

**Curso:** AD5018 – Inteligencia Artificial para Negocios
**Modalidad:** Sesión de laboratorio, 120 minutos, trabajo en equipo
**Prerrequisito:** Caso de uso del equipo ya definido y validado

---

## 1. Objetivo

Al terminar la sesión, cada equipo tendrá **una URL pública** que cualquier persona puede abrir desde su celular y usar sin instrucciones.

La distinción que este laboratorio busca instalar:

> Un **modelo** recibe una entrada y devuelve una distribución de probabilidad.
> Un **producto** recibe a un usuario, decide qué hacer con esa distribución, se comporta razonablemente cuando no está seguro, y deja rastro de lo que hizo.

Entrenar el modelo les va a tomar 20 minutos. El resto de la sesión es donde ocurre el aprendizaje.

En este laboratorio el modelo **vive dentro de su repositorio**, no en un servidor de Google. Esa decisión es deliberada: el modelo pasa a ser un activo de su producto, versionado junto al código, y ustedes controlan cada paso entre la entrada del usuario y la decisión final.

---

## 2. Punto de partida

Cada equipo llega con su caso ya definido. **Este laboratorio no discute el caso**: lo despliega.

Antes de tocar código, escriban estas tres líneas (irán al README del repositorio):

1. **Usuario:** ¿quién abre esta aplicación y en qué momento?
2. **Decisión:** ¿qué hace esa persona distinto después de ver el resultado?
3. **Costo del error:** ¿qué pasa si el sistema se equivoca? ¿Es peor un falso positivo o un falso negativo?

La tercera línea determina el umbral que van a configurar más adelante. Si no la responden ahora, más tarde elegirán un número arbitrario.

---

## 3. Stack obligatorio

| Capa | Herramienta |
|---|---|
| Entrenamiento | Teachable Machine — proyecto de imagen |
| Modelo | Exportación **TensorFlow.js → Descargar**, archivos alojados en su propio repositorio |
| Aplicación | HTML + CSS + JavaScript, sin build step |
| Repositorio | GitHub, repositorio público |
| Publicación | GitHub Pages |
| Entorno de desarrollo | VS Code o Antigravity, con asistente de IA |

**Restricciones:**

- **Sin frameworks con build step.** Nada de React, Vue, Next ni `npm run build`. El sitio debe funcionar sirviendo archivos estáticos tal cual.
- **Sin backend.** Todo corre en el navegador del usuario.
- **Sin modelo en la nube de Google.** Los pesos son suyos y viven en su repo.
- Librerías por CDN sí están permitidas para estilos e íconos (Tailwind CDN, Bootstrap, Google Fonts, Lucide, etc.).

---

## 4. Especificación funcional del producto

Esto **no es una lista de pasos**: es la especificación de comportamiento que su producto debe cumplir. Cómo lo implementan es decisión de ustedes.

### R1 — Umbral de confianza y clase de rechazo

El producto debe tener una respuesta posible además de las clases entrenadas: **"no estoy seguro"**.

- Definan un umbral. Si la confianza máxima queda por debajo, el producto **no clasifica**: comunica incertidumbre y sugiere qué hacer.
- El umbral debe ser una constante nombrada y visible al inicio del script, no un número perdido en medio de un `if`.
- El umbral debe estar **justificado por el costo del error** que escribieron en la sección 2.

Un modelo siempre devuelve una clase. Un producto puede abstenerse.

### R2 — Acción de negocio diferenciada por clase

Mostrar el nombre de la clase y el porcentaje **no es un producto**. Cada clase debe disparar una respuesta distinta y accionable para el usuario.

- Texto orientado a la decisión, no a la etiqueta técnica.
- Diferenciación perceptible entre clases.
- La respuesta de rechazo (R1) también necesita su propia acción.

Comparen: `pan_quemado — 0.87` frente a `Producto no apto para venta. Sepáralo del lote y registra la merma.`

### R3 — Registro de predicciones

El producto debe acumular las predicciones de la sesión: al menos entrada, clase, confianza y decisión tomada.

Este registro es lo que después les permite responder preguntas que ningún modelo responde solo: ¿en qué clase falla más?, ¿cuántas veces se abstuvo?, ¿el umbral está bien calibrado?

### R4 — Aviso de privacidad y uso de cámara

Antes de capturar imagen, el usuario debe ver un aviso breve que indique:

- Qué se captura y con qué finalidad.
- Que el procesamiento ocurre en su propio dispositivo y no se almacenan imágenes en servidores.
- Quién es responsable de la aplicación.

Referencia: Ley N.° 29733, Ley de Protección de Datos Personales. Una imagen de rostro es dato personal; una imagen de producto en línea de producción no lo es. Su aviso debe ser correcto para **su** caso, no genérico.

---

## 5. Libertad de diseño

Los requisitos R1–R4 definen **qué debe hacer** el producto. Nada en este documento define cómo debe verse ni cómo debe interactuar.

Ustedes deciden libremente:

- **Modo de captura:** cámara en vivo continua, botón de captura única, subir una foto desde galería, o una combinación.
- **Layout, tipografía, paleta, animaciones, tono de voz de los textos.**
- **Cómo se representa la confianza:** número, barra, semáforo, o no mostrarla si su usuario no la necesita.
- **Dónde vive el registro:** tabla visible, panel colapsable, exportable a CSV.
- **Idioma y registro lingüístico** apropiados para su usuario.

Tres condiciones no negociables:

1. **Usable en celular.** El dispositivo de prueba es un teléfono, no una laptop.
2. **Comprensible sin explicación previa.** Si necesitan estar al lado del usuario para que entienda qué hacer, el producto no está terminado.
3. **La decisión debe ser lo más visible de la pantalla.** No el logo, no el porcentaje, no la marca de agua de Teachable Machine.

Como el modelo está descargado, también tienen libertad sobre el procesamiento. Opcional, si les sobra tiempo: suavizar la predicción promediando los últimos N frames, mostrar la segunda clase más probable cuando el margen entre las dos primeras es estrecho, o aplicar umbrales distintos por clase cuando el costo del error es asimétrico.

---

## 6. Guía paso a paso

Sigan los pasos en orden. Cada paso termina con un **punto de control**: si no lo cumplen, no avancen — el error se vuelve mucho más difícil de encontrar después.

### Paso 0 — Preparación (antes de la sesión)

- Cuenta de GitHub activa, con la sesión iniciada en el navegador.
- VS Code o Antigravity instalado.
- En VS Code: instalar la extensión **Live Server** (ícono de extensiones en la barra lateral → buscar "Live Server" → Install).
- Las imágenes de entrenamiento de su caso, listas para capturar o subir.

**Punto de control:** pueden abrir github.com y ven su nombre de usuario arriba a la derecha.

---

### Paso 1 — Entrenar el modelo

1. Vayan a `teachablemachine.withgoogle.com` → **Get Started** → **Image Project** → **Standard image model**.
2. Renombren cada clase con un nombre corto, en minúsculas y sin espacios (`apto`, `no_apto`). Ese texto exacto aparecerá luego en su código.
3. Carguen o capturen al menos **40 imágenes por clase**, variando fondo, iluminación y ángulo. Si todas las fotos de una clase tienen el mismo fondo, el modelo aprenderá el fondo, no el objeto.
4. **Train Model**. No cierren la pestaña durante el entrenamiento.
5. Prueben en el panel **Preview** con ejemplos que no usaron para entrenar.

**Punto de control:** en Preview, el modelo acierta en ejemplos nuevos y las barras de confianza cambian al mover el objeto.

---

### Paso 2 — Exportar y descargar el modelo

1. **Export Model** → pestaña **Tensorflow.js** → opción **Download** (no "Upload my model").
2. **Download my model**. Se descarga un archivo `.zip`.
3. Descompriman el `.zip`. Deben ver exactamente tres archivos:

| Archivo | Contenido |
|---|---|
| `model.json` | Arquitectura de la red y el índice de los pesos |
| `weights.bin` | Los parámetros entrenados (binario, es el archivo pesado) |
| `metadata.json` | Nombres de las clases, tamaño de entrada esperado |

4. Abran `metadata.json` en el editor y confirmen que los nombres de sus clases son los correctos.

**Punto de control:** tienen los tres archivos descomprimidos en una carpeta. Si solo ven el `.zip`, no está descomprimido.

---

### Paso 3 — Armar la carpeta del proyecto

Creen una carpeta en su computadora con esta estructura:

```
mi-producto/
├── index.html
├── model/
│   ├── model.json
│   ├── weights.bin
│   └── metadata.json
├── README.md
└── PROMPTS.md
```

- El archivo principal **debe llamarse `index.html`**, en minúsculas. GitHub Pages busca ese nombre exacto.
- Los tres archivos del modelo van dentro de `model/`, sin subcarpetas adicionales.
- Pueden agregar `style.css` y `app.js` si prefieren separar el código.

**Punto de control:** la estructura de carpetas coincide con el diagrama.

---

### Paso 4 — Construir el producto con IA

Abran la carpeta en VS Code o Antigravity (**File → Open Folder**) y usen el asistente de IA.

Su prompt debe incluir, como mínimo:

- El caso de uso y quién es el usuario.
- Los cuatro requisitos R1–R4 de la sección 4, con el valor del umbral que eligieron.
- Las decisiones de UX de la sección 5 que ya tomaron.
- Los nombres exactos de sus clases, tal como aparecen en `metadata.json`.
- Los siguientes datos técnicos, que el asistente **no puede adivinar**:

```
Las librerías se cargan por CDN:
<script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8/dist/teachablemachine-image.min.js"></script>

El modelo está descargado localmente en la carpeta ./model/
Se carga con: tmImage.load("./model/model.json", "./model/metadata.json")
NO uses una URL de teachablemachine.withgoogle.com
```

Guarden ese prompt en `PROMPTS.md`.

> **Cuidado:** si le piden simplemente "una app de Teachable Machine", el asistente reproducirá el demo oficial: modelo en la nube, sin umbral, sin acción de negocio, sin registro. Ese resultado no cumple los requisitos.

**Punto de control:** existe un `index.html` con contenido y el prompt está guardado.

---

### Paso 5 — Probar en local

1. En VS Code: clic derecho sobre `index.html` → **Open with Live Server**. Se abre el navegador en una dirección tipo `http://127.0.0.1:5500`.
2. Autoricen el acceso a la cámara cuando el navegador lo pida.
3. Abran la consola del navegador (**F12** → pestaña **Console**) y revisen si hay errores en rojo.

> **No abran `index.html` con doble clic.** Eso usa `file://` y el modelo **no cargará nunca**: el navegador bloquea la lectura de archivos locales por seguridad. Es el error más frecuente de esta sesión.

**Punto de control:** el modelo carga, la cámara funciona y las predicciones cambian en tiempo real.

---

### Paso 6 — Crear el repositorio en GitHub

1. En github.com: botón **+** arriba a la derecha → **New repository**.
2. **Repository name:** un nombre sin espacios ni tildes (por ejemplo `clasificador-lotes`).
3. **Visibility: Public.** Obligatorio — GitHub Pages no publica repositorios privados en cuentas gratuitas.
4. No marquen "Add a README file".
5. **Create repository**.

**Punto de control:** ven una página con instrucciones de git y la URL de su repositorio vacío.

---

### Paso 7 — Subir los archivos

La ruta más simple, sin usar comandos:

1. En la página del repositorio vacío: enlace **uploading an existing file**.
2. Arrastren desde el explorador de archivos **el contenido** de `mi-producto/` (no la carpeta contenedora): `index.html`, la carpeta `model/`, `README.md`, `PROMPTS.md`.
3. Esperen a que las tres barras de progreso del modelo terminen. `weights.bin` es el más pesado.
4. Escriban un mensaje en **Commit changes** y confirmen.

*Alternativa:* si el equipo ya maneja git o GitHub Desktop, pueden usarlo. El resultado debe ser el mismo.

**Punto de control:** en la vista del repositorio ven `index.html` y, al entrar a `model/`, los tres archivos. Hagan clic en `weights.bin`: debe mostrar el tamaño en KB o MB, no un mensaje de archivo vacío.

---

### Paso 8 — Activar GitHub Pages

1. En el repositorio: pestaña **Settings** → menú lateral izquierdo → **Pages**.
2. En **Source**, elijan **Deploy from a branch**.
3. En **Branch**, seleccionen `main` y carpeta `/ (root)`. **Save**.
4. Esperen entre 1 y 3 minutos. Recarguen la página de Settings → Pages: aparecerá un recuadro con su URL, del tipo `https://usuario.github.io/nombre-repo/`.

**Punto de control:** la URL aparece y al abrirla ven su producto, no un error 404. Si sale 404, esperen un minuto más y recarguen antes de asumir que algo falló.

---

### Paso 9 — Probar en celular

1. Abran la URL en el teléfono. Verifiquen que empiece con **https://** — la cámara no funciona sobre http.
2. Autoricen el acceso a la cámara.
3. Prueben con un objeto real de su caso.

**Punto de control:** una persona del equipo que no escribió el código logra usar el producto en su propio teléfono sin que nadie le explique qué hacer.

---

### Paso 10 — Iterar

Para cada corrección: editen en local, prueben con Live Server, y vuelvan a subir el archivo modificado a GitHub (**Add file → Upload files**, o editando directamente desde la web con el ícono de lápiz). Pages se actualiza solo, con uno o dos minutos de retraso. Si no ven el cambio, recarguen forzando la caché (**Ctrl+Shift+R** / **Cmd+Shift+R**).

---

## 7. Cronograma

| Tiempo | Bloque | Pasos |
|---|---|---|
| 0–10 | Encuadre y las tres líneas de la sección 2 | — |
| 10–30 | Entrenar, exportar y descargar el modelo | 1–3 |
| 30–45 | Diseño de la interacción y redacción del prompt | 4 |
| 45–75 | Construcción con asistente de IA y prueba local | 4–5 |
| 75–100 | Repositorio, subida y publicación | 6–8 |
| 100–115 | Prueba en celular y protocolo de pruebas | 9 |
| 115–120 | Cierre comparativo | — |

Si a los 75 minutos no tienen la aplicación completa, **suban igual lo que tengan** y sigan corrigiendo sobre la versión publicada. Un producto incompleto desplegado enseña más que uno perfecto en su laptop.

---

## 8. Reglas de uso de IA

El uso de asistentes de IA para generar el código es **obligatorio**, no opcional. Las condiciones:

1. **El prompt principal se versiona** en `PROMPTS.md`, junto con las correcciones relevantes que tuvieron que hacer.
2. **Deben poder explicar cualquier línea.** Durante la sesión se les puede pedir que expliquen qué hace un bloque específico de su código. "Lo generó la IA" no es respuesta.
3. **La especificación la escriben ustedes.** El valor de su prompt está en las secciones 4 y 5 de este documento.

---

## 9. Protocolo de pruebas

Ejecuten 10 pruebas con la aplicación ya publicada, desde un dispositivo distinto al que la construyó. Registren:

| # | Entrada (qué mostraron) | Clase predicha | Confianza | Decisión del producto | ¿Correcta? | Observación |
|---|---|---|---|---|---|---|

Distribución mínima de los 10 casos:

- **6 casos claros:** ejemplos típicos de sus clases.
- **2 casos ambiguos:** entradas en el límite entre dos clases.
- **2 casos fuera de dominio:** algo que no pertenece a ninguna clase entrenada (una mano, una pared, un objeto cualquiera).

Los últimos 4 son los importantes. Un modelo entrenado con dos clases clasificará una pared vacía como una de esas dos clases, con alta confianza. Su producto debe demostrar qué hace ante eso.

---

## 10. Entregables

1. **URL pública** de GitHub Pages, funcional al momento de la revisión.
2. **Repositorio de GitHub** público, con `model/` completo, el código del sitio, `README.md` (tres líneas de la sección 2 y justificación del umbral) y `PROMPTS.md`.
3. **Log de pruebas** con los 10 casos.

---

## 11. Rúbrica

| Criterio | Peso | Qué se evalúa |
|---|---|---|
| **Producto desplegado y usable** | 30% | La URL abre desde un dispositivo externo, el modelo carga desde el propio repositorio, funciona en celular, se entiende sin explicación previa |
| **Comportamiento bajo incertidumbre** | 30% | Existe umbral y clase de rechazo, el valor está justificado por el costo del error del caso, el producto se abstiene efectivamente en los casos fuera de dominio |
| **Traducción a decisión de negocio** | 25% | Cada clase dispara una acción diferenciada y accionable; el usuario sabe qué hacer sin interpretar el número de confianza |
| **Trazabilidad y transparencia** | 15% | Log completo de 10 casos con la distribución exigida, `PROMPTS.md` presente, aviso de privacidad correcto para el tipo de dato del caso |

El diseño visual no se califica por sí mismo. Se califica en la medida en que hace usable el producto y hace visible la decisión.

---

## 12. Fallas frecuentes

| Síntoma | Causa habitual | Solución |
|---|---|---|
| El modelo no carga; la consola muestra error de `fetch` o CORS | Abrieron `index.html` con doble clic (`file://`) | Usar Live Server o probar directamente en Pages |
| Funciona en local pero no en Pages | Ruta absoluta del sistema en vez de `./model/`, o diferencia de mayúsculas en `Model/` vs `model/` | Corregir la ruta; GitHub distingue mayúsculas |
| Pages responde 404 en `weights.bin` | El binario no se subió o el `.zip` nunca se descomprimió | Verificar el archivo en la vista del repositorio |
| Pages responde 404 en todo el sitio | El archivo no se llama `index.html`, o quedó dentro de una subcarpeta | Mover a la raíz del repositorio |
| La cámara no se activa en el celular | La URL se abrió por http | Verificar el https:// de Pages |
| Las clases aparecen con nombres genéricos | `metadata.json` es de otro modelo o se editó a mano | Volver a exportar desde Teachable Machine |
| El producto nunca dice "no sé" | Umbral demasiado bajo, o se comparó contra la suma de probabilidades en vez del máximo | Revisar la lógica de R1 |
| Todo se clasifica en una sola clase | Pocos ejemplos, o todos con el mismo fondo e iluminación | Reentrenar con más variación |

---

## 13. Cierre

Con su propia entrega en pantalla, completen esta tabla en plenaria:

| | Modelo | Producto |
|---|---|---|
| Entrada | | |
| Salida | | |
| ¿Qué hace cuando no sabe? | | |
| ¿Quién lo usa? | | |
| ¿Qué falla si se cae? | | |
| ¿Cuánto costó construirlo? | | |

Pregunta final para el equipo: **si mañana entrenaran un modelo cinco puntos porcentuales más preciso, ¿qué mejoraría en el producto?** Si la respuesta es "poco", ya entendieron dónde vive el valor.

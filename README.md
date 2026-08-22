# LabSalud — Módulo de Autovalidación de Datos Personales en Recepción Clínica

**Curso:** AD5018 – Inteligencia Artificial para Negocios  
**Despliegue:** GitHub Pages (Ejecución 100% en cliente, sin backend, con modelo local en TensorFlow.js)  
**Responsable:** Laboratorio Clínico — Proyecto académico  

---

## 1. Fundamentos del Producto (Sección 2 del Laboratorio)

### 1. Usuario
> **¿Quién abre esta aplicación y en qué momento?**  
> Un paciente que llega a la recepción de un laboratorio clínico para realizarse una prueba médica (análisis de sangre, orina, perfil hormonal, etc.). La aplicación se presenta en un tótem o pantalla interactiva en el momento del check-in, inmediatamente después de que el sistema le muestra sus datos personales en pantalla para validación antes de la toma de muestra.

### 2. Decisión
> **¿Qué hace esa persona distinto después de ver el resultado?**  
> Dependiendo del gesto reconocido por el producto, se ejecuta una acción de negocio inmediata:
> - **Pulgar arriba (👍, Confianza $\ge 0.85$):** *"Datos confirmados. Continúa a sala de espera."*  
>   $\rightarrow$ Habilita la emisión del ticket de atención, confirma la coincidencia de datos y avanza el flujo a la sala de toma de muestras.
> - **Pulgar abajo (👎, Confianza $\ge 0.85$):** *"Vamos a corregir tus datos. Dirígete a recepción."*  
>   $\rightarrow$ Detiene el flujo automatizado y genera una alerta para que un asistente humano en ventanilla atienda presencialmente al paciente y rectifique la información.
> - **No estoy seguro / Fuera de umbral ($< 0.85$):** *"No pudimos confirmar tu gesto. Por favor dirígete a recepción para continuar."*  
>   $\rightarrow$ Ante duda o falta de claridad en la imagen, el sistema **no asume** una decisión y deriva al paciente con el personal de soporte.

### 3. Costo del error y Justificación del Umbral ($0.85$)
> **¿Qué pasa si el sistema se equivoca? ¿Es peor un falso positivo o un falso negativo?**  
> En el contexto clínico, un **falso positivo** (el sistema confirma erróneamente que los datos son correctos cuando en realidad tenían fallas) es **crítico y de alto riesgo médico**, ya que provocaría procesar tubos de ensayo o resultados diagnósticos con el nombre, DNI o análisis equivocado de otro paciente.  
> Por el contrario, un **falso negativo** (derivar a ventanilla a un paciente cuyos datos sí estaban bien) solo cuesta unos pocos segundos adicionales de atención humana, siendo un costo plenamente tolerable.
>
> Por esta asimetría de riesgos, **establecemos un umbral estricto de $\text{0.85}$ ($85\%$)**. Si la probabilidad máxima no alcanza el 85%, el sistema se abstiene (R1) y prioriza la seguridad clínica del paciente.

---

## 2. Cumplimiento de Especificaciones Funcionales

| Requisito | Implementación en este Producto |
|---|---|
| **R1 — Umbral y Rechazo** | Constante visible `CONFIDENCE_THRESHOLD = 0.85` en `app.js`. Ante cualquier predicción $< 0.85$, se activa la respuesta de incertidumbre y sugerencia al paciente. |
| **R2 — Acción de Negocio** | La pantalla no muestra simplemente etiquetas técnicas (`pulgar_arriba: 0.91`), sino paneles de acción con jerarquía visual preponderante y directivas claras para el paciente. |
| **R3 — Registro de Auditoría** | Historial de predicciones en sesión acumulando timestamp, gesto, confianza exacta y decisión tomada, con métricas en tiempo real y función de exportación a `.csv`. |
| **R4 — Privacidad y Ley N.° 29733** | Aviso visible y modal de privacidad antes de la captura. Se garantiza que el procesamiento de video ocurre **100% en el dispositivo del usuario** mediante TensorFlow.js, sin almacenar fotos ni enviarlas a servidores. |

---

## 3. Estructura del Repositorio

```
teachablemachine1/
├── index.html          # Interfaz web responsiva (Mobile-First)
├── style.css           # Sistema de diseño clínico y estilos
├── app.js              # Lógica de inferencia local, umbrales y auditoría
├── README.md           # Documentación del caso y justificación de negocio
├── PROMPTS.md          # Bitácora de prompts utilizados con IA
└── model/              # Activos del modelo descargado
    ├── model.json      # Arquitectura de la red neuronal
    ├── metadata.json   # Metadatos y etiquetas ("Pulgar arriba", "Pulgar abajo")
    └── weights.bin     # Pesos entrenados (archivo binario)
```

---

## 4. Protocolo de Pruebas (10 Casos)

| # | Tipo de Caso | Entrada (Entorno / Gesto) | Clase Predicha | Confianza | Decisión del Producto | ¿Correcta? | Observación |
|---|---|---|---|---|---|---|---|
| 1 | Claro | Pulgar arriba frontal, buena luz | `Pulgar arriba` | 96% | Datos confirmados $\rightarrow$ Sala de espera | ✅ Sí | Gesto nítido y centrado. |
| 2 | Claro | Pulgar arriba con fondo clínico | `Pulgar arriba` | 91% | Datos confirmados $\rightarrow$ Sala de espera | ✅ Sí | Supera ampliamente el umbral. |
| 3 | Claro | Pulgar arriba en ángulo leve | `Pulgar arriba` | 88% | Datos confirmados $\rightarrow$ Sala de espera | ✅ Sí | Detectado correctamente. |
| 4 | Claro | Pulgar abajo frontal | `Pulgar abajo` | 94% | Corregir datos $\rightarrow$ Recepción | ✅ Sí | Acción de derivación activada. |
| 5 | Claro | Pulgar abajo con movimiento lento | `Pulgar abajo` | 89% | Corregir datos $\rightarrow$ Recepción | ✅ Sí | Detección estable. |
| 6 | Claro | Pulgar abajo con luz tenue | `Pulgar abajo` | 86% | Corregir datos $\rightarrow$ Recepción | ✅ Sí | Supera el umbral de 85%. |
| 7 | Ambiguo | Mano abierta / palma semi-cerrada | `Pulgar arriba` | 64% | **No seguro $\rightarrow$ Derivar a recepción** | ✅ Sí | **R1 actuó correctamente:** Se abstuvo por estar debajo de 85%. |
| 8 | Ambiguo | Pulgar horizontal / indeciso | `Pulgar abajo` | 71% | **No seguro $\rightarrow$ Derivar a recepción** | ✅ Sí | **R1 actuó correctamente:** Evitó una decisión prematura. |
| 9 | Fuera de dominio | Rostro del paciente sin manos | `Pulgar abajo` | 58% | **No seguro $\rightarrow$ Derivar a recepción** | ✅ Sí | **R1 actuó correctamente:** No clasificó el rostro como gesto. |
| 10 | Fuera de dominio | Tarjeta DNI / Documento físico | `Pulgar arriba` | 62% | **No seguro $\rightarrow$ Derivar a recepción** | ✅ Sí | **R1 actuó correctamente:** Se abstuvo ante objeto no entrenado. |

---

## 5. Instrucciones para Ejecución Local y Despliegue

### Ejecución en Local
> **Importante:** Por restricciones de seguridad del navegador con TensorFlow.js (`fetch`), no abras `index.html` con doble clic (`file://`).
1. Usa **Live Server** en VS Code o ejecuta en terminal:
   ```bash
   npx serve .
   # o con python:
   python -m http.server 8000
   ```
2. Abre tu navegador en `http://localhost:8000` o `http://127.0.0.1:5500`.

### Despliegue en GitHub Pages
1. Sube los archivos a un repositorio público en GitHub.
2. Ve a **Settings** $\rightarrow$ **Pages**.
3. En **Source**, selecciona `Deploy from a branch` $\rightarrow$ rama `main` $\rightarrow$ carpeta `/ (root)`.
4. Guarda y espera 1 a 2 minutos hasta obtener tu URL pública HTTPS.

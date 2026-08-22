# Registro de Prompts e Iteraciones con Asistente de IA (PROMPTS.md)

**Curso:** AD5018 – Inteligencia Artificial para Negocios  
**Proyecto:** LabSalud — Módulo de Autovalidación de Datos Personales  

---

## 1. Prompt Principal de Construcción del Producto

```text
Actúa como un desarrollador frontend senior y diseñador de productos de IA.
Vamos a construir una aplicación web estática (HTML, CSS y JavaScript Vanilla, sin frameworks ni build steps) para desplegar un modelo de Teachable Machine en GitHub Pages.

Contexto de negocio y caso de uso:
- Aplicación de check-in y validación de datos personales en el área de recepción de un laboratorio clínico.
- El usuario es un paciente que llega a su cita médica y debe confirmar si los datos mostrados en pantalla (nombre, DNI, examen solicitado) son correctos antes de pasar a toma de muestras.

Requisitos de Producto Obligatorios:
1. R1 (Umbral y Rechazo):
   - Configura una constante visible al inicio: `const CONFIDENCE_THRESHOLD = 0.85;`.
   - Justificación: En salud, un falso positivo (confirmar datos erróneos) es un error médico de alto costo. Si la confianza es menor a 0.85, el sistema DEBE abstenerse ("No pudimos confirmar tu gesto. Por favor dirígete a recepción para continuar.").
2. R2 (Acción de Negocio Diferenciada):
   - "Pulgar arriba" (>= 0.85): "Datos confirmados. Continúa a sala de espera." (Habilita avance de flujo e impresión de ticket).
   - "Pulgar abajo" (>= 0.85): "Vamos a corregir tus datos. Dirígete a recepción." (Detiene proceso y deriva a recepcionista humano).
   - Rechazo / Incertidumbre (< 0.85): "No pudimos confirmar tu gesto. Por favor dirígete a recepción para continuar."
   - El panel de decisión debe ser lo más visible de la pantalla.
3. R3 (Registro de Auditoría):
   - Panel de auditoría en sesión con tabla interactiva (Hora, Entrada/Gesto, Confianza, Decisión tomada, Badge de resultado).
   - Métricas de conteo en vivo (Total, Confirmados, Correcciones, Abstenciones).
   - Botón para exportar el log a formato CSV.
4. R4 (Aviso de Privacidad y Ley N.° 29733):
   - Modal y banner de privacidad indicando que el video se procesa 100% de manera local en el navegador del dispositivo del paciente y que no se almacenan imágenes en servidores.
   - Responsable: "Laboratorio Clínico — Proyecto académico".

Datos Técnicos Específicos:
- Librerías por CDN:
  <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@1.3.1/dist/tf.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@teachablemachine/image@0.8/dist/teachablemachine-image.min.js"></script>
- Carga de modelo local en carpeta ./model/:
  tmImage.load("./model/model.json", "./model/metadata.json")
- NO uses URLs de teachablemachine.withgoogle.com.
- Clases exactas del modelo: "Pulgar arriba", "Pulgar abajo".
- Interfaz moderna, estética médica/clínica limpia, mobile-first con cámara continua y efecto espejo.
```

---

## 2. Prompts de Refinamiento e Iteración

### Iteración 1: Estabilización de Gesto para Auditoría
```text
Evita que el bucle continuo de requestAnimationFrame registre 60 filas por segundo en la tabla de auditoría (R3). Implementa una ventana de estabilidad (debounce o buffer de frames consecutivos) de modo que solo registre una entrada en el log cuando un gesto o estado se mantenga firme durante aproximadamente 0.4 segundos (~12 frames).
```

### Iteración 2: Simulación Dinámica de Pacientes para Demostración
```text
Agrega una funcionalidad en la interfaz que permita simular diferentes pacientes al presionar "Siguiente Paciente / Reiniciar", para que durante las pruebas en vivo o evaluación en celular se pueda demostrar el flujo completo con varios casos realistas.
```

### Iteración 3: Optimización Mobile-First y Cámara Frontal
```text
Asegúrate de que la cámara solicite `facingMode: "user"` en dispositivos móviles para activar la cámara frontal por defecto y que el contenedor use proporciones responsivas para que el paciente vea su gesto y la tarjeta de decisión sin necesidad de hacer scroll excesivo.
```

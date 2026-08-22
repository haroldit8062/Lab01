/**
 * ==========================================================================
 * LabSalud — Sistema de Autovalidación de Pacientes con Teachable Machine
 * Curso: AD5018 – Inteligencia Artificial para Negocios
 * ==========================================================================
 */

// ==========================================================================
// R1: CONSTANTES DE CONFIGURACIÓN Y UMBRAL DE SEGURIDAD CLÍNICA
// ==========================================================================
// Umbral justificado: En el contexto clínico, un falso positivo (aprobar datos erróneos)
// conlleva un riesgo médico grave (confusión de muestras/pruebas). Se exige 85% de certeza.
const CONFIDENCE_THRESHOLD = 0.85;

// Rutas locales de los archivos del modelo (sin servidor externo)
const MODEL_PATH = "./model/model.json";
const METADATA_PATH = "./model/metadata.json";

// Parámetros de Estabilidad de Gesto (evita registrar 60 veces por segundo en el log)
const STABILITY_FRAMES_REQUIRED = 12; // ~0.4s de gesto sostenido para asentar decisión
let currentStableState = null;
let consecutiveFrames = 0;

// Variables Globales del Modelo y Cámara
let model = null;
let webcam = null;
let maxPredictions = 0;
let isPredicting = false;
let auditLogs = [];

// Elementos del DOM
const elements = {
  webcamContainer: document.getElementById('webcam-container'),
  cameraPlaceholder: document.getElementById('camera-placeholder'),
  startCameraBtn: document.getElementById('start-camera-btn'),
  cameraOverlay: document.getElementById('camera-overlay'),
  targetFrame: document.querySelector('.target-frame'),
  overlayLabel: document.getElementById('overlay-label'),
  overlayPercentage: document.getElementById('overlay-percentage'),
  overlayProgressFill: document.getElementById('overlay-progress-fill'),
  
  // Banner de Decisión R2
  decisionBanner: document.getElementById('decision-banner'),
  decisionIcon: document.getElementById('decision-icon'),
  decisionEyebrow: document.getElementById('decision-eyebrow'),
  decisionTitle: document.getElementById('decision-title'),
  decisionAction: document.getElementById('decision-action'),
  resetFlowBtn: document.getElementById('reset-flow-btn'),

  // Header y Privacidad R4
  systemStatusBadge: document.getElementById('system-status-badge'),
  privacyInfoBtn: document.getElementById('privacy-info-btn'),
  privacyModal: document.getElementById('privacy-modal'),
  acceptPrivacyBtn: document.getElementById('accept-privacy-btn'),

  // Auditoría R3
  auditTableBody: document.getElementById('audit-table-body'),
  exportCsvBtn: document.getElementById('export-csv-btn'),
  clearLogsBtn: document.getElementById('clear-logs-btn'),
  metricTotal: document.getElementById('metric-total'),
  metricConfirmed: document.getElementById('metric-confirmed'),
  metricCorrections: document.getElementById('metric-corrections'),
  metricRejected: document.getElementById('metric-rejected'),
};

// ==========================================================================
// INICIALIZACIÓN Y EVENT LISTENERS
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  checkFirstTimePrivacyNotice();
});

function setupEventListeners() {
  elements.startCameraBtn.addEventListener('click', initApplication);
  elements.resetFlowBtn.addEventListener('click', resetPatientFlow);
  
  elements.privacyInfoBtn.addEventListener('click', () => {
    elements.privacyModal.classList.remove('hidden');
  });
  
  elements.acceptPrivacyBtn.addEventListener('click', () => {
    elements.privacyModal.classList.add('hidden');
    localStorage.setItem('lab_privacy_accepted', 'true');
    if (!isPredicting) {
      initApplication();
    }
  });

  elements.exportCsvBtn.addEventListener('click', exportAuditLogsToCSV);
  elements.clearLogsBtn.addEventListener('click', clearAuditLogs);
}

function checkFirstTimePrivacyNotice() {
  const accepted = localStorage.getItem('lab_privacy_accepted');
  if (!accepted) {
    elements.privacyModal.classList.remove('hidden');
  }
}

// ==========================================================================
// CARGA DEL MODELO LOCAL Y CÁMARA EN TIEMPO REAL
// ==========================================================================
async function initApplication() {
  try {
    elements.startCameraBtn.disabled = true;
    elements.startCameraBtn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin">
        <circle cx="12" cy="12" r="10" stroke-opacity="0.25"/>
        <path d="M12 2a10 10 0 0 1 10 10"/>
      </svg>
      Cargando Modelo Clínico...
    `;

    // 1. Cargar modelo desde archivos locales descargados en ./model/
    console.log("Cargando modelo local desde:", MODEL_PATH, METADATA_PATH);
    model = await tmImage.load(MODEL_PATH, METADATA_PATH);
    maxPredictions = model.getTotalClasses();
    console.log("Modelo cargado con éxito. Clases disponibles:", maxPredictions);

    // 2. Configurar la Cámara Web continua
    const width = 480;
    const height = 360;
    const flip = true; // Modo espejo para interacción natural
    webcam = new tmImage.Webcam(width, height, flip);

    // En móviles, preferir la cámara frontal (user)
    await webcam.setup({ facingMode: "user" });
    await webcam.play();

    // 3. Insertar el canvas de la cámara en el DOM
    elements.cameraPlaceholder.style.display = 'none';
    elements.webcamContainer.appendChild(webcam.canvas);
    elements.cameraOverlay.classList.remove('hidden');

    // 4. Actualizar Estado de UI
    elements.systemStatusBadge.classList.add('active');
    elements.systemStatusBadge.innerHTML = `<span class="status-dot"></span> Cámara Activa`;
    elements.resetFlowBtn.disabled = false;
    isPredicting = true;

    // 5. Iniciar bucle continuo de inferencia
    window.requestAnimationFrame(loop);

  } catch (error) {
    console.error("Error al iniciar el sistema o la cámara:", error);
    elements.startCameraBtn.disabled = false;
    elements.startCameraBtn.innerHTML = "Reintentar Iniciar Cámara";
    alert("No se pudo acceder a la cámara o cargar el modelo local.\nVerifica que diste permisos de cámara y que estás ejecutando el sitio desde un servidor local (Live Server / GitHub Pages).");
  }
}

async function loop() {
  if (isPredicting && webcam) {
    webcam.update();
    await predictFrame();
    window.requestAnimationFrame(loop);
  }
}

// ==========================================================================
// R1 & R2: INFERENCIA, EVALUACIÓN DE UMBRAL Y ACCIÓN DE NEGOCIO
// ==========================================================================
async function predictFrame() {
  if (!model || !webcam) return;

  // Realizar predicción sobre el canvas de la cámara
  const prediction = await model.predict(webcam.canvas);
  
  // Encontrar la clase con mayor probabilidad
  let highestProb = 0;
  let topClass = "";

  for (let i = 0; i < maxPredictions; i++) {
    if (prediction[i].probability > highestProb) {
      highestProb = prediction[i].probability;
      topClass = prediction[i].className;
    }
  }

  const confidencePercent = Math.round(highestProb * 100);

  // Actualizar Superposición de Cámara en Vivo
  elements.overlayPercentage.textContent = `${confidencePercent}%`;
  elements.overlayProgressFill.style.width = `${confidencePercent}%`;

  // Evaluar Regla R1: Umbral de Confianza vs Clase de Rechazo
  if (highestProb < CONFIDENCE_THRESHOLD) {
    // ESTADO: INCERTIDUMBRE / RECHAZO (R1)
    elements.overlayLabel.textContent = `Baja Certeza (${topClass})`;
    elements.overlayProgressFill.className = 'progress-fill danger';
    elements.targetFrame.className = 'target-frame';
    
    handleBusinessDecision('UNCERTAIN', topClass, highestProb);
  } else {
    // ESTADO: PREDICCIÓN CON ALTA CONFIANZA (>= 85%)
    elements.overlayLabel.textContent = `Detectado: ${topClass}`;
    elements.overlayProgressFill.className = 'progress-fill safe';

    if (topClass.toLowerCase().includes('arriba')) {
      elements.targetFrame.className = 'target-frame confirmed';
      handleBusinessDecision('CONFIRMED', topClass, highestProb);
    } else if (topClass.toLowerCase().includes('abajo')) {
      elements.targetFrame.className = 'target-frame rejected';
      handleBusinessDecision('CORRECTION', topClass, highestProb);
    } else {
      handleBusinessDecision('UNCERTAIN', topClass, highestProb);
    }
  }
}

/**
 * R2: Dispara la acción de negocio diferenciada según la decisión tomada
 */
function handleBusinessDecision(decisionType, rawClass, confidence) {
  // Renderizar la decisión en la tarjeta principal (R2)
  renderDecisionUI(decisionType, rawClass, confidence);

  // Mecanismo de Estabilidad de Gesto para Auditoría (R3)
  if (decisionType === currentStableState) {
    consecutiveFrames++;
    // Si el usuario mantiene el gesto firme durante N frames, registramos el evento una vez
    if (consecutiveFrames === STABILITY_FRAMES_REQUIRED) {
      logPredictionEvent(decisionType, rawClass, confidence);
    }
  } else {
    currentStableState = decisionType;
    consecutiveFrames = 0;
  }
}

function renderDecisionUI(decisionType, rawClass, confidence) {
  const percentText = `${Math.round(confidence * 100)}%`;

  switch (decisionType) {
    case 'CONFIRMED':
      elements.decisionBanner.className = 'decision-banner decision-success';
      elements.decisionIcon.innerHTML = `
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M20 6 9 17l-5-5"/>
        </svg>
      `;
      elements.decisionEyebrow.textContent = `VALIDACIÓN EXITOSA • CERTEZA: ${percentText}`;
      elements.decisionTitle.textContent = "Datos confirmados. Continúa a sala de espera.";
      elements.decisionAction.textContent = "Habilitando impresión de ticket de atención. Tus datos han sido validados con éxito para la prueba médica.";
      break;

    case 'CORRECTION':
      elements.decisionBanner.className = 'decision-banner decision-danger';
      elements.decisionIcon.innerHTML = `
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"/>
          <path d="m15 9-6 6"/><path d="m9 9 6 6"/>
        </svg>
      `;
      elements.decisionEyebrow.textContent = `CORRECCIÓN SOLICITADA • CERTEZA: ${percentText}`;
      elements.decisionTitle.textContent = "Vamos a corregir tus datos. Dirígete a recepción.";
      elements.decisionAction.textContent = "Proceso pausado. Un asistente humano en ventanilla modificará tu información antes de la toma de muestra.";
      break;

    case 'UNCERTAIN':
    default:
      elements.decisionBanner.className = 'decision-banner decision-uncertain';
      elements.decisionIcon.innerHTML = `
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 8v4"/><path d="M12 16h.01"/>
        </svg>
      `;
      elements.decisionEyebrow.textContent = `INCERTIDUMBRE (CERTEZA: ${percentText} < 85%)`;
      elements.decisionTitle.textContent = "No pudimos confirmar tu gesto. Por favor dirígete a recepción para continuar.";
      elements.decisionAction.textContent = "Por seguridad clínica, no avanzamos con datos dudosos. Muestra claramente tu pulgar a la cámara o acércate al mostrador.";
      break;
  }
}

// ==========================================================================
// R3: REGISTRO DE AUDITORÍA Y TRAZABILIDAD
// ==========================================================================
function logPredictionEvent(decisionType, rawClass, confidence) {
  const timestamp = new Date();
  const timeStr = timestamp.toLocaleTimeString();
  const confFormatted = `${(confidence * 100).toFixed(1)}%`;

  let decisionText = "";
  let outcomeBadge = "";

  if (decisionType === 'CONFIRMED') {
    decisionText = "Datos confirmados. Habilitar sala de espera.";
    outcomeBadge = `<span class="table-tag tag-success">Aprobado (👍)</span>`;
  } else if (decisionType === 'CORRECTION') {
    decisionText = "Derivar a recepción para corrección de datos.";
    outcomeBadge = `<span class="table-tag tag-danger">Corrección (👎)</span>`;
  } else {
    decisionText = "Abstención por umbral (<85%). Asistencia manual.";
    outcomeBadge = `<span class="table-tag tag-uncertain">Abstención</span>`;
  }

  const logEntry = {
    id: Date.now(),
    time: timeStr,
    rawClass: rawClass || "Indefinido",
    confidence: confFormatted,
    decision: decisionText,
    type: decisionType
  };

  auditLogs.unshift(logEntry); // Agregar al inicio

  // Limitar logs a los últimos 50
  if (auditLogs.length > 50) auditLogs.pop();

  renderAuditTable();
  updateMetrics();
}

function renderAuditTable() {
  if (auditLogs.length === 0) {
    elements.auditTableBody.innerHTML = `
      <tr class="empty-row">
        <td colspan="5">Aún no hay predicciones registradas. Inicia la cámara para comenzar.</td>
      </tr>
    `;
    return;
  }

  elements.auditTableBody.innerHTML = auditLogs.map(log => {
    let badgeClass = 'tag-uncertain';
    let badgeText = 'Abstención';
    if (log.type === 'CONFIRMED') {
      badgeClass = 'tag-success';
      badgeText = 'Aprobado (👍)';
    } else if (log.type === 'CORRECTION') {
      badgeClass = 'tag-danger';
      badgeText = 'Corrección (👎)';
    }

    return `
      <tr>
        <td><strong>${log.time}</strong></td>
        <td>${log.rawClass}</td>
        <td><strong>${log.confidence}</strong></td>
        <td>${log.decision}</td>
        <td><span class="table-tag ${badgeClass}">${badgeText}</span></td>
      </tr>
    `;
  }).join('');
}

function updateMetrics() {
  const total = auditLogs.length;
  const confirmed = auditLogs.filter(l => l.type === 'CONFIRMED').length;
  const corrections = auditLogs.filter(l => l.type === 'CORRECTION').length;
  const rejected = auditLogs.filter(l => l.type === 'UNCERTAIN').length;

  elements.metricTotal.textContent = total;
  elements.metricConfirmed.textContent = confirmed;
  elements.metricCorrections.textContent = corrections;
  elements.metricRejected.textContent = rejected;
}

function exportAuditLogsToCSV() {
  if (auditLogs.length === 0) {
    alert("No hay registros en la sesión actual para exportar.");
    return;
  }

  const headers = ["ID", "Hora", "Gesto_Detectado", "Confianza", "Decision_Tomada", "Tipo_Resultado"];
  const rows = auditLogs.map(log => [
    log.id,
    `"${log.time}"`,
    `"${log.rawClass}"`,
    `"${log.confidence}"`,
    `"${log.decision.replace(/"/g, '""')}"`,
    `"${log.type}"`
  ]);

  const csvContent = "data:text/csv;charset=utf-8," 
    + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `auditoria_checkin_clinico_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function clearAuditLogs() {
  if (confirm("¿Deseas limpiar todos los registros de auditoría de esta sesión?")) {
    auditLogs = [];
    currentStableState = null;
    consecutiveFrames = 0;
    renderAuditTable();
    updateMetrics();
  }
}

// ==========================================================================
// SIMULACIÓN DE FLUJO / SIGUIENTE PACIENTE
// ==========================================================================
const SAMPLE_PATIENTS = [
  { name: "María Elena Quispe Rojas", dni: "47893210", birth: "14 / 09 / 1988 (37 años)", test: "Hemograma Completo + Perfil Lipídico", doctor: "Dra. Claudia Morales" },
  { name: "Carlos Alberto Mendoza Peña", dni: "08451922", birth: "03 / 02 / 1975 (51 años)", test: "Glucosa en Ayunas + HbA1c", doctor: "Dr. Jorge Valencia" },
  { name: "Lucía Fernanda Vargas Castro", dni: "72190433", birth: "28 / 11 / 1999 (26 años)", test: "Perfil Tiroideo (TSH, T3, T4 Libre)", doctor: "Dra. Patricia Silva" },
  { name: "Andrés Gonzalo Benítez Salas", dni: "41982301", birth: "19 / 06 / 1984 (42 años)", test: "Urocultivo + Antibiograma", doctor: "Dr. Roberto Céspedes" }
];

let patientIndex = 0;

function resetPatientFlow() {
  patientIndex = (patientIndex + 1) % SAMPLE_PATIENTS.length;
  const p = SAMPLE_PATIENTS[patientIndex];

  // Actualizar ficha del paciente
  const nameEl = document.querySelector('.patient-details-grid .highlight');
  const details = document.querySelectorAll('.patient-details-grid .detail-value');
  
  if (nameEl) nameEl.textContent = p.name;
  if (details[1]) details[1].textContent = p.dni;
  if (details[2]) details[2].textContent = p.birth;
  if (details[3]) details[3].textContent = p.test;
  if (details[4]) details[4].textContent = p.doctor;

  // Restablecer estado de decisión
  currentStableState = null;
  consecutiveFrames = 0;
  elements.decisionBanner.className = 'decision-banner decision-idle';
  elements.decisionIcon.innerHTML = `
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="10"/>
      <path d="M12 16v-4"/><path d="M12 8h.01"/>
    </svg>
  `;
  elements.decisionEyebrow.textContent = "ESTADO DEL PRODUCTO";
  elements.decisionTitle.textContent = "Muestra tu gesto frente a la cámara";
  elements.decisionAction.textContent = "Revisa los datos en pantalla y confirma con pulgar arriba (👍) o abajo (👎).";
}

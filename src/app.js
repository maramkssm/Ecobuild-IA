import { CLASSES, CLASS_COLORS } from "./data.js";
import { analyzeImage } from "./analyzer.js";
import { getAnalysisComparison } from "./analysis-comparison.js";
import {
  getAdaptiveRecommendations,
  getMaterialCriteria,
  getRecommendation,
  getRecommendationExplanation,
  getValorizationIndicators,
} from "./recommendations.js";
import {
  getMassStatistics,
  parseMassKg,
  updateManualMass,
} from "./material-masses.js";
import {
  getActiveDetections,
  getDetectionCounts,
  getEffectiveClassName,
  prepareDetections,
  updateDetectionReview,
} from "./detection-review.js";

const STORAGE_KEY = "ecobuild-ai-history-v1";
const YOLO_SOURCE = "yolo-api";
const CLASS_DISPLAY_NAMES = {
  Concrete: "Béton (concrete)",
  Brick: "Briques (brick)",
  Tile: "Carrelage (tile)",
  Wood: "Bois (wood)",
  "Gypsum board": "Plaques de plâtre (gypsum_board)",
  Foam: "Mousse (foam)",
  "General waste": "Déchets généraux (general_w)",
  Stone: "Pierre (stone)",
  Plastic: "Plastique (plastic)",
  Pipes: "Tuyaux (pipes)",
};
const PAGE_TITLES = {
  dashboard: "Dashboard",
  analysis: "Analyse des déchets",
  history: "Historique",
  statistics: "Statistiques",
  recommendations: "Recommandations",
  settings: "Paramètres",
};

const state = {
  page: "dashboard",
  savedHistory: loadSavedHistory(),
  analysisFile: null,
  analysisUrl: "",
  imageRatio: 1.5,
  currentDetections: [],
  currentRecord: null,
  analyzing: false,
  historyQuery: "",
  historyCategory: "",
  comparisonSelection: [],
};

const content = document.querySelector("#app-content");
const toastRegion = document.querySelector("#toast-region");
const modalRoot = document.querySelector("#modal-root");
const sidebar = document.querySelector("#sidebar");

function loadSavedHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) throw new TypeError("Le format de l’historique local est invalide.");
    return stored
      .filter((item) => item && item.source === YOLO_SOURCE && Array.isArray(item.detections))
      .map((item) => ({ ...item, detections: prepareDetections(item.detections) }));
  } catch (error) {
    console.error("Impossible de lire l’historique EcoBuild AI depuis le stockage local.", error);
    return [];
  }
}


function allHistory() {
  return [...state.savedHistory].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
}


function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function formatDate(value, options = { day: "2-digit", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("fr-FR", options).format(new Date(value));
}

function formatNumber(value) {
  return new Intl.NumberFormat("fr-FR").format(value);
}

function formatMassKg(value) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(value);
}

function getCategoryCounts(records = allHistory()) {
  const counts = Object.fromEntries(CLASSES.map((name) => [name, 0]));
  records.forEach((record) => {
    const recordCounts = getDetectionCounts(record.detections);
    CLASSES.forEach((name) => { counts[name] += recordCounts[name]; });
  });
  return counts;
}

function getMetrics(records = allHistory()) {
  const counts = getCategoryCounts(records);
  const categories = Object.values(counts).filter(Boolean).length;
  const recommendations = records.reduce((sum, record) => {
    return sum + new Set(getActiveDetections(record.detections).map(({ className }) => className)).size;
  }, 0);
  return {
    analyses: records.length,
    objects: Object.values(counts).reduce((sum, amount) => sum + amount, 0),
    categories,
    recommendations,
    counts,
  };
}

function getLastSevenDaysData() {
  const records = allHistory();
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return {
      label: new Intl.DateTimeFormat("fr-FR", { weekday: "short" }).format(date).replace(".", ""),
      value: records.filter((record) => new Date(record.date).toDateString() === date.toDateString()).length,
    };
  });
}

function getInitials(site) {
  return site.split(/[\s—-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function recordThumbnail(record, index = 0) {
  if (record.image) return `<img class="history-thumb-image" src="${record.image}" alt="" />`;
  const shades = ["#173847", "#253b51", "#3b354b", "#29443d", "#4b3b32"];
  return `<div class="history-thumb-placeholder" style="--thumb-shade:${shades[index % shades.length]}"><span>${escapeHtml(getInitials(record.site || "EcoBuild"))}</span><i></i></div>`;
}

function renderDetectionBox(detection, index) {
  const className = getEffectiveClassName(detection);
  const color = CLASS_COLORS[className] || "#55b8ff";
  const { x, y, width, height } = detection.box;
  const falsePositive = detection.reviewStatus === "false-positive";
  return `<div class="detection-box ${falsePositive ? "detection-false-positive" : ""}" style="--box-color:${color};--x:${x}%;--y:${y}%;--w:${width}%;--h:${height}%" aria-label="${escapeHtml(className)}, confiance ${Math.round(detection.originalConfidence * 100)}%${falsePositive ? ", faux positif signalé par l’utilisateur" : ""}">
    <span class="box-label"><i>${String(index + 1).padStart(2, "0")}</i>${escapeHtml(className)} <b>${Math.round(detection.originalConfidence * 100)}%</b>${falsePositive ? `<em>FAUX POSITIF</em>` : ""}</span>
  </div>`;
}

function renderDonut(counts, size = "large") {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0) || 1;
  let accumulated = 0;
  const segments = CLASSES.filter((name) => counts[name] > 0).map((name) => {
    const start = accumulated;
    accumulated += (counts[name] / total) * 100;
    return `${CLASS_COLORS[name]} ${start}% ${accumulated}%`;
  });
  return `<div class="donut donut-${size}" style="--donut:${segments.length ? `conic-gradient(${segments.join(",")})` : "conic-gradient(#243140 0% 100%)"}">
    <div class="donut-center"><strong>${formatNumber(Object.values(counts).reduce((sum, count) => sum + count, 0))}</strong><span>objets</span></div>
  </div>`;
}

function renderBars(counts, limit = 10) {
  const top = CLASSES.map((name) => ({ name, count: counts[name] })).sort((a, b) => b.count - a.count).slice(0, limit);
  const max = Math.max(...top.map(({ count }) => count), 1);
  return top.map(({ name, count }, index) => `<div class="bar-row">
    <span class="bar-name"><i class="legend-dot" style="--dot-color:${CLASS_COLORS[name]}"></i>${escapeHtml(name)}</span>
    <span class="bar-track"><i style="--bar-width:${Math.max(count ? (count / max) * 100 : 0, count ? 4 : 0)}%;--bar-color:${CLASS_COLORS[name]}"></i></span>
    <b>${count}</b>
  </div>`).join("");
}

function renderTrendChart(data = getLastSevenDaysData()) {
  const width = 620;
  const height = 190;
  const left = 20;
  const right = 12;
  const top = 14;
  const bottom = 25;
  const max = Math.max(...data.map(({ value }) => value), 1) * 1.16;
  const points = data.map((item, index) => {
    const x = left + index * ((width - left - right) / (data.length - 1));
    const y = top + (1 - item.value / max) * (height - top - bottom);
    return { ...item, x, y };
  });
  const line = points.map(({ x, y }) => `${x},${y}`).join(" ");
  const area = `${left},${height - bottom} ${line} ${width - right},${height - bottom}`;
  const grid = [0.25, 0.5, 0.75].map((fraction) => {
    const y = top + fraction * (height - top - bottom);
    return `<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" class="chart-grid-line" />`;
  }).join("");
  return `<svg class="trend-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Évolution des analyses sur les sept derniers jours">
    <defs><linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#39b9ff" stop-opacity=".24"/><stop offset="100%" stop-color="#39b9ff" stop-opacity="0"/></linearGradient></defs>
    ${grid}<polygon points="${area}" fill="url(#trendFill)"/><polyline points="${line}" class="trend-line"/>
    ${points.map(({ x, y, value, label }) => `<circle cx="${x}" cy="${y}" r="3.5" class="trend-point"><title>${label} : ${value} analyse${value > 1 ? "s" : ""}</title></circle>`).join("")}
    ${points.map(({ x, label }) => `<text x="${x}" y="${height - 5}" text-anchor="middle" class="chart-label">${label}</text>`).join("")}
  </svg>`;
}

function renderDashboard() {
  const metrics = getMetrics();
  const recent = allHistory().slice(0, 4);
  const weeklyActivity = getLastSevenDaysData();
  const weeklyTotal = weeklyActivity.reduce((sum, day) => sum + day.value, 0);
  return `<section class="welcome-row">
    <div>
      <div class="eyebrow"><span class="eyebrow-line"></span> VOTRE ESPACE D’ANALYSE</div>
      <h1>Bonjour, <span class="text-gradient">équipe EcoBuild</span></h1>
      <p class="page-intro">Visualisez, triez et valorisez les déchets issus de vos chantiers.</p>
    </div>
    <button class="button button-primary" type="button" data-action="go-analysis"><span class="button-plus">＋</span> Nouvelle analyse</button>
  </section>

  <section class="system-banner">
    <div class="banner-icon"><span>✦</span></div>
    <div class="banner-copy"><strong>La vision par ordinateur au service de l’économie circulaire.</strong><p>YOLO11n détecte les matériaux via l’API EcoBuild AI ; le module de recommandations suggère des pistes de valorisation.</p></div>
    <div class="banner-status"><i class="status-dot"></i><span>API YOLO11N</span></div>
  </section>

  <section class="metric-grid" aria-label="Indicateurs clés">
    ${metricCard("Analyses réalisées", metrics.analyses, "▧", "Depuis le démarrage", "blue")}
    ${metricCard("Objets détectés", metrics.objects, "⌗", "Sur toutes les analyses", "green")}
    ${metricCard("Catégories identifiées", metrics.categories, "◉", "Sur 10 classes CODD", "violet")}
    ${metricCard("Pistes de valorisation", metrics.recommendations, "✳", "Recommandations indicatives", "amber")}
  </section>

  <section class="dashboard-grid">
    <article class="panel panel-trend">
      <div class="panel-heading"><div><div class="eyebrow">ACTIVITÉ</div><h2>Analyses dans le temps</h2></div><span class="period-tag"><i></i> 7 derniers jours</span></div>
      <div class="trend-summary"><strong>${weeklyTotal}</strong><span>analyses ces 7 jours</span><span class="trend-change">YOLO</span></div>
      ${renderTrendChart(weeklyActivity)}
    </article>
    <article class="panel panel-distribution">
      <div class="panel-heading"><div><div class="eyebrow">MATÉRIAUX</div><h2>Répartition des déchets</h2></div><button class="text-button" type="button" data-page="statistics">Détails <span>↗</span></button></div>
      <div class="donut-layout">${renderDonut(metrics.counts)}<div class="donut-legend">${renderLegend(metrics.counts, 5)}</div></div>
    </article>
  </section>

  <section class="panel recent-panel">
    <div class="panel-heading"><div><div class="eyebrow">SUIVI RÉCENT</div><h2>Dernières analyses</h2></div><button class="text-button" type="button" data-page="history">Voir l’historique <span>→</span></button></div>
    ${renderRecentRows(recent)}
  </section>
  <p class="disclaimer"><span>ⓘ</span> Les détections proviennent du modèle YOLO11n via l’API EcoBuild AI. Les recommandations sont générées séparément par le module de valorisation.</p>`;
}

function metricCard(title, value, icon, caption, color) {
  const displayValue = typeof value === "number" ? formatNumber(value) : escapeHtml(value);
  return `<article class="metric-card"><div class="metric-top"><span class="metric-label">${title}</span><span class="metric-icon metric-${color}">${icon}</span></div><div class="metric-value">${displayValue}</div><div class="metric-caption"><span class="metric-caption-dot"></span>${caption}</div></article>`;
}

function renderLegend(counts, limit = 10) {
  const sorted = CLASSES.map((name) => ({ name, count: counts[name] })).filter(({ count }) => count).sort((a, b) => b.count - a.count).slice(0, limit);
  if (!sorted.length) return `<div class="empty-note">Aucune détection enregistrée</div>`;
  return sorted.map(({ name, count }) => `<div class="legend-row"><i class="legend-dot" style="--dot-color:${CLASS_COLORS[name]}"></i><span>${escapeHtml(name)}</span><b>${count}</b></div>`).join("");
}

function renderRecentRows(records) {
  if (!records.length) return `<div class="empty-state compact-empty"><span class="empty-symbol">⌕</span><strong>Aucune analyse pour le moment</strong><p>Importez une image pour démarrer.</p></div>`;
  return `<div class="recent-list">${records.map((record, index) => {
    const activeDetections = getActiveDetections(record.detections);
    return `<button class="recent-row" type="button" data-action="show-details" data-id="${escapeHtml(record.id)}">
    <span class="recent-thumb">${recordThumbnail(record, index)}</span>
    <span class="recent-site"><strong>${escapeHtml(record.site)}</strong><small>${formatDate(record.date, { day: "2-digit", month: "long", hour: "2-digit", minute: "2-digit" })}</small></span>
    <span class="recent-categories">${renderCategoryPills(activeDetections)}</span>
    <span class="recent-count">${activeDetections.length}<small>matériaux</small></span><span class="row-arrow">↗</span>
  </button>`;
  }).join("")}</div>`;
}

function renderCategoryPills(detections, max = 3) {
  const activeDetections = getActiveDetections(detections);
  const unique = [...new Set(activeDetections.map(({ className }) => className))];
  if (!unique.length) return `<span class="category-pill">Aucun matériau retenu</span>`;
  return `${unique.slice(0, max).map((name) => `<span class="category-pill"><i style="--pill-color:${CLASS_COLORS[name] || "#55b8ff"}"></i>${escapeHtml(name)}</span>`).join("")}${unique.length > max ? `<span class="category-more">+${unique.length - max}</span>` : ""}`;
}

function renderAnalysis() {
  const selectedFile = state.analysisFile;
  const detections = state.currentDetections;
  const activeDetections = getActiveDetections(detections);
  const hasImage = Boolean(state.analysisUrl);
  const legendCounts = getDetectionCounts(detections);
  const falsePositiveCount = detections.filter(({ reviewStatus }) => reviewStatus === "false-positive").length;
  return `<section class="page-heading-row"><div><div class="eyebrow"><span class="eyebrow-line"></span> COMPUTER VISION</div><h1>Analyse des déchets</h1><p class="page-intro">Importez une photo de chantier pour l’analyser avec YOLO11n via l’API EcoBuild AI.</p></div><span class="api-status-label"><i></i> ANALYSE YOLO</span></section>
    <div class="analysis-layout">
      <section class="panel upload-panel">
        <div class="panel-heading"><div><div class="eyebrow">ÉTAPE 01</div><h2>Image du chantier</h2></div><span class="step-index">01 / 02</span></div>
        <div class="upload-zone ${hasImage ? "has-image" : ""}" id="upload-zone">
          ${hasImage ? `<div class="preview-wrap"><div class="preview-image-layer" style="width:min(100%,${Math.round(370 * state.imageRatio)}px);aspect-ratio:${state.imageRatio}"><img class="analysis-preview" src="${state.analysisUrl}" alt="Aperçu de l’image importée" />${detections.map(renderDetectionBox).join("")}<span class="image-chip"><i></i> ${state.currentRecord ? "DÉTECTION YOLO" : "APERÇU IMAGE"}</span></div></div>
            <div class="preview-meta"><span class="file-icon">▧</span><span><strong>${escapeHtml(selectedFile?.name || "Image d’analyse")}</strong><small>${selectedFile ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB` : "Aucune image sélectionnée"}</small></span><button class="remove-image" type="button" data-action="remove-image" aria-label="Retirer l’image">×</button></div>`
            : `<div class="upload-empty"><div class="upload-illustration"><span class="upload-cloud">↑</span><i class="upload-spark upload-spark-a"></i><i class="upload-spark upload-spark-b"></i></div><strong>Déposez votre image ici</strong><p>ou choisissez un fichier depuis votre appareil</p><button class="button button-secondary" type="button" data-action="choose-file">Parcourir les fichiers <span>↗</span></button><small>JPG, PNG ou WEBP · 12 Mo maximum</small></div>`}
          <input id="image-input" class="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" />
        </div>
        <div class="analysis-actions"><span class="privacy-note"><span>◈</span> Image envoyée à l’API EcoBuild AI</span><button class="button button-primary analyze-button" type="button" data-action="analyze" ${!selectedFile || state.analyzing ? "disabled" : ""}>${state.analyzing ? `<span class="spinner"></span> Analyse en cours…` : `Analyser l’image <span>→</span>`}</button></div>
        <div class="supported-note"><span>CLASSES PRISES EN CHARGE</span><p>${CLASSES.map((name) => `<i style="--class-color:${CLASS_COLORS[name]}" title="${name}"></i>`).join("")}<b>10 classes CODD</b></p></div>
      </section>
      <section class="panel results-panel">
        <div class="panel-heading"><div><div class="eyebrow">ÉTAPE 02</div><h2>Résultats de détection</h2></div>${detections.length ? `<span class="result-count">${activeDetections.length} MATÉRIAUX</span>` : ""}</div>
        ${state.analyzing ? `<div class="processing-state"><div class="processing-orbit"><span></span><i></i></div><strong>Analyse de l’image</strong><p>Détection des matériaux par YOLO en cours…</p><div class="processing-track"><i></i></div><small>Veuillez patienter quelques instants</small></div>`
          : detections.length ? `<div class="results-content"><div class="results-summary"><span class="summary-check">✓</span><span><strong>${activeDetections.length} matériaux retenus · ${detections.length} prédictions YOLO</strong><small>${falsePositiveCount} faux positif${falsePositiveCount === 1 ? "" : "s"} signalé${falsePositiveCount === 1 ? "" : "s"} · classes corrigées par l’utilisateur clairement indiquées</small></span></div>
            <div class="detection-list">${detections.map(renderDetectionRow).join("")}</div>
            <div class="result-legend"><span>LÉGENDE DES CLASSES</span>${renderLegend(legendCounts)}</div></div>`
            : `<div class="results-empty"><div class="empty-target"><span>◎</span><i></i></div><strong>Vos résultats apparaîtront ici</strong><p>Importez une photo puis lancez l’analyse pour visualiser les matériaux détectés.</p><div class="empty-result-hint"><span>01</span> Choisir une image <i>→</i> <span>02</span> Analyser</div></div>`}
      </section>
    </div>
    ${detections.length ? `<section class="panel analysis-recommendations"><div class="panel-heading"><div><div class="eyebrow">ÉVALUATION UTILISATEUR</div><h2>Évaluer l’état des matériaux</h2></div><button type="button" class="text-button" data-page="recommendations">Fiches de référence <span>→</span></button></div>
      <p class="assessment-intro">Renseignez uniquement les catégories détectées. Ces caractéristiques sont fournies par vous et ne sont pas estimées par le modèle YOLO.</p>
      ${activeDetections.length
        ? `${renderAssessmentForm(activeDetections, state.currentRecord?.userAssessments, state.currentRecord?.materialMasses)}<div id="adaptive-result-container">${renderRecommendationState(state.currentRecord)}</div>`
        : `<p class="assessment-empty">Toutes les détections ont été signalées comme faux positifs ; aucun matériau ne sera évalué ou recommandé.</p>`}
    </section>` : ""}`;
}

function renderDetectionRow(detection, index) {
  const originalClassName = detection.originalClassName || detection.className;
  const effectiveClassName = getEffectiveClassName(detection);
  const corrected = detection.reviewStatus === "corrected";
  const falsePositive = detection.reviewStatus === "false-positive";
  const confidence = Math.round(detection.originalConfidence * 100);
  const statusLabel = corrected
    ? `Correction utilisateur : ${effectiveClassName}`
    : (falsePositive ? "Faux positif signalé par l’utilisateur" : "Non corrigée");
  return `<div class="detection-row ${falsePositive ? "detection-row-false-positive" : ""}">
    <span class="detection-color" style="--detection-color:${CLASS_COLORS[effectiveClassName] || "#55b8ff"}">${String(index + 1).padStart(2, "0")}</span>
    <span class="detection-name"><strong>${escapeHtml(effectiveClassName)}</strong><small>YOLO : ${escapeHtml(originalClassName)} · confiance originale ${confidence}%</small><small class="detection-review-status ${corrected ? "review-corrected" : ""} ${falsePositive ? "review-false-positive" : ""}">${escapeHtml(statusLabel)}${detection.correctionDate ? ` · ${escapeHtml(formatDate(detection.correctionDate, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }))}` : ""}</small></span>
    <span class="confidence-value">${confidence}<small>%</small><i class="confidence-track"><b style="--confidence:${confidence}%;--confidence-color:${CLASS_COLORS[originalClassName] || "#55b8ff"}"></b></i></span>
    <span class="detection-actions"><button type="button" class="text-button" data-action="correct-detection" data-id="${escapeHtml(detection.id)}">Corriger</button><button type="button" class="text-button ${falsePositive ? "false-positive-selected" : ""}" data-action="mark-false-positive" data-id="${escapeHtml(detection.id)}" ${falsePositive ? "disabled" : ""}>${falsePositive ? "Faux positif signalé" : "Faux positif"}</button></span>
  </div>`;
}

function renderRecommendationContext(item) {
  return `<dl class="recommendation-context">
    <div><dt>Conditions</dt><dd>${escapeHtml(item.conditions)}</dd></div>
    <div><dt>Destination</dt><dd>${escapeHtml(item.destination)}</dd></div>
    <div><dt>Précautions</dt><dd>${escapeHtml(item.precautions)}</dd></div>
  </dl>`;
}

function renderRecommendationExplanation(explanation) {
  const list = (items, emptyMessage) => Array.isArray(items) && items.length
    ? `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`
    : `<p>${escapeHtml(emptyMessage)}</p>`;
  const section = (title, description, items, emptyMessage) => `<section>
    <strong>${title}</strong><p>${description}</p>${list(items, emptyMessage)}
  </section>`;
  const requiredConditions = (Array.isArray(explanation.requiredConditions) ? explanation.requiredConditions : [])
    .map(({ description, status }) => `${description} — ${status}`);
  return `<details class="recommendation-explanation">
    <summary>Pourquoi cette proposition ?</summary>
    <div class="recommendation-explanation-body">
      <section><strong>Raisons</strong>${list(explanation.reasons, "Aucune raison détaillée disponible.")}</section>
      <section><strong>Critères favorables déclarés</strong>${list(explanation.favorableCriteria, "Aucun critère favorable n’a été établi pour cette voie.")}</section>
      <section><strong>Conditions requises</strong>${list(requiredConditions, "Aucune condition détaillée disponible.")}</section>
      <section><strong>Conditions non satisfaites</strong>${list(explanation.unmetConditions, "Aucun blocage déclaré par les règles de décision.")}</section>
      ${section("Informations absentes du formulaire", "Réponses non renseignées, nécessaires pour évaluer cette méthode.", explanation.missingInformation, "Aucune donnée nécessaire à cette méthode ne manque dans le formulaire.")}
      ${section("Vérifications techniques à réaliser avant valorisation", "Contrôles du matériau ou confirmations auprès de la filière. Ils restent à effectuer même si le formulaire est complet; leur affichage ne signifie pas qu’ils ont déjà été réalisés.", explanation.technicalVerificationsRemaining, "Aucune vérification spécifique n’est listée par les règles; vérifiez néanmoins les exigences du destinataire avant toute valorisation.")}
      <section><strong>Limites</strong>${list(explanation.limitations, "La recommandation reste indicative.")}</section>
    </div>
  </details>`;
}

function renderAssessmentForm(detections, assessments = {}, materialMasses = {}) {
  const materials = [...new Set(detections.map(({ className }) => className))];
  const savedMasses = materialMasses && typeof materialMasses === "object" && !Array.isArray(materialMasses)
    ? materialMasses
    : {};
  return `<form id="assessment-form">
    <p class="assessment-notice">Ces informations sont déclarées par vous ; YOLO ne détecte ni la propreté, ni l’humidité, ni le traitement ou la composition. Les valeurs « Inconnu » ne sont pas interprétées comme positives.</p>
    <div class="assessment-material-grid">${materials.map((material) => {
      const current = assessments[material] || {};
      const mass = savedMasses[material];
      const criteria = getMaterialCriteria(material);
      const massValue = Number.isFinite(mass?.valueKg) ? String(mass.valueKg) : "";
      return `<fieldset class="assessment-material"><legend><i style="--dot-color:${CLASS_COLORS[material]}"></i>${escapeHtml(material)}</legend><div class="assessment-fields">${criteria.map((field) => {
        const name = `${material}.${field.key}`;
        if (field.type === "text") {
          return `<label class="assessment-field"><span>${escapeHtml(field.label)}</span><input type="text" name="${escapeHtml(name)}" value="${escapeHtml(current[field.key] || "")}" placeholder="À préciser" /></label>`;
        }
        const value = current[field.key] || "unknown";
        return `<label class="assessment-field"><span>${escapeHtml(field.label)}</span><select name="${escapeHtml(name)}">${field.options.map((option) => `<option value="${escapeHtml(option.value)}" ${value === option.value ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</select></label>`;
      }).join("")}
        <label class="assessment-field assessment-mass-field"><span>Masse déclarée (kg) · facultative</span><input type="number" min="0" step="any" inputmode="decimal" data-material-mass="${escapeHtml(material)}" value="${escapeHtml(massValue)}" aria-invalid="false" /><small class="mass-input-note">Une valeur par matériau et par analyse. Saisie manuelle (mesure ou estimation), jamais calculée à partir des détections.</small><small class="mass-input-error" data-mass-error aria-live="polite"></small></label>
      </div></fieldset>`;
    }).join("")}</div>
    <div class="assessment-form-footer"><span>Renseignements utilisateur · distincts des détections YOLO</span><button class="button button-primary" type="submit">Générer les recommandations <span>→</span></button></div>
  </form>`;
}

function renderAdaptiveRecommendation(item, explanation = item.explanation || getRecommendationExplanation(item, item.assessment)) {
  const priority = Number.isInteger(item.rank)
    ? String(item.priority).replace(/^\s*\d+\s*[·.-]\s*/, "")
    : item.priority;
  return `<article class="recommendation-card adaptive-recommendation-card ${item.status === "needs-assessment" ? "recommendation-needs-assessment" : ""}">
    <div class="recommendation-card-top"><span class="recommendation-material-dot" style="--dot-color:${CLASS_COLORS[item.material]}"></span><span>${escapeHtml(item.material)}</span><i>${item.icon}</i></div>
    <span class="recommendation-priority">${Number.isInteger(item.rank) ? `Rang ${item.rank} · ` : ""}${escapeHtml(priority)}</span>
    <div class="recommendation-status">${escapeHtml(item.statusLabel)}</div>
    <strong>${escapeHtml(item.method)}</strong><p>${escapeHtml(item.detail)}</p>${renderRecommendationContext(item)}${renderRecommendationExplanation(explanation)}
  </article>`;
}

function renderAdaptiveResult(recommendations, assessments = {}) {
  const methodCards = recommendations.map((recommendation) => {
    const methods = Array.isArray(recommendation.methods) ? recommendation.methods : [];
    return (methods.length ? methods : [recommendation]).map((method) => {
      const savedExplanation = method.explanation;
      const explanation = Array.isArray(savedExplanation?.technicalVerificationsRemaining)
        ? savedExplanation
        : getRecommendationExplanation(
        method,
        recommendation.assessment || assessments[recommendation.material],
      );
      return renderAdaptiveRecommendation(method, explanation);
    }).join("");
  }).join("");
  return `<section class="adaptive-result"><div class="panel-heading"><div><div class="eyebrow">SELON VOS RÉPONSES</div><h3>Recommandations adaptatives</h3></div><span class="user-input-tag">DONNÉES UTILISATEUR</span></div>
    <p class="assessment-intro">Classement indicatif selon les caractéristiques déclarées et les conditions des filières ; aucun score de probabilité n’est attribué.</p>
    ${recommendations.length ? `<div class="adaptive-recommendation-grid">${methodCards}</div>` : `<p class="assessment-empty">Aucun matériau retenu après correction des détections.</p>`}
    <p class="disclaimer"><span>ⓘ</span> Suggestions indicatives, fondées sur les informations déclarées par l’utilisateur ; elles ne constituent pas une certification.</p>
  </section>`;
}

function renderRecommendationState(record) {
  if (record?.recommendationsGenerated && !record.recommendationsStale) {
    return renderAdaptiveResult(record.recommendations || [], record.userAssessments);
  }
  const message = record?.recommendationsStale
    ? "Les caractéristiques ou les classes ont changé : les recommandations précédentes sont obsolètes. Cliquez sur « Générer les recommandations » pour les recalculer."
    : "Renseignez les caractéristiques puis cliquez sur « Générer les recommandations » pour obtenir les pistes adaptées.";
  return `<p class="assessment-empty">${message}</p>`;
}

function renderAssessmentSummary(detections, assessments = {}) {
  const materials = [...new Set(detections.map(({ className }) => className))];
  if (!materials.length) return `<p class="assessment-empty">Aucun matériau détecté.</p>`;
  if (!Object.keys(assessments).length) return `<p class="assessment-empty">Aucune caractéristique n’a été renseignée pour cette analyse.</p>`;
  return `<p class="assessment-notice">Caractéristiques déclarées par l’utilisateur ; elles ne proviennent pas de YOLO.</p>
    <div class="assessment-summary-grid">${materials.map((material) => {
      const current = assessments[material] || {};
      return `<section class="assessment-summary-card"><h4><i style="--dot-color:${CLASS_COLORS[material]}"></i>${escapeHtml(material)}</h4><dl>${getMaterialCriteria(material).map((field) => {
        const value = current[field.key];
        const label = field.type === "text"
          ? (value ? escapeHtml(value) : "Non renseigné")
          : escapeHtml(field.options.find((option) => option.value === value)?.label || "Inconnu");
        return `<div><dt>${escapeHtml(field.label)}</dt><dd>${label}</dd></div>`;
      }).join("")}</dl></section>`;
    }).join("")}</div>`;
}

function renderMaterialMassSummary(detections, materialMasses = {}, analysisId) {
  const materials = [...new Set(detections.map(({ className }) => className))];
  if (!materials.length) return `<p class="assessment-empty">Aucun matériau retenu pour les masses.</p>`;
  const savedMasses = materialMasses && typeof materialMasses === "object" && !Array.isArray(materialMasses)
    ? materialMasses
    : {};
  const rows = materials.map((material) => {
    const entry = savedMasses[material];
    const parsedMass = parseMassKg(entry?.valueKg);
    const validEntry = entry
      && entry.material === material
      && entry.analysisId === analysisId
      && entry.unit === "kg"
      && entry.dataType === "manual"
      && Number.isFinite(Date.parse(entry.recordedAt))
      && parsedMass.valid
      && parsedMass.valueKg !== null;
    return `<div><dt>${escapeHtml(CLASS_DISPLAY_NAMES[material] || material)}</dt><dd>${validEntry ? `${formatMassKg(entry.valueKg)} kg · saisie manuelle` : "Non renseignée"}${validEntry && entry.recordedAt ? `<small>${escapeHtml(formatDate(entry.recordedAt, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }))}</small>` : ""}</dd></div>`;
  });
  return `<p class="assessment-notice">Masses déclarées manuellement par matériau ; elles ne proviennent ni d’un capteur ni des détections YOLO.</p><dl class="mass-summary-grid">${rows.join("")}</dl>`;
}

function renderHistory() {
  const records = allHistory();
  const selectedIds = new Set(state.comparisonSelection);
  const visible = records.filter((record) => {
    const searchableClasses = record.detections.flatMap((detection) => [detection.originalClassName, getEffectiveClassName(detection)]);
    const matchesText = !state.historyQuery || `${record.site} ${searchableClasses.join(" ")}`.toLowerCase().includes(state.historyQuery.toLowerCase());
    const matchesCategory = !state.historyCategory || getActiveDetections(record.detections).some(({ className }) => className === state.historyCategory);
    return matchesText && matchesCategory;
  });
  return `<section class="page-heading-row"><div><div class="eyebrow"><span class="eyebrow-line"></span> JOURNAL D’ACTIVITÉ</div><h1>Historique des analyses</h1><p class="page-intro">Retrouvez les analyses YOLO enregistrées dans le navigateur.</p></div><span class="records-total">${records.length} ANALYSES YOLO</span></section>
    <section class="panel history-panel">
      <div class="history-toolbar"><label class="search-field"><span>⌕</span><input id="history-search" type="search" placeholder="Rechercher un chantier ou matériau…" value="${escapeHtml(state.historyQuery)}" /></label>
        <label class="filter-field"><span>Catégorie</span><select id="category-filter"><option value="">Toutes les catégories</option>${CLASSES.map((name) => `<option value="${name}" ${state.historyCategory === name ? "selected" : ""}>${name}</option>`).join("")}</select></label>
        <div class="history-compare-actions"><button class="button button-secondary" type="button" data-action="compare-analyses" ${selectedIds.size < 2 ? "disabled" : ""}>Comparer (${selectedIds.size})</button><button class="button button-quiet" type="button" data-action="clear-comparison" ${selectedIds.size ? "" : "disabled"}>Effacer la sélection</button></div>
        <button class="button button-quiet" type="button" data-action="clear-history" ${state.savedHistory.length ? "" : "disabled"}>Effacer mes analyses</button>
      </div>
      ${visible.length ? `<div class="table-wrap"><table class="history-table"><thead><tr><th>SÉLECTION</th><th>CHANTIER / IMAGE</th><th>DATE D’ANALYSE</th><th>MATÉRIAUX</th><th>CATÉGORIES IDENTIFIÉES</th><th></th></tr></thead><tbody>${visible.map((record, index) => {
        const activeDetections = getActiveDetections(record.detections);
        const falsePositiveCount = record.detections.filter(({ reviewStatus }) => reviewStatus === "false-positive").length;
        return `<tr class="${selectedIds.has(record.id) ? "comparison-selected" : ""}"><td class="comparison-select-cell"><input type="checkbox" data-action="toggle-comparison" data-id="${escapeHtml(record.id)}" aria-label="Inclure ${escapeHtml(record.site)} dans la comparaison" ${selectedIds.has(record.id) ? "checked" : ""} /></td><td><span class="table-project"><span class="table-thumb">${recordThumbnail(record, index)}</span><span><strong>${escapeHtml(record.site)}</strong><small>YOLO11n · corrections utilisateur conservées</small></span></span></td><td>${formatDate(record.date, { day: "2-digit", month: "short", year: "numeric" })}<small class="table-time">${formatDate(record.date, { hour: "2-digit", minute: "2-digit" })}</small></td><td><span class="object-count">${activeDetections.length}</span> matériaux${falsePositiveCount ? `<small class="table-time">${falsePositiveCount} faux positif${falsePositiveCount > 1 ? "s" : ""}</small>` : ""}</td><td><div class="table-categories">${renderCategoryPills(activeDetections, 2)}</div></td><td><button class="table-action" type="button" data-action="show-details" data-id="${escapeHtml(record.id)}" aria-label="Voir les détails de ${escapeHtml(record.site)}">↗</button></td></tr>`;
      }).join("")}</tbody></table></div>`
        : `<div class="empty-state"><span class="empty-symbol">⌕</span><strong>${records.length ? "Aucun résultat trouvé" : "Votre historique est vide"}</strong><p>${records.length ? "Essayez une autre recherche ou modifiez le filtre." : "Les analyses effectuées apparaîtront ici."}</p></div>`}
      <div class="table-footer"><span>Affichage de <strong>${visible.length}</strong> sur ${records.length} analyses YOLO</span><span><i class="footer-dot"></i> Résultats enregistrés dans le navigateur</span></div>
    </section>
    <p class="disclaimer"><span>ⓘ</span> Seules les réponses de l’API EcoBuild AI enregistrées localement sont affichées ; les anciennes entrées non vérifiées sont ignorées.</p>`;
}

function renderAnalysisComparison(records) {
  const { analyses } = getAnalysisComparison(records);
  const headers = analyses.map((analysis) => `<th scope="col"><strong>${escapeHtml(analysis.site)}</strong><small>${analysis.date && Number.isFinite(Date.parse(analysis.date)) ? formatDate(analysis.date, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Date inconnue"}</small></th>`).join("");
  const comparisonRow = (label, valueFor) => `<tr><th scope="row">${label}</th>${analyses.map((analysis) => `<td>${valueFor(analysis)}</td>`).join("")}</tr>`;
  const recommendationStatusLabel = (status) => ({
    generated: "Générées · à jour",
    stale: "Obsolètes · à regénérer",
    "not-generated": "Non générées",
  })[status] || "Indisponible";
  const materialRows = CLASSES.map((material) => `<tr><th scope="row"><i class="legend-dot" style="--dot-color:${CLASS_COLORS[material]}"></i>${escapeHtml(CLASS_DISPLAY_NAMES[material] || material)}</th>${analyses.map((analysis) => {
    const mass = analysis.massesByMaterial[material];
    return `<td><strong>${analysis.counts[material]}</strong> objet${analysis.counts[material] === 1 ? "" : "s"}<small>${mass === null ? "Masse non renseignée" : `Masse déclarée : ${formatMassKg(mass)} kg`}</small></td>`;
  }).join("")}</tr>`).join("");

  return `<div class="comparison-modal-content">
    <p>Comparez les résultats enregistrés analyse par analyse. Les détections corrigées par l’utilisateur sont prises en compte et les faux positifs sont exclus.</p>
    <div class="comparison-table-wrap"><table class="comparison-table">
      <thead><tr><th scope="col">Indicateur</th>${headers}</tr></thead>
      <tbody>
        ${comparisonRow("Matériaux retenus", (analysis) => String(analysis.objects))}
        ${comparisonRow("Catégories identifiées", (analysis) => String(analysis.categories))}
        ${comparisonRow("Masse totale déclarée", (analysis) => analysis.totalMassKg === null ? "Non renseignée" : `${formatMassKg(analysis.totalMassKg)} kg`)}
        ${comparisonRow("État des recommandations", (analysis) => recommendationStatusLabel(analysis.recommendationStatus))}
        <tr class="comparison-group-row"><th scope="col" colspan="${analyses.length + 1}">Détail par matériau</th></tr>
        ${materialRows}
      </tbody>
    </table></div>
    <p class="comparison-disclaimer">Les masses sont des déclarations manuelles propres à chaque analyse. Ne les additionnez pas comme un tonnage unique : plusieurs analyses peuvent concerner les mêmes déchets.</p>
  </div>`;
}

function showSelectedComparison() {
  const selectedIds = new Set(state.comparisonSelection);
  const records = allHistory().filter((record) => selectedIds.has(record.id));
  if (records.length < 2) {
    showToast("Sélectionnez au moins deux analyses à comparer.", "error");
    return;
  }
  openModal(`Comparaison de ${records.length} analyses`, renderAnalysisComparison(records));
}

function renderStatistics() {
  const metrics = getMetrics();
  const mostDetected = Object.entries(metrics.counts).sort((a, b) => b[1] - a[1]).filter(([, count]) => count).slice(0, 5);
  const avg = metrics.analyses ? (metrics.objects / metrics.analyses).toFixed(1).replace(".", ",") : "0";
  const weeklyActivity = getLastSevenDaysData();
  const valorization = getValorizationIndicators(allHistory());
  const massStatistics = getMassStatistics(allHistory());
  return `<section class="page-heading-row"><div><div class="eyebrow"><span class="eyebrow-line"></span> VUE D’ENSEMBLE</div><h1>Statistiques</h1><p class="page-intro">Statistiques calculées à partir des analyses YOLO enregistrées dans le navigateur.</p></div><span class="api-status-label"><i></i> ANALYSES YOLO ENREGISTRÉES</span></section>
    <section class="metric-grid stats-metric-grid">
      ${metricCard("Analyses au total", metrics.analyses, "▧", "Analyses YOLO locales", "blue")}
      ${metricCard("Objets identifiés", metrics.objects, "⌗", "Toutes catégories confondues", "green")}
      ${metricCard("Objets / analyse", avg, "◷", "Moyenne observée", "violet")}
      ${metricCard("Matériau dominant", mostDetected[0]?.[0] || "—", "◉", "Selon les analyses enregistrées", "amber")}
    </section>
    <section class="panel stats-valorization">
      <div class="panel-heading"><div><div class="eyebrow">ORIENTATIONS INDICATIVES</div><h2>Pistes de valorisation prioritaires</h2></div><span class="period-tag">${valorization.analyses} analyses évaluées</span></div>
      <div class="metric-grid stats-metric-grid">
        ${metricCard("Pistes de réemploi", valorization.reuse, "↻", "Méthode prioritaire proposée", "green")}
        ${metricCard("Pistes de recyclage matière", valorization.recycling, "♻", "Méthode prioritaire proposée", "blue")}
        ${metricCard("Évaluations à compléter", valorization.assessment, "⌕", "Informations insuffisantes", "amber")}
        ${metricCard("Tri ou orientation préalable", valorization.sorting, "▤", "Caractérisation / tri requis", "violet")}
      </div>
      <p class="disclaimer"><span>ⓘ</span> Comptage des matériaux évalués une fois par analyse, à partir de recommandations générées et non obsolètes. Il ne représente ni des quantités, ni des opérations de valorisation réalisées, ni un gain environnemental mesuré.</p>
    </section>
    ${renderMassStatistics(massStatistics)}
    <section class="statistics-grid">
      <article class="panel stats-distribution"><div class="panel-heading"><div><div class="eyebrow">COMPOSITION</div><h2>Répartition par catégorie</h2></div><span class="period-tag">Toutes analyses</span></div><div class="stats-donut-layout">${renderDonut(metrics.counts)}<div class="stats-legend">${renderLegend(metrics.counts)}</div></div></article>
      <article class="panel stats-ranking"><div class="panel-heading"><div><div class="eyebrow">CLASSEMENT</div><h2>Matériaux les plus détectés</h2></div><span class="period-tag">Top 10 CODD</span></div><div class="ranking-list">${renderBars(metrics.counts)}</div></article>
      <article class="panel stats-evolution"><div class="panel-heading"><div><div class="eyebrow">FRÉQUENCE</div><h2>Analyses récentes</h2></div><span class="period-tag">7 derniers jours</span></div><div class="simple-bars">${weeklyActivity.map(({ label, value }) => `<div class="simple-bar-column"><span>${value}</span><i style="--simple-bar-height:${Math.max(value ? value * 18 : 3, 3)}px"></i><small>${label}</small></div>`).join("")}</div></article>
      <article class="panel stats-trend"><div class="panel-heading"><div><div class="eyebrow">ACTIVITÉ</div><h2>Analyses sur 7 jours</h2></div><span class="period-tag">Historique affiché</span></div><div class="stats-trend-chart">${renderTrendChart(weeklyActivity)}</div></article>
    </section>
    <p class="disclaimer"><span>ⓘ</span> Les statistiques sont calculées uniquement à partir des réponses YOLO enregistrées dans le stockage local. Les recommandations restent des suggestions du module de valorisation.</p>`;
}

function renderMassStatistics(statistics) {
  if (!statistics.entries) {
    return `<section class="panel stats-masses">
      <div class="panel-heading"><div><div class="eyebrow">MASSES DÉCLARÉES</div><h2>Poids par matériau</h2></div><span class="period-tag">Saisie manuelle · kg</span></div>
      <p class="mass-empty">Aucune masse manuelle n’a été renseignée dans les analyses sauvegardées. Les statistiques apparaîtront après une saisie dans la page Analyse. Aucune valeur n’est estimée à partir des détections.</p>
    </section>`;
  }

  const materials = CLASSES.map((material) => ({
    material,
    ...statistics.byMaterial[material],
  })).filter(({ entries }) => entries > 0);
  const maximum = Math.max(...materials.map(({ kg }) => kg), 0);
  return `<section class="panel stats-masses">
    <div class="panel-heading"><div><div class="eyebrow">MASSES DÉCLARÉES</div><h2>Poids par matériau</h2></div><span class="period-tag">${statistics.entries} saisies manuelles · kg</span></div>
    <div class="mass-total-row"><span>Masse totale renseignée</span><strong>${formatMassKg(statistics.totalKg)} kg</strong></div>
    <div class="mass-chart-list" role="group" aria-label="Comparaison des masses saisies manuellement par matériau">
      ${materials.map(({ material, kg, percentage }) => {
    const width = maximum > 0 ? (kg / maximum) * 100 : 0;
    const percentLabel = percentage === null ? "—" : `${formatMassKg(percentage)} %`;
    return `<div class="mass-chart-row">
          <span class="mass-chart-label"><i class="legend-dot" style="--dot-color:${CLASS_COLORS[material]}"></i>${escapeHtml(CLASS_DISPLAY_NAMES[material] || material)}</span>
          <span class="mass-chart-track"><i style="--mass-width:${width}%;--mass-color:${CLASS_COLORS[material]}"></i></span>
          <span class="mass-chart-values"><strong>${formatMassKg(kg)} kg</strong><small>${percentLabel}</small></span>
        </div>`;
  }).join("")}
    </div>
    <p class="disclaimer"><span>ⓘ</span> Somme des masses déclarées manuellement par matériau, une valeur par analyse. Plusieurs analyses peuvent concerner les mêmes déchets : ce total n’est pas nécessairement un tonnage unique de chantier. Il ne correspond pas à une mesure YOLO ou capteur ni à une valorisation déjà réalisée.</p>
  </section>`;
}

function renderRecommendations() {
  const recommendations = CLASSES.map(getRecommendation).filter(Boolean);
  return `<section class="page-heading-row"><div><div class="eyebrow"><span class="eyebrow-line"></span> ÉCONOMIE CIRCULAIRE</div><h1>Recommandations</h1><p class="page-intro">Des pistes indicatives pour orienter le tri et la valorisation des matériaux détectés.</p></div><span class="records-total">${recommendations.length} CLASSES CODD</span></section>
    <div class="recommendations-intro"><span class="recommendation-intro-icon">✳</span><div><strong>Du tri à la valorisation</strong><p>Chaque proposition dépend de l’état du matériau, de sa composition et des filières disponibles localement.</p></div><span class="intro-tag">AIDE À LA DÉCISION</span></div>
    <section class="recommendations-grid">${recommendations.map((item) => `<article class="recommendation-card full-recommendation-card"><div class="recommendation-card-top"><span class="recommendation-material-dot" style="--dot-color:${CLASS_COLORS[item.material]}"></span><span>${escapeHtml(item.material)}</span><i>${item.icon}</i></div><span class="recommendation-priority">${escapeHtml(item.priority)}</span><div class="recommendation-method">${escapeHtml(item.method)}</div><p>${escapeHtml(item.detail)}</p>${renderRecommendationContext(item)}</article>`).join("")}</section>
    <div class="compliance-note"><span>ⓘ</span><p><strong>À retenir :</strong> ces recommandations sont des suggestions d’aide à la décision uniquement. Elles ne constituent ni un diagnostic réglementaire, ni une certification de conformité. Vérifiez les consignes et filières locales avant toute opération.</p></div>`;
}

function renderSettings() {
  return `<section class="page-heading-row"><div><div class="eyebrow"><span class="eyebrow-line"></span> CONFIGURATION</div><h1>Paramètres</h1><p class="page-intro">Configuration de l’application et de son service de détection.</p></div><span class="api-status-label"><i></i> API FASTAPI</span></section>
    <section class="settings-grid">
      <article class="panel settings-system"><div class="panel-heading"><div><div class="eyebrow">APPLICATION</div><h2>À propos du système</h2></div><span class="settings-icon">⌘</span></div>
        <div class="settings-list">${settingRow("Nom du système", "EcoBuild AI", "Nom de l’application")}${settingRow("Version de l’interface", "0.1.0", "Interface web")}${settingRow("API d’analyse", "FastAPI · 127.0.0.1:8000", "Route de détection /detect")}${settingRow("Stockage", "LocalStorage", "Les résultats YOLO restent sur cet appareil")}</div>
      </article>
      <article class="panel settings-model"><div class="panel-heading"><div><div class="eyebrow">COMPUTER VISION</div><h2>Modèle de détection</h2></div><span class="settings-icon model-settings-icon">◎</span></div>
        <div class="model-version-row"><span class="model-graphic">YOLO</span><span><strong>YOLO11n</strong><small>Ultralytics · servi par l’API EcoBuild AI</small></span><span class="planned-tag">CONNECTÉ</span></div>
        <div class="integration-note"><span>↗</span><p>L’interface envoie les images à <code>backend/main.py</code> via <code>src/analyzer.js</code>. Le module distinct <code>src/recommendations.js</code> fournit les suggestions de valorisation.</p></div>
      </article>
      <article class="panel settings-classes"><div class="panel-heading"><div><div class="eyebrow">VOCABULAIRE DU MODÈLE</div><h2>Classes prises en charge</h2></div><span class="class-count-badge">10 CLASSES</span></div><div class="class-chip-grid">${CLASSES.map((name) => `<span class="class-chip"><i style="--class-color:${CLASS_COLORS[name]}"></i>${escapeHtml(name)}</span>`).join("")}</div><p class="class-scope-note"><span>ⓘ</span> Le périmètre actuel n’inclut pas les métaux/ferraille ni la terre excavée.</p></article>
    </section>
    <p class="disclaimer"><span>ⓘ</span> L’accès au modèle dépend de la disponibilité de l’API FastAPI. Les recommandations sont indicatives et ne constituent pas une certification de conformité.</p>`;
}

function settingRow(label, value, note) {
  return `<div class="setting-row"><span><strong>${label}</strong><small>${note}</small></span><b>${value}</b></div>`;
}

function renderPage() {
  document.querySelector("#current-section").textContent = PAGE_TITLES[state.page];
  document.querySelectorAll(".nav-link").forEach((link) => {
    const active = link.dataset.page === state.page;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const renderers = {
    dashboard: renderDashboard,
    analysis: renderAnalysis,
    history: renderHistory,
    statistics: renderStatistics,
    recommendations: renderRecommendations,
    settings: renderSettings,
  };
  content.innerHTML = renderers[state.page]();
}

function navigate(page) {
  if (!PAGE_TITLES[page]) return;
  state.page = page;
  sidebar.classList.remove("sidebar-open");
  renderPage();
  content.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${type === "error" ? "!" : "✓"}</span><strong>${escapeHtml(message)}</strong>`;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3400);
}

function openModal(title, body) {
  modalRoot.innerHTML = `<div class="modal-backdrop"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-heading"><div><div class="eyebrow">ECOBUILD AI</div><h2 id="modal-title">${escapeHtml(title)}</h2></div><button type="button" class="modal-close" data-action="close-modal" aria-label="Fermer">×</button></div>${body}</section></div>`;
  modalRoot.querySelector(".modal-close").focus();
}

function findRecord(id) {
  return allHistory().find((record) => record.id === id);
}

function renderDetectionTrace(detection, index) {
  const originalClassName = detection.originalClassName || detection.className;
  const originalConfidence = Math.round(detection.originalConfidence * 100);
  const effectiveClassName = getEffectiveClassName(detection);
  const statusText = detection.reviewStatus === "corrected"
    ? `Correction utilisateur : ${effectiveClassName}`
    : (detection.reviewStatus === "false-positive" ? "Faux positif signalé par l’utilisateur" : "Non corrigée");
  return `<div class="detail-detection-row ${detection.reviewStatus === "false-positive" ? "detection-row-false-positive" : ""}">
    <span class="detection-color" style="--detection-color:${CLASS_COLORS[effectiveClassName] || "#55b8ff"}">${String(index + 1).padStart(2, "0")}</span>
    <span><strong>Prédiction YOLO : ${escapeHtml(originalClassName)}</strong><small>Confiance originale : ${originalConfidence}%</small><small class="detection-review-status ${detection.reviewStatus === "corrected" ? "review-corrected" : ""} ${detection.reviewStatus === "false-positive" ? "review-false-positive" : ""}">${escapeHtml(statusText)}${detection.reviewStatus === "corrected" ? ` · Classe retenue : ${escapeHtml(effectiveClassName)}` : ""}${detection.correctionDate ? ` · ${escapeHtml(formatDate(detection.correctionDate, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }))}` : ""}</small></span>
    <b>${originalConfidence}%</b>
  </div>`;
}

function showDetails(id) {
  const record = findRecord(id);
  if (!record) return;
  const hasAdaptiveRecommendations = record.recommendationsGenerated
    && !record.recommendationsStale
    && Array.isArray(record.recommendations);
  const activeDetections = getActiveDetections(record.detections);
  const body = `<div class="detail-meta"><span>${formatDate(record.date, { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span><span class="detail-origin">ANALYSE YOLO</span></div>
    <div class="detail-visual">${record.image ? `<img src="${record.image}" alt="Image de ${escapeHtml(record.site)}" />` : `<div class="detail-placeholder">${escapeHtml(getInitials(record.site))}<span>ANALYSE YOLO</span></div>`}<div class="detail-detection-pills">${record.detections.map((detection) => {
      const className = getEffectiveClassName(detection);
      return `<span><i style="--pill-color:${CLASS_COLORS[className]}"></i>${escapeHtml(className)}${detection.reviewStatus === "false-positive" ? " · FP" : ""} · ${Math.round(detection.originalConfidence * 100)}%</span>`;
    }).join("")}</div></div>
    <div class="detail-section-title"><strong>${activeDetections.length} matériaux retenus</strong><span>${new Set(activeDetections.map(({ className }) => className)).size} catégories · ${record.detections.length} prédictions YOLO</span></div>
    <div class="detail-detections">${record.detections.map(renderDetectionTrace).join("")}</div>
    <div class="detail-section-title"><strong>Caractéristiques évaluées</strong><span>Déclarées par l’utilisateur</span></div><div class="detail-assessments">${renderAssessmentSummary(activeDetections, record.userAssessments)}</div>
    <div class="detail-section-title"><strong>Masses par matériau</strong><span>Saisie manuelle · kg</span></div><div class="detail-assessments">${renderMaterialMassSummary(activeDetections, record.materialMasses, record.id)}</div>
    ${hasAdaptiveRecommendations ? renderAdaptiveResult(record.recommendations, record.userAssessments) : `<div class="assessment-empty detail-no-recommendation">${record.recommendationsStale ? "Les recommandations précédentes sont obsolètes après une modification des caractéristiques ou des classes. Elles doivent être générées à nouveau." : "Aucune recommandation adaptative n’a été générée pour cette analyse."}</div>`}
    <p class="modal-disclaimer">Les recommandations sont indicatives et ne constituent pas une certification de conformité.</p>`;
  openModal(record.site, body);
}

function openCorrectionDialog(detectionId) {
  const detection = state.currentDetections.find((item) => item.id === detectionId);
  if (!detection) {
    showToast("Cette détection ne fait plus partie de l’analyse active.", "error");
    return;
  }
  const originalClassName = detection.originalClassName || detection.className;
  const confidence = Math.round(detection.originalConfidence * 100);
  const selectedClass = getEffectiveClassName(detection);
  openModal("Corriger une détection", `<div class="review-modal-content">
    <p>Prédiction originale de YOLO : <strong>${escapeHtml(originalClassName)}</strong> · confiance <strong>${confidence}%</strong>.</p>
    <label class="assessment-field" for="correction-class"><span>Classe réellement identifiée · correction utilisateur</span><select id="correction-class">${CLASSES.map((className) => `<option value="${escapeHtml(className)}" ${className === selectedClass ? "selected" : ""}>${escapeHtml(CLASS_DISPLAY_NAMES[className])}</option>`).join("")}</select></label>
    <div class="review-modal-actions"><button type="button" class="button button-quiet" data-action="close-modal">Annuler</button><button type="button" class="button button-primary" data-action="confirm-correction" data-id="${escapeHtml(detectionId)}">Confirmer la correction</button></div>
    <small>La prédiction et la confiance originales sont conservées. Cette correction ne modifie pas le modèle YOLO.</small>
  </div>`);
}

function openFalsePositiveDialog(detectionId) {
  const detection = state.currentDetections.find((item) => item.id === detectionId);
  if (!detection) {
    showToast("Cette détection ne fait plus partie de l’analyse active.", "error");
    return;
  }
  const originalClassName = detection.originalClassName || detection.className;
  openModal("Signaler un faux positif", `<div class="review-modal-content">
    <p>Confirmer que la détection <strong>${escapeHtml(originalClassName)}</strong> ne correspond à aucun déchet réel ?</p>
    <p class="assessment-notice">Elle restera visible dans la trace de l’analyse, mais sera exclue des matériaux, statistiques et recommandations.</p>
    <div class="review-modal-actions"><button type="button" class="button button-quiet" data-action="close-modal">Annuler</button><button type="button" class="button button-primary" data-action="confirm-false-positive" data-id="${escapeHtml(detectionId)}">Confirmer le faux positif</button></div>
  </div>`);
}

function clearCurrentImage() {
  if (state.analysisUrl) URL.revokeObjectURL(state.analysisUrl);
  state.analysisUrl = "";
  state.analysisFile = null;
  state.imageRatio = 1.5;
  state.currentDetections = [];
  state.currentRecord = null;
  renderPage();
}

function validateImage(file) {
  const supported = ["image/jpeg", "image/png", "image/webp"];
  if (!supported.includes(file.type)) {
    showToast("Format non pris en charge. Choisissez un fichier JPG, PNG ou WEBP.", "error");
    return false;
  }
  if (file.size > 12 * 1024 * 1024) {
    showToast("L’image dépasse la limite de 12 Mo.", "error");
    return false;
  }
  return true;
}

function selectImage(file) {
  if (!file || !validateImage(file)) return;
  if (state.analysisUrl) URL.revokeObjectURL(state.analysisUrl);
  state.analysisFile = file;
  const imageUrl = URL.createObjectURL(file);
  state.analysisUrl = imageUrl;
  const image = new Image();
  image.onload = () => {
    if (state.analysisUrl !== imageUrl) return;
    state.imageRatio = image.naturalWidth / image.naturalHeight;
    if (state.page === "analysis") renderPage();
  };
  image.onerror = () => {
    if (state.analysisUrl !== imageUrl) return;
    showToast("L’image importée n’a pas pu être lue.", "error");
    clearCurrentImage();
  };
  image.src = imageUrl;
  state.currentDetections = [];
  state.currentRecord = null;
  renderPage();
}

function createThumbnail(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxEdge = 640;
      const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Le navigateur ne permet pas de créer une miniature."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.76));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("L’image importée n’a pas pu être lue."));
    };
    image.src = objectUrl;
  });
}

function persistHistoryRecord(record) {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  if (!Array.isArray(stored)) throw new TypeError("Le format de l’historique local est invalide.");
  const unverifiedRecords = stored.filter((item) => !item || item.source !== YOLO_SOURCE);
  const otherVerifiedRecords = state.savedHistory.filter((item) => item.id !== record.id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify([record, ...otherVerifiedRecords, ...unverifiedRecords]));
  state.savedHistory = [record, ...otherVerifiedRecords];
}

async function saveAnalysis(detections, file) {
  const record = {
    id: `local-${Date.now()}`,
    site: file.name.replace(/\.[^.]+$/, "") || "Analyse locale",
    date: new Date().toISOString(),
    source: YOLO_SOURCE,
    image: await createThumbnail(file),
    detections: prepareDetections(detections),
    userAssessments: {},
    materialMasses: {},
    recommendations: [],
    recommendationsGenerated: false,
    recommendationsStale: false,
  };
  try {
    persistHistoryRecord(record);
    return record;
  } catch (error) {
    console.error("Impossible d’enregistrer l’analyse dans le stockage local.", error);
    showToast("Analyse terminée, mais impossible de la conserver sur cet appareil.", "error");
    return record;
  }
}

function readUserAssessments(form, materials) {
  const formData = new FormData(form);
  return Object.fromEntries(materials.map((material) => {
    const answers = Object.fromEntries(getMaterialCriteria(material).map((field) => {
      const value = formData.get(`${material}.${field.key}`);
      if (field.type === "text") return [field.key, typeof value === "string" ? value.trim() : ""];
      const accepted = field.options.some((option) => option.value === value);
      return [field.key, accepted ? value : "unknown"];
    }));
    return [material, answers];
  }));
}

function saveAssessmentDraft(form) {
  if (!state.currentRecord) return false;
  const activeDetections = getActiveDetections(state.currentDetections);
  const materials = [...new Set(activeDetections.map(({ className }) => className))];
  if (!materials.length) return false;

  const previousRecord = state.currentRecord;
  const recommendationsStale = Boolean(previousRecord.recommendationsStale
    || previousRecord.recommendationsGenerated
    || previousRecord.recommendations?.length);
  const updatedRecord = {
    ...previousRecord,
    userAssessments: readUserAssessments(form, materials),
    recommendations: [],
    recommendationsGenerated: false,
    recommendationsStale,
    userAssessmentAt: new Date().toISOString(),
  };
  state.currentRecord = updatedRecord;
  state.savedHistory = [updatedRecord, ...state.savedHistory.filter((record) => record.id !== updatedRecord.id)];

  try {
    persistHistoryRecord(updatedRecord);
  } catch (error) {
    console.error("Impossible d’enregistrer les caractéristiques de l’évaluation.", error);
    showToast("Les caractéristiques sont conservées à l’écran, mais n’ont pas pu être enregistrées localement.", "error");
  }
  const resultContainer = document.querySelector("#adaptive-result-container");
  if (resultContainer) resultContainer.innerHTML = renderRecommendationState(updatedRecord);
  return true;
}

function saveManualMassDraft(input) {
  if (!state.currentRecord) return false;
  const material = input.dataset.materialMass;
  const parsed = parseMassKg(input.value);
  const invalid = input.validity.badInput || input.validity.rangeUnderflow || !parsed.valid;
  const field = input.closest(".assessment-mass-field");
  const error = field?.querySelector("[data-mass-error]");
  if (invalid) {
    input.setAttribute("aria-invalid", "true");
    field?.classList.add("mass-input-invalid");
    if (error) error.textContent = "Saisissez un nombre supérieur ou égal à 0, ou laissez le champ vide.";
    return false;
  }

  input.setAttribute("aria-invalid", "false");
  field?.classList.remove("mass-input-invalid");
  if (error) error.textContent = "";
  const update = updateManualMass(
    state.currentRecord.materialMasses,
    material,
    state.currentRecord.id,
    input.value,
  );
  if (!update.valid) {
    input.setAttribute("aria-invalid", "true");
    field?.classList.add("mass-input-invalid");
    if (error) error.textContent = "Cette masse ne peut pas être associée à ce matériau et à cette analyse.";
    return false;
  }
  if (!update.changed) return true;

  const updatedRecord = {
    ...state.currentRecord,
    materialMasses: update.masses,
  };
  state.currentRecord = updatedRecord;
  state.savedHistory = [updatedRecord, ...state.savedHistory.filter((record) => record.id !== updatedRecord.id)];

  try {
    persistHistoryRecord(updatedRecord);
  } catch (error) {
    console.error("Impossible d’enregistrer la masse manuelle dans l’historique.", error);
    showToast("La masse est visible, mais n’a pas pu être enregistrée localement.", "error");
  }
  return true;
}

async function generateAdaptiveRecommendations(form) {
  const button = form.querySelector('button[type="submit"]');
  if (!button || button.disabled) return;
  const buttonContent = button.innerHTML;
  button.disabled = true;
  button.innerHTML = `<span class="spinner"></span> Génération en cours…`;
  button.setAttribute("aria-busy", "true");

  try {
    await new Promise((resolve) => window.requestAnimationFrame(resolve));
    const activeDetections = getActiveDetections(state.currentDetections);
    if (!state.currentRecord || !activeDetections.length) {
      showToast("Aucune analyse YOLO n’est disponible pour évaluer les matériaux.", "error");
      return;
    }

    const materials = [...new Set(activeDetections.map(({ className }) => className))];
    const userAssessments = readUserAssessments(form, materials);
    const recommendations = getAdaptiveRecommendations(materials, userAssessments);
    const updatedRecord = {
      ...state.currentRecord,
      userAssessments,
      recommendations,
      recommendationsGenerated: true,
      recommendationsStale: false,
      userAssessmentAt: new Date().toISOString(),
    };
    state.currentRecord = updatedRecord;
    state.savedHistory = [updatedRecord, ...state.savedHistory.filter((record) => record.id !== updatedRecord.id)];

    let persistenceError = null;
    try {
      persistHistoryRecord(updatedRecord);
    } catch (error) {
      persistenceError = error;
      console.error("Impossible d’enregistrer l’évaluation et les recommandations.", error);
    }
    const resultContainer = document.querySelector("#adaptive-result-container");
    if (resultContainer) resultContainer.innerHTML = renderAdaptiveResult(recommendations);
    showToast(persistenceError
      ? "Recommandations générées, mais l’évaluation n’a pas pu être enregistrée localement."
      : "Les recommandations adaptatives ont été générées.", persistenceError ? "error" : "success");
  } catch (error) {
    console.error("Impossible de générer les recommandations adaptatives.", error);
    showToast(error instanceof Error
      ? `La génération des recommandations a échoué : ${error.message}`
      : "La génération des recommandations a échoué.", "error");
  } finally {
    button.disabled = false;
    button.innerHTML = buttonContent;
    button.removeAttribute("aria-busy");
  }
}

function handleAssessmentValueChange(event) {
  const form = event.target.closest("#assessment-form");
  if (!form) return false;

  if (event.target.matches("[data-material-mass]")) {
    if (event.type === "input" || event.type === "change") saveManualMassDraft(event.target);
    return true;
  }

  const discreteControl = event.target.matches("select, input[type=radio], input[type=checkbox]");
  const textControl = event.target.matches("input:not([type=radio]):not([type=checkbox]), textarea");
  if ((event.type === "input" && discreteControl) || (event.type === "change" && textControl)) {
    return true;
  }
  saveAssessmentDraft(form);
  return true;
}

function updateCurrentDetectionReview(detectionId, review) {
  if (!state.currentRecord) {
    showToast("Aucune analyse active ne peut être modifiée.", "error");
    return;
  }
  const detections = updateDetectionReview(state.currentDetections, detectionId, review);
  const activeDetections = getActiveDetections(detections);
  const materials = [...new Set(activeDetections.map(({ className }) => className))];
  const previousAssessments = state.currentRecord.userAssessments || {};
  const userAssessments = Object.fromEntries(materials
    .filter((material) => Object.hasOwn(previousAssessments, material))
    .map((material) => [material, previousAssessments[material]]));
  const previousMasses = state.currentRecord.materialMasses || {};
  const materialMasses = Object.fromEntries(Object.entries(previousMasses)
    .filter(([material]) => materials.includes(material)));
  const recommendationsStale = Boolean(state.currentRecord.recommendationsStale
    || state.currentRecord.recommendationsGenerated
    || state.currentRecord.recommendations?.length);
  const updatedRecord = {
    ...state.currentRecord,
    detections,
    userAssessments,
    materialMasses,
    recommendations: [],
    recommendationsGenerated: false,
    recommendationsStale,
  };
  state.currentDetections = detections;
  state.currentRecord = updatedRecord;
  state.savedHistory = [updatedRecord, ...state.savedHistory.filter((record) => record.id !== updatedRecord.id)];
  modalRoot.innerHTML = "";

  try {
    persistHistoryRecord(updatedRecord);
    renderPage();
    showToast(review.status === "corrected"
      ? "Correction utilisateur enregistrée ; générez de nouvelles recommandations si nécessaire."
      : "Faux positif exclu des matériaux et statistiques ; générez de nouvelles recommandations si nécessaire.");
  } catch (error) {
    console.error("Impossible d’enregistrer la correction de détection.", error);
    renderPage();
    showToast("Correction appliquée à l’écran, mais impossible de l’enregistrer localement.", "error");
  }
}

async function runAnalysis() {
  if (!state.analysisFile || state.analyzing) return;
  state.analyzing = true;
  state.currentDetections = [];
  renderPage();
  const file = state.analysisFile;
  try {
    const detections = await analyzeImage(file);
    state.currentDetections = prepareDetections(detections);
    state.currentRecord = await saveAnalysis(state.currentDetections, file);
    renderPage();
    showToast("Analyse YOLO terminée avec succès.");
  } catch (error) {
    console.error("Échec du traitement de l’image.", error);
    showToast(error instanceof Error ? error.message : "L’analyse a échoué.", "error");
  } finally {
    state.analyzing = false;
    if (state.page === "analysis") renderPage();
  }
}

function handleClick(event) {
  if (event.target.classList.contains("modal-backdrop")) {
    modalRoot.innerHTML = "";
    return;
  }
  const target = event.target.closest("[data-page], [data-action]");
  if (!target) return;
  if (target.dataset.page) {
    navigate(target.dataset.page);
    return;
  }
  const { action } = target.dataset;
  if (action === "toggle-comparison") {
    const selection = new Set(state.comparisonSelection);
    if (selection.has(target.dataset.id)) selection.delete(target.dataset.id);
    else selection.add(target.dataset.id);
    state.comparisonSelection = [...selection];
    renderPage();
    return;
  }
  if (action === "compare-analyses") {
    showSelectedComparison();
    return;
  }
  if (action === "clear-comparison") {
    state.comparisonSelection = [];
    renderPage();
    return;
  }
  if (action === "go-analysis") navigate("analysis");
  if (action === "choose-file") document.querySelector("#image-input")?.click();
  if (action === "analyze") runAnalysis();
  if (action === "remove-image") clearCurrentImage();
  if (action === "show-details") showDetails(target.dataset.id);
  if (action === "correct-detection") openCorrectionDialog(target.dataset.id);
  if (action === "mark-false-positive") openFalsePositiveDialog(target.dataset.id);
  if (action === "confirm-correction") {
    const correctedClassName = document.querySelector("#correction-class")?.value;
    if (!CLASSES.includes(correctedClassName)) {
      showToast("Choisissez une classe prise en charge.", "error");
      return;
    }
    updateCurrentDetectionReview(target.dataset.id, { status: "corrected", correctedClassName });
  }
  if (action === "confirm-false-positive") {
    updateCurrentDetectionReview(target.dataset.id, { status: "false-positive" });
  }
  if (action === "close-modal") modalRoot.innerHTML = "";
  if (action === "clear-history") {
    if (!state.savedHistory.length) return;
    const confirmed = window.confirm("Effacer toutes les entrées de l’historique stockées sur cet appareil, y compris les anciennes entrées non vérifiées ?");
    if (!confirmed) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      state.savedHistory = [];
      state.comparisonSelection = [];
      renderPage();
      showToast("Vos analyses locales ont été effacées.");
    } catch (error) {
      console.error("Impossible d’effacer l’historique local.", error);
      showToast("L’historique local n’a pas pu être effacé.", "error");
    }
  }
}

content.addEventListener("click", handleClick);
modalRoot.addEventListener("click", handleClick);
content.addEventListener("submit", (event) => {
  if (event.target.id !== "assessment-form") return;
  event.preventDefault();
  generateAdaptiveRecommendations(event.target);
});
document.querySelectorAll(".nav-link, .brand").forEach((element) => element.addEventListener("click", handleClick));
document.querySelector("#mobile-menu").addEventListener("click", () => sidebar.classList.toggle("sidebar-open"));
document.querySelector("#help-button").addEventListener("click", () => openModal("À propos d’EcoBuild AI", `<div class="about-modal"><span class="about-logo">✦</span><p>EcoBuild AI analyse les images de chantier avec YOLO11n, servi par l’API FastAPI du projet.</p><div class="about-callout"><strong>Détection YOLO11n</strong><span>Les classes, scores de confiance et boîtes affichés sont retournés par l’API EcoBuild AI. Les pistes de valorisation proviennent du module de recommandations distinct.</span></div><p>Le modèle prend en charge les classes CODD affichées dans les paramètres. Les métaux et la terre excavée ne sont pas pris en charge.</p></div>`));
content.addEventListener("input", (event) => {
  if (handleAssessmentValueChange(event)) return;
  if (event.target.id === "history-search") {
    state.historyQuery = event.target.value;
    const cursor = event.target.selectionStart;
    renderPage();
    const input = document.querySelector("#history-search");
    input.focus();
    input.setSelectionRange(cursor, cursor);
  }
});
content.addEventListener("change", (event) => {
  if (handleAssessmentValueChange(event)) return;
  if (event.target.id === "image-input") {
    selectImage(event.target.files?.[0]);
    event.target.value = "";
    return;
  }
  if (event.target.id === "category-filter") {
    state.historyCategory = event.target.value;
    renderPage();
  }
});
content.addEventListener("dragover", (event) => {
  if (event.target.closest("#upload-zone")) {
    event.preventDefault();
    document.querySelector("#upload-zone")?.classList.add("drag-active");
  }
});
content.addEventListener("dragleave", (event) => {
  const zone = event.target.closest("#upload-zone");
  if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("drag-active");
});
content.addEventListener("drop", (event) => {
  if (!event.target.closest("#upload-zone")) return;
  event.preventDefault();
  document.querySelector("#upload-zone")?.classList.remove("drag-active");
  selectImage(event.dataTransfer.files?.[0]);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") modalRoot.innerHTML = "";
});

renderPage();

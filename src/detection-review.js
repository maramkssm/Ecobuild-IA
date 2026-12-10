import { CLASSES } from "./data.js";

const REVIEW_STATUSES = new Set(["uncorrected", "corrected", "false-positive"]);

export function prepareDetections(detections) {
  return detections.map((detection, index) => {
    const originalClassName = CLASSES.includes(detection.originalClassName)
      ? detection.originalClassName
      : detection.className;
    const originalConfidence = Number.isFinite(detection.originalConfidence)
      ? detection.originalConfidence
      : (Number.isFinite(detection.confidence) ? detection.confidence : 0);
    let reviewStatus = REVIEW_STATUSES.has(detection.reviewStatus) ? detection.reviewStatus : "uncorrected";
    let correctedClassName = CLASSES.includes(detection.correctedClassName) ? detection.correctedClassName : null;

    if (reviewStatus === "corrected" && !correctedClassName) reviewStatus = "uncorrected";
    if (reviewStatus !== "corrected") correctedClassName = null;

    return {
      ...detection,
      id: detection.id || `legacy-detection-${index}`,
      originalClassName,
      originalConfidence,
      reviewStatus,
      correctedClassName,
      correctionDate: typeof detection.correctionDate === "string" ? detection.correctionDate : null,
    };
  });
}

export function getEffectiveClassName(detection) {
  if (detection.reviewStatus === "corrected" && CLASSES.includes(detection.correctedClassName)) {
    return detection.correctedClassName;
  }
  return detection.originalClassName || detection.className;
}

export function getActiveDetections(detections) {
  return detections
    .filter(({ reviewStatus }) => reviewStatus !== "false-positive")
    .map((detection) => ({ ...detection, className: getEffectiveClassName(detection) }));
}

export function getDetectionCounts(detections) {
  const counts = Object.fromEntries(CLASSES.map((className) => [className, 0]));
  getActiveDetections(detections).forEach(({ className }) => {
    if (Object.hasOwn(counts, className)) counts[className] += 1;
  });
  return counts;
}

export function updateDetectionReview(detections, detectionId, review, correctionDate = new Date().toISOString()) {
  if (!review || !["corrected", "false-positive"].includes(review.status)) {
    throw new TypeError("Le statut de correction n’est pas reconnu.");
  }
  if (review.status === "corrected" && !CLASSES.includes(review.correctedClassName)) {
    throw new RangeError("La classe corrigée ne fait pas partie des classes prises en charge.");
  }

  let found = false;
  const updated = prepareDetections(detections).map((detection) => {
    if (detection.id !== detectionId) return detection;
    found = true;
    return {
      ...detection,
      reviewStatus: review.status,
      correctedClassName: review.status === "corrected" ? review.correctedClassName : null,
      correctionDate,
    };
  });
  if (!found) throw new RangeError("La détection à corriger n’existe pas dans cette analyse.");
  return updated;
}

export function getReviewCandidates(records) {
  return records.flatMap((record) => prepareDetections(record.detections)
    .filter(({ reviewStatus }) => reviewStatus !== "uncorrected")
    .map((detection) => ({
      source: "user-review",
      trainingStatus: "not-trained",
      recordId: record.id,
      image: record.image || null,
      detectionId: detection.id,
      originalClassName: detection.originalClassName,
      originalConfidence: detection.originalConfidence,
      correctedClassName: detection.correctedClassName,
      reviewStatus: detection.reviewStatus,
      correctionDate: detection.correctionDate,
    })));
}

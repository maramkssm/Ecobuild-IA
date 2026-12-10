import { CLASSES } from "./data.js";
import {
  getActiveDetections,
  getDetectionCounts,
} from "./detection-review.js";
import { getMassStatistics } from "./material-masses.js";

export function getAnalysisComparison(records = []) {
  const seenIds = new Set();
  const analyses = records.flatMap((record) => {
    if (!record || typeof record.id !== "string" || !record.id || seenIds.has(record.id)) return [];
    seenIds.add(record.id);

    const detections = Array.isArray(record.detections) ? record.detections : [];
    const activeDetections = getActiveDetections(detections);
    const massStatistics = getMassStatistics([record]);
    const recommendationStatus = record.recommendationsStale
      ? "stale"
      : (record.recommendationsGenerated && Array.isArray(record.recommendations) ? "generated" : "not-generated");

    return [{
      id: record.id,
      site: typeof record.site === "string" ? record.site : "Analyse sans nom",
      date: typeof record.date === "string" ? record.date : null,
      objects: activeDetections.length,
      categories: new Set(activeDetections.map(({ className }) => className)).size,
      counts: getDetectionCounts(detections),
      totalMassKg: massStatistics.entries ? massStatistics.totalKg : null,
      massesByMaterial: Object.fromEntries(CLASSES.map((material) => [
        material,
        massStatistics.byMaterial[material].entries ? massStatistics.byMaterial[material].kg : null,
      ])),
      recommendationStatus,
    }];
  });

  return { analyses };
}

import test from "node:test";
import assert from "node:assert/strict";
import {
  getActiveDetections,
  getDetectionCounts,
  getEffectiveClassName,
  getReviewCandidates,
  prepareDetections,
  updateDetectionReview,
} from "../src/detection-review.js";
import { getAdaptiveRecommendations } from "../src/recommendations.js";

const originalDetections = [
  { id: "det-foam", className: "Foam", confidence: 0.28, box: { x: 5, y: 8, width: 20, height: 30 } },
];

test("corrects Foam to Wood while preserving the original YOLO class and confidence", () => {
  const updated = updateDetectionReview(originalDetections, "det-foam", {
    status: "corrected",
    correctedClassName: "Wood",
  }, "2026-11-29T18:00:00.000Z");
  const detection = updated[0];

  assert.equal(detection.originalClassName, "Foam");
  assert.equal(detection.originalConfidence, 0.28);
  assert.equal(detection.className, "Foam");
  assert.equal(detection.correctedClassName, "Wood");
  assert.equal(detection.reviewStatus, "corrected");
  assert.equal(detection.correctionDate, "2026-11-29T18:00:00.000Z");
  assert.equal(getEffectiveClassName(detection), "Wood");
});

test("uses the corrected class for recommendations and material statistics", () => {
  const updated = updateDetectionReview(originalDetections, "det-foam", {
    status: "corrected",
    correctedClassName: "Wood",
  });
  const effective = getActiveDetections(updated);
  const counts = getDetectionCounts(updated);
  const recommendations = getAdaptiveRecommendations(effective.map(({ className }) => className), {
    Wood: { condition: "intact", cleanliness: "clean", treatment: "untreated" },
  });

  assert.equal(effective[0].className, "Wood");
  assert.equal(counts.Wood, 1);
  assert.equal(counts.Foam, 0);
  assert.equal(recommendations[0].material, "Wood");
  assert.match(recommendations[0].method, /réemploi/i);
});

test("excludes false positives from active detections and category counts", () => {
  const updated = updateDetectionReview(originalDetections, "det-foam", { status: "false-positive" });
  const counts = getDetectionCounts(updated);

  assert.equal(updated[0].originalClassName, "Foam");
  assert.equal(updated[0].reviewStatus, "false-positive");
  assert.equal(updated[0].correctedClassName, null);
  assert.equal(getActiveDetections(updated).length, 0);
  assert.equal(Object.values(counts).reduce((sum, count) => sum + count, 0), 0);
});

test("preserves corrections through JSON persistence and legacy record normalization", () => {
  const corrected = updateDetectionReview(originalDetections, "det-foam", {
    status: "corrected",
    correctedClassName: "Wood",
  }, "2026-11-29T18:00:00.000Z");
  const restored = prepareDetections(JSON.parse(JSON.stringify(corrected)));

  assert.equal(restored[0].originalClassName, "Foam");
  assert.equal(restored[0].correctedClassName, "Wood");
  assert.equal(restored[0].reviewStatus, "corrected");
  assert.equal(restored[0].correctionDate, "2026-11-29T18:00:00.000Z");
  assert.equal(prepareDetections([{ id: "legacy", className: "Brick", confidence: 0.9 }])[0].reviewStatus, "uncorrected");
});

test("keeps independent decisions for several detections in the same analysis", () => {
  const detections = [
    ...originalDetections,
    { id: "det-concrete", className: "Concrete", confidence: 0.81, box: { x: 40, y: 50, width: 25, height: 20 } },
  ];
  const corrected = updateDetectionReview(detections, "det-foam", {
    status: "corrected",
    correctedClassName: "Wood",
  });
  const updated = updateDetectionReview(corrected, "det-concrete", { status: "false-positive" });
  const candidates = getReviewCandidates([{ id: "analysis-1", image: "data:image/jpeg;base64,test", detections: updated }]);

  assert.deepEqual(getActiveDetections(updated).map(({ className }) => className), ["Wood"]);
  assert.equal(getDetectionCounts(updated).Wood, 1);
  assert.equal(getDetectionCounts(updated).Concrete, 0);
  assert.equal(candidates.length, 2);
  assert.ok(candidates.every(({ trainingStatus }) => trainingStatus === "not-trained"));
});

test("rejects unsupported correction classes and unknown detection ids", () => {
  assert.throws(() => updateDetectionReview(originalDetections, "det-foam", {
    status: "corrected",
    correctedClassName: "Metal",
  }), /classes prises en charge/);
  assert.throws(() => updateDetectionReview(originalDetections, "missing", { status: "false-positive" }), /n’existe pas/);
});

import test from "node:test";
import assert from "node:assert/strict";
import { getAnalysisComparison } from "../src/analysis-comparison.js";
import { updateDetectionReview } from "../src/detection-review.js";
import { updateManualMass } from "../src/material-masses.js";

const date = "2026-11-30T10:00:00.000Z";

test("compares corrected active detections and per-analysis manual masses", () => {
  const detections = [
    { id: "foam", className: "Foam", confidence: 0.6 },
    { id: "concrete", className: "Concrete", confidence: 0.8 },
    { id: "plastic", className: "Plastic", confidence: 0.7 },
  ];
  const corrected = updateDetectionReview(detections, "foam", {
    status: "corrected",
    correctedClassName: "Wood",
  }, date);
  const reviewed = updateDetectionReview(corrected, "concrete", {
    status: "false-positive",
  }, date);
  const woodMass = updateManualMass({}, "Wood", "analysis-1", "12", date);
  const plasticMass = updateManualMass(woodMass.masses, "Plastic", "analysis-1", "4", date);
  const record = {
    id: "analysis-1",
    site: "Chantier A",
    date,
    detections: reviewed,
    materialMasses: plasticMass.masses,
    recommendationsGenerated: true,
    recommendations: [],
  };

  const { analyses } = getAnalysisComparison([record]);
  assert.equal(analyses.length, 1);
  assert.equal(analyses[0].objects, 2);
  assert.equal(analyses[0].categories, 2);
  assert.equal(analyses[0].counts.Wood, 1);
  assert.equal(analyses[0].counts.Foam, 0);
  assert.equal(analyses[0].counts.Concrete, 0);
  assert.equal(analyses[0].totalMassKg, 16);
  assert.equal(analyses[0].massesByMaterial.Wood, 12);
  assert.equal(analyses[0].massesByMaterial.Plastic, 4);
  assert.equal(analyses[0].massesByMaterial.Brick, null);
  assert.equal(analyses[0].recommendationStatus, "generated");
});

test("keeps missing masses distinct from zero and labels stale recommendations", () => {
  const zeroMass = updateManualMass({}, "Stone", "analysis-zero", "0", date);
  const { analyses } = getAnalysisComparison([
    {
      id: "analysis-zero",
      detections: [{ id: "stone", className: "Stone", confidence: 0.5 }],
      materialMasses: zeroMass.masses,
      recommendationsGenerated: true,
      recommendationsStale: true,
      recommendations: [],
    },
    {
      id: "analysis-no-mass",
      detections: [{ id: "brick", className: "Brick", confidence: 0.5 }],
    },
  ]);

  assert.equal(analyses[0].totalMassKg, 0);
  assert.equal(analyses[0].massesByMaterial.Stone, 0);
  assert.equal(analyses[0].massesByMaterial.Brick, null);
  assert.equal(analyses[0].recommendationStatus, "stale");
  assert.equal(analyses[1].totalMassKg, null);
  assert.equal(analyses[1].recommendationStatus, "not-generated");
});

test("deduplicates analyses and does not mutate saved records", () => {
  const record = {
    id: "analysis-1",
    site: "Chantier A",
    detections: [{ id: "wood", className: "Wood", confidence: 0.9 }],
  };
  const snapshot = JSON.stringify(record);
  const comparison = getAnalysisComparison([record, { ...record }]);

  assert.equal(comparison.analyses.length, 1);
  assert.equal(JSON.stringify(record), snapshot);
});

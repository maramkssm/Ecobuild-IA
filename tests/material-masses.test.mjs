import test from "node:test";
import assert from "node:assert/strict";
import {
  getMassStatistics,
  MANUAL_MASS_DATA_TYPE,
  parseMassKg,
  updateManualMass,
} from "../src/material-masses.js";

const firstDate = "2026-11-30T10:00:00.000Z";
const secondDate = "2026-11-30T11:00:00.000Z";

test("accepts positive and zero masses while refusing negative or invalid input", () => {
  assert.deepEqual(parseMassKg("12.5"), { valid: true, valueKg: 12.5 });
  assert.deepEqual(parseMassKg("0"), { valid: true, valueKg: 0 });
  assert.deepEqual(parseMassKg("1,25"), { valid: true, valueKg: 1.25 });
  assert.deepEqual(parseMassKg("-1"), { valid: false, valueKg: null });
  assert.deepEqual(parseMassKg("not a mass"), { valid: false, valueKg: null });
  assert.deepEqual(parseMassKg(""), { valid: true, valueKg: null });
  assert.deepEqual(parseMassKg("   "), { valid: true, valueKg: null });
});

test("creates, edits, and removes one manually entered mass per material and analysis", () => {
  const first = updateManualMass({}, "Concrete", "analysis-1", "25", firstDate);
  assert.equal(first.valid, true);
  assert.deepEqual(first.entry, {
    valueKg: 25,
    unit: "kg",
    material: "Concrete",
    analysisId: "analysis-1",
    dataType: MANUAL_MASS_DATA_TYPE,
    recordedAt: firstDate,
  });

  const edited = updateManualMass(first.masses, "Concrete", "analysis-1", "30", secondDate);
  assert.equal(edited.entry.valueKg, 30);
  assert.equal(edited.entry.recordedAt, secondDate);

  const unchanged = updateManualMass(edited.masses, "Concrete", "analysis-1", "30", "2026-11-30T12:00:00.000Z");
  assert.equal(unchanged.changed, false);
  assert.equal(unchanged.entry.recordedAt, secondDate);

  const removed = updateManualMass(unchanged.masses, "Concrete", "analysis-1", "", secondDate);
  assert.equal(removed.valid, true);
  assert.equal(removed.entry, null);
  assert.deepEqual(removed.masses, {});
});

test("rejects invalid updates without replacing a previously valid mass", () => {
  const existing = updateManualMass({}, "Wood", "analysis-1", "8", firstDate);
  const rejected = updateManualMass(existing.masses, "Wood", "analysis-1", "-0.1", secondDate);
  assert.equal(rejected.valid, false);
  assert.equal(rejected.masses.Wood.valueKg, 8);
  assert.equal(rejected.masses.Wood.recordedAt, firstDate);
});

test("aggregates multiple materials and analyses once, preserving manual entry metadata", () => {
  const first = updateManualMass({}, "Concrete", "analysis-1", "100", firstDate);
  const firstWood = updateManualMass(first.masses, "Wood", "analysis-1", "0", firstDate);
  const firstPlastic = updateManualMass(firstWood.masses, "Plastic", "analysis-1", "50", firstDate);
  const second = updateManualMass({}, "Concrete", "analysis-2", "100", secondDate);
  const secondBrick = updateManualMass(second.masses, "Brick", "analysis-2", "25", secondDate);
  const records = [
    { id: "analysis-1", materialMasses: firstPlastic.masses },
    { id: "analysis-2", materialMasses: secondBrick.masses },
  ];
  const restored = JSON.parse(JSON.stringify(records));
  const stats = getMassStatistics([...restored, restored[0]]);

  assert.equal(stats.totalKg, 275);
  assert.equal(stats.entries, 5);
  assert.equal(stats.byMaterial.Concrete.kg, 200);
  assert.equal(stats.byMaterial.Concrete.percentage, (200 / 275) * 100);
  assert.equal(stats.byMaterial.Wood.kg, 0);
  assert.equal(stats.byMaterial.Wood.entries, 1);
  assert.equal(stats.byMaterial.Plastic.kg, 50);
  assert.equal(stats.byMaterial.Brick.kg, 25);
});

test("ignores untyped, mismatched, invalid, and legacy mass records", () => {
  const stats = getMassStatistics([
    { id: "legacy-analysis" },
    {
      id: "analysis-1",
      materialMasses: {
        Wood: { valueKg: 5, material: "Wood", analysisId: "other-analysis", unit: "kg", dataType: "manual", recordedAt: firstDate },
        Concrete: { valueKg: -1, material: "Concrete", analysisId: "analysis-1", unit: "kg", dataType: "manual", recordedAt: firstDate },
        Foam: { valueKg: 10, material: "Foam", analysisId: "analysis-1", unit: "kg", dataType: "sensor", recordedAt: firstDate },
      },
    },
  ]);
  assert.equal(stats.totalKg, 0);
  assert.equal(stats.entries, 0);
  assert.equal(stats.byMaterial.Wood.percentage, null);
});

test("reports no masses without inventing totals or percentages", () => {
  const stats = getMassStatistics([{ id: "legacy-analysis" }]);
  assert.equal(stats.totalKg, 0);
  assert.equal(stats.entries, 0);
  assert.ok(Object.values(stats.byMaterial).every(({ kg, percentage, entries }) => {
    return kg === 0 && percentage === null && entries === 0;
  }));

  const zeroMass = updateManualMass({}, "Wood", "analysis-zero", "0", firstDate);
  const zeroStats = getMassStatistics([{ id: "analysis-zero", materialMasses: zeroMass.masses }]);
  assert.equal(zeroStats.totalKg, 0);
  assert.equal(zeroStats.entries, 1);
  assert.equal(zeroStats.byMaterial.Wood.percentage, null);
});

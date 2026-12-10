import { CLASSES } from "./data.js";

export const MANUAL_MASS_DATA_TYPE = "manual";

export function parseMassKg(input) {
  if (typeof input === "number") {
    return Number.isFinite(input) && input >= 0
      ? { valid: true, valueKg: input }
      : { valid: false, valueKg: null };
  }
  if (typeof input !== "string") return { valid: false, valueKg: null };

  const value = input.trim();
  if (!value) return { valid: true, valueKg: null };
  if (!/^\+?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(value)) {
    return { valid: false, valueKg: null };
  }

  const valueKg = Number(value.replace(",", "."));
  return Number.isFinite(valueKg) && valueKg >= 0
    ? { valid: true, valueKg }
    : { valid: false, valueKg: null };
}

export function updateManualMass(existingMasses, material, analysisId, input, enteredAt = new Date().toISOString()) {
  const parsed = parseMassKg(input);
  if (!parsed.valid || !CLASSES.includes(material) || typeof analysisId !== "string" || !analysisId) {
    return { valid: false, changed: false, masses: existingMasses || {} };
  }

  const masses = existingMasses && typeof existingMasses === "object" && !Array.isArray(existingMasses)
    ? { ...existingMasses }
    : {};
  const previous = masses[material];
  if (parsed.valueKg === null) {
    const changed = Object.hasOwn(masses, material);
    delete masses[material];
    return { valid: true, changed, masses, entry: null };
  }

  const keepTimestamp = previous?.valueKg === parsed.valueKg
    && previous?.material === material
    && previous?.analysisId === analysisId
    && previous?.unit === "kg"
    && previous?.dataType === MANUAL_MASS_DATA_TYPE
    && Number.isFinite(Date.parse(previous?.recordedAt));
  const entry = {
    valueKg: parsed.valueKg,
    unit: "kg",
    material,
    analysisId,
    dataType: MANUAL_MASS_DATA_TYPE,
    recordedAt: keepTimestamp ? previous.recordedAt : enteredAt,
  };
  const changed = !keepTimestamp;
  masses[material] = entry;
  return { valid: true, changed, masses, entry };
}

export function getMassStatistics(records = []) {
  const byMaterial = Object.fromEntries(CLASSES.map((material) => [
    material,
    { kg: 0, percentage: null, entries: 0 },
  ]));
  const seenAnalyses = new Set();
  let entries = 0;

  records.forEach((record) => {
    if (!record || typeof record.id !== "string" || !record.id || seenAnalyses.has(record.id)) return;
    seenAnalyses.add(record.id);
    const masses = record.materialMasses;
    if (!masses || typeof masses !== "object" || Array.isArray(masses)) return;

    Object.entries(masses).forEach(([material, entry]) => {
      if (!CLASSES.includes(material)
        || !entry
        || entry.material !== material
        || entry.analysisId !== record.id
        || entry.unit !== "kg"
        || entry.dataType !== MANUAL_MASS_DATA_TYPE
        || !Number.isFinite(Date.parse(entry.recordedAt))) return;
      const parsed = parseMassKg(entry.valueKg);
      if (!parsed.valid || parsed.valueKg === null) return;

      byMaterial[material].kg += parsed.valueKg;
      byMaterial[material].entries += 1;
      entries += 1;
    });
  });

  const totalKg = Object.values(byMaterial).reduce((sum, item) => sum + item.kg, 0);
  Object.values(byMaterial).forEach((item) => {
    item.percentage = totalKg > 0 ? (item.kg / totalKg) * 100 : null;
  });
  return { totalKg, entries, byMaterial };
}

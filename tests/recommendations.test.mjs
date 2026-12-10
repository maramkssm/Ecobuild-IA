import test from "node:test";
import assert from "node:assert/strict";
import {
  getAdaptiveRecommendations,
  getMaterialCriteria,
  getRecommendation,
  getRecommendationExplanation,
  getRecommendations,
  getValorizationIndicators,
  MATERIAL_CRITERIA,
} from "../src/recommendations.js";
import { CLASSES } from "../src/data.js";

test("provides complete recommendations for all ten YOLO classes", () => {
  assert.deepEqual(CLASSES, [
    "Concrete", "Brick", "Tile", "Wood", "Gypsum board",
    "Foam", "General waste", "Stone", "Plastic", "Pipes",
  ]);
  assert.equal(getRecommendations(CLASSES).length, 10);
  for (const className of CLASSES) {
    const recommendation = getRecommendation(className);
    assert.ok(recommendation, `Missing recommendation for ${className}`);
    assert.equal(recommendation.material, className);
    for (const field of ["priority", "method", "detail", "conditions", "destination", "precautions", "icon"]) {
      assert.equal(typeof recommendation[field], "string", `${className}: ${field} must be a string`);
      assert.ok(recommendation[field].trim(), `${className}: ${field} must not be empty`);
    }
  }
});

test("does not produce recommendations for unsupported class names", () => {
  assert.equal(getRecommendation("Metal"), null);
  assert.deepEqual(getRecommendations(["Metal"]), []);
});

test("returns one recommendation per detected material, preserving distinct classes", () => {
  const recommendations = getRecommendations(["Concrete", "Wood", "Concrete", "General waste"]);
  assert.deepEqual(recommendations.map(({ material }) => material), ["Concrete", "Wood", "General waste"]);
  assert.equal(new Set(recommendations.map(({ material }) => material)).size, recommendations.length);
});

test("counts only current primary valorization routes, not stale or ungenerated recommendations", () => {
  const indicators = getValorizationIndicators([
    {
      recommendationsGenerated: true,
      recommendationsStale: false,
      recommendations: [
        { material: "Wood", status: "conditional", methods: [{ method: "Réemploi des pièces adaptées." }] },
        { material: "Concrete", status: "conditional", methods: [{ method: "Envisager la production de granulats recyclés." }] },
        { material: "Foam", status: "needs-assessment", methods: [] },
        { material: "General waste", status: "conditional", methods: [{ method: "Effectuer un tri complémentaire." }] },
      ],
    },
    {
      recommendationsGenerated: true,
      recommendationsStale: false,
      recommendations: [{ material: "Brick", status: "conditional", method: "Recyclage accepté par la filière." }],
    },
    {
      recommendationsGenerated: true,
      recommendationsStale: true,
      recommendations: [{ material: "Wood", status: "conditional", methods: [{ method: "Réemploi." }] }],
    },
    {
      recommendationsGenerated: false,
      recommendations: [{ material: "Concrete", status: "conditional", methods: [{ method: "Réemploi." }] }],
    },
  ]);

  assert.deepEqual(indicators, {
    analyses: 2,
    materials: 5,
    reuse: 1,
    recycling: 2,
    assessment: 1,
    sorting: 1,
  });
});

test("ranks only established conditional methods and does not invent numeric scores", () => {
  const woodReuse = getAdaptiveRecommendations(["Wood"], {
    Wood: BASELINE_ASSESSMENTS.Wood,
  })[0];
  const woodDamaged = getAdaptiveRecommendations(["Wood"], {
    Wood: { ...BASELINE_ASSESSMENTS.Wood, condition: "slightly_damaged" },
  })[0];
  const concreteIntact = getAdaptiveRecommendations(["Concrete"], {
    Concrete: BASELINE_ASSESSMENTS.Concrete,
  })[0];
  const concreteCrushed = getAdaptiveRecommendations(["Concrete"], {
    Concrete: { ...BASELINE_ASSESSMENTS.Concrete, condition: "crushed" },
  })[0];
  const brickIntact = getAdaptiveRecommendations(["Brick"], {
    Brick: BASELINE_ASSESSMENTS.Brick,
  })[0];
  const tileBroken = getAdaptiveRecommendations(["Tile"], {
    Tile: { ...BASELINE_ASSESSMENTS.Tile, condition: "broken" },
  })[0];
  const unknownWood = getAdaptiveRecommendations(["Wood"])[0];

  assert.deepEqual(woodReuse.methods.map(({ rank }) => rank), [1, 2]);
  assert.match(woodReuse.methods[0].method, /réemploi/i);
  assert.match(woodReuse.methods[1].method, /recyclage/i);
  assert.deepEqual(woodDamaged.methods.map(({ rank }) => rank), [1]);
  assert.match(woodDamaged.methods[0].method, /recyclage/i);
  assert.deepEqual(concreteIntact.methods.map(({ rank }) => rank), [1, 2]);
  assert.match(concreteIntact.methods[1].method, /granulats recyclés/i);
  assert.deepEqual(concreteCrushed.methods.map(({ rank }) => rank), [1]);
  assert.match(concreteCrushed.methods[0].method, /granulats recyclés/i);
  assert.deepEqual(brickIntact.methods.map(({ rank }) => rank), [1, 2]);
  assert.deepEqual(tileBroken.methods.map(({ rank }) => rank), [1]);
  assert.match(tileBroken.methods[0].method, /valorisation matière/i);
  assert.ok([...woodReuse.methods, ...concreteIntact.methods].every(({ score }) => score === undefined));
  assert.deepEqual(unknownWood.methods, []);
});

test("provides contiguous qualitative ranks for every class with known baseline answers", () => {
  const expectedMethodCounts = {
    Concrete: 2,
    Brick: 2,
    Tile: 2,
    Wood: 2,
    "Gypsum board": 1,
    Foam: 1,
    "General waste": 1,
    Stone: 2,
    Plastic: 2,
    Pipes: 2,
  };

  for (const [material, count] of Object.entries(expectedMethodCounts)) {
    const [recommendation] = getAdaptiveRecommendations([material], {
      [material]: BASELINE_ASSESSMENTS[material],
    });
    assert.deepEqual(
      recommendation.methods.map(({ rank }) => rank),
      Array.from({ length: count }, (_, index) => index + 1),
      `${material} ranks should be contiguous and reflect only available routes`,
    );
    assert.ok(recommendation.methods.every(({ score }) => score === undefined), `${material} must not expose invented scores`);
  }
});

test("adds evidence-based explanations to every primary and alternative method", () => {
  for (const material of CLASSES) {
    const [recommendation] = getAdaptiveRecommendations([material], {
      [material]: BASELINE_ASSESSMENTS[material],
    });
    const methods = recommendation.methods.length ? recommendation.methods : [recommendation];
    for (const method of methods) {
      const explanation = method.explanation;
      assert.deepEqual(explanation.reasons, [method.detail], `${material} reason must match the evaluated rule`);
      assert.ok(explanation.favorableCriteria.length, `${material} should identify its relevant favourable answers`);
      assert.ok(explanation.favorableCriteria.every((criterion) => typeof criterion === "string" && criterion.length));
      assert.ok(explanation.technicalVerificationsRemaining.length, `${material} should list checks still to perform`);
      assert.equal(explanation.requiredConditions[0].description, method.conditions);
      assert.match(explanation.requiredConditions[0].status, /Réponses déclarées compatibles/);
      assert.equal(explanation.destination, method.destination);
      assert.equal(explanation.precautions, method.precautions);
      assert.deepEqual(explanation.missingInformation, []);
      assert.ok(explanation.limitations.length);
    }
  }

  const [wood] = getAdaptiveRecommendations(["Wood"], { Wood: BASELINE_ASSESSMENTS.Wood });
  assert.ok(wood.explanation.favorableCriteria.includes("État : Intact"));
  assert.ok(wood.explanation.favorableCriteria.includes("Propreté : Propre"));
  assert.ok(wood.explanation.favorableCriteria.includes("Traitement : Non traité"));
  assert.ok(wood.methods[1].explanation.favorableCriteria.includes("Propreté : Propre"));
  assert.ok(!wood.methods[1].explanation.favorableCriteria.includes("État : Intact"));

  const [unknownWood] = getAdaptiveRecommendations(["Wood"]);
  assert.ok(unknownWood.explanation.missingInformation.includes("État"));
  assert.deepEqual(unknownWood.methods, []);
  assert.match(unknownWood.explanation.requiredConditions[0].status, /évaluation requise/);
  assert.deepEqual(
    getRecommendationExplanation(unknownWood).unmetConditions,
    [unknownWood.detail],
  );

  const legacyRecordExplanation = getRecommendationExplanation(
    getRecommendation("Wood"),
    BASELINE_ASSESSMENTS.Wood,
  );
  assert.ok(legacyRecordExplanation.favorableCriteria.includes("Traitement : Non traité"));
  assert.deepEqual(legacyRecordExplanation.missingInformation, []);
});

test("separates missing pipe reuse inputs from technical checks still required", () => {
  const metalPipe = {
    ...BASELINE_ASSESSMENTS.Pipes,
    material: "metal",
  };
  const [reuseDecision] = getAdaptiveRecommendations(["Pipes"], { Pipes: metalPipe });
  assert.equal(reuseDecision.status, "conditional");
  assert.deepEqual(reuseDecision.explanation.missingInformation, []);
  assert.match(reuseDecision.conditions, /Matériau métal identifié ; tuyau déclaré intact et propre ; dimensions renseignées et à comparer à l’usage prévu ; compatibilité technique à confirmer/i);
  assert.ok(reuseDecision.explanation.technicalVerificationsRemaining.some((check) => /état réel/i.test(check)));
  assert.ok(reuseDecision.explanation.technicalVerificationsRemaining.some((check) => /dimensions.*usage prévu/i.test(check)));
  assert.ok(reuseDecision.explanation.technicalVerificationsRemaining.some((check) => /compatibilité technique/i.test(check)));
  assert.ok(reuseDecision.explanation.technicalVerificationsRemaining.some((check) => /filière de seconde main/i.test(check)));
  assert.ok(reuseDecision.precautions.includes("sous pression"));

  const [missingDimensions] = getAdaptiveRecommendations(["Pipes"], {
    Pipes: { ...metalPipe, dimensions: "" },
  });
  assert.equal(missingDimensions.status, "needs-assessment");
  assert.deepEqual(missingDimensions.explanation.missingInformation, ["Dimensions du tuyau (à préciser)"]);
  assert.ok(missingDimensions.explanation.technicalVerificationsRemaining.length);

  const [missingUsage] = getAdaptiveRecommendations(["Pipes"], {
    Pipes: { ...metalPipe, intendedUse: "" },
  });
  assert.deepEqual(missingUsage.explanation.missingInformation, ["Usage prévu pour le réemploi"]);

  const [recyclingDecision] = getAdaptiveRecommendations(["Pipes"], {
    Pipes: { ...metalPipe, condition: "damaged" },
  });
  assert.match(recyclingDecision.method, /recycl/i);
  assert.doesNotMatch(recyclingDecision.method, /réemploi/i);

  const alternative = reuseDecision.methods[1];
  assert.match(
    alternative.detail,
    /Cette méthode constitue une alternative si le réemploi n’est pas adapté et si un centre de tri ou un recycleur accepte ce type de tuyau métallique\./i,
  );
  assert.match(alternative.conditions, /acceptation du flux à confirmer/i);
  assert.ok(alternative.explanation.technicalVerificationsRemaining.some((check) => /alternative si le réemploi n’est pas adapté/i.test(check)));
});

test("explains insufficient and underspecified user answers without treating them as positive", () => {
  const [treatedWood] = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "intact", cleanliness: "clean", treatment: "treated" },
  });
  assert.equal(treatedWood.status, "needs-assessment");
  assert.ok(treatedWood.explanation.unmetConditions.some((reason) => /traité/i.test(reason)));
  assert.deepEqual(treatedWood.explanation.missingInformation, []);

  const [otherPlastic] = getAdaptiveRecommendations(["Plastic"], {
    Plastic: { materialType: "other", cleanliness: "clean", condition: "reusable" },
  });
  assert.equal(otherPlastic.status, "needs-assessment");
  assert.ok(otherPlastic.explanation.missingInformation.some((field) => /Préciser le type de plastique/.test(field)));
});

test("keeps method explanations serializable for the existing local history", () => {
  const generated = getAdaptiveRecommendations(["Wood"], {
    Wood: BASELINE_ASSESSMENTS.Wood,
  });
  const restored = JSON.parse(JSON.stringify(generated));
  assert.deepEqual(restored[0].explanation, generated[0].explanation);
  assert.deepEqual(
    restored[0].methods.map(({ explanation }) => explanation),
    generated[0].methods.map(({ explanation }) => explanation),
  );
  assert.ok(restored[0].methods[0].explanation.technicalVerificationsRemaining.length);
});

test("provides an unknown option for each selectable assessment criterion", () => {
  for (const className of CLASSES) {
    const criteria = getMaterialCriteria(className);
    assert.ok(criteria.length, `Missing assessment criteria for ${className}`);
    for (const field of criteria.filter(({ type }) => type !== "text")) {
      assert.equal(field.options.filter(({ value }) => value === "unknown").length, 1, `${className}.${field.key}`);
    }
  }
  assert.equal(Object.keys(MATERIAL_CRITERIA).length, CLASSES.length);
});

const BASELINE_ASSESSMENTS = {
  Wood: { condition: "intact", cleanliness: "clean", treatment: "untreated" },
  Concrete: { condition: "intact", cleanliness: "clean", contaminants: "no" },
  Brick: { condition: "intact", cleanliness: "clean" },
  Tile: { condition: "intact", cleanliness: "clean", composition: "céramique" },
  "Gypsum board": { condition: "intact", humidity: "dry", contamination: "no" },
  Foam: { nature: "known", cleanliness: "clean", materialType: "EPS" },
  "General waste": { composition: "identifiable", hazardous: "no" },
  Stone: { condition: "intact", cleanliness: "clean" },
  Plastic: { materialType: "PET", cleanliness: "clean", condition: "reusable" },
  Pipes: {
    material: "PVC",
    condition: "intact",
    cleanliness: "clean",
    dimensions: "DN 50, longueur 1 m",
    intendedUse: "Évacuation non pressurisée",
  },
};

const STATE_EXPECTATIONS = {
  Wood: {
    condition: {
      intact: { method: /réemploi/i, priority: /^1/ },
      slightly_damaged: { method: /recyclage/i, priority: /^2/ },
      heavily_damaged: { method: /recyclage/i, priority: /^2/ },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /réemploi/i },
      dirty: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    treatment: {
      untreated: { method: /réemploi/i },
      painted: { needsAssessment: true },
      treated: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
  },
  Concrete: {
    condition: {
      intact: { method: /réemploi/i, priority: /^1/ },
      slightly_damaged: { method: /réemploi.*concassage/i, priority: /^1/ },
      crushed: { method: /granulats recyclés/i, priority: /^2/ },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /réemploi/i },
      mixed: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    contaminants: {
      no: { method: /réemploi/i },
      yes: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
  },
  Brick: {
    condition: {
      intact: { method: /réemploi/i, priority: /^1/ },
      broken: { method: /recyclage ou concassage/i, priority: /^2/ },
      mixed: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /réemploi/i },
      dirty: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
  },
  Tile: {
    condition: {
      intact: { method: /réemploi/i, priority: /^1/ },
      broken: { method: /valorisation matière/i, priority: /^2/ },
      mixed: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /réemploi/i },
      dirty: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    composition: {
      "": { needsAssessment: true },
      "céramique": { method: /réemploi/i, detail: /céramique/ },
      "terre cuite": { method: /réemploi/i, detail: /terre cuite/ },
    },
  },
  "Gypsum board": {
    condition: {
      intact: { method: /filière spécialisée de recyclage/i },
      broken: { method: /filière spécialisée de recyclage/i },
      mixed: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    humidity: {
      dry: { method: /filière spécialisée de recyclage/i },
      wet: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    contamination: {
      no: { method: /filière spécialisée de recyclage/i },
      yes: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
  },
  Foam: {
    nature: {
      known: { method: /filière spécialisée/i },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /filière spécialisée/i },
      dirty: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    materialType: {
      "": { needsAssessment: true },
      EPS: { method: /filière spécialisée/i, detail: /EPS/ },
      XPS: { method: /filière spécialisée/i, detail: /XPS/ },
    },
  },
  "General waste": {
    composition: {
      identifiable: { method: /Trier les fractions/i },
      mixed: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    hazardous: {
      no: { method: /Trier les fractions/i },
      yes: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
  },
  Stone: {
    condition: {
      intact: { method: /réemploi des pierres intactes/i, priority: /^1/ },
      broken: { method: /contrôler la qualité/i, priority: /^2/ },
      crushed: { method: /contrôler la qualité/i, priority: /^2/ },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /réemploi des pierres intactes/i },
      dirty: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
  },
  Plastic: {
    materialType: {
      PET: { conditions: /plastique PET/i },
      HDPE: { conditions: /plastique HDPE/i },
      PVC: { conditions: /plastique PVC/i },
      other: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /réemploi/i },
      dirty: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    condition: {
      reusable: { method: /réemploi/i, priority: /^1/ },
      damaged: { method: /recyclage/i, priority: /^2/ },
      unknown: { needsAssessment: true },
    },
  },
  Pipes: {
    material: {
      PVC: { conditions: /Matériau PVC identifié/i },
      metal: { conditions: /Matériau métal identifié/i },
      concrete: { conditions: /Matériau béton identifié/i },
      other: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    condition: {
      intact: { method: /réemploi/i, priority: /^1/ },
      damaged: { method: /Trier et recycler les tuyaux/i, priority: /^2/ },
      broken: { method: /Trier et recycler les tuyaux/i, priority: /^2/ },
      unknown: { needsAssessment: true },
    },
    cleanliness: {
      clean: { method: /réemploi/i },
      dirty: { needsAssessment: true },
      unknown: { needsAssessment: true },
    },
    dimensions: {
      "": { needsAssessment: true },
      "DN 50": { method: /réemploi/i },
    },
    intendedUse: {
      "": { needsAssessment: true },
      "Évacuation": { method: /réemploi/i },
    },
  },
};

for (const material of CLASSES) {
  test(`applies each form state conservatively for ${material}`, () => {
    const criteria = getMaterialCriteria(material);
    const expectations = STATE_EXPECTATIONS[material];
    assert.deepEqual(Object.keys(expectations).sort(), criteria.map(({ key }) => key).sort());

    for (const field of criteria) {
      const stateCases = expectations[field.key];
      const possibleValues = field.type === "text"
        ? Object.keys(stateCases)
        : field.options.map(({ value }) => value);
      assert.deepEqual(Object.keys(stateCases).sort(), possibleValues.sort(), `${material}.${field.key} coverage`);

      for (const [value, expected] of Object.entries(stateCases)) {
        const recommendation = getAdaptiveRecommendations([material], {
          [material]: { ...BASELINE_ASSESSMENTS[material], [field.key]: value },
        })[0];
        const label = `${material}.${field.key}=${value || "(empty)"}`;
        assert.ok(recommendation, `${label} should have a recommendation`);
        assert.equal(recommendation.status, expected.needsAssessment ? "needs-assessment" : "conditional", label);
        assert.equal(recommendation.compatibilityStatus, expected.needsAssessment ? "needs-verification" : "conditional", label);
        assert.deepEqual(recommendation.assessment[field.key], value, `${label} should retain the normalized value used for the decision`);
        if (expected.needsAssessment) {
          assert.equal(recommendation.statusLabel, "Évaluation complémentaire nécessaire", label);
          assert.equal(recommendation.priority, "0 · Évaluation complémentaire nécessaire", label);
        }
        if (expected.method) assert.match(recommendation.method, expected.method, label);
        if (expected.priority) assert.match(recommendation.priority, expected.priority, label);
        if (expected.detail) assert.match(recommendation.detail, expected.detail, label);
        if (expected.conditions) assert.match(recommendation.conditions, expected.conditions, label);
      }
    }
  });
}

test("reversing a state transition restores the original advice for every material", () => {
  const transitions = [
    { material: "Wood", field: "condition", value: "heavily_damaged" },
    { material: "Concrete", field: "condition", value: "crushed" },
    { material: "Brick", field: "condition", value: "broken" },
    { material: "Tile", field: "condition", value: "broken" },
    { material: "Gypsum board", field: "condition", value: "mixed" },
    { material: "Foam", field: "materialType", value: "XPS", compare: "detail" },
    { material: "General waste", field: "composition", value: "mixed" },
    { material: "Stone", field: "condition", value: "crushed" },
    { material: "Plastic", field: "condition", value: "damaged" },
    { material: "Pipes", field: "condition", value: "broken" },
  ];

  for (const { material, field, value, compare = "method" } of transitions) {
    const initial = getAdaptiveRecommendations([material], {
      [material]: BASELINE_ASSESSMENTS[material],
    })[0];
    const changed = getAdaptiveRecommendations([material], {
      [material]: { ...BASELINE_ASSESSMENTS[material], [field]: value },
    })[0];
    const restored = getAdaptiveRecommendations([material], {
      [material]: BASELINE_ASSESSMENTS[material],
    })[0];

    assert.notEqual(changed[compare], initial[compare], `${material}.${field} should alter ${compare}`);
    assert.deepEqual(restored, initial, `${material}.${field} should restore the original recommendation`);
  }
});

test("mandatory uncertainty or disqualifying answers block a positive route across materials", () => {
  const cases = [
    ["Wood", { treatment: "painted" }],
    ["Concrete", { contaminants: "yes" }],
    ["Brick", { cleanliness: "dirty" }],
    ["Tile", { composition: "" }],
    ["Gypsum board", { humidity: "wet" }],
    ["Foam", { nature: "unknown" }],
    ["General waste", { hazardous: "yes" }],
    ["Stone", { cleanliness: "dirty" }],
    ["Plastic", { materialType: "other" }],
    ["Pipes", { material: "other" }],
  ];

  for (const [material, overrides] of cases) {
    const recommendation = getAdaptiveRecommendations([material], {
      [material]: { ...BASELINE_ASSESSMENTS[material], ...overrides },
    })[0];
    assert.equal(recommendation.compatibilityStatus, "needs-verification", material);
    assert.equal(recommendation.statusLabel, "Évaluation complémentaire nécessaire", material);
  }
});

test("keeps states on the same route only where existing rules do not distinguish them", () => {
  const equivalentStatePairs = [
    ["Wood", "condition", "slightly_damaged", "heavily_damaged"],
    ["Gypsum board", "condition", "intact", "broken"],
    ["Stone", "condition", "broken", "crushed"],
    ["Pipes", "condition", "damaged", "broken"],
  ];

  for (const [material, field, firstValue, secondValue] of equivalentStatePairs) {
    const first = getAdaptiveRecommendations([material], {
      [material]: { ...BASELINE_ASSESSMENTS[material], [field]: firstValue },
    })[0];
    const second = getAdaptiveRecommendations([material], {
      [material]: { ...BASELINE_ASSESSMENTS[material], [field]: secondValue },
    })[0];
    const {
      assessment: firstAssessment,
      explanation: firstExplanation,
      methods: firstMethods,
      ...firstDecision
    } = first;
    const {
      assessment: secondAssessment,
      explanation: secondExplanation,
      methods: secondMethods,
      ...secondDecision
    } = second;
    assert.notDeepEqual(firstAssessment, secondAssessment, `${material}.${field} should remain traceable`);
    const methodsWithoutExplanations = (methods) => methods.map(({ explanation, ...method }) => method);
    assert.ok(firstExplanation.favorableCriteria.length);
    assert.ok(secondExplanation.favorableCriteria.length);
    assert.deepEqual({
      ...secondDecision,
      methods: methodsWithoutExplanations(secondMethods),
    }, {
      ...firstDecision,
      methods: methodsWithoutExplanations(firstMethods),
    }, `${material}.${field}: equivalent states should retain the same conditional route`);
  }
});

test("adapts wood recommendations to condition, cleanliness, and treatment", () => {
  const intact = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "intact", cleanliness: "clean", treatment: "untreated" },
  })[0];
  const painted = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "intact", cleanliness: "clean", treatment: "painted" },
  })[0];
  const treated = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "intact", cleanliness: "clean", treatment: "treated" },
  })[0];
  const damaged = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "slightly_damaged", cleanliness: "clean", treatment: "untreated" },
  })[0];
  const unknown = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "unknown", cleanliness: "clean", treatment: "untreated" },
  })[0];

  assert.match(intact.method, /réemploi/i);
  assert.notEqual(intact.method, painted.method);
  assert.equal(painted.status, "needs-assessment");
  assert.equal(treated.status, "needs-assessment");
  assert.match(damaged.method, /recyclage/i);
  assert.equal(unknown.status, "needs-assessment");
});

test("recalculates wood advice when condition or cleanliness changes and restores prior advice", () => {
  const intactAndClean = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "intact", cleanliness: "clean", treatment: "untreated" },
  })[0];
  const damagedAndClean = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "slightly_damaged", cleanliness: "clean", treatment: "untreated" },
  })[0];
  const intactAndDirty = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "intact", cleanliness: "dirty", treatment: "untreated" },
  })[0];
  const restored = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "intact", cleanliness: "clean", treatment: "untreated" },
  })[0];

  assert.match(intactAndClean.method, /réemploi/i);
  assert.match(damagedAndClean.method, /recyclage/i);
  assert.notEqual(intactAndClean.method, damagedAndClean.method);
  assert.equal(intactAndDirty.status, "needs-assessment");
  assert.notEqual(intactAndClean.status, intactAndDirty.status);
  assert.deepEqual(restored, intactAndClean);
});

test("adapts concrete recommendations for intact and crushed clean material", () => {
  const intact = getAdaptiveRecommendations(["Concrete"], {
    Concrete: { condition: "intact", cleanliness: "clean", contaminants: "no" },
  })[0];
  const crushed = getAdaptiveRecommendations(["Concrete"], {
    Concrete: { condition: "crushed", cleanliness: "clean", contaminants: "no" },
  })[0];

  assert.match(intact.method, /réemploi/i);
  assert.match(crushed.method, /granulats recyclés/i);
  assert.notEqual(intact.method, crushed.method);
});

test("requires tile composition before presenting reuse or material recovery as a conditional route", () => {
  const unidentified = getAdaptiveRecommendations(["Tile"], {
    Tile: { condition: "intact", cleanliness: "clean" },
  })[0];
  const intact = getAdaptiveRecommendations(["Tile"], {
    Tile: { condition: "intact", cleanliness: "clean", composition: "céramique" },
  })[0];
  const broken = getAdaptiveRecommendations(["Tile"], {
    Tile: { condition: "broken", cleanliness: "clean", composition: "céramique" },
  })[0];
  const mixed = getAdaptiveRecommendations(["Tile"], {
    Tile: { condition: "mixed", cleanliness: "clean", composition: "céramique" },
  })[0];

  assert.equal(unidentified.compatibilityStatus, "needs-verification");
  assert.equal(intact.compatibilityStatus, "conditional");
  assert.match(intact.method, /réemploi/i);
  assert.equal(broken.compatibilityStatus, "conditional");
  assert.match(broken.method, /valorisation matière/i);
  assert.equal(mixed.compatibilityStatus, "needs-verification");
});

test("requires identification before recommending a plastic recycling route", () => {
  const recommendation = getAdaptiveRecommendations(["Plastic"], {
    Plastic: { materialType: "unknown", cleanliness: "clean", condition: "damaged" },
  })[0];

  assert.equal(recommendation.status, "needs-assessment");
  assert.match(recommendation.statusLabel, /Évaluation complémentaire nécessaire/);
  assert.match(recommendation.detail, /identifier le polymère/i);
});

test("does not treat unknown condition, cleanliness, or composition as positive", () => {
  const wood = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "unknown", cleanliness: "clean", treatment: "untreated" },
  })[0];
  const concrete = getAdaptiveRecommendations(["Concrete"], {
    Concrete: { condition: "intact", cleanliness: "clean", contaminants: "unknown" },
  })[0];
  const gypsum = getAdaptiveRecommendations(["Gypsum board"], {
    "Gypsum board": { condition: "intact", humidity: "dry", contamination: "unknown" },
  })[0];

  assert.equal(wood.status, "needs-assessment");
  assert.equal(concrete.status, "needs-assessment");
  assert.equal(gypsum.status, "needs-assessment");
});

test("keeps all materials in assessment mode when their answers are unknown", () => {
  const recommendations = getAdaptiveRecommendations(CLASSES);
  assert.equal(recommendations.length, CLASSES.length);
  assert.ok(recommendations.every(({ status }) => status === "needs-assessment"));
});

test("normalizes invalid user answers to unknown rather than a positive route", () => {
  const recommendation = getAdaptiveRecommendations(["Wood"], {
    Wood: { condition: "invented-value", cleanliness: "clean", treatment: "untreated" },
  })[0];
  assert.equal(recommendation.status, "needs-assessment");
});

test("returns distinct adaptive advice for multiple detected materials", () => {
  const recommendations = getAdaptiveRecommendations(
    ["Wood", "Concrete", "Plastic", "Wood"],
    {
      Wood: { condition: "intact", cleanliness: "clean", treatment: "untreated" },
      Concrete: { condition: "crushed", cleanliness: "clean", contaminants: "no" },
      Plastic: { materialType: "unknown", cleanliness: "clean", condition: "damaged" },
    },
  );

  assert.deepEqual(recommendations.map(({ material }) => material), ["Wood", "Concrete", "Plastic"]);
  assert.match(recommendations[0].method, /réemploi/i);
  assert.match(recommendations[1].method, /granulats recyclés/i);
  assert.equal(recommendations[2].status, "needs-assessment");
});

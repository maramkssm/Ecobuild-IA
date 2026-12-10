const RULES = {
  Concrete: {
    priority: "1 · Réemploi si l’intégrité le permet",
    method: "Réemploi d’éléments entiers ; sinon, concassage en granulats recyclés après tri.",
    detail: "Privilégier les pièces intactes et adaptées à un nouvel usage. Le concassage dépend de la qualité du flux et des exigences de la filière.",
    conditions: "Éléments récupérables, propres et non contaminés ; usage et qualité vérifiés avant réemploi ou production de granulats.",
    destination: "Réemploi sur site ou autre chantier ; sinon plateforme de concassage puis projet acceptant les granulats recyclés.",
    precautions: "Séparer les indésirables. Ne pas réutiliser un élément porteur sans validation technique ; les granulats ne sont pas automatiquement conformes à tout usage.",
    icon: "◈",
  },
  Brick: {
    priority: "1 · Réemploi si les briques sont en bon état",
    method: "Réemploi des briques intactes ; sinon, recyclage ou concassage si la filière les accepte.",
    detail: "Un démontage soigneux favorise le réemploi. Les briques cassées ou impropres peuvent être orientées vers une valorisation matière adaptée.",
    conditions: "Briques suffisamment intactes, propres et compatibles avec le nouvel usage ; composition et résidus connus pour le recyclage.",
    destination: "Réemploi sur chantier ou filière de matériaux de seconde main ; sinon plateforme de préparation ou de concassage acceptant les briques.",
    precautions: "Écarter les éléments souillés ou revêtus non caractérisés. Un emploi structurel nécessite une vérification professionnelle.",
    icon: "▦",
  },
  Tile: {
    priority: "1 · Réemploi si l’état et la composition conviennent",
    method: "Réemploi des carreaux intacts ; sinon valorisation matière uniquement si leur composition et la filière le permettent.",
    detail: "Séparer les carreaux récupérables. Le concassage n’est pas une destination universelle : il dépend du matériau, des résidus et des critères d’acceptation.",
    conditions: "Carreaux suffisamment intacts et propres pour le réemploi ; composition identifiée et lot accepté avant toute valorisation matière.",
    destination: "Réemploi pour un usage compatible ; sinon filière céramique ou plateforme de traitement qui confirme accepter ce flux.",
    precautions: "Séparer des autres céramiques et matériaux. Vérifier colles, mortiers, revêtements et éventuelles contaminations avant orientation.",
    icon: "◇",
  },
  Wood: {
    priority: "1 · Réemploi si le bois est sain et propre",
    method: "Réemploi des pièces adaptées ; sinon tri et recyclage selon l’essence, le traitement et la propreté.",
    detail: "L’état, les traitements et les revêtements déterminent les possibilités. Ne pas mélanger des bois de catégories ou de traitements différents.",
    conditions: "État mécanique suffisant pour le nouvel usage ; bois sec et propre ; traitement et revêtement identifiés avant recyclage.",
    destination: "Réemploi sur site ou via une filière de réemploi ; sinon installation de tri ou recycleur acceptant la catégorie de bois concernée.",
    precautions: "Isoler les bois peints, traités, souillés ou de traitement inconnu. Ne pas les envoyer dans une filière ordinaire sans vérification.",
    icon: "⌁",
  },
  "Gypsum board": {
    priority: "2 · Recyclage après tri et contrôle",
    method: "Tri séparé et recyclage dans une filière spécialisée si les plaques respectent ses critères d’acceptation.",
    detail: "Garder les plaques au sec et limiter les mélanges afin de préserver les possibilités de recyclage matière.",
    conditions: "Flux séparé, suffisamment sec et exempt de contaminants non acceptés ; confirmer les exigences auprès de la filière locale.",
    destination: "Collecteur ou recycleur spécialisé dans les déchets de plâtre ; à défaut, filière autorisée indiquée localement.",
    precautions: "Ne pas mélanger avec les déchets ordinaires. En présence de matériaux anciens suspects, faire vérifier le risque avant toute manipulation.",
    icon: "▤",
  },
  Foam: {
    priority: "2 · Identifier la matière avant orientation",
    method: "Identifier le type de mousse, puis vérifier si une filière dédiée accepte ce matériau et son état.",
    detail: "Le terme « mousse » recouvre des matières différentes ; aucune voie de recyclage ne peut être retenue sans identification préalable.",
    conditions: "Nature et composition identifiées ; flux suffisamment propre et critères d’acceptation confirmés par la filière.",
    destination: "Filière de collecte ou de recyclage spécialisée dans la mousse identifiée ; sinon orientation déterminée après caractérisation.",
    precautions: "Ne pas mélanger différentes mousses ni affirmer qu’elles sont recyclables sans confirmation de la filière.",
    icon: "▧",
  },
  "General waste": {
    priority: "0 · Tri et caractérisation préalables",
    method: "Effectuer un tri complémentaire et caractériser les fractions avant de proposer une valorisation.",
    detail: "Cette classe regroupe des matières non précisées. Aucune destination matière ne peut être déduite de la détection seule.",
    conditions: "Composition suffisamment caractérisée ; fractions séparées et contrôlées avant choix de leur voie de traitement.",
    destination: "Filières locales adaptées à chaque fraction identifiée ; déchets dangereux éventuels vers une filière autorisée spécifique.",
    precautions: "Ne pas mélanger ni orienter directement vers le recyclage. Isoler et faire évaluer les déchets suspects ou dangereux.",
    icon: "⠿",
  },
  Stone: {
    priority: "1 · Réemploi si la qualité le permet",
    method: "Réemploi des pierres adaptées ; sinon concassage et valorisation en matériau calibré si le lot est accepté.",
    detail: "L’état, la qualité et la granulométrie attendue déterminent si les pierres peuvent être réutilisées entières ou préparées.",
    conditions: "Qualité et propreté compatibles avec le nouvel usage ; granulométrie et caractéristiques confirmées pour un usage après concassage.",
    destination: "Réemploi sur chantier ou autre ouvrage compatible ; sinon plateforme de concassage et projet acceptant le matériau préparé.",
    precautions: "Écarter les éléments contaminés. Ne pas considérer le matériau comme adapté à un usage technique sans vérification des exigences applicables.",
    icon: "⬡",
  },
  Plastic: {
    priority: "1 · Réemploi adapté, sinon tri par type",
    method: "Réemploi si la pièce convient au nouvel usage ; sinon tri par polymère et recyclage uniquement dans une filière compatible.",
    detail: "Les possibilités varient selon le type de plastique, les mélanges, les additifs et les souillures.",
    conditions: "Type de polymère identifié ; flux séparé et suffisamment propre ; acceptation confirmée par le trieur ou recycleur.",
    destination: "Réemploi sur site si approprié ; sinon centre de tri ou recycleur acceptant le polymère concerné.",
    precautions: "Ne pas mélanger les polymères ni promettre le recyclage d’un flux non identifié ou contaminé.",
    icon: "♧",
  },
  Pipes: {
    priority: "1 · Réemploi si état et usage compatibles",
    method: "Réemploi des conduites intactes pour un usage compatible ; sinon tri et recyclage selon leur matériau.",
    detail: "La matière, l’état, les dimensions et les résidus éventuels déterminent la voie possible.",
    conditions: "Composition et état identifiés ; dimensions compatibles avec l’usage ; propreté et critères de la filière vérifiés.",
    destination: "Réemploi sur site ou via une filière de seconde main ; sinon recycleur spécialisé acceptant le matériau identifié.",
    precautions: "Vérifier l’absence de résidus ou de contamination. Ne pas réutiliser pour un réseau sous pression ou d’eau potable sans validation adaptée.",
    icon: "⊙",
  },
};

const UNKNOWN = { value: "unknown", label: "Inconnu" };
const options = (values) => [...values.map(([value, label]) => ({ value, label })), UNKNOWN];
const PIPE_MATERIAL_TERMS = {
  PVC: { label: "PVC", singular: "en PVC", plural: "en PVC" },
  metal: { label: "métal", singular: "métallique", plural: "métalliques" },
  concrete: { label: "béton", singular: "en béton", plural: "en béton" },
};

export const MATERIAL_CRITERIA = {
  Wood: [
    { key: "condition", label: "État", options: options([["intact", "Intact"], ["slightly_damaged", "Légèrement abîmé"], ["heavily_damaged", "Fortement abîmé"]]) },
    { key: "cleanliness", label: "Propreté", options: options([["clean", "Propre"], ["dirty", "Souillé"]]) },
    { key: "treatment", label: "Traitement", options: options([["untreated", "Non traité"], ["painted", "Peint"], ["treated", "Traité"]]) },
  ],
  Concrete: [
    { key: "condition", label: "État", options: options([["intact", "Éléments intacts"], ["slightly_damaged", "Légèrement endommagés"], ["crushed", "Concassé"]]) },
    { key: "cleanliness", label: "Propreté", options: options([["clean", "Propre"], ["mixed", "Mélangé à d’autres déchets"]]) },
    { key: "contaminants", label: "Présence de contaminants", options: options([["yes", "Oui"], ["no", "Non"]]) },
  ],
  Brick: [
    { key: "condition", label: "État", options: options([["intact", "Intactes"], ["broken", "Cassées"], ["mixed", "Mélangées"]]) },
    { key: "cleanliness", label: "Propreté", options: options([["clean", "Propres"], ["dirty", "Souillées"]]) },
  ],
  Tile: [
    { key: "condition", label: "État", options: options([["intact", "Intact"], ["broken", "Cassé"], ["mixed", "Mélangé"]]) },
    { key: "cleanliness", label: "Propreté", options: options([["clean", "Propre"], ["dirty", "Souillé"]]) },
    { key: "composition", label: "Composition identifiée (si connue)", type: "text" },
  ],
  "Gypsum board": [
    { key: "condition", label: "État", options: options([["intact", "Intactes"], ["broken", "Cassées"], ["mixed", "Mélangées"]]) },
    { key: "humidity", label: "Humidité", options: options([["dry", "Sèches"], ["wet", "Humides"]]) },
    { key: "contamination", label: "Contamination", options: options([["yes", "Oui"], ["no", "Non"]]) },
  ],
  Foam: [
    { key: "nature", label: "Nature identifiée", options: options([["known", "Connue"]]) },
    { key: "cleanliness", label: "État / propreté", options: options([["clean", "Propre"], ["dirty", "Souillée"]]) },
    { key: "materialType", label: "Type de matériau (si connu)", type: "text" },
  ],
  "General waste": [
    { key: "composition", label: "Composition", options: options([["identifiable", "Identifiable"], ["mixed", "Mélangée"]]) },
    { key: "hazardous", label: "Présence de déchets dangereux", options: options([["yes", "Oui"], ["no", "Non"]]) },
  ],
  Stone: [
    { key: "condition", label: "État", options: options([["intact", "Intacte"], ["broken", "Cassée"], ["crushed", "Concassée"]]) },
    { key: "cleanliness", label: "Propreté", options: options([["clean", "Propre"], ["dirty", "Souillée"]]) },
  ],
  Plastic: [
    { key: "materialType", label: "Type", options: options([["PET", "PET"], ["HDPE", "PEHD"], ["PVC", "PVC"], ["other", "Autre"]]) },
    { key: "cleanliness", label: "Propreté", options: options([["clean", "Propre"], ["dirty", "Souillé"]]) },
    { key: "condition", label: "État", options: options([["reusable", "Réutilisable"], ["damaged", "Déformé ou cassé"]]) },
  ],
  Pipes: [
    { key: "material", label: "Matériau", options: options([["PVC", "PVC"], ["metal", "Métal"], ["concrete", "Béton"], ["other", "Autre"]]) },
    { key: "condition", label: "État", options: options([["intact", "Intact"], ["damaged", "Endommagé"], ["broken", "Cassé"]]) },
    { key: "cleanliness", label: "Propreté", options: options([["clean", "Propre"], ["dirty", "Souillé"]]) },
    { key: "dimensions", label: "Dimensions du tuyau (à préciser)", type: "text" },
    { key: "intendedUse", label: "Usage prévu pour le réemploi", type: "text" },
  ],
};

export function getRecommendation(className) {
  const rule = RULES[className];
  if (!rule) return null;
  return { material: className, ...rule };
}

export function getRecommendations(classNames = []) {
  return [...new Set(classNames)].map(getRecommendation).filter(Boolean);
}

export function getMaterialCriteria(className) {
  return MATERIAL_CRITERIA[className] || [];
}

function normalizeAssessment(className, assessment = {}) {
  return Object.fromEntries(getMaterialCriteria(className).map((field) => {
    const value = assessment[field.key];
    if (field.type === "text") return [field.key, typeof value === "string" ? value.trim() : ""];
    return [field.key, field.options.some((option) => option.value === value) ? value : "unknown"];
  }));
}

function needsAssessment(recommendation, detail) {
  return {
    ...recommendation,
    status: "needs-assessment",
    statusLabel: "Évaluation complémentaire nécessaire",
    priority: "0 · Évaluation complémentaire nécessaire",
    method: "Compléter le tri ou l’identification avant de choisir une filière.",
    detail,
    conditions: "Une ou plusieurs caractéristiques indispensables sont inconnues, défavorables ou non vérifiées.",
    destination: "Aucune filière précise avant évaluation complémentaire et vérification de l’acceptation locale.",
    precautions: "Ne pas considérer une valeur inconnue comme positive ni mélanger le matériau avant caractérisation.",
  };
}

function conditionalRecommendation(recommendation, method, detail, conditions, destination, precautions, priority = recommendation.priority) {
  return {
    ...recommendation,
    status: "conditional",
    statusLabel: "Piste conditionnelle · validation requise",
    priority,
    method,
    detail,
    conditions,
    destination,
    precautions,
  };
}

function adaptRecommendation(recommendation, assessment = {}) {
  const review = (detail) => needsAssessment(recommendation, detail);
  const conditional = (...details) => conditionalRecommendation(recommendation, ...details);
  const { material } = recommendation;

  if (material === "Wood") {
    const { condition, cleanliness, treatment } = assessment;
    if (treatment === "painted" || treatment === "treated") {
      return review("Le bois peint ou traité doit être identifié avant de déterminer une filière adaptée.");
    }
    if (treatment !== "untreated" || cleanliness !== "clean" || !condition || condition === "unknown") {
      return review("Confirmer l’état, la propreté et le traitement du bois avant de retenir une voie.");
    }
    if (condition === "intact") {
      return conditional("Réemploi à privilégier après vérification de l’aptitude des pièces.",
        "Le réemploi est envisageable pour les éléments sains, propres et non traités.",
        "État intact, bois propre et non traité ; vérifier l’aptitude au nouvel usage.",
        "Réemploi sur site ou via une filière de matériaux de seconde main.",
        "Ne pas employer pour un usage structurel sans validation technique.");
    }
    return conditional("Envisager une filière de recyclage du bois non traité.",
      "Le bois abîmé peut être valorisé si un recycleur accepte cette catégorie et son état.",
      "Bois non traité et propre ; confirmer la catégorie acceptée par le recycleur.",
      "Centre de tri ou recycleur acceptant la catégorie identifiée.",
      "Ne pas mélanger avec les bois peints, traités ou souillés.",
      "2 · Recyclage après tri et contrôle");
  }

  if (material === "Concrete") {
    const { condition, cleanliness, contaminants } = assessment;
    if (contaminants !== "no" || cleanliness !== "clean" || !condition || condition === "unknown") {
      return review("Confirmer l’absence de contaminants et séparer les éléments mélangés avant toute valorisation.");
    }
    if (condition === "intact") {
      return conditional("Évaluer le réemploi des éléments intacts.",
        "Le réemploi est une piste à examiner avant le concassage, après vérification de la qualité et de l’usage prévu.",
        "Éléments intacts, propres et sans contaminants déclarés ; validation technique nécessaire.",
        "Réemploi sur site ou autre chantier si l’usage et les exigences conviennent.",
        "Ne pas réemployer un élément porteur sans avis technique.");
    }
    if (condition === "crushed") {
      return conditional("Envisager la production de granulats recyclés.",
        "Le béton concassé et propre peut être orienté vers une plateforme qui confirme accepter ce flux.",
        "Béton concassé, propre et déclaré sans contaminants ; vérifier la qualité des granulats.",
        "Plateforme de concassage puis projet acceptant les granulats produits.",
        "Les granulats ne sont pas automatiquement adaptés à tout usage.",
        "2 · Granulats recyclés après contrôle");
    }
    return conditional("Évaluer le réemploi ; à défaut, envisager le concassage après contrôle.",
      "L’état légèrement endommagé nécessite une inspection pour choisir entre réemploi et traitement matière.",
      "Propreté et absence de contaminants déclarées ; état et usage à vérifier.",
      "Réemploi compatible ou plateforme de concassage après acceptation.",
      "Ne pas présumer de l’aptitude technique des éléments.",
      "1 · Réemploi à évaluer avant concassage");
  }

  if (material === "Brick") {
    const { condition, cleanliness } = assessment;
    if (cleanliness !== "clean" || !condition || condition === "unknown") return review("Vérifier l’état et la propreté, puis séparer les briques avant de choisir une filière.");
    if (condition === "intact") {
      return conditional("Privilégier le réemploi des briques intactes.",
        "Un démontage et un tri soigneux permettent d’évaluer leur réutilisation.",
        "Briques intactes et propres, compatibles avec l’usage envisagé.",
        "Réemploi sur chantier ou filière de matériaux de seconde main.",
        "Un usage structurel exige une vérification professionnelle.");
    }
    if (condition === "mixed") return review("Trier les briques mélangées et réévaluer leur état avant orientation.");
    return conditional("Envisager un recyclage ou concassage si la filière accepte le lot.",
      "Les briques cassées peuvent être valorisées après tri et confirmation des critères d’acceptation.",
      "Briques cassées, propres et séparées des autres matériaux.",
      "Plateforme de préparation ou de concassage acceptant les briques.",
      "Écarter les briques souillées ou revêtues non caractérisées.",
      "2 · Recyclage après tri et acceptation");
  }

  if (material === "Tile") {
    const { condition, cleanliness, composition } = assessment;
    if (!composition?.trim()) return review("Identifier la composition des carreaux avant de retenir un réemploi ou une valorisation matière.");
    if (cleanliness !== "clean" || !condition || condition === "unknown") return review("Vérifier l’état et la propreté des carreaux avant de choisir une orientation.");
    if (condition === "intact") {
      return conditional("Évaluer le réemploi des carreaux intacts.",
        `Le réemploi est à privilégier si la composition indiquée (${composition.trim()}) et l’état des carreaux conviennent à un nouvel usage.`,
        "Carreaux intacts et propres ; composition et compatibilité avec le nouvel usage à vérifier.",
        "Réemploi sur site ou via une filière de réemploi.",
        "Vérifier la présence de colles, mortiers ou revêtements.");
    }
    if (condition === "mixed") return review("Trier les carreaux mélangés et vérifier leur composition avant toute orientation.");
    return conditional("Examiner une valorisation matière après tri, sous réserve d’acceptation.",
      `Les carreaux cassés de composition indiquée (${composition.trim()}) peuvent être présentés à une filière qui confirme accepter ce flux.`,
      "Carreaux propres et triés ; composition et critères d’acceptation à confirmer auprès de la filière.",
      "Filière céramique ou plateforme de traitement acceptant explicitement ce flux.",
      "Vérifier colles, mortiers, revêtements et éventuelles contaminations.",
      "2 · Valorisation matière après identification");
  }

  if (material === "Gypsum board") {
    const { condition, humidity, contamination } = assessment;
    if (humidity !== "dry" || contamination !== "no" || !condition || condition === "unknown" || condition === "mixed") {
      return review("Le tri, l’humidité et l’absence de contamination doivent être confirmés avant d’envisager le recyclage.");
    }
    return conditional("Orienter vers une filière spécialisée de recyclage du plâtre, sous réserve d’acceptation.",
      "Les plaques sèches, triées et non contaminées peuvent être présentées à un recycleur spécialisé.",
      "Plaques sèches, non contaminées et séparées ; critères locaux à confirmer.",
      "Collecteur ou recycleur spécialisé dans les déchets de plâtre.",
      "Ne pas mélanger avec les déchets ordinaires ; faire vérifier les matériaux anciens suspects.");
  }

  if (material === "Foam") {
    const { nature, cleanliness, materialType } = assessment;
    if (nature !== "known" || cleanliness !== "clean" || !materialType?.trim()) {
      return review("Identifier précisément le type de mousse et confirmer qu’elle est propre avant de rechercher une filière.");
    }
    return conditional("Vérifier une filière spécialisée pour la mousse identifiée.",
      `La nature a été indiquée comme connue (${materialType.trim()}) ; l’acceptation doit être confirmée auprès du repreneur.`,
      "Type de mousse renseigné et matériau propre ; caractéristiques et critères du recycleur à confirmer.",
      "Collecteur ou recycleur spécialisé acceptant précisément ce type de mousse.",
      "Ne pas mélanger différents types de mousse.");
  }

  if (material === "General waste") {
    const { composition, hazardous } = assessment;
    if (hazardous === "yes") return review("Des déchets dangereux sont signalés : isoler le flux et faire identifier les matières avant toute orientation.");
    if (composition !== "identifiable" || hazardous !== "no") {
      return review("La composition et l’absence de déchets dangereux doivent être confirmées par un tri complémentaire.");
    }
    return conditional("Trier les fractions identifiées avant de choisir une valorisation pour chacune.",
      "Cette classe ne désigne pas une matière unique ; les filières se déterminent après séparation des fractions.",
      "Composition identifiable et absence de déchets dangereux déclarées ; les fractions doivent être séparées.",
      "Filières locales correspondant à chaque fraction identifiée.",
      "Ne pas orienter le mélange directement vers le recyclage.");
  }

  if (material === "Stone") {
    const { condition, cleanliness } = assessment;
    if (cleanliness !== "clean" || !condition || condition === "unknown") return review("Vérifier l’état et la propreté de la pierre avant de choisir une valorisation.");
    if (condition === "intact") {
      return conditional("Évaluer le réemploi des pierres intactes.",
        "Le réemploi peut être envisagé si la qualité de la pierre convient au nouvel ouvrage.",
        "Pierre intacte et propre ; qualité et usage à valider.",
        "Réemploi sur site ou dans un ouvrage compatible.",
        "Ne pas présumer de l’aptitude à un usage technique sans vérification.");
    }
    return conditional("Faire contrôler la qualité avant réemploi en vrac ou concassage.",
      "La pierre endommagée ou concassée peut convenir à certains usages si ses caractéristiques sont adaptées.",
      "Pierre propre ; granulométrie et caractéristiques à confirmer pour l’usage envisagé.",
      "Chantier ou plateforme acceptant le matériau après contrôle.",
      "Ne pas employer pour un usage technique sans validation des exigences applicables.",
      "2 · Contrôle qualité avant valorisation");
  }

  if (material === "Plastic") {
    const { materialType, cleanliness, condition } = assessment;
    if (!["PET", "HDPE", "PVC"].includes(materialType)) {
      return review("Le type de plastique n’est pas assez précis : identifier le polymère avant de proposer une filière de recyclage.");
    }
    if (cleanliness !== "clean" || !condition || condition === "unknown") return review("Confirmer la propreté et l’état du plastique avant de choisir entre réemploi et recyclage.");
    if (condition === "reusable") {
      return conditional("Évaluer le réemploi de la pièce plastique.",
        "Le réemploi est à privilégier si la pièce est compatible avec le nouvel usage.",
        `Plastique ${materialType}, propre et déclaré réutilisable ; vérifier l’usage prévu.`,
        "Réemploi sur site ou via une filière de seconde main.",
        "Ne pas réutiliser une pièce si sa fonction ou son état ne sont pas sûrs.");
    }
    return conditional(`Envisager le tri et le recyclage du plastique ${materialType}.`,
      "Le recyclage dépend de la séparation du polymère et de l’acceptation du lot par la filière.",
      `Plastique ${materialType} propre et identifié ; confirmer les critères du recycleur.`,
      `Centre de tri ou recycleur acceptant le polymère ${materialType}.`,
      "Ne pas mélanger des polymères différents.",
      "2 · Recyclage après tri et acceptation");
  }

  if (material === "Pipes") {
    const { material: pipeMaterial, condition, cleanliness, dimensions, intendedUse } = assessment;
    if (!["PVC", "metal", "concrete"].includes(pipeMaterial)) return review("Identifier le matériau des tuyaux avant de sélectionner une filière.");
    if (cleanliness !== "clean" || !condition || condition === "unknown") return review("Confirmer l’état et la propreté des tuyaux avant de choisir une voie.");
    const materialTerms = PIPE_MATERIAL_TERMS[pipeMaterial];
    if (condition === "intact") {
      if (!dimensions || !intendedUse) {
        return review("Renseigner les dimensions du tuyau et l’usage prévu avant d’évaluer le réemploi.");
      }
      return conditional("Évaluer le réemploi des tuyaux dans un usage compatible.",
        "Une conduite déclarée intacte et propre peut être évaluée pour un nouvel usage, sous réserve de compatibilité technique.",
        `Matériau ${materialTerms.label} identifié ; tuyau déclaré intact et propre ; dimensions renseignées et à comparer à l’usage prévu ; compatibilité technique à confirmer.`,
        "Réemploi sur site ou filière de seconde main.",
        "Pas d’usage sous pression ou pour l’eau potable sans validation spécifique.");
    }
    return conditional(`Trier et recycler les tuyaux ${materialTerms.plural} si une filière accepte le flux.`,
      "Les éléments endommagés ou cassés peuvent être orientés vers un recycleur acceptant précisément leur matériau.",
      `Matériau ${materialTerms.label} identifié et propre ; acceptation du flux à confirmer.`,
      `Recycleur ou centre de tri acceptant les tuyaux ${materialTerms.plural}.`,
      "Vérifier l’absence de résidus ou de contamination.",
      "2 · Tri et recyclage selon le matériau");
  }

  return review("Aucune règle adaptative n’est disponible pour cette classe.");
}

function getAlternativeMethod(recommendation, assessment) {
  const { material } = recommendation;

  if (material === "Concrete" && assessment.condition !== "crushed") {
    return {
      method: "Concassage en granulats recyclés après tri.",
      detail: "Alternative à examiner si les éléments ne conviennent pas au réemploi et si la plateforme accepte le flux.",
      priority: "2 · Granulats recyclés après contrôle",
      conditions: "Béton propre et déclaré sans contaminants ; qualité du flux et acceptation de la plateforme à confirmer.",
      destination: "Plateforme de concassage puis projet acceptant les granulats produits.",
      precautions: "Les granulats ne sont pas automatiquement adaptés à tout usage.",
    };
  }

  if (material === "Brick" && assessment.condition === "intact") {
    return {
      method: "Recyclage ou concassage après tri.",
      detail: "Alternative si le réemploi n’est pas adapté et si la filière confirme accepter les briques.",
      priority: "2 · Recyclage après tri et acceptation",
      conditions: "Briques propres, séparées des autres matériaux ; composition et critères d’acceptation à confirmer.",
      destination: "Plateforme de préparation ou de concassage acceptant les briques.",
      precautions: "Écarter les éléments souillés ou revêtus non caractérisés.",
    };
  }

  if (material === "Tile" && assessment.condition === "intact") {
    return {
      method: "Valorisation matière après tri, identification et acceptation.",
      detail: "Alternative si le réemploi n’est pas adapté et qu’une filière accepte la composition indiquée.",
      priority: "2 · Valorisation matière après identification",
      conditions: "Carreaux propres et triés ; composition et critères d’acceptation à confirmer auprès de la filière.",
      destination: "Filière céramique ou plateforme de traitement acceptant explicitement ce flux.",
      precautions: "Vérifier colles, mortiers, revêtements et éventuelles contaminations.",
    };
  }

  if (material === "Wood" && assessment.condition === "intact") {
    return {
      method: "Recyclage du bois non traité après tri.",
      detail: "Alternative si les pièces ne sont pas adaptées au réemploi et si le recycleur accepte cette catégorie.",
      priority: "2 · Recyclage après tri et contrôle",
      conditions: "Bois non traité et propre ; confirmer la catégorie acceptée par le recycleur.",
      destination: "Centre de tri ou recycleur acceptant la catégorie identifiée.",
      precautions: "Ne pas mélanger avec les bois peints, traités ou souillés.",
    };
  }

  if (material === "Stone" && assessment.condition === "intact") {
    return {
      method: "Concassage après contrôle de la qualité.",
      detail: "Alternative si les pierres ne conviennent pas au réemploi entier et si leurs caractéristiques sont adaptées.",
      priority: "2 · Contrôle qualité avant valorisation",
      conditions: "Pierre propre ; granulométrie et caractéristiques confirmées pour l’usage envisagé.",
      destination: "Plateforme de concassage et projet acceptant le matériau préparé.",
      precautions: "Ne pas employer pour un usage technique sans validation des exigences applicables.",
    };
  }

  if (material === "Plastic" && assessment.condition === "reusable") {
    return {
      method: `Tri et recyclage du plastique ${assessment.materialType}.`,
      detail: "Alternative si la pièce n’est pas adaptée au réemploi et si la filière accepte ce polymère.",
      priority: "2 · Recyclage après tri et acceptation",
      conditions: `Plastique ${assessment.materialType} propre et identifié ; confirmer les critères du recycleur.`,
      destination: `Centre de tri ou recycleur acceptant le polymère ${assessment.materialType}.`,
      precautions: "Ne pas mélanger des polymères différents.",
    };
  }

  if (material === "Pipes" && assessment.condition === "intact") {
    const materialTerms = PIPE_MATERIAL_TERMS[assessment.material];
    return {
      method: `Tri et recyclage des tuyaux ${materialTerms.plural}.`,
      detail: `Cette méthode constitue une alternative si le réemploi n’est pas adapté et si un centre de tri ou un recycleur accepte ce type de tuyau ${materialTerms.singular}.`,
      priority: "2 · Tri et recyclage selon le matériau",
      conditions: `Tuyau ${materialTerms.singular} identifié et déclaré propre ; acceptation du flux à confirmer auprès du centre de tri ou du recycleur.`,
      destination: `Recycleur ou centre de tri acceptant les tuyaux ${materialTerms.plural}.`,
      precautions: "Vérifier l’absence de résidus ou de contamination.",
    };
  }

  return null;
}

function getRankedMethods(recommendation, assessment) {
  if (recommendation.compatibilityStatus !== "conditional") return [];

  const primary = { ...recommendation, rank: 1 };
  if (recommendation.material === "Concrete" && assessment.condition === "slightly_damaged") {
    primary.method = "Évaluer le réemploi des éléments légèrement endommagés.";
    primary.detail = "Une inspection est nécessaire pour confirmer si les éléments peuvent être réemployés.";
    primary.conditions = "Éléments propres et déclarés sans contaminants ; état et usage à vérifier.";
    primary.priority = "1 · Réemploi à évaluer avant concassage";
  }

  const alternative = getAlternativeMethod(recommendation, assessment);
  if (!alternative) return [primary];
  return [
    primary,
    {
      ...recommendation,
      ...alternative,
      rank: 2,
      status: "conditional",
      statusLabel: "Piste conditionnelle · validation requise",
      compatibilityStatus: "conditional",
    },
  ];
}

const FAVORABLE_CRITERIA = {
  Wood: {
    reuse: { condition: ["intact"], cleanliness: ["clean"], treatment: ["untreated"] },
    recycling: { cleanliness: ["clean"], treatment: ["untreated"] },
  },
  Concrete: {
    reuse: { condition: ["intact"], cleanliness: ["clean"], contaminants: ["no"] },
    recycling: { condition: ["crushed"], cleanliness: ["clean"], contaminants: ["no"] },
  },
  Brick: {
    reuse: { condition: ["intact"], cleanliness: ["clean"] },
    recycling: { condition: ["broken"], cleanliness: ["clean"] },
  },
  Tile: {
    reuse: { condition: ["intact"], cleanliness: ["clean"], composition: ["*"] },
    recycling: { condition: ["broken"], cleanliness: ["clean"], composition: ["*"] },
  },
  "Gypsum board": {
    specialized: { condition: ["intact", "broken"], humidity: ["dry"], contamination: ["no"] },
  },
  Foam: {
    specialized: { nature: ["known"], cleanliness: ["clean"], materialType: ["*"] },
  },
  "General waste": {
    specialized: { composition: ["identifiable"], hazardous: ["no"] },
  },
  Stone: {
    reuse: { condition: ["intact"], cleanliness: ["clean"] },
    recycling: { condition: ["broken", "crushed"], cleanliness: ["clean"] },
    specialized: { cleanliness: ["clean"] },
  },
  Plastic: {
    reuse: { materialType: ["PET", "HDPE", "PVC"], cleanliness: ["clean"], condition: ["reusable"] },
    recycling: { materialType: ["PET", "HDPE", "PVC"], cleanliness: ["clean"], condition: ["damaged"] },
  },
  Pipes: {
    reuse: { material: ["PVC", "metal", "concrete"], condition: ["intact"], cleanliness: ["clean"] },
    recycling: { material: ["PVC", "metal", "concrete"], condition: ["damaged", "broken"], cleanliness: ["clean"] },
  },
};

const PIPE_REQUIRED_FIELDS = {
  reuse: ["material", "condition", "cleanliness", "dimensions", "intendedUse"],
  recycling: ["material", "condition", "cleanliness"],
  assessment: ["material", "condition", "cleanliness"],
};

const TECHNICAL_VERIFICATIONS = {
  Concrete: {
    reuse: ["Inspecter l’intégrité réelle et confirmer la compatibilité avec le nouvel usage.", "Ne pas réemployer un élément porteur sans validation technique."],
    recycling: ["Confirmer l’acceptation du flux par la plateforme et les exigences pour les granulats produits."],
    specialized: ["Vérifier la qualité du flux et l’absence de contaminants avant toute orientation."],
    assessment: ["Vérifier l’état réel, l’absence de contaminants et séparer les éléments mélangés."],
  },
  Brick: {
    reuse: ["Contrôler l’état réel des briques et leur compatibilité avec le nouvel usage."],
    recycling: ["Confirmer que le centre de tri ou la plateforme accepte les briques et les résidus éventuels."],
    specialized: ["Caractériser les briques et confirmer les critères d’acceptation de la filière choisie."],
    assessment: ["Trier les briques mélangées et vérifier leur propreté avant de retenir une voie."],
  },
  Tile: {
    reuse: ["Vérifier l’état réel des carreaux, leur composition et leur compatibilité avec le nouvel usage."],
    recycling: ["Confirmer la composition, l’acceptation du lot et la prise en charge des colles ou résidus."],
    specialized: ["Identifier la composition et confirmer l’acceptation par une filière adaptée."],
    assessment: ["Identifier la composition, trier les carreaux mélangés et vérifier leur propreté."],
  },
  Wood: {
    reuse: ["Inspecter l’état réel et vérifier l’aptitude des pièces à l’usage prévu."],
    recycling: ["Identifier le traitement ou revêtement et confirmer que le recycleur accepte cette catégorie."],
    specialized: ["Caractériser le traitement et la propreté avant de choisir une filière."],
    assessment: ["Confirmer l’état, la propreté et le traitement du bois avant orientation."],
  },
  "Gypsum board": {
    specialized: ["Confirmer le maintien au sec, l’absence de contaminants non acceptés et l’acceptation par la filière spécialisée.", "Faire vérifier les matériaux anciens suspects avant manipulation."],
    assessment: ["Vérifier le tri, l’humidité réelle et la contamination avant de solliciter une filière spécialisée."],
  },
  Foam: {
    specialized: ["Identifier la composition de la mousse et confirmer explicitement son acceptation par une filière spécialisée."],
    assessment: ["Caractériser la nature, le type et la propreté de la mousse avant toute orientation."],
  },
  "General waste": {
    specialized: ["Trier et caractériser les fractions; confirmer les consignes locales et isoler tout déchet dangereux."],
    assessment: ["Compléter le tri et vérifier la présence éventuelle de déchets dangereux avant d’orienter les fractions."],
  },
  Stone: {
    reuse: ["Vérifier la qualité réelle de la pierre et sa compatibilité avec le nouvel ouvrage."],
    recycling: ["Contrôler les caractéristiques et la granulométrie requises, puis confirmer l’acceptation du lot."],
    specialized: ["Faire contrôler la qualité et confirmer les exigences de l’usage envisagé."],
    assessment: ["Vérifier l’état réel et la propreté de la pierre avant de choisir une orientation."],
  },
  Plastic: {
    reuse: ["Vérifier l’état réel de la pièce et son aptitude au nouvel usage."],
    recycling: ["Confirmer l’identification du polymère, le tri et son acceptation par le recycleur."],
    specialized: ["Caractériser le polymère et confirmer les critères du centre de tri ou du recycleur."],
    assessment: ["Identifier précisément le polymère et vérifier la propreté et l’état du plastique."],
  },
  Pipes: {
    reuse: ["Vérifier l’état réel du tuyau.", "Comparer les dimensions renseignées à l’usage prévu et confirmer la compatibilité technique.", "Confirmer l’acceptation par la filière de seconde main.", "Ne pas réutiliser pour un réseau sous pression ou d’eau potable sans validation spécifique."],
    recycling: ["Confirmer qu’un centre de tri ou un recycleur accepte ce type de tuyau.", "Vérifier l’absence de résidus ou de contamination."],
    specialized: ["Confirmer la composition et l’acceptation du flux par une filière adaptée."],
    assessment: ["Identifier le matériau et vérifier l’état réel et la propreté du tuyau avant de choisir une voie."],
  },
};

function getExplanationRoute(item) {
  if (item.status === "needs-assessment") {
    if (item.material === "Pipes" && /dimensions|usage prévu/i.test(item.detail)) return "reuse";
    return "assessment";
  }
  if (["Gypsum board", "Foam", "General waste"].includes(item.material)) return "specialized";
  if (item.material === "Pipes" && /tuyaux/i.test(item.method) && !/réemploi/i.test(item.method)) return "recycling";
  if (item.material === "Stone" && /contrôler la qualité/i.test(item.method)) return "specialized";
  if (/réemploi/i.test(item.method)) return "reuse";
  if (/recycl|concass|granulats|valorisation matière/i.test(item.method)) return "recycling";
  return "specialized";
}

function getRequiredFieldKeys(material, route) {
  if (material === "Pipes") return PIPE_REQUIRED_FIELDS[route] || PIPE_REQUIRED_FIELDS.assessment;
  return getMaterialCriteria(material).map(({ key }) => key);
}

function getTechnicalVerifications(material, route, assessment) {
  if (material === "Pipes" && route === "recycling") {
    const materialTerms = PIPE_MATERIAL_TERMS[assessment.material];
    return [
      `Cette méthode constitue une alternative si le réemploi n’est pas adapté et si un centre de tri ou un recycleur accepte ce type de tuyau ${materialTerms.singular}.`,
      "Vérifier l’absence de résidus ou de contamination.",
    ];
  }
  return TECHNICAL_VERIFICATIONS[material]?.[route]
    || TECHNICAL_VERIFICATIONS[material]?.assessment
    || [];
}

function getAssessmentValueLabel(className, key, value) {
  const field = getMaterialCriteria(className).find((candidate) => candidate.key === key);
  if (!field) return String(value);
  if (field.type === "text") return String(value);
  return field.options.find((option) => option.value === value)?.label || "Inconnu";
}

export function getRecommendationExplanation(recommendation, assessment = recommendation.assessment) {
  const { material } = recommendation;
  const normalized = normalizeAssessment(material, assessment);
  const route = getExplanationRoute(recommendation);
  const favorableValues = FAVORABLE_CRITERIA[material]?.[route] || {};
  const requiredKeys = new Set(getRequiredFieldKeys(material, route));
  const fields = getMaterialCriteria(material).filter(({ key }) => requiredKeys.has(key));
  const favorableCriteria = [];
  const missingInformation = [];

  fields.forEach((field) => {
    const value = normalized[field.key];
    if (value === "unknown" || (field.type === "text" && !value)) {
      missingInformation.push(field.label);
      return;
    }

    const expectedValues = favorableValues[field.key] || [];
    if (expectedValues.includes(value) || (expectedValues.includes("*") && field.type === "text")) {
      favorableCriteria.push(`${field.label} : ${getAssessmentValueLabel(material, field.key, value)}`);
    }

    if (material === "Plastic" && field.key === "materialType" && value === "other") {
      missingInformation.push("Préciser le type de plastique (« Autre » sélectionné)");
    }
    if (material === "Pipes" && field.key === "material" && value === "other") {
      missingInformation.push("Préciser le matériau des tuyaux (« Autre » sélectionné)");
    }
  });

  const needsAssessmentNow = recommendation.status === "needs-assessment";
  return {
    reasons: [recommendation.detail],
    favorableCriteria,
    requiredConditions: [{
      description: recommendation.conditions,
      status: needsAssessmentNow
        ? "Non établies — évaluation requise"
        : "Réponses déclarées compatibles avec cette règle; vérifier l’aptitude réelle et l’acceptation de la filière",
    }],
    unmetConditions: needsAssessmentNow ? [recommendation.detail] : [],
    missingInformation,
    technicalVerificationsRemaining: getTechnicalVerifications(material, route, normalized),
    destination: recommendation.destination,
    precautions: recommendation.precautions,
    limitations: [
      "Les caractéristiques sont déclarées par l’utilisateur et ne sont pas vérifiées par YOLO.",
      needsAssessmentNow
        ? "Aucune filière précise n’est retenue avant l’évaluation complémentaire."
        : "L’aptitude réelle au nouvel usage et l’acceptation de la filière restent à confirmer.",
    ],
  };
}

export function getAdaptiveRecommendations(classNames = [], assessments = {}) {
  return [...new Set(classNames)]
    .map((className) => getRecommendation(className))
    .filter(Boolean)
    .map((recommendation) => {
      const assessment = normalizeAssessment(recommendation.material, assessments[recommendation.material]);
      const adapted = adaptRecommendation(recommendation, assessment);
      const compatibilityStatus = adapted.status === "needs-assessment" ? "needs-verification" : "conditional";
      const decision = { ...adapted, compatibilityStatus };
      const methods = getRankedMethods(decision, assessment).map((method) => ({
        ...method,
        explanation: getRecommendationExplanation(method, assessment),
      }));
      return {
        ...decision,
        assessment,
        explanation: getRecommendationExplanation(decision, assessment),
        methods,
      };
    });
}

export function getValorizationIndicators(records = []) {
  const indicators = {
    analyses: 0,
    materials: 0,
    reuse: 0,
    recycling: 0,
    assessment: 0,
    sorting: 0,
  };

  records.forEach((record) => {
    if (!record?.recommendationsGenerated
      || record.recommendationsStale
      || !Array.isArray(record.recommendations)
      || !record.recommendations.length) return;

    indicators.analyses += 1;
    record.recommendations.forEach((recommendation) => {
      if (!recommendation || typeof recommendation.material !== "string") return;
      indicators.materials += 1;

      const methods = Array.isArray(recommendation.methods) ? recommendation.methods : [];
      const primary = methods[0] || recommendation;
      if (recommendation.status === "needs-assessment" || primary.status === "needs-assessment") {
        indicators.assessment += 1;
      } else if (/réemploi|réutilisation/i.test(primary.method || "")) {
        indicators.reuse += 1;
      } else if (/recycl|concass|granulat|valorisation matière/i.test(primary.method || "")) {
        indicators.recycling += 1;
      } else {
        indicators.sorting += 1;
      }
    });
  });

  return indicators;
}

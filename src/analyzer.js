
import { CLASSES } from "./data.js";

const API_URL = "http://127.0.0.1:8000";

// Correspondance entre les classes du modèle YOLO et les noms du dashboard
const MATERIAL_LABELS = {
  concrete: "Concrete",
  brick: "Brick",
  tile: "Tile",
  wood: "Wood",
  gypsum_board: "Gypsum board",
  foam: "Foam",
  general_w: "General waste",
  stone: "Stone",
  plastic: "Plastic",
  pipes: "Pipes",
};

export async function analyzeImage(imageFile) {
  if (!imageFile) {
    throw new Error("Veuillez sélectionner une image.");
  }

  // Préparer l'image pour l'envoyer à l'API
  const formData = new FormData();
  formData.append("file", imageFile);

  // Appeler le modèle YOLO via FastAPI
  const response = await fetch(`${API_URL}/detect`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Erreur pendant l'analyse.");
  }

  // Récupérer les dimensions de l'image originale
  const bitmap = await createImageBitmap(imageFile);
  const imageWidth = bitmap.width;
  const imageHeight = bitmap.height;
  bitmap.close();

  // Transformer les résultats de l'API au format attendu par le dashboard
  return data.detected_materials.map((detection, index) => {
    const label = MATERIAL_LABELS[detection.material] || "General waste";

    return {
      id: `prediction-${Date.now()}-${index}`,
      className: CLASSES.includes(label) ? label : "General waste",

      // Le dashboard utilise un score entre 0 et 1
      confidence: detection.confidence / 100,

      // Transformer les coordonnées en pourcentages
      box: {
        x: (detection.box.x1 / imageWidth) * 100,
        y: (detection.box.y1 / imageHeight) * 100,
        width:
          ((detection.box.x2 - detection.box.x1) / imageWidth) * 100,
        height:
          ((detection.box.y2 - detection.box.y1) / imageHeight) * 100,
      },
    };
  });
}

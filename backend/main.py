
from fastapi import FastAPI, UploadFile, File, HTTPException
from ultralytics import YOLO
from pathlib import Path
from PIL import Image
import io
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="EcoBuild AI API",
    description="API de détection des déchets de chantier",
    version="1.0"
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Chargement du modèle entraîné
MODEL_PATH = Path(__file__).resolve().parent.parent / "models" / "best.pt"
model = YOLO(str(MODEL_PATH))

@app.get("/")
def accueil():
    return {
        "message": "Bienvenue dans l'API EcoBuild AI",
        "status": "API opérationnelle"
    }

@app.get("/health")
def health():
    return {
        "status": "OK",
        "project": "EcoBuild AI",
        "model_loaded": True
    }

# Détection des matériaux dans une image
@app.post("/detect")
async def detect_materials(file: UploadFile = File(...)):

    # Vérifier le format de l'image
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail="Veuillez envoyer une image valide."
        )

    try:
        # Lire l'image importée
        image_bytes = await file.read()
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # Exécuter YOLO
        results = model.predict(
            source=image,
            conf=0.25,
            device="cpu",
            verbose=False
        )

        detections = []

        for result in results:
            for box in result.boxes:
                class_id = int(box.cls[0])
                confidence = round(float(box.conf[0]) * 100, 2)

                x1, y1, x2, y2 = map(
                    int, box.xyxy[0].tolist()
                )

                detections.append({
                    "material": result.names[class_id],
                    "confidence": confidence,
                    "box": {
                        "x1": x1,
                        "y1": y1,
                        "x2": x2,
                        "y2": y2
                    }
                })

        return {
            "image_name": file.filename,
            "total_detections": len(detections),
            "detected_materials": detections
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Erreur pendant l'analyse : {str(e)}"
        )

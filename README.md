# EcoBuild AI

EcoBuild AI is a functional prototype (V0) for construction and demolition waste identification and valorization decision support. It combines an Ultralytics YOLO11n object-detection model with a rule-based recommendation module in a browser dashboard.

The application can analyze an image, display material detections and bounding boxes, let users review the results, and provide conditional reuse or recovery suggestions. It is a prototype, not a certified industrial system.

## Badges

![Python](https://img.shields.io/badge/Python-backend-blue)
![JavaScript](https://img.shields.io/badge/JavaScript-frontend-f1e05a)
![FastAPI](https://img.shields.io/badge/API-FastAPI-009688)
![Ultralytics](https://img.shields.io/badge/Object%20detection-YOLO11n-111827)
![Project status](https://img.shields.io/badge/Status-Functional%20Prototype%20V0-orange)

## Context and Problem Statement

Construction and demolition activities produce diverse waste streams. Identifying materials and considering possible reuse or recovery routes can require manual sorting and assessment. EcoBuild AI explores how image-based detection and explicit decision rules can support this work.

## Project Objectives

- Detect and localize supported construction-waste categories in images.
- Allow users to review and correct model predictions.
- Present transparent, conditional suggestions for reuse and valorization.
- Keep an analysis history and visualize results in a dashboard.

## Main Features

- Image-based construction-waste detection and classification.
- Bounding boxes, predicted classes, and confidence scores.
- Manual class correction and false-positive marking.
- User-entered material assessments followed by explicit recommendation generation.
- Suggested reuse and recycling methods, with conditions and explanations.
- Analysis history, filtering, and comparison stored in the browser.
- Dashboard statistics and visualizations based on saved analyses.
- Optional manual mass entries by material; these values are user-provided, not inferred from images or sensors.

## How It Works

1. The user selects a JPG, PNG, or WEBP image in the dashboard.
2. The browser sends the image to the local FastAPI `POST /detect` endpoint.
3. The backend runs the trained YOLO11n model on the CPU and returns detected labels, confidence scores, and bounding-box coordinates.
4. The dashboard displays the results for user review and correction.
5. The user may provide material-specific condition and composition information, then submit the assessment form.
6. The JavaScript rule engine applies predefined rules and displays indicative methods, conditions, and outstanding checks.
7. Analysis records are saved in the browser's `localStorage`; they are not stored in a server-side database.

## Technologies Used

| Area | Technology |
| --- | --- |
| Backend API | Python, FastAPI, Uvicorn |
| Object detection | Ultralytics YOLO11n |
| Image handling | Pillow |
| Frontend | HTML, CSS, JavaScript ES modules |
| API communication | REST over HTTP using browser `fetch` |
| Local analysis history | Browser `localStorage` |
| Tests | Node.js built-in test runner |

The repository does not currently include a Python dependency manifest or lockfile.

## System Architecture

The recommendation engine runs in the frontend; it is not a second machine-learning model or a backend service.

```mermaid
flowchart LR
    U[User] --> D[Dashboard<br/>HTML, CSS, JavaScript]
    D -->|Image: POST /detect| A[FastAPI backend]
    A -->|Inference on CPU| Y[YOLO11n<br/>models/best.pt]
    Y -->|Classes, confidence, boxes| A
    A -->|Detection JSON| D
    D -->|Validated classes and user assessments| R[Rule-based engine<br/>src/recommendations.js]
    R -->|Indicative methods and explanations| D
    D -->|Analysis history| L[(Browser localStorage)]
```

## Dataset and Data Preparation

The model is described as trained on the CODD (Construction and Demolition Waste Dataset), converted to YOLO format. The project dataset summary reports these splits:

| Subset | Images |
| --- | ---: |
| Training | 1,984 |
| Validation | 570 |
| Testing | 573 |

The dataset, annotations, and conversion or training scripts are not included in this repository. The split sizes above are reported project information.

## YOLO11n Model and Detection Classes

The backend loads the trained weights from `models/best.pt`. Inference is configured to run on the CPU with a confidence threshold of `0.25`. The model's detections are returned with image-coordinate bounding boxes; the frontend converts the box coordinates for display.

| ID | Class |
| ---: | --- |
| 0 | Concrete |
| 1 | Brick |
| 2 | Tile |
| 3 | Wood |
| 4 | Gypsum Board |
| 5 | Foam |
| 6 | General Waste |
| 7 | Stone |
| 8 | Plastic |
| 9 | Pipes |

Metals and excavated soil are not among the supported classes.

## Model Evaluation Results

The reported model evaluation metrics are:

| Metric | Result |
| --- | ---: |
| Precision | 86.76% |
| Recall | 72.63% |
| mAP@50 | 77.70% |
| mAP@50-95 | 72.16% |

Precision is not the same as accuracy. These are evaluation metrics, not guarantees: performance can vary across images, material condition, lighting, viewpoint, and real-world site conditions.

## Rule-Based Recommendation Engine

Recommendations are generated by predefined business rules in `src/recommendations.js`; this is not a second machine-learning model.

1. Retrieve the detections retained after user review.
2. Collect user-provided material characteristics where available.
3. Apply the rules associated with each material.
4. Identify potential reuse or valorization methods.
5. Present the suggestions and their justifications, including:
   - Potential methods and favorable criteria.
   - Required and unmet conditions.
   - Missing information.
   - Limitations and additional technical checks.

Suggestions are conditional decision support. They do not certify technical, safety, environmental, or regulatory feasibility, and users must confirm local facility acceptance and applicable requirements. Information such as condition, cleanliness, humidity, treatment, and composition is entered by the user; it is not inferred by YOLO.

## Project Structure

```text
.
├── backend/
│   └── main.py                  # FastAPI detection API
├── models/
│   └── best.pt                  # Trained YOLO weights
├── src/
│   ├── analysis-comparison.js   # Analysis comparison logic
│   ├── analyzer.js              # Frontend API client
│   ├── app.js                   # Dashboard and application flow
│   ├── data.js                  # Supported classes and colors
│   ├── detection-review.js      # Detection review and corrections
│   ├── material-masses.js       # Manual mass entry and statistics
│   └── recommendations.js       # Rule-based recommendations
├── tests/                       # Node.js unit tests
├── index.html                   # Dashboard entry point
└── styles.css                   # Dashboard styles
```

## Installation and Configuration

Requirements: Python, Node.js (only to run the test suite), and the files in this repository. The backend dependencies are installed directly because no `requirements.txt` is provided.

In PowerShell, from the project root:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install fastapi uvicorn ultralytics pillow python-multipart
```

`python-multipart` is needed by FastAPI to accept uploaded form files. The model weights are already provided at `models/best.pt`.

## Running the Application

Start the backend from the project root in one terminal:

```powershell
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

In a second terminal, serve the frontend from the same project root:

```powershell
python -m http.server 5500 --bind 127.0.0.1
```

Open [http://127.0.0.1:5500](http://127.0.0.1:5500). The dashboard calls the API at `http://127.0.0.1:8000`; the backend must be running to analyze images. The health endpoint is available at [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health).

Run the JavaScript unit tests from the project root with:

```powershell
node --test tests/*.test.mjs
```

## Current Limitations

- The model can produce detection errors and confuse visually similar classes.
- Evaluation metrics do not guarantee identical performance in varied real-world conditions.
- Recommendations rely on predefined business rules and do not learn automatically.
- Recommendation coverage depends on the completeness and relevance of those rules.
- Recommendations require user-entered assessments and local verification; they are not technical or regulatory approval.
- Analysis history is browser-local and can be lost when browser storage is cleared; there is no server-side user or database layer.
- The application is a functional prototype, not a certified industrial solution.
- No operational IoT integration is present. Any manually entered mass values are user-provided measurements or estimates, not live sensor readings.
- The training dataset and training/evaluation artifacts are not included in the repository.

## Future Improvements

- Improve dataset coverage and model performance.
- Reduce confusion between visually similar material classes.
- Enrich and validate the recommendation rules with domain expertise.
- Improve the recommendation workflow and its coverage.
- Test and validate the application in real-world conditions.
- Explore integration with actual IoT sensors, clearly distinguishing their measurements from estimates.

## Project Status

**Functional Prototype – V0.** The current implementation demonstrates an end-to-end local image-detection workflow, user review, rule-based recommendations, and browser-based analysis tracking. It is intended for demonstration and further development.


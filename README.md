# NexaIQ — Intelligent Customer Behavior Analytics Platform

> An AI-driven web application for customer segmentation, churn prediction, lifetime value forecasting, and personalized campaign automation — powered by Flask, scikit-learn, and Chart.js.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Running the App](#running-the-app)
- [API Endpoints](#api-endpoints)
- [Machine Learning Models](#machine-learning-models)
- [Dataset](#dataset)
- [Usage Guide](#usage-guide)
- [Screenshots](#screenshots)

---

## Overview

**NexaIQ** is a full-stack customer analytics platform built for the CRT Major Project. It ingests customer behavioral data (purchase history, recency, frequency, monetary value, support interactions), runs unsupervised K-Means clustering for RFM segmentation, trains a Random Forest churn classifier and a Linear Regression CLV model — then surfaces everything through a premium dark-mode dashboard.

---

## Features

| Module | Description |
|---|---|
| **Executive Dashboard** | Live KPI cards (customers, revenue, AOV, churn rate), revenue trend chart, regional & demographic distribution charts |
| **RFM Segmentation** | K-Means clustering into 4 segments: Champions, Loyal Customers, New/Promising, At Risk — with scatter bubble map and customer directory table |
| **AI Predictor** | Single-customer churn probability gauge + CLV forecast + segment assignment + prescribed marketing action |
| **Campaign Designer** | Segment + churn-risk based AI email copy generation, loyalty offer prescription, and campaign simulation with delivery metrics |
| **Dataset Manager** | Drag-and-drop CSV upload, auto-schema normalization, model retraining on new data, dataset metadata viewer |

---

## Tech Stack

**Backend**
- Python 3.x
- Flask 3.x — Web framework & REST API
- pandas — Data manipulation
- NumPy — Numerical computing
- scikit-learn — K-Means clustering, Random Forest, Linear Regression, StandardScaler

**Frontend**
- HTML5 / Vanilla CSS3
- Vanilla JavaScript (ES6+)
- Chart.js — Interactive data visualizations
- Lucide Icons — Icon library
- Google Fonts — Inter + Plus Jakarta Sans

---

## Project Structure

```
Intelligent Customer Behavior Analytics Platform/
│
├── app.py                    # Flask application & REST API routes
├── ml_engine.py              # ML models: segmentation, training, prediction
├── marketing_campaign.csv    # Real-world dataset (auto-loaded on startup)
├── requirements.txt          # Python dependencies
├── .gitignore
├── README.md
│
├── templates/
│   └── index.html            # Single-page dashboard frontend
│
└── static/
    ├── css/
    │   └── styles.css        # Premium dark-mode UI stylesheet
    └── js/
        └── app.js            # Frontend logic, chart rendering, API calls
```

---

## Getting Started

### Prerequisites

Make sure the following are installed on your system:

- **Python 3.9+** — [Download](https://www.python.org/downloads/)
- **pip** — Comes bundled with Python

Verify your installation:

```bash
python --version
pip --version
```

---

### Installation

**Step 1 — Clone or download the project**

```bash
# If using Git
git clone <repository-url>
cd "Intelligent Customer Behavior Analytics Platform"

# Or simply navigate to the project folder
cd "C:\Users\P DURGA PRASAD\OneDrive\Desktop\All Projects\CRT-TASKS\Intelligent Customer Behavior Analytics Platform"
```

**Step 2 — (Recommended) Create a virtual environment**

```bash
# Create virtual environment
python -m venv venv

# Activate on Windows
venv\Scripts\activate

# Activate on macOS / Linux
source venv/bin/activate
```

**Step 3 — Install dependencies**

```bash
pip install -r requirements.txt
```

This installs:
- `flask`
- `pandas`
- `scikit-learn`
- `numpy`
- `gunicorn`

---

### Running the App

**Development server (local)**

```bash
python app.py
```

The app will start at:

```
http://127.0.0.1:5000
```

Open that URL in your browser.

---

**Production server (using Gunicorn — Linux/macOS only)**

```bash
gunicorn app:app --bind 0.0.0.0:5000 --workers 2
```

---

**Stop the server**

Press `Ctrl + C` in the terminal.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Serves the main dashboard HTML |
| `GET` | `/api/load-data` | Loads active dataset, returns KPI stats & distributions |
| `POST` | `/api/load-data` | Accepts CSV file upload, retrains models |
| `GET` | `/api/segmentation` | Returns K-Means clusters, scatter data, customer list |
| `POST` | `/api/predict` | Predicts churn risk & CLV for a single customer profile |
| `GET` | `/api/model-stats` | Returns model accuracy, R² score, feature importances |
| `POST` | `/api/personalize` | Returns personalized campaign recommendations |

### Example — Predict API

```bash
curl -X POST http://127.0.0.1:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "Age": 34,
    "Recency": 45,
    "Frequency": 12,
    "Monetary": 750.00,
    "BrowseTime": 180,
    "SupportTickets": 1
  }'
```

**Response:**
```json
{
  "success": true,
  "predictions": {
    "churn_risk": 0.12,
    "clv": 923.45,
    "simulated_segment": "Loyal Customers"
  },
  "recommendations": {
    "churn_status": "HEALTHY / STABLE",
    "offer": "Double Loyalty Points on Next Purchase",
    "channel": "App Inbox Message / Email",
    "subject_line": "Thank you! Double points inside"
  }
}
```

---

## Machine Learning Models

### 1. K-Means Clustering (RFM Segmentation)

- **Algorithm:** K-Means with `k=4`
- **Input features:** Recency, Frequency, Monetary
- **Pre-processing:** StandardScaler normalization
- **Output segments:**

| Cluster | Segment Label |
|---|---|
| 3 (highest score) | Champions |
| 2 | Loyal Customers |
| 1 | New / Promising |
| 0 (lowest score) | At Risk |

---

### 2. Churn Classifier (Random Forest)

- **Algorithm:** `RandomForestClassifier(n_estimators=100, max_depth=6)`
- **Input features:** Age, Recency, Frequency, Monetary, BrowseTime, SupportTickets
- **Target:** Binary `Churn` (0 = Retained, 1 = Churned)
- **Train/Test split:** 80/20
- **Output:** Churn probability (0.0 – 1.0)

---

### 3. CLV Regressor (Linear Regression)

- **Algorithm:** `LinearRegression`
- **Input features:** Age, Frequency, BrowseTime, SupportTickets
- **Target:** Estimated Customer Lifetime Value (derived from Monetary)
- **Output:** Predicted CLV in dollars

---

## Dataset

The project auto-loads `marketing_campaign.csv` if present in the root directory. This is a real-world marketing dataset with 2,240 customer records.

**Auto-mapping applied for this dataset:**

| Raw Column | Mapped To |
|---|---|
| `Year_Birth` | `Age` (2026 - Year_Birth) |
| `NumWebPurchases + NumCatalogPurchases + NumStorePurchases` | `Frequency` |
| `MntWines + MntFruits + MntMeat + MntFish + MntSweet + MntGold` | `Monetary` |
| `NumWebVisitsMonth` | `BrowseTime` |
| `Complain` | `SupportTickets` |
| `1 - Response` | `Churn` |

**Custom CSV Upload** — You can also upload your own CSV with these required columns:

```
CustomerID, Age, Gender, Location, Recency, Frequency,
Monetary, BrowseTime, SupportTickets, Churn
```

If the file is uploaded via the Dataset Manager tab, the ML models are **automatically retrained** on the new data.

---

## Usage Guide

### Step 1 — Dashboard
Visit `http://127.0.0.1:5000`. The Executive Dashboard loads automatically with KPI cards and charts populated from `marketing_campaign.csv`.

### Step 2 — RFM Segmentation
Click **RFM Segmentation** in the sidebar. The K-Means bubble chart and customer directory table load. Use the filter and search to explore segments.

### Step 3 — AI Predictor
Click **AI Predictor**. Fill in a customer profile or click **Random Profile** to auto-fill. Click **Run AI Prediction** to see:
- Churn probability gauge
- Predicted CLV value
- Assigned segment
- Prescribed marketing action

### Step 4 — Campaigns
Click **Campaigns**. Select a target segment and churn risk level. The AI generates personalized email copy and loyalty offer. Click **Dispatch Campaign** to simulate delivery stats (open rate, CTR, conversion).

### Step 5 — Upload Custom Data
Click **Dataset Manager** or the **Upload Dataset** button. Drag and drop your CSV file. The backend will normalize, segment, and retrain models automatically.

---

## Commands Quick Reference

```bash
# Install dependencies
pip install -r requirements.txt

# Run development server
python app.py

# Run on custom port
set PORT=8080 && python app.py        # Windows
export PORT=8080 && python app.py     # Linux/macOS

# Run with Gunicorn (production)
gunicorn app:app --bind 0.0.0.0:5000

# Install a single package manually
pip install flask
pip install pandas
pip install scikit-learn
pip install numpy

# Freeze current packages to requirements
pip freeze > requirements.txt

# Create virtual environment
python -m venv venv
venv\Scripts\activate         # Windows
source venv/bin/activate      # Linux/macOS

# Deactivate virtual environment
deactivate
```

---

## Project Info

| Field | Details |
|---|---|
| **Project Title** | Intelligent Customer Behavior Analytics Platform |
| **Platform Name** | NexaIQ |
| **Course** | CRT Major Project |
| **Tech Stack** | Python, Flask, scikit-learn, Chart.js |
| **Default Port** | 5000 |
| **Dataset** | marketing_campaign.csv (2,240 records) |
| **Access URL** | http://127.0.0.1:5000 |
## Outputs
1.<img width="1920" height="1328" alt="image" src="https://github.com/user-attachments/assets/6a40904e-7f8e-476f-bcd5-e5ba4e3b3040" />
2.<img width="1920" height="1577" alt="image" src="https://github.com/user-attachments/assets/0f861540-a440-46a0-a02e-6c9ef56d8448" />
3.<img width="1920" height="1040" alt="image" src="https://github.com/user-attachments/assets/150438d3-40d2-4d45-a940-933e24fc195b" />
4.<img width="1920" height="1032" alt="image" src="https://github.com/user-attachments/assets/341efb61-6d2d-48fe-ae83-01626fe0ff95" />
5.<img width="1920" height="1032" alt="image" src="https://github.com/user-attachments/assets/34b2d4f3-1ad7-49ab-be2c-9edcf8357b78" />




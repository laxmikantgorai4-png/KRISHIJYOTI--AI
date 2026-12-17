# KrishiJyoti AI backend (pure Python model)

This version avoids scikit-learn and joblib, so it does not need their compiled Windows extensions.

## Install dependencies
From the backend folder, with your existing virtual environment:
`& "..\..\.venv\Scripts\python.exe" -m pip install -r requirements.txt`

## Train
Keep `Crop_recommendation.csv` in `data/`, then run:
`& "..\..\.venv\Scripts\python.exe" train_model.py`

This creates `model/crop_model.json`.

## Start API
`& "..\..\.venv\Scripts\python.exe" -m uvicorn main:app --reload --host 127.0.0.1 --port 8000`

Open `http://127.0.0.1:8000/docs`.

The model is a pure-Python Gaussian Naive Bayes classifier. Scores are model probabilities, not guarantees of crop success. Live mandi prices are not connected.

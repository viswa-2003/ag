# AgriPrice Backend: AI Forecasting Engine

This repository contains the backend infrastructure for the AgriPrice platform. It is designed to handle large-scale commodity price data, train deep learning models, and serve real-time predictions to the React Native mobile application.

## Architecture

1.  **API Gateway (`api/app.py`)**: A Flask-based REST API that coordinates requests between the mobile app and the AI layer.
2.  **AI Engine (`model/lstm_engine.py`)**: A Long Short-Term Memory (LSTM) recurrent neural network built with TensorFlow. It is optimized for time-series forecasting of agricultural commodity prices.
3.  **Data Layer (`db/schema.sql`)**: A relational database schema for storing user profiles, historical mandi prices, and generated AI insights.

## AI Model Details (LSTM)

The forecasting engine uses a **Stacked LSTM** architecture:
- **Input Layer**: Accepts 30-day sliding windows of historical price data.
- **Hidden Layers**: Two LSTM layers (50 units each) with Dropout (0.2) to prevent overfitting.
- **Output Layer**: A Dense layer that predicts the price for the next 7 days.
- **Optimizer**: Adam (Adaptive Moment Estimation).
- **Loss Function**: Mean Squared Error (MSE).

## Deployment (Simulated)

To run this backend locally:
1.  Install dependencies: `pip install -r requirements.txt`
2.  Start the API: `python api/app.py`
3.  The mobile app's `MarketContext` can be updated to point to `http://localhost:5000` for live inference.

---
*Developed for AgriPrice — Empowering Farmers with Data.*

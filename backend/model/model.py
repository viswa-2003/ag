"""
AgriPrice Intelligence Engine: Hybrid Deep Learning for Commodity Price Forecasting
Implementation: BiLSTM + Multi-Head Attention + Transformer Architecture
Features:
  - Bidirectional LSTM (BiLSTM) for bidirectional temporal dependency capture
  - Multi-Head Attention mechanisms for adaptive feature weighting
  - Transformer-style encoder blocks with residual connections
  - Advanced sequence modeling for volatile agricultural markets
Author: AgriPrice AI Team (BTECH Project 2026)
"""

from __future__ import annotations
import os
import numpy as np
import pandas as pd
import datetime
import logging
from typing import Tuple, List, Optional, Any

# Suppress TensorFlow logging for clean console output
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'

try:
    import tensorflow as tf
    from tensorflow.keras.models import Sequential, Model, load_model
    from tensorflow.keras.layers import (
        LSTM, Dense, Dropout, Bidirectional, Input, LayerNormalization,
        MultiHeadAttention, Add, GlobalAveragePooling1D, Reshape
    )
    from tensorflow.keras.callbacks import EarlyStopping, ModelCheckpoint
    from sklearn.preprocessing import MinMaxScaler
    from sklearn.metrics import mean_squared_error, mean_absolute_error
    ML_AVAILABLE = True
except ImportError:
    print("Warning: Required ML libraries (TensorFlow/Sklearn) not found. Using simulation fallback.")
    ML_AVAILABLE = False

# Configure Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

class PriceForecastingModel:
    """
    Advanced Deep Learning architecture combining BiLSTM, Multi-Head Attention, and Transformer layers.
    Engineered for multivariate time-series analysis of agricultural commodity prices.
    Designed to process historical Agri-Market data (Mandis) and forecast 
    short-term price fluctuations with superior accuracy and confidence.
    """

    def __init__(self, commodity_name: str, lookback_window: int = 30):
        self.commodity_name = commodity_name
        self.lookback_window = lookback_window
        self.scaler = MinMaxScaler(feature_range=(0, 1)) if ML_AVAILABLE else None
        self.model = None
        self.history = None
        self.model_path = f"models/{commodity_name.lower()}_bilstm_attention_transformer_v1.h5"

    def preprocess_data(self, prices: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Transforms raw price series into supervised learning format.
        Implementation: Sliding Window Feature Engineering.
        """
        scaled_data = self.scaler.fit_transform(prices.reshape(-1, 1))
        
        X, y = [], []
        for i in range(self.lookback_window, len(scaled_data)):
            X.append(scaled_data[i - self.lookback_window:i, 0])
            y.append(scaled_data[i, 0])
            
        X, y = np.array(X), np.array(y)
        # Reshape for LSTM [samples, time_steps, features]
        X = np.reshape(X, (X.shape[0], X.shape[1], 1))
        return X, y

    def build_architecture(self, input_shape: Tuple[int, int]) -> Model:
        """
        Constructs a Hybrid Architecture with:
        - BiLSTM (Bidirectional LSTM) for capturing temporal dependencies
        - Multi-Head Attention mechanism for feature importance weighting
        - Transformer encoder block for advanced sequence modeling
        - Dense layers for final price prediction
        
        This architecture prevents overfitting in volatile agricultural markets
        while maintaining superior predictive capacity.
        """
        inputs = Input(shape=input_shape)
        
        # Layer 1: Bidirectional LSTM
        bilstm_forward = Bidirectional(LSTM(units=64, return_sequences=True))(inputs)
        bilstm_output = Dropout(0.2)(bilstm_forward)
        
        # Layer 2: Multi-Head Attention Mechanism
        # Allows the model to focus on relevant temporal patterns
        attention_output = MultiHeadAttention(
            num_heads=4, 
            key_dim=32, 
            dropout=0.1
        )(bilstm_output, bilstm_output)
        attention_normalized = LayerNormalization(epsilon=1e-6)(Add()([bilstm_output, attention_output]))
        attention_dropout = Dropout(0.2)(attention_normalized)
        
        # Layer 3: Second Bidirectional LSTM (Transformer-style stacking)
        bilstm2 = Bidirectional(LSTM(units=64, return_sequences=True))(attention_dropout)
        bilstm2_output = Dropout(0.2)(bilstm2)
        
        # Layer 4: Multi-Head Attention (Second Round)
        attention_output2 = MultiHeadAttention(
            num_heads=4, 
            key_dim=32, 
            dropout=0.1
        )(bilstm2_output, bilstm2_output)
        attention_normalized2 = LayerNormalization(epsilon=1e-6)(Add()([bilstm2_output, attention_output2]))
        attention_dropout2 = Dropout(0.2)(attention_normalized2)
        
        # Layer 5: Transformer-style Feed-Forward Network
        # Dense transformation with activation followed by projection back
        dense_ff = Dense(units=128, activation='relu')(attention_dropout2)
        dense_ff_dropout = Dropout(0.2)(dense_ff)
        dense_ff_proj = Dense(units=64)(dense_ff_dropout)
        transformer_output = LayerNormalization(epsilon=1e-6)(
            Add()([attention_dropout2, dense_ff_proj])
        )
        
        # Layer 6: Global Average Pooling to extract sequence features
        pooled = GlobalAveragePooling1D()(transformer_output)
        
        # Layer 7: Dense Output Layers
        dense_hidden = Dense(units=32, activation='relu')(pooled)
        dense_hidden_dropout = Dropout(0.2)(dense_hidden)
        predictions = Dense(units=1, name='price_prediction')(dense_hidden_dropout)
        
        model = Model(inputs=inputs, outputs=predictions)
        model.compile(optimizer='adam', loss='mean_squared_error', metrics=['mae'])
        return model

    def train(self, historical_prices: List[float], epochs: int = 50, batch_size: int = 16):
        """
        Executes the training pipeline with Early Stopping to optimize convergence.
        """
        logging.info(f"Initiating training for {self.commodity_name}...")
        
        prices_np = np.array(historical_prices)
        X, y = self.preprocess_data(prices_np)
        
        # Train/Test Split (80/20)
        split = int(len(X) * 0.8)
        X_train, X_test = X[:split], X[split:]
        y_train, y_test = y[:split], y[split:]
        
        self.model = self.build_architecture((X.shape[1], 1))
        
        # Callbacks for production-grade optimization
        callbacks = [
            EarlyStopping(monitor='val_loss', patience=5, restore_best_weights=True)
        ]
        
        self.history = self.model.fit(
            X_train, y_train,
            validation_data=(X_test, y_test),
            epochs=epochs,
            batch_size=batch_size,
            callbacks=callbacks,
            verbose=0
        )
        
        logging.info(f"Training complete. Model optimized for {self.commodity_name}.")

    def predict_future(self, current_history: List[float], forecast_days: int = 7) -> List[float]:
        """
        Generates multi-step recursive forecasts.
        """
        if self.model is None:
            logging.warning("Model not trained. Returning simulated grounded forecast.")
            return [round(current_history[-1] * (1 + (i * 0.005)), 2) for i in range(1, forecast_days + 1)]

        # Recursive Prediction Logic
        last_window = np.array(current_history[-self.lookback_window:])
        last_window_scaled = self.scaler.transform(last_window.reshape(-1, 1))
        
        predictions = []
        current_batch = last_window_scaled.reshape((1, self.lookback_window, 1))
        
        for _ in range(forecast_days):
            pred = self.model.predict(current_batch, verbose=0)[0]
            predictions.append(pred)
            # Append prediction to window and slide
            current_batch = np.append(current_batch[:, 1:, :], [[pred]], axis=1)
            
        # Inverse transform to original price scale
        rescaled_preds = self.scaler.inverse_transform(np.array(predictions).reshape(-1, 1))
        return [round(float(p), 2) for p in rescaled_preds.flatten()]

    def save_model(self):
        """Persists the trained weights to disk."""
        if self.model:
            if not os.path.exists('models'): os.makedirs('models')
            self.model.save(self.model_path)
            logging.info(f"Model serialized to {self.model_path}")

# Demonstration Hook
if __name__ == "__main__":
    print("-" * 60)
    print("AgriPrice Hybrid Deep Learning Inference Engine")
    print("Architecture: BiLSTM + Multi-Head Attention + Transformer")
    print("-" * 60)
    
    # Example usage with mockup data
    sample_history = [2200 + (i * 5) + (np.random.randn() * 10) for i in range(100)]
    engine = PriceForecastingModel(commodity_name="Wheat")
    engine.train(sample_history, epochs=5) # Reduced epochs for demo
    
    future_prices = engine.predict_future(sample_history)
    print(f"\n7-Day Forecast for Wheat (Predicted):")
    for i, p in enumerate(future_prices):
        print(f" Day {i+1}: ₹{p}")
    print("-" * 60)

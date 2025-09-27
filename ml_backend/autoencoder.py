"""
Autoencoder Implementation for Mushroom Classification
Luồng B: Học đặc trưng bằng Autoencoder
"""

import numpy as np
import pandas as pd
from tensorflow.keras.models import Model
from tensorflow.keras.layers import Input, Dense, Dropout
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping
from sklearn.preprocessing import MinMaxScaler
import matplotlib.pyplot as plt
import pickle
import os

class MushroomAutoencoder:
    def __init__(self, input_dim=None, latent_dim=8, learning_rate=0.001, layers=None, latent_size=None, activation='relu'):
        # Support both old and new parameter formats
        if layers is not None:
            # New format from UI config
            self.layers = layers
            self.input_dim = layers[0]  # First layer is input
            self.latent_dim = latent_size if latent_size is not None else latent_dim
            self.activation = activation
        else:
            # Old format
            self.input_dim = input_dim
            self.latent_dim = latent_dim
            self.activation = 'relu'
            self.layers = [input_dim, input_dim//2, latent_dim, input_dim//2, input_dim]
        
        self.learning_rate = learning_rate
        self.encoder = None
        self.decoder = None
        self.autoencoder = None
        self.history = None
        
    def build_autoencoder(self):
        """Xây dựng kiến trúc Autoencoder dựa trên config từ UI"""
        # Input layer
        input_layer = Input(shape=(self.input_dim,), name='input')
        
        # Build encoder layers dynamically
        encoded = input_layer
        for i, layer_size in enumerate(self.layers[1:-1]):
            if layer_size == self.latent_dim:
                # This is the latent layer
                encoded = Dense(layer_size, activation=self.activation, name=f'latent')(encoded)
            else:
                # Regular encoder/decoder layer
                encoded = Dense(layer_size, activation=self.activation, name=f'layer_{i+1}')(encoded)
                encoded = Dropout(0.1)(encoded)
        
        # Output layer (reconstruction)
        decoded = Dense(self.input_dim, activation='sigmoid', name='output')(encoded)
        
        # Create models
        self.autoencoder = Model(input_layer, decoded, name='autoencoder')
        self.encoder = Model(input_layer, encoded, name='encoder')
        
        # Compile
        self.autoencoder.compile(
            optimizer=Adam(learning_rate=self.learning_rate),
            loss='mse',
            metrics=['mae']
        )
        
        print("[OK] Autoencoder architecture:")
        print(f"   📊 Layers: {self.layers}")
        print(f"   🧠 Latent size: {self.latent_dim}")
        print(f"   ⚡ Activation: {self.activation}")
        self.autoencoder.summary()
        
        return self.autoencoder, self.encoder
    
    def train(self, X_train, X_val=None, epochs=100, batch_size=32, learning_rate=None, verbose=1):
        """Huấn luyện Autoencoder với tham số từ UI"""
        if self.autoencoder is None:
            self.build_autoencoder()
        
        # Update learning rate if provided
        if learning_rate is not None:
            self.learning_rate = learning_rate
            self.autoencoder.compile(
                optimizer=Adam(learning_rate=self.learning_rate),
                loss='mse',
                metrics=['mae']
            )
        
        print(f"🚀 Training Autoencoder:")
        print(f"   📊 Epochs: {epochs}")
        print(f"   📦 Batch size: {batch_size}")
        print(f"   📈 Learning rate: {self.learning_rate}")
        
        # Custom callback để hiển thị progress
        from tensorflow.keras.callbacks import Callback
        
        class TrainingProgressCallback(Callback):
            def __init__(self, total_epochs):
                super().__init__()
                self.total_epochs = total_epochs
                
            def on_epoch_end(self, epoch, logs=None):
                if logs is None:
                    logs = {}
                loss = logs.get('loss', 0)
                val_loss = logs.get('val_loss', 0)
                print(f"   Epoch {epoch+1}/{self.total_epochs} - Loss: {loss:.4f} - Val Loss: {val_loss:.4f}")
        
        # Callbacks
        callbacks = [
            EarlyStopping(
                monitor='val_loss',
                patience=10,
                restore_best_weights=True,
                verbose=1
            ),
            TrainingProgressCallback(epochs)
        ]
        
        # Training
        if X_val is None:
            validation_split = 0.2
            validation_data = None
        else:
            validation_split = None
            validation_data = (X_val, X_val)
        
        self.history = self.autoencoder.fit(
            X_train, X_train,
            epochs=epochs,
            batch_size=batch_size,
            validation_split=validation_split,
            validation_data=validation_data,
            callbacks=callbacks,
            verbose=verbose
        )
        
        print(f"[OK] Training completed!")
        print(f"   📊 Best validation loss: {min(self.history.history['val_loss']):.4f}")
        
        return self.history
    
    def encode(self, X):
        """Encode input data to latent space (alias for extract_features)"""
        return self.extract_features(X)
    
    def extract_features(self, X):
        """Trích xuất features từ encoder"""
        if self.encoder is None:
            raise ValueError("Autoencoder chưa được huấn luyện!")
        
        features = self.encoder.predict(X, verbose=0)
        return features
    
    def plot_training_history(self, save_path=None):
        """Vẽ biểu đồ quá trình huấn luyện"""
        if self.history is None:
            print("❌ Chưa có lịch sử huấn luyện!")
            return
        
        fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4))
        
        # Loss
        ax1.plot(self.history.history['loss'], label='Training Loss')
        ax1.plot(self.history.history['val_loss'], label='Validation Loss')
        ax1.set_title('Autoencoder Loss')
        ax1.set_xlabel('Epoch')
        ax1.set_ylabel('Loss')
        ax1.legend()
        ax1.grid(True)
        
        # MAE
        ax2.plot(self.history.history['mae'], label='Training MAE')
        ax2.plot(self.history.history['val_mae'], label='Validation MAE')
        ax2.set_title('Autoencoder MAE')
        ax2.set_xlabel('Epoch')
        ax2.set_ylabel('MAE')
        ax2.legend()
        ax2.grid(True)
        
        plt.tight_layout()
        
        if save_path:
            plt.savefig(save_path, dpi=300, bbox_inches='tight')
            print(f"📊 Biểu đồ đã lưu tại: {save_path}")
        
        plt.show()
    
    def save_model(self, model_path='models/autoencoder'):
        """Lưu mô hình"""
        os.makedirs(os.path.dirname(model_path), exist_ok=True)
        
        # Save autoencoder
        self.autoencoder.save(f"{model_path}_full.h5")
        
        # Save encoder
        self.encoder.save(f"{model_path}_encoder.h5")
        
        # Save config
        config = {
            'input_dim': self.input_dim,
            'latent_dim': self.latent_dim,
            'learning_rate': self.learning_rate
        }
        
        with open(f"{model_path}_config.pkl", 'wb') as f:
            pickle.dump(config, f)
        
        print(f"[OK] Mô hình đã lưu tại: {model_path}")
    
    def load_model(self, model_path='models/autoencoder'):
        """Tải mô hình"""
        try:
            from tensorflow.keras.models import load_model
            
            # Load models
            self.autoencoder = load_model(f"{model_path}_full.h5")
            self.encoder = load_model(f"{model_path}_encoder.h5")
            
            # Load config
            with open(f"{model_path}_config.pkl", 'rb') as f:
                config = pickle.load(f)
            
            self.input_dim = config['input_dim']
            self.latent_dim = config['latent_dim']
            self.learning_rate = config['learning_rate']
            
            print(f"✅ Mô hình đã tải từ: {model_path}")
            return True
            
        except Exception as e:
            print(f"❌ Lỗi khi tải mô hình: {e}")
            return False

# Test the autoencoder
if __name__ == "__main__":
    from data_loader import MushroomDataLoader
    
    # Load data
    loader = MushroomDataLoader()
    loader.load_data()
    X_train, X_test, y_train, y_test = loader.preprocess_autoencoder(latent_dim=8)
    
    # Create and train autoencoder
    autoencoder = MushroomAutoencoder(
        input_dim=X_train.shape[1],
        latent_dim=8,
        learning_rate=0.001
    )
    
    # Train
    history = autoencoder.train(
        X_train=X_train,
        epochs=50,
        batch_size=32,
        verbose=1
    )
    
    # Extract features
    features_train = autoencoder.extract_features(X_train)
    features_test = autoencoder.extract_features(X_test)
    
    print(f"[OK] Extracted features shape: {features_train.shape}")
    print(f"[OK] Compression ratio: {X_train.shape[1]} -> {features_train.shape[1]}")
    
    # Plot training history
    autoencoder.plot_training_history()
    
    # Save model
    autoencoder.save_model()

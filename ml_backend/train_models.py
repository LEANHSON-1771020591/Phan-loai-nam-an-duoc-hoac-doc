#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import os
import json
import time

# Add ml_backend to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from data_loader import MushroomDataLoader
from model_trainer import MushroomModelTrainer

def main():
    try:
        # Get method from command line arguments or default to traditional
        method = sys.argv[1] if len(sys.argv) > 1 else 'traditional'
        
        # Get parameters from environment variables
        algorithms = json.loads(os.environ.get('ALGORITHMS', '["knn", "naive", "tree", "logistic", "forest", "xgboost"]'))
        hyperparameters = json.loads(os.environ.get('HYPERPARAMETERS', '{"trainTestSplit": "0.8", "crossValidation": "5", "randomState": 42}'))
        encoding = os.environ.get('ENCODING', 'onehot')
        scaling = os.environ.get('SCALING', 'standard')
        features = json.loads(os.environ.get('FEATURES', '["Odor", "Spore Print Color", "Gill Size", "Stalk Root", "Ring Type", "Bruises", "Cap Shape", "Gill Color"]'))
        enable_feature_engineering = os.environ.get('ENABLE_FEATURE_ENGINEERING', 'true').lower() == 'true'
        autoencoder_config = json.loads(os.environ.get('AUTOENCODER_CONFIG', '{"layers": [22, 16, 8, 16, 22], "latentSize": 8, "activation": "relu", "epochs": 100, "batchSize": 32, "learningRate": 0.001}'))
        
        print(f"Training with parameters:")
        print(f"  Method: {method}")
        print(f"  Algorithms: {algorithms}")
        print(f"  Hyperparameters: {hyperparameters}")
        print(f"  Encoding: {encoding}")
        print(f"  Scaling: {scaling}")
        print(f"  Features: {features}")
        print(f"  Autoencoder Config: {autoencoder_config}")
        
        # Load data
        loader = MushroomDataLoader()
        loader.load_data()
        
        result = {
            'success': True,
            'timestamp': time.time()
        }
        
        if method == 'traditional':
            # Traditional preprocessing với thông số từ UI
            X_train, X_test, y_train, y_test = loader.preprocess_traditional(
                encoding=encoding,
                scaling=scaling,
                features=features,
                hyperparameters=hyperparameters,
                enable_feature_engineering=enable_feature_engineering
            )
            
            # Train traditional models with custom parameters
            trainer = MushroomModelTrainer()
            trad_results = trainer.train_traditional_models(
                X_train, X_test, y_train, y_test,
                algorithms=algorithms,
                hyperparameters=hyperparameters,
                encoding=encoding,
                scaling=scaling,
                features=features,
                loader=loader
            )
            result['traditional'] = trad_results
            
        elif method == 'autoencoder':
            # Autoencoder preprocessing với config từ UI
            X_train, X_test, y_train, y_test = loader.preprocess_autoencoder(autoencoder_config=autoencoder_config)
            
            # Train autoencoder models with custom parameters
            trainer = MushroomModelTrainer()
            auto_results = trainer.train_autoencoder_models(
                X_train, X_test, y_train, y_test,
                autoencoder_config=autoencoder_config,
                loader=loader
            )
            result['autoencoder'] = auto_results
            
        else:
            raise ValueError(f"Unknown method: {method}")
        
        # Output JSON result
        print(json.dumps(result, ensure_ascii=False))
        
    except Exception as e:
        error_result = {
            'success': False,
            'error': str(e),
            'timestamp': time.time()
        }
        print(json.dumps(error_result, ensure_ascii=False))

if __name__ == "__main__":
    main()

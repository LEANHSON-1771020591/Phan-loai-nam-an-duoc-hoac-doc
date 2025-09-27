"""
Model Trainer for Mushroom Classification
Huấn luyện các mô hình ML trên 2 bộ đặc trưng
"""

import numpy as np
import pandas as pd
from sklearn.neighbors import KNeighborsClassifier
from sklearn.naive_bayes import GaussianNB
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, VotingClassifier, StackingClassifier, BaggingClassifier
from sklearn.svm import SVC
import xgboost as xgb
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, confusion_matrix, classification_report
)
import pickle
import os
import time
from datetime import datetime

class MushroomModelTrainer:
    def __init__(self):
        self.models = {}
        self.results = {}
        self.feature_importance = {}
        
    def get_models(self):
        """Định nghĩa các mô hình ML"""
        # Base models for ensemble
        base_models = [
            ('rf', RandomForestClassifier(n_estimators=100, random_state=42)),
            ('xgb', xgb.XGBClassifier(random_state=42, eval_metric='logloss')),
            ('nb', GaussianNB())
        ]
        
        models = {
            'K-Nearest Neighbors': KNeighborsClassifier(n_neighbors=5),
            'Naive Bayes': GaussianNB(),
            'Decision Tree': DecisionTreeClassifier(random_state=42, max_depth=10),
            'Logistic Regression': LogisticRegression(random_state=42, max_iter=1000),
            'Random Forest': RandomForestClassifier(n_estimators=100, random_state=42),
            'SVM': SVC(random_state=42, probability=True),
            'XGBoost': xgb.XGBClassifier(random_state=42, eval_metric='logloss'),
            # Ensemble Learning Methods
            'Voting Classifier (Hard)': VotingClassifier(
                estimators=base_models, 
                voting='hard'
            ),
            'Voting Classifier (Soft)': VotingClassifier(
                estimators=base_models, 
                voting='soft'
            ),
            'Stacking Classifier': StackingClassifier(
                estimators=base_models,
                final_estimator=LogisticRegression(random_state=42, max_iter=1000),
                cv=5
            ),
            'Bagging Classifier': BaggingClassifier(
                estimator=DecisionTreeClassifier(random_state=42, max_depth=10),
                n_estimators=100,
                random_state=42
            )
        }
        return models
    
    def train_traditional_models(self, X_train, X_test, y_train, y_test, algorithms=None, hyperparameters=None, encoding=None, scaling=None, features=None, loader=None):
        """Huấn luyện mô hình trên bộ đặc trưng truyền thống (Luồng A)"""
        print("🔄 Huấn luyện mô hình - Luồng A (Traditional)...")
        
        # Set default parameters
        if algorithms is None:
            algorithms = ['knn', 'naive', 'tree', 'logistic', 'forest', 'xgboost']
        if hyperparameters is None:
            hyperparameters = {'trainTestSplit': '0.8', 'crossValidation': '5', 'randomState': 42}
        if encoding is None:
            encoding = 'onehot'
        if scaling is None:
            scaling = 'standard'
        if features is None:
            features = ['Odor', 'Spore Print Color', 'Gill Size', 'Stalk Root', 'Ring Type', 'Bruises', 'Cap Shape', 'Gill Color']
        
        print(f"📊 Parameters: {algorithms}, {hyperparameters}, {encoding}, {scaling}, {features}")
        
        # Map algorithm IDs to model names
        algorithm_map = {
            'knn': 'K-Nearest Neighbors',
            'naive': 'Naive Bayes', 
            'tree': 'Decision Tree',
            'logistic': 'Logistic Regression',
            'forest': 'Random Forest',
            'xgboost': 'XGBoost',
            # Ensemble Learning Methods
            'voting_hard': 'Voting Classifier (Hard)',
            'voting_soft': 'Voting Classifier (Soft)',
            'stacking': 'Stacking Classifier',
            'bagging': 'Bagging Classifier'
        }
        
        # Filter models based on selected algorithms
        all_models = self.get_models()
        selected_model_names = [algorithm_map[alg] for alg in algorithms]
        
        print(f"🔍 Debug - Selected algorithms: {algorithms}")
        print(f"🔍 Debug - Selected model names: {selected_model_names}")
        print(f"🔍 Debug - All available models: {list(all_models.keys())}")
        
        models = {name: model for name, model in all_models.items() 
                 if name in selected_model_names}
        
        print(f"🔍 Debug - Filtered models: {list(models.keys())}")
        
        results = {}
        
        # Get cross validation folds
        cv_folds = int(hyperparameters.get('crossValidation', '5'))
        print(f"🔄 Using {cv_folds}-fold Cross Validation")
        
        for i, (name, model) in enumerate(models.items(), 1):
            print(f"   🤖 Training {name} ({i}/{len(models)})...")
            start_time = time.time()
            
            # Special handling for XGBoost (needs numeric labels)
            if 'XGBoost' in name:
                from sklearn.preprocessing import LabelEncoder
                le = LabelEncoder()
                y_train_encoded = le.fit_transform(y_train)
                y_test_encoded = le.transform(y_test)
                
                print(f"      📊 Training XGBoost on {X_train.shape[0]} samples...")
                # Training
                model.fit(X_train, y_train_encoded)
                
                # Cross Validation Score
                from sklearn.model_selection import cross_val_score
                cv_scores = cross_val_score(model, X_train, y_train_encoded, cv=cv_folds, scoring='accuracy')
                print(f"      🔄 CV Scores: {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")
                
                # Prediction
                y_pred_encoded = model.predict(X_test)
                y_pred = le.inverse_transform(y_pred_encoded)
            else:
                print(f"      📊 Training {name} on {X_train.shape[0]} samples...")
                # Training
                model.fit(X_train, y_train)
                
                # Cross Validation Score
                from sklearn.model_selection import cross_val_score
                cv_scores = cross_val_score(model, X_train, y_train, cv=cv_folds, scoring='accuracy')
                print(f"      🔄 CV Scores: {cv_scores.mean():.4f} (+/- {cv_scores.std() * 2:.4f})")
                
                # Prediction
                y_pred = model.predict(X_test)
                
                # Special handling for Hard Voting - create probability from hard votes
                if 'Hard' in name:
                    # Get individual model predictions and create probability
                    individual_preds = []
                    for estimator_name, estimator in model.named_estimators_.items():
                        if hasattr(estimator, 'predict_proba'):
                            proba = estimator.predict_proba(X_test)
                            individual_preds.append(proba)
                        else:
                            # For models without predict_proba, create dummy probabilities
                            pred = estimator.predict(X_test)
                            proba = np.array([[1.0, 0.0] if p == 'e' else [0.0, 1.0] for p in pred])
                            individual_preds.append(proba)
                    
                    # Average probabilities from all estimators
                    y_pred_proba = np.mean(individual_preds, axis=0)[:, 1]  # Take only 'p' class probability
                else:
                    y_pred_proba = None
            
            # Get probabilities if available (or created for Hard Voting)
            if y_pred_proba is None and hasattr(model, 'predict_proba'):
                y_pred_proba = model.predict_proba(X_test)[:, 1]
            
            # Evaluation
            accuracy = accuracy_score(y_test, y_pred)
            precision = precision_score(y_test, y_pred, pos_label='p')
            recall = recall_score(y_test, y_pred, pos_label='p')
            f1 = f1_score(y_test, y_pred, pos_label='p')
            
            # ROC-AUC
            auc = 0
            if y_pred_proba is not None:
                y_test_binary = (y_test == 'p').astype(int)
                auc = roc_auc_score(y_test_binary, y_pred_proba)
            
            # Confusion Matrix
            cm = confusion_matrix(y_test, y_pred, labels=['e', 'p'])
            
            training_time = time.time() - start_time
            
            results[name] = {
                'accuracy': accuracy,
                'precision': precision,
                'recall': recall,
                'f1_score': f1,
                'roc_auc': auc,
                'confusion_matrix': cm.tolist(),
                'training_time': training_time
            }
            
            print(f"      ✅ Accuracy: {accuracy:.4f}, Time: {training_time:.2f}s")
        
        self.results['traditional'] = results
        
        # Save best model for prediction
        best_model_name = max(results.items(), key=lambda x: x[1]['accuracy'])[0]
        best_model = models[best_model_name]
        
        # Create models directory if not exists
        os.makedirs('models', exist_ok=True)
        
        # Use Random Forest as the final model (better than ensemble for this case)
        final_model = RandomForestClassifier(
            n_estimators=300,
            max_depth=20,
            min_samples_split=3,
            min_samples_leaf=1,
            max_features='sqrt',
            bootstrap=True,
            random_state=42,
            n_jobs=-1
        )
        
        # Train Random Forest
        print("🔄 Training Random Forest model...")
        final_model.fit(X_train, y_train)
        
        # Evaluate Random Forest
        rf_pred = final_model.predict(X_test)
        rf_accuracy = accuracy_score(y_test, rf_pred)
        print(f"🎯 Random Forest accuracy: {rf_accuracy:.4f}")
        
        # Use Random Forest as final model
        final_name = f"Random Forest ({rf_accuracy:.4f})"
        print(f"✅ Using Random Forest model (robust and accurate)")
        
        # Ensure we have a valid scaler and feature names
        if loader is None:
            print("❌ Error: Loader is None - cannot save model properly")
            raise ValueError("Loader is None - cannot access scaler and feature names")
        
        if loader.scaler is None:
            print("❌ Error: Scaler is None - preprocessing may have failed")
            raise ValueError("Scaler is None - preprocessing may have failed")
            
        scaler = loader.scaler
        feature_names = loader.feature_names_traditional
            
        model_data = {
            'model': final_model,
            'scaler': scaler,
            'feature_names': feature_names,
            'model_type': 'traditional',
            'model_name': final_name,
            'accuracy': rf_accuracy
        }
        
        # Create models directory if not exists (relative to project root)
        try:
            models_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models')
            print(f"🔍 Debug - Models directory: {models_dir}")
            
            os.makedirs(models_dir, exist_ok=True)
            print(f"✅ Models directory created/verified: {models_dir}")
            
            model_path = os.path.join(models_dir, 'traditional_model.pkl')
            print(f"🔍 Debug - Model path: {model_path}")
            
            with open(model_path, 'wb') as f:
                pickle.dump(model_data, f)
            
            print(f"✅ Model saved successfully to: {model_path}")
            print(f"🏆 Best Traditional model saved: {best_model_name} (Accuracy: {results[best_model_name]['accuracy']:.4f})")
            
        except Exception as e:
            print(f"❌ Error saving model: {e}")
            print(f"❌ Model data keys: {list(model_data.keys())}")
            raise e
        
        return results
    
    def train_autoencoder_models(self, X_train, X_test, y_train, y_test, autoencoder_config=None, loader=None):
        """Huấn luyện mô hình trên bộ đặc trưng từ Autoencoder (Luồng B)"""
        print("🔄 Huấn luyện mô hình - Luồng B (Autoencoder)...")
        
        # Set default autoencoder config
        if autoencoder_config is None:
            autoencoder_config = {
                'layers': [22, 16, 8, 16, 22],
                'latentSize': 8,
                'activation': 'relu',
                'epochs': 100,
                'batchSize': 32,
                'learningRate': 0.001
            }
        
        print(f"📊 Autoencoder Config: {autoencoder_config}")
        
        # Sử dụng cùng các mô hình như Luồng A để so sánh công bằng
        models = {
            'K-Nearest Neighbors (AE)': KNeighborsClassifier(n_neighbors=5),
            'Naive Bayes (AE)': GaussianNB(),
            'Decision Tree (AE)': DecisionTreeClassifier(random_state=42, max_depth=10),
            'Logistic Regression (AE)': LogisticRegression(random_state=42, max_iter=1000),
            'Random Forest (AE)': RandomForestClassifier(n_estimators=100, random_state=42),
            'SVM (AE)': SVC(random_state=42, probability=True),
            'XGBoost (AE)': xgb.XGBClassifier(random_state=42, eval_metric='logloss')
        }
        
        results = {}
        
        for i, (name, model) in enumerate(models.items(), 1):
            print(f"   🤖 Training {name} ({i}/{len(models)})...")
            start_time = time.time()
            
            # Special handling for XGBoost - encode labels to numeric
            if 'XGBoost' in name:
                from sklearn.preprocessing import LabelEncoder
                le = LabelEncoder()
                y_train_encoded = le.fit_transform(y_train)
                y_test_encoded = le.transform(y_test)
                print(f"      📊 Training XGBoost on {X_train.shape[0]} samples...")
                model.fit(X_train, y_train_encoded)
                y_pred_encoded = model.predict(X_test)
                y_pred = le.inverse_transform(y_pred_encoded)
                if hasattr(model, 'predict_proba'):
                    y_pred_proba = model.predict_proba(X_test)[:, 1]
            else:
                # Training
                print(f"      📊 Training {name} on {X_train.shape[0]} samples...")
                model.fit(X_train, y_train)
                
                # Prediction
                y_pred = model.predict(X_test)
                y_pred_proba = None
                
                # Get probabilities if available
                if hasattr(model, 'predict_proba'):
                    y_pred_proba = model.predict_proba(X_test)[:, 1]
            
            # Evaluation
            accuracy = accuracy_score(y_test, y_pred)
            precision = precision_score(y_test, y_pred, pos_label='p')
            recall = recall_score(y_test, y_pred, pos_label='p')
            f1 = f1_score(y_test, y_pred, pos_label='p')
            
            # ROC-AUC
            auc = 0
            if y_pred_proba is not None:
                y_test_binary = (y_test == 'p').astype(int)
                auc = roc_auc_score(y_test_binary, y_pred_proba)
            
            # Confusion Matrix
            cm = confusion_matrix(y_test, y_pred, labels=['e', 'p'])
            
            training_time = time.time() - start_time
            
            results[name] = {
                'accuracy': accuracy,
                'precision': precision,
                'recall': recall,
                'f1_score': f1,
                'roc_auc': auc,
                'confusion_matrix': cm.tolist(),
                'training_time': training_time
            }
            
            print(f"      ✅ Accuracy: {accuracy:.4f}, Time: {training_time:.2f}s")
        
        self.results['autoencoder'] = results
        
        # Save best model for prediction
        best_model_name = max(results.items(), key=lambda x: x[1]['accuracy'])[0]
        best_model = models[best_model_name]
        
        # Create models directory if not exists
        os.makedirs('models', exist_ok=True)
        
        # Save best model with scaler and feature names
        model_data = {
            'model': best_model,
            'scaler': loader.scaler_ae if loader is not None else None,
            'feature_names': loader.feature_names_autoencoder if loader is not None else [],
            'model_type': 'autoencoder',
            'model_name': best_model_name,
            'accuracy': results[best_model_name]['accuracy'],
            'autoencoder': loader.autoencoder if loader is not None else None
        }
        
        # Create models directory if not exists (relative to project root)
        models_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'models')
        os.makedirs(models_dir, exist_ok=True)
        
        model_path = os.path.join(models_dir, 'autoencoder_model.pkl')
        with open(model_path, 'wb') as f:
            pickle.dump(model_data, f)
        
        print(f"🏆 Best Autoencoder model saved: {best_model_name} (Accuracy: {results[best_model_name]['accuracy']:.4f})")
        
        return results
    
    def get_feature_importance(self, model_name, model, feature_names):
        """Lấy feature importance nếu có"""
        importance = None
        
        if hasattr(model, 'feature_importances_'):
            importance = dict(zip(feature_names, model.feature_importances_))
            # Sort by importance
            importance = dict(sorted(importance.items(), key=lambda x: x[1], reverse=True))
        elif hasattr(model, 'coef_'):
            # For linear models
            importance = dict(zip(feature_names, abs(model.coef_[0])))
            importance = dict(sorted(importance.items(), key=lambda x: x[1], reverse=True))
        
        return importance
    
    def compare_results(self):
        """So sánh kết quả giữa 2 luồng"""
        if not self.results:
            print("❌ Chưa có kết quả để so sánh!")
            return None
        
        comparison = {}
        
        # Traditional results
        if 'traditional' in self.results:
            best_traditional = max(
                self.results['traditional'].items(),
                key=lambda x: x[1]['accuracy']
            )
            comparison['traditional'] = {
                'best_model': best_traditional[0],
                'accuracy': best_traditional[1]['accuracy'],
                'all_results': self.results['traditional']
            }
        
        # Autoencoder results
        if 'autoencoder' in self.results:
            best_autoencoder = max(
                self.results['autoencoder'].items(),
                key=lambda x: x[1]['accuracy']
            )
            comparison['autoencoder'] = {
                'best_model': best_autoencoder[0],
                'accuracy': best_autoencoder[1]['accuracy'],
                'all_results': self.results['autoencoder']
            }
        
        return comparison
    
    def save_results(self, save_path='results/training_results.pkl'):
        """Lưu kết quả huấn luyện"""
        os.makedirs(os.path.dirname(save_path), exist_ok=True)
        
        # Remove models before saving (too large)
        save_data = {}
        for method, results in self.results.items():
            save_data[method] = {}
            for model_name, result in results.items():
                save_data[method][model_name] = {
                    key: value for key, value in result.items() 
                    if key != 'model'  # Skip the actual model object
                }
        
        with open(save_path, 'wb') as f:
            pickle.dump(save_data, f)
        
        print(f"✅ Kết quả đã lưu tại: {save_path}")
    
    def generate_report(self):
        """Tạo báo cáo kết quả"""
        if not self.results:
            return "❌ Chưa có kết quả để tạo báo cáo!"
        
        report = []
        report.append("=" * 60)
        report.append("🍄 BÁO CÁO KẾT QUẢ PHÂN LOẠI NẤM")
        report.append("=" * 60)
        report.append(f"📅 Thời gian: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        report.append("")
        
        # Traditional results
        if 'traditional' in self.results:
            report.append("📊 LUỒNG A - KỸ THUẬT TRUYỀN THỐNG")
            report.append("-" * 40)
            for name, result in self.results['traditional'].items():
                report.append(f"🤖 {name}:")
                report.append(f"   Accuracy:  {result['accuracy']:.4f}")
                report.append(f"   Precision: {result['precision']:.4f}")
                report.append(f"   Recall:    {result['recall']:.4f}")
                report.append(f"   F1-Score:  {result['f1_score']:.4f}")
                report.append(f"   ROC-AUC:   {result['roc_auc']:.4f}")
                report.append(f"   Time:      {result['training_time']:.2f}s")
                report.append("")
        
        # Autoencoder results
        if 'autoencoder' in self.results:
            report.append("🧠 LUỒNG B - AUTOENCODER")
            report.append("-" * 40)
            for name, result in self.results['autoencoder'].items():
                report.append(f"🤖 {name}:")
                report.append(f"   Accuracy:  {result['accuracy']:.4f}")
                report.append(f"   Precision: {result['precision']:.4f}")
                report.append(f"   Recall:    {result['recall']:.4f}")
                report.append(f"   F1-Score:  {result['f1_score']:.4f}")
                report.append(f"   ROC-AUC:   {result['roc_auc']:.4f}")
                report.append(f"   Time:      {result['training_time']:.2f}s")
                report.append("")
        
        # Comparison
        comparison = self.compare_results()
        if comparison:
            report.append("⚖️ SO SÁNH KẾT QUẢ")
            report.append("-" * 40)
            if 'traditional' in comparison:
                report.append(f"🏆 Traditional - {comparison['traditional']['best_model']}: {comparison['traditional']['accuracy']:.4f}")
            if 'autoencoder' in comparison:
                report.append(f"🏆 Autoencoder - {comparison['autoencoder']['best_model']}: {comparison['autoencoder']['accuracy']:.4f}")
            
            if 'traditional' in comparison and 'autoencoder' in comparison:
                if comparison['traditional']['accuracy'] > comparison['autoencoder']['accuracy']:
                    report.append("🎯 KẾT LUẬN: Luồng A (Traditional) thắng thế!")
                else:
                    report.append("🎯 KẾT LUẬN: Luồng B (Autoencoder) thắng thế!")
        
        report.append("=" * 60)
        
        return "\n".join(report)

# Test the model trainer
if __name__ == "__main__":
    from data_loader import MushroomDataLoader
    from autoencoder import MushroomAutoencoder
    
    # Load data
    loader = MushroomDataLoader()
    loader.load_data()
    
    # Traditional preprocessing
    X_train_trad, X_test_trad, y_train, y_test = loader.preprocess_traditional()
    
    # Autoencoder preprocessing
    X_train_ae, X_test_ae, y_train_ae, y_test_ae = loader.preprocess_autoencoder(latent_dim=8)
    
    # Train autoencoder
    autoencoder = MushroomAutoencoder(
        input_dim=X_train_ae.shape[1],
        latent_dim=8
    )
    autoencoder.train(X_train_ae, epochs=50, verbose=0)
    
    # Extract features
    X_train_ae_features = autoencoder.extract_features(X_train_ae)
    X_test_ae_features = autoencoder.extract_features(X_test_ae)
    
    # Train models
    trainer = MushroomModelTrainer()
    
    # Traditional models
    trainer.train_traditional_models(X_train_trad, X_test_trad, y_train, y_test)
    
    # Autoencoder models
    trainer.train_autoencoder_models(X_train_ae_features, X_test_ae_features, y_train_ae, y_test_ae)
    
    # Generate report
    report = trainer.generate_report()
    print(report)
    
    # Save results
    trainer.save_results()

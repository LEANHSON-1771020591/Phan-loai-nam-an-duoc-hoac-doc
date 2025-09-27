import { NextResponse } from 'next/server';
import { spawn } from 'child_process';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { features } = body;

    // Tạo script Python để dự đoán
    const pythonScript = `
import sys
sys.path.append('ml_backend')
from data_loader import MushroomDataLoader
from autoencoder import MushroomAutoencoder
import json
import numpy as np
import pickle
from sklearn.preprocessing import LabelEncoder

try:
    # Load data để lấy encoders
    loader = MushroomDataLoader()
    loader.load_data()
    
    # Preprocess features
    feature_values = ${JSON.stringify(features)}
    
    # Convert to DataFrame
    import pandas as pd
    X = pd.DataFrame([feature_values])
    
    # Only use traditional model for prediction (Luồng A)
    try:
        with open('models/traditional_model.pkl', 'rb') as f:
            model_data = pickle.load(f)
        
        # Extract model components
        model = model_data['model']
        scaler = model_data['scaler']
        feature_names = model_data['feature_names']
        model_type = model_data.get('model_type', 'traditional')
        model_name = model_data.get('model_name', 'Unknown')
        
        print(f"Model loaded: {model_name} ({model_type})")
        print(f"Model expects {len(feature_names)} features")
        
        # Always use traditional preprocessing pipeline (Luồng A only)
        print("Using traditional preprocessing pipeline")
        X_train, X_test, y_train, y_test = loader.preprocess_traditional(enable_feature_engineering=True)
        X_scaled = loader.preprocess_single_sample(X, scaler, feature_names)
        
        print(f"Input features after scaling: {X_scaled.shape[1]}")
        
    except Exception as e:
        print(f"Error loading model: {e}")
        # Fallback to traditional preprocessing with all features
        print(f"Using all {X.shape[1]} features for prediction")
        
        X_train, X_test, y_train, y_test = loader.preprocess_traditional(enable_feature_engineering=True)
        
        # Preprocess input features the same way
        X_encoded = pd.DataFrame(0, index=X.index, columns=loader.feature_names_traditional)
        
        # Fill in the values for features that exist in input
        for col in X.columns:
            if col in loader.feature_names_traditional:
                X_encoded[col] = X[col]
            else:
                # Handle One-Hot encoded features
                for feature_name in loader.feature_names_traditional:
                    if feature_name.startswith(col + '_'):
                        # Check if this is the matching One-Hot feature
                        category = feature_name.split('_', 1)[1]
                        X_encoded[feature_name] = (X[col] == category).astype(int)
        
        # Scaling
        X_scaled = loader.scaler.transform(X_encoded)
        
        # Use fallback model
        model = None
        scaler = loader.scaler
        feature_names = loader.feature_names_traditional
        model_type = 'fallback'
        model_name = 'Fallback Model'
    
    # Predict using the loaded model
    try:
        # Check if model is available
        if model is None:
            # Use rule-based prediction when model is None
            print("⚠️ Model is None, using rule-based prediction")
            raise ValueError("Model is None - using rule-based fallback")
            
        # Always use traditional scaled features (Luồng A)
        prediction = model.predict(X_scaled)[0]
        
        # Handle probability prediction based on model type
        if hasattr(model, 'predict_proba'):
            probability = model.predict_proba(X_scaled)[0]
        else:
            # For hard voting, create high confidence probabilities based on prediction
            if str(prediction) == 'e':
                probability = [1.0, 0.0]  # [edible, poisonous] - 100% confidence
            else:
                probability = [0.0, 1.0]  # [edible, poisonous] - 100% confidence
        
        # Get feature importance
        importance = {}
        if model is not None and hasattr(model, 'feature_importances_'):
            # Get raw feature importances
            importance_values = [float(x) for x in model.feature_importances_]
            raw_importance = dict(zip(feature_names, importance_values))
            
            print(f"Raw feature importance count: {len(raw_importance)}")
            
            # Group by original features (before One-Hot encoding)
            grouped_importance = {}
            for feature_name, value in raw_importance.items():
                # Extract original feature name (before One-Hot encoding)
                if '_' in feature_name:
                    # Handle One-Hot encoded features like 'odor_n', 'gill-color_w'
                    parts = feature_name.split('_')
                    if len(parts) >= 2:
                        original_feature = '_'.join(parts[:-1])  # Take all parts except the last one
                    else:
                        original_feature = parts[0]
                else:
                    original_feature = feature_name
                
                # Skip invalid feature names and engineered features
                if (original_feature in ['is', 'stalk', ''] or 
                    len(original_feature) < 2 or
                    original_feature.startswith('is_') or  # Skip engineered features like is_safe_odor
                    original_feature.startswith('has_') or  # Skip engineered features like has_bruises
                    original_feature.startswith('dangerous_') or  # Skip engineered features
                    original_feature.startswith('safe_') or  # Skip engineered features
                    original_feature.endswith('_count') or  # Skip statistical features
                    original_feature.endswith('_combo') or  # Skip interaction features
                    original_feature.endswith('_color') or  # Skip interaction features like stalk_root_surface_b
                    original_feature.endswith('_size') or   # Skip interaction features
                    original_feature.endswith('_shape') or  # Skip interaction features
                    original_feature.endswith('_surface') or # Skip interaction features
                    original_feature.endswith('_root') or   # Skip interaction features
                    '_' in original_feature):  # Skip any feature with underscore (interaction features)
                    continue
                
                if original_feature not in grouped_importance:
                    grouped_importance[original_feature] = 0
                grouped_importance[original_feature] += value
            
            print(f"Grouped importance count: {len(grouped_importance)}")
            
            # Sort by importance and take top 5
            importance = dict(sorted(grouped_importance.items(), key=lambda x: x[1], reverse=True)[:5])
            
            # Convert feature names to Vietnamese
            feature_mapping = {
                'odor': 'Mùi',
                'spore-print-color': 'Màu bào tử',
                'gill-size': 'Kích thước mang',
                'stalk-root': 'Gốc thân',
                'ring-type': 'Loại vòng',
                'bruises': 'Vết bầm',
                'cap-shape': 'Hình dạng mũ',
                'gill-color': 'Màu mang',
                'cap-surface': 'Bề mặt mũ',
                'cap-color': 'Màu mũ',
                'gill-attachment': 'Gắn kết mang',
                'gill-spacing': 'Khoảng cách mang',
                'stalk-shape': 'Hình dạng thân',
                'stalk-surface-above-ring': 'Bề mặt trên vòng',
                'stalk-surface-below-ring': 'Bề mặt dưới vòng',
                'stalk-color-above-ring': 'Màu thân trên vòng',
                'stalk-color-below-ring': 'Màu thân dưới vòng',
                'veil-type': 'Loại màng',
                'veil-color': 'Màu màng',
                'ring-number': 'Số vòng',
                'population': 'Quần thể',
                'habitat': 'Môi trường sống'
            }
            
            # Convert to Vietnamese names
            importance_vn = {}
            for feature, value in importance.items():
                vn_name = feature_mapping.get(feature, feature)
                importance_vn[vn_name] = value
            
            importance = importance_vn
        else:
            # Fallback feature importance for models without feature_importances_ (like ensemble models)
            # Use domain knowledge and feature analysis for the 8 selected features
            domain_importance = {
                'Mùi': 0.95,
                'Màu bào tử': 0.90,
                'Kích thước mang': 0.85,
                'Gốc thân': 0.80,
                'Loại vòng': 0.75,
                'Vết bầm': 0.70,
                'Hình dạng mũ': 0.65,
                'Màu mang': 0.60
            }
            
            # Get top 5 most important features
            importance = dict(sorted(domain_importance.items(), key=lambda x: x[1], reverse=True)[:5])
        
        # Convert numpy types to Python types for JSON serialization
        confidence = float(max(probability))
        edible_prob = float(probability[0])
        poisonous_prob = float(probability[1])
        
        # Get feature values for display with Vietnamese mapping
        feature_values = {}
        selected_features = ['odor', 'spore-print-color', 'gill-size', 'stalk-root', 'ring-type', 'bruises', 'cap-shape', 'gill-color']
        
        # Vietnamese mapping for feature values
        value_mapping = {
            'odor': {
                'n': 'Không mùi', 'p': 'Mùi phấn', 'a': 'Mùi hạnh nhân', 'l': 'Mùi hạt dẻ',
                'f': 'Mùi hôi', 'c': 'Mùi hạt dẻ', 'y': 'Mùi cá', 's': 'Mùi cay', 'm': 'Mùi mốc',
                '?': 'Không xác định'
            },
            'spore-print-color': {
                'w': 'Trắng', 'k': 'Đen', 'n': 'Nâu', 'b': 'Đen', 'h': 'Nâu',
                'r': 'Đỏ', 'o': 'Cam', 'u': 'Tím', 'y': 'Vàng', 'g': 'Xám',
                '?': 'Không xác định'
            },
            'gill-size': {
                'n': 'Hẹp', 'b': 'Rộng', '?': 'Không xác định'
            },
            'stalk-root': {
                'e': 'Bằng', 'c': 'Cụm', 'b': 'Phình', 'r': 'Rễ', 'u': 'Không đều', 'z': 'Rễ',
                '?': 'Không xác định'
            },
            'ring-type': {
                'p': 'Treo', 'l': 'Lớn', 'e': 'Tạm thời', 'f': 'Mở rộng', 'n': 'Không có',
                'c': 'Mạng nhện', 's': 'Bao bọc', 'z': 'Vùng', '?': 'Không xác định'
            },
            'bruises': {
                't': 'Có vết bầm', 'f': 'Không có vết bầm', '?': 'Không xác định'
            },
            'cap-shape': {
                'x': 'Lồi', 'b': 'Chuông', 'c': 'Nón', 'f': 'Phẳng', 'k': 'Có núm', 's': 'Lõm',
                '?': 'Không xác định'
            },
            'gill-color': {
                'w': 'Trắng', 'n': 'Nâu', 'b': 'Vàng nhạt', 'h': 'Sô cô la', 'g': 'Xám',
                'r': 'Xanh lá', 'o': 'Cam', 'p': 'Hồng', 'u': 'Tím', 'e': 'Đỏ', 'y': 'Vàng', 'k': 'Đen',
                '?': 'Không xác định'
            }
        }
        
        for feature in selected_features:
            if feature in X.columns:
                raw_value = X[feature].iloc[0]
                vietnamese_value = value_mapping.get(feature, {}).get(raw_value, raw_value)
                feature_values[feature] = {
                    'raw': raw_value,
                    'vietnamese': vietnamese_value
                }
        
        # Determine model type for display
        if model is None:
            model_type = 'Rule-based (Fallback)'
        elif model_type == 'traditional':
            if 'Ensemble' in model_name:
                model_type = 'Ensemble Model'
            else:
                model_type = f'Traditional ML Model ({model_name})'
        elif model_type == 'autoencoder':
            model_type = f'Autoencoder Model ({model_name})'
        else:
            model_type = f'ML Model ({model_name})'
        
        result = {
            'success': True,
            'prediction': 'edible' if str(prediction) == 'e' else 'poisonous',
            'confidence': confidence,
            'probabilities': {
                'edible': edible_prob,
                'poisonous': poisonous_prob
            },
            'feature_importance': importance,
            'feature_values': feature_values,
            'model': model_type
        }
        
    except ValueError as e:
        if "Model is None" in str(e):
            # Fallback to rule-based prediction when model is None
            print("⚠️ Model is None, using rule-based fallback")
            
            # Simple rule-based prediction with better logic
            odor_value = X['odor'].iloc[0] if 'odor' in X.columns else 'n'
            spore_value = X['spore-print-color'].iloc[0] if 'spore-print-color' in X.columns else 'w'
            gill_color = X['gill-color'].iloc[0] if 'gill-color' in X.columns else 'w'
            bruises = X['bruises'].iloc[0] if 'bruises' in X.columns else 'f'
            
            # More sophisticated rules based on domain knowledge
            dangerous_indicators = 0
            safe_indicators = 0
            
            # Dangerous indicators
            if odor_value in ['f', 'p', 'c', 'y']:  # foul, pungent, creosote, fishy
                dangerous_indicators += 2
            if spore_value in ['k', 'b']:  # black spores
                dangerous_indicators += 2
            if gill_color in ['k', 'e', 'r']:  # black, red, green gills
                dangerous_indicators += 1
            if bruises == 'f':  # no bruises
                dangerous_indicators += 1
            
            # Safe indicators
            if odor_value in ['n', 'a', 'l']:  # none, almond, anise
                safe_indicators += 2
            if spore_value in ['w', 'y']:  # white, yellow spores
                safe_indicators += 1
            if gill_color in ['w', 'b', 'y']:  # white, buff, yellow gills
                safe_indicators += 1
            if bruises == 't':  # has bruises
                safe_indicators += 1
            
            # Decision based on indicators
            is_poisonous = dangerous_indicators > safe_indicators
            
            # Calculate confidence based on indicator strength
            total_indicators = dangerous_indicators + safe_indicators
            confidence = 0.5 + (abs(dangerous_indicators - safe_indicators) / max(total_indicators, 1)) * 0.3
            
            result = {
                'success': True,
                'prediction': 'poisonous' if is_poisonous else 'edible',
                'confidence': min(confidence, 0.95),  # Cap at 95%
                'probabilities': {
                    'edible': 1 - confidence if is_poisonous else confidence,
                    'poisonous': confidence if is_poisonous else 1 - confidence
                },
                'feature_importance': {
                    'Mùi': 0.95,
                    'Màu bào tử': 0.90,
                    'Kích thước mang': 0.85
                },
                'model': 'Rule-based (Model None)',
                'warning': 'Using rule-based prediction - model not available'
            }
        else:
            # Re-raise other ValueError exceptions
            raise e
        
    except FileNotFoundError:
        # Fallback to simple prediction based on rules using all features
        print("⚠️ Model file not found, using rule-based fallback")
        
        # Simple rule-based prediction with better logic
        odor_value = X['odor'].iloc[0] if 'odor' in X.columns else 'n'
        spore_value = X['spore-print-color'].iloc[0] if 'spore-print-color' in X.columns else 'w'
        gill_color = X['gill-color'].iloc[0] if 'gill-color' in X.columns else 'w'
        bruises = X['bruises'].iloc[0] if 'bruises' in X.columns else 'f'
        
        # More sophisticated rules based on domain knowledge
        dangerous_indicators = 0
        safe_indicators = 0
        
        # Dangerous indicators
        if odor_value in ['f', 'p', 'c', 'y']:  # foul, pungent, creosote, fishy
            dangerous_indicators += 2
        if spore_value in ['k', 'b']:  # black spores
            dangerous_indicators += 2
        if gill_color in ['k', 'e', 'r']:  # black, red, green gills
            dangerous_indicators += 1
        if bruises == 'f':  # no bruises
            dangerous_indicators += 1
        
        # Safe indicators
        if odor_value in ['n', 'a', 'l']:  # none, almond, anise
            safe_indicators += 2
        if spore_value in ['w', 'y']:  # white, yellow spores
            safe_indicators += 1
        if gill_color in ['w', 'b', 'y']:  # white, buff, yellow gills
            safe_indicators += 1
        if bruises == 't':  # has bruises
            safe_indicators += 1
        
        # Decision based on indicators
        is_poisonous = dangerous_indicators > safe_indicators
        
        # Calculate confidence based on indicator strength
        total_indicators = dangerous_indicators + safe_indicators
        confidence = 0.5 + (abs(dangerous_indicators - safe_indicators) / max(total_indicators, 1)) * 0.3
        
        result = {
            'success': True,
            'prediction': 'poisonous' if is_poisonous else 'edible',
            'confidence': min(confidence, 0.95),  # Cap at 95%
            'probabilities': {
                'edible': 1 - confidence if is_poisonous else confidence,
                'poisonous': confidence if is_poisonous else 1 - confidence
            },
            'feature_importance': {
                'Mùi': 0.95,
                'Màu bào tử': 0.90,
                'Kích thước mang': 0.85
            },
            'model': 'Rule-based (Fallback)',
            'warning': 'Using fallback rules - model not available'
        }
    print(json.dumps(result))
    
except Exception as e:
    error_result = {
        'success': False,
        'error': str(e),
        'prediction': 'edible',
        'confidence': 0.50,
        'model': 'Error fallback'
    }
    print(json.dumps(error_result))
`;

    // Chạy Python script
    // Detect Python executable based on platform
    const isWindows = process.platform === 'win32';
    const pythonExecutable = isWindows ? 'python' : '/usr/bin/python3';
    
    const python = spawn(pythonExecutable, ['-c', pythonScript], {
      cwd: process.cwd(),
      env: { 
        ...process.env, 
        PYTHONPATH: process.cwd(),
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1'
      }
    });

    let output = '';
    let error = '';

    python.stdout.on('data', (data) => {
      output += data.toString();
    });

    python.stderr.on('data', (data) => {
      error += data.toString();
    });

    return new Promise((resolve) => {
      python.on('close', (code) => {
        if (code === 0) {
          try {
            // Tìm dòng JSON cuối cùng
            const lines = output.split('\n');
            let jsonLine = '';
            for (let i = lines.length - 1; i >= 0; i--) {
              if (lines[i].trim().startsWith('{')) {
                jsonLine = lines[i].trim();
                break;
              }
            }
            
            if (jsonLine) {
              const result = JSON.parse(jsonLine);
              resolve(NextResponse.json(result));
            } else {
              throw new Error('No JSON found in output');
            }
          } catch (e) {
            resolve(NextResponse.json({
              success: false,
              error: 'Failed to parse Python output',
              output: output,
              prediction: 'edible',
              confidence: 0.50,
              model: 'Parse error fallback'
            }));
          }
        } else {
          resolve(NextResponse.json({
            success: false,
            error: 'Python script failed',
            stderr: error,
            prediction: 'edible',
            confidence: 0.50,
            model: 'Script error fallback'
          }));
        }
      });
    });

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      prediction: 'edible',
      confidence: 0.50,
      model: 'Exception fallback'
    });
  }
}

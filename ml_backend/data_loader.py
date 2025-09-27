"""
Data Loader for Mushroom Classification Dataset
Tải và xử lý dữ liệu nấm từ file CSV
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler, MinMaxScaler, RobustScaler
from sklearn.model_selection import train_test_split
import warnings
warnings.filterwarnings('ignore')

class MushroomDataLoader:
    def __init__(self, csv_path=None):
        if csv_path is None:
            # Try different paths based on current working directory
            import os
            if os.path.exists('mushrooms.csv'):
                csv_path = 'mushrooms.csv'
            elif os.path.exists('../mushrooms.csv'):
                csv_path = '../mushrooms.csv'
            else:
                csv_path = 'mushrooms.csv'  # Default fallback
        self.csv_path = csv_path
        self.df = None
        self.X = None
        self.y = None
        self.feature_names = None
        self.label_encoders = {}
        
    def load_data(self):
        """Tải dữ liệu từ file CSV"""
        try:
            self.df = pd.read_csv(self.csv_path)
            print(f"[OK] Da tai {len(self.df)} mau du lieu")
            print(f"📊 So dac trung: {len(self.df.columns) - 1}")
            return self.df
        except FileNotFoundError:
            print("❌ Không tìm thấy file mushrooms.csv")
            return None
    
    def get_basic_info(self):
        """Lấy thông tin cơ bản về dataset"""
        if self.df is None:
            return None
            
        info = {
            'total_samples': len(self.df),
            'features': len(self.df.columns) - 1,
            'missing_values': self.df.isnull().sum().sum(),
            'class_distribution': self.df['class'].value_counts().to_dict(),
            'class_percentage': self.df['class'].value_counts(normalize=True).to_dict()
        }
        
        # Chuyển đổi class labels
        info['class_distribution'] = {
            'edible' if k == 'e' else 'poisonous': v 
            for k, v in info['class_distribution'].items()
        }
        
        return info
    
    def create_domain_features(self, X):
        """Tạo đặc trưng dựa trên kiến thức chuyên môn về nấm"""
        print("🧠 Creating domain knowledge features...")
        
        # Nấm có mùi hôi thường độc
        X['is_dangerous_odor'] = X['odor'].isin(['f', 'p', 'c']).astype(int)  # foul, pungent, creosote
        
        # Nấm có mùi thơm thường ăn được
        X['is_safe_odor'] = X['odor'].isin(['n', 'a', 'l']).astype(int)  # none, almond, anise
        
        # Nấm có màu bào tử đen thường độc
        X['has_black_spores'] = (X['spore-print-color'] == 'k').astype(int)
        
        # Nấm có vết bầm thường là dấu hiệu tốt
        X['has_bruises'] = (X['bruises'] == 't').astype(int)
        
        # Nấm có gốc thân bất thường
        X['has_unusual_stalk_root'] = X['stalk-root'].isin(['?', 'z', 'r']).astype(int)
        
        # Nấm có màu mũ đỏ/đen (thường nguy hiểm)
        X['has_dangerous_cap_color'] = X['cap-color'].isin(['e', 'k']).astype(int)  # red, black
        
        print(f"   [OK] Added {6} domain knowledge features")
        return X
    
    def create_interaction_features(self, X):
        """Tạo đặc trưng tương tác giữa các features quan trọng"""
        print("🔗 Creating feature interactions...")
        
        # Mùi + Màu bào tử (2 đặc trưng quan trọng nhất)
        X['odor_spore_combo'] = X['odor'] + '_' + X['spore-print-color']
        
        # Kích thước mang + Màu mang
        X['gill_size_color'] = X['gill-size'] + '_' + X['gill-color']
        
        # Hình dạng mũ + Màu mũ
        X['cap_shape_color'] = X['cap-shape'] + '_' + X['cap-color']
        
        # Gốc thân + Bề mặt thân
        X['stalk_root_surface'] = X['stalk-root'] + '_' + X['stalk-surface-below-ring']
        
        # Vòng + Màng
        X['ring_veil_combo'] = X['ring-type'] + '_' + X['veil-type']
        
        print(f"   [OK] Added {5} interaction features")
        return X
    
    def create_statistical_features(self, X):
        """Tạo đặc trưng thống kê"""
        print("📊 Creating statistical features...")
        
        # Đếm số đặc trưng có màu đỏ/đen (thường nguy hiểm)
        dangerous_colors = ['e', 'k', 'r']  # red, black, green
        color_columns = ['cap-color', 'gill-color', 'stalk-color-above-ring', 'stalk-color-below-ring']
        X['dangerous_color_count'] = X[color_columns].isin(dangerous_colors).sum(axis=1)
        
        # Đếm số đặc trưng có giá trị "lạ" hoặc thiếu
        unusual_values = ['?', 'u', 'z']  # missing, unusual values
        X['unusual_value_count'] = X.isin(unusual_values).sum(axis=1)
        
        # Đếm số đặc trưng có giá trị "an toàn"
        safe_values = ['n', 'w', 'b']  # none, white, buff
        safe_columns = ['odor', 'cap-color', 'gill-color', 'veil-color']
        X['safe_value_count'] = X[safe_columns].isin(safe_values).sum(axis=1)
        
        print(f"   [OK] Added {3} statistical features")
        return X

    def preprocess_traditional(self, encoding='onehot', scaling='standard', features=None, hyperparameters=None, enable_feature_engineering=True):
        """
        Luồng A: Tiền xử lý truyền thống với thông số từ UI
        - Encoding: onehot, label, ordinal
        - Scaling: standard, minmax, robust
        - Features: selected features từ UI
        - Feature Engineering: domain knowledge, interactions, statistical
        """
        if self.df is None:
            result = self.load_data()
            if result is None:
                raise ValueError("Failed to load data - CSV file not found or corrupted")
        
        # Tách features và target
        X = self.df.drop('class', axis=1)
        y = self.df['class']
        
        # Handle missing values (represented as '?')
        print("🔧 Handling missing values...")
        missing_count = 0
        for column in X.columns:
            if X[column].dtype == 'object':
                missing_mask = X[column] == '?'
                missing_count += missing_mask.sum()
                # Replace missing values with most frequent value
                if missing_mask.any():
                    most_frequent = X[column].mode()[0] if not X[column].mode().empty else 'n'
                    X.loc[missing_mask, column] = most_frequent
                    print(f"   📊 {column}: {missing_mask.sum()} missing values replaced with '{most_frequent}'")
        
        if missing_count > 0:
            print(f"   ✅ Total missing values handled: {missing_count}")
        else:
            print("   ✅ No missing values found")
        
        # Feature Engineering (nếu được bật)
        if enable_feature_engineering:
            print("🔧 Feature Engineering - Luồng A:")
            X = self.create_domain_features(X)
            X = self.create_interaction_features(X)
            X = self.create_statistical_features(X)
            print(f"📈 Total features after engineering: {X.shape[1]}")
        
        # Feature selection nếu có (chỉ áp dụng cho original features, không áp dụng cho engineered features)
        if features and len(features) > 0:
            # Map feature names to column names
            feature_mapping = {
                'Odor': 'odor', 'Spore Print Color': 'spore-print-color', 
                'Gill Size': 'gill-size', 'Stalk Root': 'stalk-root',
                'Ring Type': 'ring-type', 'Bruises': 'bruises',
                'Cap Shape': 'cap-shape', 'Gill Color': 'gill-color'
            }
            selected_cols = [feature_mapping.get(f, f.lower().replace(' ', '-')) for f in features]
            
            # Chỉ lấy original features được chọn + tất cả engineered features
            original_features = [col for col in selected_cols if col in X.columns]
            engineered_features = [col for col in X.columns if col not in self.df.columns or col == 'class']
            
            X = X[original_features + engineered_features]
            print(f"🎯 Feature Selection: {len(original_features)} original + {len(engineered_features)} engineered features")
        
        # Encoding dựa trên thông số từ UI
        if encoding == 'onehot':
            # Chỉ encode categorical features, bỏ qua numeric features
            categorical_cols = X.select_dtypes(include=['object']).columns
            numeric_cols = X.select_dtypes(exclude=['object']).columns
            
            if len(categorical_cols) > 0:
                X_categorical = pd.get_dummies(X[categorical_cols], prefix=categorical_cols)
                if len(numeric_cols) > 0:
                    X_encoded = pd.concat([X_categorical, X[numeric_cols]], axis=1)
                else:
                    X_encoded = X_categorical
            else:
                X_encoded = X[numeric_cols]
            
            print(f"🔤 Encoding: One-Hot Encoding → {X_encoded.shape[1]} features")
            print(f"   📊 Categorical: {len(categorical_cols)}, Numeric: {len(numeric_cols)}")
        elif encoding == 'label':
            X_encoded = X.copy()
            for column in X.columns:
                if X[column].dtype == 'object':  # Chỉ encode categorical
                    le = LabelEncoder()
                    X_encoded[column] = le.fit_transform(X[column])
            print(f"🔤 Encoding: Label Encoding → {X_encoded.shape[1]} features")
        elif encoding == 'ordinal':
            X_encoded = X.copy()
            for column in X.columns:
                if X[column].dtype == 'object':  # Chỉ encode categorical
                    le = LabelEncoder()
                    X_encoded[column] = le.fit_transform(X[column])
            print(f"🔤 Encoding: Ordinal Encoding → {X_encoded.shape[1]} features")
        else:
            # Default: chỉ encode categorical features
            categorical_cols = X.select_dtypes(include=['object']).columns
            numeric_cols = X.select_dtypes(exclude=['object']).columns
            
            if len(categorical_cols) > 0:
                X_categorical = pd.get_dummies(X[categorical_cols], prefix=categorical_cols)
                if len(numeric_cols) > 0:
                    X_encoded = pd.concat([X_categorical, X[numeric_cols]], axis=1)
                else:
                    X_encoded = X_categorical
            else:
                X_encoded = X[numeric_cols]
            
            print(f"🔤 Encoding: Default One-Hot → {X_encoded.shape[1]} features")
        
        # Scaling dựa trên thông số từ UI
        if scaling == 'standard':
            scaler = StandardScaler()
            print("📏 Scaling: StandardScaler (mean=0, std=1)")
        elif scaling == 'minmax':
            scaler = MinMaxScaler()
            print("📏 Scaling: MinMaxScaler (0-1)")
        elif scaling == 'robust':
            scaler = RobustScaler()
            print("📏 Scaling: RobustScaler (median, IQR)")
        else:
            scaler = StandardScaler()
            print("📏 Scaling: Default StandardScaler")
            
        X_scaled = scaler.fit_transform(X_encoded)
        
        # Extract hyperparameters
        if hyperparameters is None:
            hyperparameters = {
                'trainTestSplit': '0.8',
                'crossValidation': '5',
                'randomState': 42
            }
        
        test_size = float(hyperparameters.get('trainTestSplit', '0.8'))
        random_state = int(hyperparameters.get('randomState', 42))
        
        print(f"⚙️ Hyperparameters:")
        print(f"   📊 Train/Test Split: {test_size:.1%}")
        print(f"   🔄 Cross Validation: {hyperparameters.get('crossValidation', '5')}-fold")
        print(f"   🎲 Random State: {random_state}")
        
        # Train-test split
        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=test_size, random_state=random_state, stratify=y
        )
        
        self.X_train_traditional = X_train
        self.X_test_traditional = X_test
        self.y_train = y_train
        self.y_test = y_test
        self.feature_names_traditional = X_encoded.columns.tolist()
        self.scaler = scaler
        
        print(f"[OK] Luong A - Traditional:")
        print(f"   📊 Training set: {X_train.shape}")
        print(f"   📊 Test set: {X_test.shape}")
        print(f"   📊 Features: {len(self.feature_names_traditional)}")
        
        return X_train, X_test, y_train, y_test
    
    def preprocess_single_sample(self, X, scaler=None, feature_names=None):
        """Preprocess a single sample using the same pipeline as training"""
        if scaler is None:
            scaler = self.scaler
        if feature_names is None:
            feature_names = self.feature_names_traditional
            
        # Handle missing values the same way as training
        for column in X.columns:
            if X[column].dtype == 'object':
                missing_mask = X[column] == '?'
                if missing_mask.any():
                    most_frequent = X[column].mode()[0] if not X[column].mode().empty else 'n'
                    X.loc[missing_mask, column] = most_frequent
        
        # Create DataFrame with same structure as training
        X_encoded = pd.DataFrame(0, index=X.index, columns=feature_names)
        
        # Fill in the values for features that exist in input
        for col in X.columns:
            if col in feature_names:
                X_encoded[col] = X[col]
            else:
                # Handle One-Hot encoded features
                for feature_name in feature_names:
                    if feature_name.startswith(col + '_'):
                        # Check if this is the matching One-Hot feature
                        category = feature_name.split('_', 1)[1]
                        X_encoded[feature_name] = (X[col] == category).astype(int)
        
        # Scaling
        X_scaled = scaler.transform(X_encoded)
        
        return X_scaled
    
    def preprocess_single_sample_autoencoder(self, X, scaler=None, feature_names=None):
        """Preprocess a single sample using autoencoder pipeline"""
        if scaler is None:
            scaler = self.scaler_ae
        if feature_names is None:
            feature_names = self.feature_names_autoencoder
            
        # Handle missing values the same way as training
        for column in X.columns:
            if X[column].dtype == 'object':
                missing_mask = X[column] == '?'
                if missing_mask.any():
                    most_frequent = X[column].mode()[0] if not X[column].mode().empty else 'n'
                    X.loc[missing_mask, column] = most_frequent
        
        # Create DataFrame with same structure as training
        X_encoded = pd.DataFrame(0, index=X.index, columns=feature_names)
        
        # Fill in the values for features that exist in input
        for col in X.columns:
            if col in feature_names:
                X_encoded[col] = X[col]
            else:
                # Handle One-Hot encoded features
                for feature_name in feature_names:
                    if feature_name.startswith(col + '_'):
                        # Check if this is the matching One-Hot feature
                        category = feature_name.split('_', 1)[1]
                        X_encoded[feature_name] = (X[col] == category).astype(int)
        
        # Scaling
        X_scaled = scaler.transform(X_encoded)
        
        return X_scaled
    
    def preprocess_autoencoder(self, autoencoder_config=None, test_size=0.2, random_state=42):
        """
        Luồng B: Chuẩn bị dữ liệu cho Autoencoder
        - Label Encoding cho categorical features
        - MinMax Scaling để chuẩn hóa về [0,1]
        - Train Autoencoder với config từ UI
        """
        if self.df is None:
            result = self.load_data()
            if result is None:
                raise ValueError("Failed to load data - CSV file not found or corrupted")
        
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
        
        print(f"🔧 Autoencoder Config: {autoencoder_config}")
        
        # Tách features và target
        X = self.df.drop('class', axis=1)
        y = self.df['class']
        
        # Label Encoding cho từng categorical feature
        X_encoded = X.copy()
        for column in X.columns:
            le = LabelEncoder()
            X_encoded[column] = le.fit_transform(X[column])
            self.label_encoders[column] = le
        
        # MinMax Scaling để chuẩn hóa về [0,1]
        scaler_ae = MinMaxScaler()
        X_scaled = scaler_ae.fit_transform(X_encoded)
        
        # Train Autoencoder với config từ UI
        from autoencoder import MushroomAutoencoder
        autoencoder = MushroomAutoencoder(
            layers=autoencoder_config['layers'],
            latent_size=autoencoder_config['latentSize'],
            activation=autoencoder_config['activation']
        )
        
        print(f"🧠 Training Autoencoder with {autoencoder_config['epochs']} epochs...")
        autoencoder.train(
            X_scaled, 
            epochs=autoencoder_config['epochs'],
            batch_size=autoencoder_config['batchSize'],
            learning_rate=autoencoder_config['learningRate']
        )
        
        # Encode features using trained autoencoder
        X_encoded_features = autoencoder.encode(X_scaled)
        
        print(f"📊 Original features: {X_scaled.shape}")
        print(f"📊 Encoded features: {X_encoded_features.shape}")
        
        # Train-test split
        X_train, X_test, y_train, y_test = train_test_split(
            X_encoded_features, y, test_size=test_size, random_state=random_state, stratify=y
        )
        
        self.X_train_autoencoder = X_train
        self.X_test_autoencoder = X_test
        self.y_train = y_train
        self.y_test = y_test
        self.feature_names_autoencoder = [f'AE_Feature_{i}' for i in range(X_encoded_features.shape[1])]
        self.scaler_ae = scaler_ae
        self.latent_dim = autoencoder_config['latentSize']
        self.autoencoder = autoencoder  # Save autoencoder instance
        
        print(f"[OK] Luồng B - Autoencoder:")
        print(f"   📊 Training set: {X_train.shape}")
        print(f"   📊 Test set: {X_test.shape}")
        print(f"   📊 Encoded features: {X_encoded_features.shape[1]}")
        print(f"   🧠 Latent dimension: {autoencoder_config['latentSize']}")
        
        return X_train, X_test, y_train, y_test
    
    def get_eda_plots_data(self):
        """Tạo dữ liệu cho các biểu đồ EDA"""
        if self.df is None:
            self.load_data()
        
        # Class distribution
        class_dist = self.df['class'].value_counts()
        class_percent = self.df['class'].value_counts(normalize=True) * 100
        
        # Feature analysis
        feature_stats = {}
        for column in self.df.columns[:-1]:  # Exclude target
            if self.df[column].dtype == 'object':
                feature_stats[column] = self.df[column].value_counts().head(10).to_dict()
        
        return {
            'class_distribution': class_dist.to_dict(),
            'class_percentage': class_percent.to_dict(),
            'feature_stats': feature_stats,
            'missing_values': self.df.isnull().sum().to_dict()
        }

# Test the data loader
if __name__ == "__main__":
    loader = MushroomDataLoader()
    df = loader.load_data()
    
    if df is not None:
        info = loader.get_basic_info()
        print("\n📊 Thông tin dataset:")
        for key, value in info.items():
            print(f"   {key}: {value}")
        
        # Test preprocessing
        print("\n🔄 Testing preprocessing...")
        loader.preprocess_traditional()
        loader.preprocess_autoencoder()

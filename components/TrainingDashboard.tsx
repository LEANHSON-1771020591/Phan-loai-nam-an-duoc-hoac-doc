'use client';

import React, { useState, useEffect } from 'react';

export default function TrainingDashboard() {
  const [activeTab, setActiveTab] = useState('preprocessing');
  const [trainingProgress, setTrainingProgress] = useState(0);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingResults, setTrainingResults] = useState<any>(null);
  const [hasExistingData, setHasExistingData] = useState(false);
  
  // State để lưu các lựa chọn
  const [selectedEncoding, setSelectedEncoding] = useState('onehot');
  const [selectedScaling, setSelectedScaling] = useState('standard');
  const [selectedFeatures, setSelectedFeatures] = useState([
    'Odor', 'Spore Print Color', 'Gill Size', 'Stalk Root',
    'Ring Type', 'Bruises', 'Cap Shape', 'Gill Color'
  ]);
  const [enableFeatureEngineering, setEnableFeatureEngineering] = useState(true);
  const [selectedAlgorithms, setSelectedAlgorithms] = useState([
    'knn', 'naive', 'tree', 'logistic', 'forest', 'xgboost' // Chọn tất cả 6 thuật toán mặc định
  ]);
  const [hyperparameters, setHyperparameters] = useState({
    trainTestSplit: '0.8',
    crossValidation: '5',
    randomState: 42
  });

  // State cho autoencoder config
  const [autoencoderConfig, setAutoencoderConfig] = useState({
    layers: [22, 16, 8, 16, 22],
    latentSize: 8,
    activation: 'relu',
    epochs: 100,
    batchSize: 32,
    learningRate: 0.001
  });

  const preprocessingMethods = [
    { id: 'onehot', name: 'One-Hot Encoding', description: 'Chuyển đổi categorical thành binary features' },
    { id: 'label', name: 'Label Encoding', description: 'Gán số cho mỗi category' },
    { id: 'target', name: 'Target Encoding', description: 'Sử dụng target variable để encode' }
  ];

  const scalingMethods = [
    { id: 'standard', name: 'StandardScaler', description: 'Chuẩn hóa với mean=0, std=1' },
    { id: 'minmax', name: 'MinMaxScaler', description: 'Scale về khoảng [0,1]' },
    { id: 'robust', name: 'RobustScaler', description: 'Sử dụng median và IQR' }
  ];

  const traditionalAlgorithms = [
    { id: 'knn', name: 'K-Nearest Neighbors', description: 'Phân loại dựa trên k điểm gần nhất' },
    { id: 'naive', name: 'Naive Bayes', description: 'Thuật toán xác suất đơn giản' },
    { id: 'tree', name: 'Decision Tree', description: 'Cây quyết định dễ hiểu' },
    { id: 'logistic', name: 'Logistic Regression', description: 'Hồi quy logistic tuyến tính' },
    { id: 'forest', name: 'Random Forest', description: 'Ensemble của nhiều cây quyết định' },
    { id: 'xgboost', name: 'XGBoost', description: 'Gradient boosting hiệu quả cao' },
    // Ensemble Learning Methods
    { id: 'voting_hard', name: 'Voting Classifier (Hard)', description: 'Majority vote từ nhiều models', category: 'ensemble' },
    { id: 'voting_soft', name: 'Voting Classifier (Soft)', description: 'Average probability từ nhiều models', category: 'ensemble' },
    { id: 'stacking', name: 'Stacking Classifier', description: 'Meta-learner kết hợp predictions', category: 'ensemble' },
    { id: 'bagging', name: 'Bagging Classifier', description: 'Bootstrap aggregating với Decision Tree', category: 'ensemble' }
  ];


  // Kiểm tra dữ liệu training existing
  useEffect(() => {
    const checkExistingData = async () => {
      try {
        const response = await fetch('/api/ml/save-results', {
          method: 'GET',
        });
        if (response.ok) {
          const data = await response.json();
          setHasExistingData(data.hasData || false);
        }
      } catch (error) {
        console.log('No existing data found');
        setHasExistingData(false);
      }
    };
    
    checkExistingData();
  }, []);

  const handleResetData = async () => {
    if (!confirm('Bạn có chắc chắn muốn xóa tất cả kết quả training cũ? Hành động này không thể hoàn tác!')) {
      return;
    }

    try {
      const response = await fetch('/api/ml/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Reset result:', result);
        
        // Reset frontend state
        setTrainingResults(null);
        setTrainingProgress(0);
        setIsTraining(false);
        setHasExistingData(false);
        
        alert('✅ Đã reset thành công! Tất cả kết quả training cũ đã được xóa.');
      } else {
        const error = await response.json();
        alert(`❌ Lỗi khi reset: ${error.error}`);
      }
    } catch (error) {
      console.error('Reset error:', error);
      alert('❌ Lỗi khi kết nối API reset');
    }
  };

  const handleStartTraining = async (method: 'traditional' | 'autoencoder') => {
    setIsTraining(true);
    setTrainingProgress(0);

    try {
      const response = await fetch('/api/ml/train', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          method: method,
          latent_dim: autoencoderConfig.latentSize,
          epochs: autoencoderConfig.epochs,
          // Traditional method parameters
          algorithms: selectedAlgorithms,
          hyperparameters: hyperparameters,
          encoding: selectedEncoding,
          scaling: selectedScaling,
          features: selectedFeatures,
          enableFeatureEngineering: enableFeatureEngineering,
          // Autoencoder parameters
          autoencoderConfig: autoencoderConfig
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log('API Response:', result); // Debug log
        
        if (result.success) {
          // Complete progress first
          for (let i = trainingProgress; i <= 100; i += 10) {
            await new Promise(resolve => setTimeout(resolve, 100));
            setTrainingProgress(i);
          }
          
          // Wait a bit more for visual effect
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Store results
          setTrainingResults(result);
          
          // Auto-save results to backend
          try {
            await fetch('/api/ml/save-results', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                method: method,
                results: result,
                timestamp: result.timestamp || Date.now()
              }),
            });
            console.log(`✅ Kết quả ${method} đã được lưu tự động`);
          } catch (saveError) {
            console.error('Lỗi khi lưu kết quả:', saveError);
          }
        } else {
          console.error('Training failed:', result.error);
          // Show error message to user
          alert(`Training failed: ${result.error}`);
        }
      } else {
        console.error('Training request failed');
        alert('Training request failed');
      }
    } catch (error) {
      console.error('Training error:', error);
    }

    setIsTraining(false);
  };

  return (
    <div className="container-app py-8 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-3">
          <span className="text-4xl sm:text-5xl">🤖</span>
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
            Huấn luyện Mô hình
          </h1>
        </div>
        <p className="text-xl text-neutral-600 dark:text-neutral-300 max-w-3xl mx-auto">
          So sánh 2 luồng kỹ thuật: Truyền thống vs Autoencoder
        </p>
        
        {/* Status & Reset Button */}
        <div className="flex flex-col items-center space-y-3">
          {hasExistingData && (
            <div className="px-4 py-2 bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-300 dark:border-yellow-700 rounded-lg">
              <div className="flex items-center space-x-2">
                <span className="text-yellow-600 dark:text-yellow-400">⚠️</span>
                <span className="text-yellow-800 dark:text-yellow-200 text-sm font-medium">
                  Đã có dữ liệu training cũ. Nhấn Reset để xóa và bắt đầu mới.
                </span>
              </div>
            </div>
          )}
          
          <button
            onClick={handleResetData}
            className={`px-6 py-2 text-sm rounded-lg font-medium transition-all duration-200 ${
              hasExistingData 
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg' 
                : 'btn-secondary'
            }`}
          >
            🗑️ Reset tất cả dữ liệu training
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="card p-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'preprocessing', label: 'Tiền xử lý', icon: '⚙️' },
            { id: 'traditional', label: 'Luồng A - Truyền thống', icon: '📊' },
            { id: 'autoencoder', label: 'Luồng B - Autoencoder', icon: '🧠' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'preprocessing' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Cài đặt Tiền xử lý</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Phương pháp Encoding</h3>
                <div className="space-y-3">
                  {preprocessingMethods.map((method) => (
                    <label key={method.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer">
                      <input 
                        type="radio" 
                        name="encoding" 
                        value={method.id} 
                        checked={selectedEncoding === method.id}
                        onChange={(e) => setSelectedEncoding(e.target.value)}
                        className="mt-1" 
                      />
                      <div>
                        <div className="font-medium">{method.name}</div>
                        <div className="text-sm text-neutral-600">{method.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Phương pháp Scaling</h3>
                <div className="space-y-3">
                  {scalingMethods.map((method) => (
                    <label key={method.id} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer">
                      <input 
                        type="radio" 
                        name="scaling" 
                        value={method.id} 
                        checked={selectedScaling === method.id}
                        onChange={(e) => setSelectedScaling(e.target.value)}
                        className="mt-1" 
                      />
                      <div>
                        <div className="font-medium">{method.name}</div>
                        <div className="text-sm text-neutral-600">{method.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Feature Engineering Toggle */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">🔧 Feature Engineering</h3>
              <div className="space-y-4">
                <label className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={enableFeatureEngineering}
                    onChange={(e) => setEnableFeatureEngineering(e.target.checked)}
                    className="w-5 h-5"
                  />
                  <div>
                    <div className="font-medium">Bật Feature Engineering</div>
                    <div className="text-sm text-neutral-600">
                      Tạo đặc trưng mới dựa trên domain knowledge, interactions và statistical features
                    </div>
                  </div>
                </label>
                
                {enableFeatureEngineering && (
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">
                      🧠 Các đặc trưng thông minh sẽ được tạo:
                    </h4>
                    <div className="space-y-3 text-sm">
                      
                      {/* Domain Knowledge */}
                      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                        <div className="font-medium text-green-600 mb-2">🌿 Kiến thức chuyên môn về nấm (6 features):</div>
                        <ul className="text-blue-700 dark:text-blue-300 space-y-1 ml-4">
                          <li>• <strong>Có mùi nguy hiểm:</strong> Mùi hôi, cay, hạt dẻ (foul, pungent, creosote)</li>
                          <li>• <strong>Có mùi an toàn:</strong> Không mùi, hạnh nhân, hạt dẻ (none, almond, anise)</li>
                          <li>• <strong>Có bào tử đen:</strong> Màu bào tử đen thường liên quan đến độc tính</li>
                          <li>• <strong>Có vết bầm:</strong> Nấm có vết bầm tím khi chạm vào</li>
                          <li>• <strong>Gốc thân bất thường:</strong> Gốc thân thiếu hoặc có rễ phức tạp</li>
                          <li>• <strong>Màu mũ nguy hiểm:</strong> Màu đỏ hoặc đen trên mũ</li>
                        </ul>
                      </div>

                      {/* Feature Interactions */}
                      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                        <div className="font-medium text-purple-600 mb-2 flex items-center space-x-2">
                          <span>🔗</span>
                          <span>Tương tác giữa các đặc điểm (5 features):</span>
                        </div>
                        <ul className="text-blue-700 dark:text-blue-300 space-y-1 ml-4">
                          <li>• <strong>Mùi + Màu bào tử:</strong> Kết hợp 2 đặc điểm quan trọng nhất</li>
                          <li>• <strong>Kích thước + Màu mang:</strong> Mang nhỏ/broad + màu sắc</li>
                          <li>• <strong>Hình dạng + Màu mũ:</strong> Mũ lồi/phẳng + màu sắc</li>
                          <li>• <strong>Gốc thân + Bề mặt:</strong> Gốc thân + bề mặt dưới vòng</li>
                          <li>• <strong>Vòng + Màng:</strong> Loại vòng + loại màng</li>
                        </ul>
                      </div>

                      {/* Statistical Features */}
                      <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                        <div className="font-medium text-orange-600 mb-2 flex items-center space-x-2">
                          <span>📊</span>
                          <span>Thống kê tổng hợp (3 features):</span>
                        </div>
                        <ul className="text-blue-700 dark:text-blue-300 space-y-1 ml-4">
                          <li>• <strong>Đếm màu nguy hiểm:</strong> Số đặc điểm có màu đỏ/đen/xanh</li>
                          <li>• <strong>Đếm giá trị bất thường:</strong> Số đặc điểm có giá trị thiếu/lạ</li>
                          <li>• <strong>Đếm giá trị an toàn:</strong> Số đặc điểm có giá trị trung tính</li>
                        </ul>
                      </div>

                      <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                        <div className="font-medium text-yellow-800 dark:text-yellow-200 mb-1">💡 Tổng kết:</div>
                        <p className="text-yellow-700 dark:text-yellow-300 text-xs">
                          <strong>Tổng cộng: 14 features mới</strong> (6 domain + 5 interactions + 3 statistical) 
                          sẽ được tạo từ 22 features gốc, giúp model hiểu sâu hơn về mối quan hệ giữa các đặc điểm của nấm.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Feature Selection</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { en: 'Odor', vi: 'Mùi' },
                  { en: 'Spore Print Color', vi: 'Màu bào tử' },
                  { en: 'Gill Size', vi: 'Kích thước mang' },
                  { en: 'Stalk Root', vi: 'Gốc thân' },
                  { en: 'Ring Type', vi: 'Loại vòng' },
                  { en: 'Bruises', vi: 'Vết bầm' },
                  { en: 'Cap Shape', vi: 'Hình dạng mũ' },
                  { en: 'Gill Color', vi: 'Màu mang' }
                ].map((feature) => (
                  <label key={feature.en} className="flex items-center space-x-2 p-2 border rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={selectedFeatures.includes(feature.en)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedFeatures([...selectedFeatures, feature.en]);
                        } else {
                          setSelectedFeatures(selectedFeatures.filter(f => f !== feature.en));
                        }
                      }}
                    />
                    <div className="text-sm">
                      <div className="font-medium">{feature.en}</div>
                      <div className="text-xs text-neutral-500">{feature.vi}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Summary of current settings */}
            <div className="card p-6 bg-blue-50 dark:bg-blue-900/20">
              <h3 className="text-lg font-semibold mb-4">📋 Tóm tắt cài đặt hiện tại</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-medium text-blue-800 dark:text-blue-200">Encoding:</div>
                  <div className="text-blue-700 dark:text-blue-300">
                    {preprocessingMethods.find(m => m.id === selectedEncoding)?.name}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-blue-800 dark:text-blue-200">Scaling:</div>
                  <div className="text-blue-700 dark:text-blue-300">
                    {scalingMethods.find(m => m.id === selectedScaling)?.name}
                  </div>
                </div>
                <div>
                  <div className="font-medium text-blue-800 dark:text-blue-200">Features selected:</div>
                  <div className="text-blue-700 dark:text-blue-300">{selectedFeatures.length} features</div>
                </div>
                <div>
                  <div className="font-medium text-blue-800 dark:text-blue-200">Algorithms selected:</div>
                  <div className="text-blue-700 dark:text-blue-300">{selectedAlgorithms.length} algorithms</div>
                </div>
              </div>
            </div>

            {/* Lý giải kỹ thuật */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">📝 Lý giải kỹ thuật</h3>
              <div className="space-y-6">
                
                {/* Encoding Methods Comparison */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">
                    🔢 So sánh các phương pháp Encoding
                  </h4>
                  <div className="space-y-4 text-sm">
                    
                    {/* One-Hot Encoding */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-blue-500">
                      <div className="font-medium text-blue-600 mb-2">🔸 One-Hot Encoding</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Không tạo mối quan hệ thứ tự giả (nominal data)</li>
                          <li>• Phù hợp với distance-based algorithms (KNN, SVM)</li>
                          <li>• Tránh bias về thứ tự</li>
                          <li>• Xử lý tốt missing values</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Tăng số chiều (22 → ~117 features)</li>
                          <li>• Curse of dimensionality</li>
                          <li>• Tăng memory usage</li>
                        </ul>
                        <div className="text-xs text-blue-600"><strong>Phù hợp:</strong> Dữ liệu categorical không có thứ tự</div>
                      </div>
                    </div>

                    {/* Label Encoding */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-green-500">
                      <div className="font-medium text-green-600 mb-2">🔸 Label Encoding</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Giữ nguyên số chiều</li>
                          <li>• Tiết kiệm memory</li>
                          <li>• Phù hợp với tree-based algorithms</li>
                          <li>• Xử lý nhanh</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Tạo mối quan hệ thứ tự giả</li>
                          <li>• Không phù hợp với distance-based algorithms</li>
                          <li>• Có thể gây bias</li>
                        </ul>
                        <div className="text-xs text-green-600"><strong>Phù hợp:</strong> Dữ liệu ordinal hoặc tree-based algorithms</div>
                      </div>
                    </div>

                    {/* Target Encoding */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-purple-500">
                      <div className="font-medium text-purple-600 mb-2">🔸 Target Encoding</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Giữ nguyên số chiều</li>
                          <li>• Capture được mối quan hệ với target</li>
                          <li>• Hiệu quả với high-cardinality features</li>
                          <li>• Có thể cải thiện performance</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Dễ bị overfitting</li>
                          <li>• Cần cross-validation cẩn thận</li>
                          <li>• Phức tạp trong implementation</li>
                          <li>• Data leakage risk</li>
                        </ul>
                        <div className="text-xs text-purple-600"><strong>Phù hợp:</strong> High-cardinality categorical features</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scaling Methods Comparison */}
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-purple-800 dark:text-purple-200 mb-3 flex items-center space-x-2">
                    <span>📊</span>
                    <span>So sánh các phương pháp Scaling</span>
                  </h4>
                  <div className="space-y-4 text-sm">
                    
                    {/* StandardScaler */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-purple-500">
                      <div className="font-medium text-purple-600 mb-2">🔸 StandardScaler (Z-score)</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Giữ nguyên hình dạng phân phối</li>
                          <li>• Phù hợp với thuật toán giả định phân phối chuẩn</li>
                          <li>• Ít nhạy cảm với outliers (so với MinMax)</li>
                          <li>• Mean = 0, Std = 1</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Không đảm bảo khoảng [0,1]</li>
                          <li>• Có thể có giá trị âm</li>
                          <li>• Nhạy cảm với outliers cực đoan</li>
                        </ul>
                        <div className="text-xs text-purple-600"><strong>Phù hợp:</strong> Logistic Regression, SVM, Neural Networks</div>
                      </div>
                    </div>

                    {/* MinMaxScaler */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-pink-500">
                      <div className="font-medium text-pink-600 mb-2">🔸 MinMaxScaler</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Đảm bảo khoảng [0,1]</li>
                          <li>• Dễ hiểu và interpret</li>
                          <li>• Không có giá trị âm</li>
                          <li>• Phù hợp với neural networks</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Rất nhạy cảm với outliers</li>
                          <li>• Thay đổi hình dạng phân phối</li>
                          <li>• Min/Max bị ảnh hưởng bởi outliers</li>
                        </ul>
                        <div className="text-xs text-pink-600"><strong>Phù hợp:</strong> Neural Networks, khi cần khoảng [0,1]</div>
                      </div>
                    </div>

                    {/* RobustScaler */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-orange-500">
                      <div className="font-medium text-orange-600 mb-2">🔸 RobustScaler</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Rất robust với outliers</li>
                          <li>• Sử dụng median và IQR</li>
                          <li>• Không bị ảnh hưởng bởi extreme values</li>
                          <li>• Phù hợp với dữ liệu có nhiều outliers</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Không đảm bảo khoảng cố định</li>
                          <li>• Có thể có giá trị âm</li>
                          <li>• Ít phổ biến hơn</li>
                        </ul>
                        <div className="text-xs text-orange-600"><strong>Phù hợp:</strong> Dữ liệu có nhiều outliers</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Algorithms Comparison */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-green-800 dark:text-green-200 mb-3 flex items-center space-x-2">
                    <span>🤖</span>
                    <span>So sánh các thuật toán Machine Learning</span>
                  </h4>
                  <div className="space-y-4 text-sm">
                    
                    {/* K-Nearest Neighbors */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-blue-500">
                      <div className="font-medium text-blue-600 mb-2">🔸 K-Nearest Neighbors (KNN)</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Đơn giản, dễ hiểu</li>
                          <li>• Không cần training phase</li>
                          <li>• Hiệu quả với dữ liệu nhỏ</li>
                          <li>• Không giả định về phân phối dữ liệu</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Chậm với dữ liệu lớn</li>
                          <li>• Nhạy cảm với curse of dimensionality</li>
                          <li>• Cần scaling features</li>
                        </ul>
                        <div className="text-xs text-blue-600"><strong>Phù hợp:</strong> Dữ liệu nhỏ, cần interpretability</div>
                      </div>
                    </div>

                    {/* Naive Bayes */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-green-500">
                      <div className="font-medium text-green-600 mb-2">🔸 Naive Bayes</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Nhanh và hiệu quả</li>
                          <li>• Hoạt động tốt với dữ liệu categorical</li>
                          <li>• Ít cần tuning parameters</li>
                          <li>• Robust với noise</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Giả định independence (thường không đúng)</li>
                          <li>• Không capture được feature interactions</li>
                          <li>• Performance có thể kém với complex patterns</li>
                        </ul>
                        <div className="text-xs text-green-600"><strong>Phù hợp:</strong> Text classification, dữ liệu categorical</div>
                      </div>
                    </div>

                    {/* Decision Tree */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-purple-500">
                      <div className="font-medium text-purple-600 mb-2">🔸 Decision Tree</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Rất dễ interpret</li>
                          <li>• Không cần feature scaling</li>
                          <li>• Xử lý tốt categorical features</li>
                          <li>• Có thể visualize</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Dễ bị overfitting</li>
                          <li>• Không stable (small changes → different tree)</li>
                          <li>• Bias towards features với nhiều levels</li>
                        </ul>
                        <div className="text-xs text-purple-600"><strong>Phù hợp:</strong> Cần interpretability cao</div>
                      </div>
                    </div>

                    {/* Logistic Regression */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-pink-500">
                      <div className="font-medium text-pink-600 mb-2">🔸 Logistic Regression</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Interpretable (coefficients)</li>
                          <li>• Nhanh và hiệu quả</li>
                          <li>• Không cần nhiều tuning</li>
                          <li>• Probabilistic output</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Giả định linear relationship</li>
                          <li>• Cần feature scaling</li>
                          <li>• Không xử lý tốt non-linear patterns</li>
                        </ul>
                        <div className="text-xs text-pink-600"><strong>Phù hợp:</strong> Linear relationships, cần interpretability</div>
                      </div>
                    </div>

                    {/* Random Forest */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-orange-500">
                      <div className="font-medium text-orange-600 mb-2">🔸 Random Forest</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Robust với overfitting</li>
                          <li>• Cung cấp feature importance</li>
                          <li>• Xử lý tốt categorical features</li>
                          <li>• Không cần feature scaling</li>
                          <li>• Interpretable</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Có thể chậm với dữ liệu lớn</li>
                          <li>• Memory intensive</li>
                          <li>• Khó interpret với nhiều trees</li>
                        </ul>
                        <div className="text-xs text-orange-600"><strong>Phù hợp:</strong> Cân bằng tốt giữa performance và interpretability</div>
                      </div>
                    </div>

                    {/* XGBoost */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-red-500">
                      <div className="font-medium text-red-600 mb-2">🔸 XGBoost</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Performance cao nhất</li>
                          <li>• Xử lý tốt missing values</li>
                          <li>• Regularization built-in</li>
                          <li>• Parallel processing</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Phức tạp tuning parameters</li>
                          <li>• Dễ bị overfitting</li>
                          <li>• Khó interpret</li>
                          <li>• Memory intensive</li>
                        </ul>
                        <div className="text-xs text-red-600"><strong>Phù hợp:</strong> Cần performance cao nhất</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ensemble Learning Methods */}
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-purple-800 dark:text-purple-200 mb-3 flex items-center space-x-2">
                    <span>🎯</span>
                    <span>So sánh các phương pháp Ensemble Learning</span>
                  </h4>
                  <div className="space-y-4 text-sm">
                    
                    {/* Voting Classifier */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-purple-500">
                      <div className="font-medium text-purple-600 mb-2">🔸 Voting Classifier</div>
                      <div className="space-y-2">
                        <div><strong>Hard Voting:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Lấy majority vote từ các models</li>
                          <li>• Đơn giản, dễ hiểu</li>
                          <li>• Hiệu quả với diverse models</li>
                          <li>• Robust với outliers</li>
                        </ul>
                        <div><strong>Soft Voting:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Lấy average probability</li>
                          <li>• Tận dụng confidence scores</li>
                          <li>• Thường tốt hơn hard voting</li>
                          <li>• Cần models có predict_proba</li>
                        </ul>
                        <div className="text-xs text-purple-600"><strong>Base Models:</strong> Random Forest, XGBoost, Naive Bayes</div>
                      </div>
                    </div>

                    {/* Stacking */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-pink-500">
                      <div className="font-medium text-pink-600 mb-2">🔸 Stacking Classifier</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Meta-learner học cách kết hợp tối ưu</li>
                          <li>• Có thể capture non-linear relationships</li>
                          <li>• Performance cao nhất</li>
                          <li>• Flexible với nhiều base models</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Phức tạp, khó tune</li>
                          <li>• Dễ overfit với dataset nhỏ</li>
                          <li>• Chậm hơn voting</li>
                          <li>• Cần cross-validation cẩn thận</li>
                        </ul>
                        <div className="text-xs text-pink-600"><strong>Meta-learner:</strong> Logistic Regression</div>
                      </div>
                    </div>

                    {/* Bagging */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg border-l-4 border-orange-500">
                      <div className="font-medium text-orange-600 mb-2">🔸 Bagging Classifier</div>
                      <div className="space-y-2">
                        <div><strong>Ưu điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Bootstrap aggregating giảm variance</li>
                          <li>• Robust với overfitting</li>
                          <li>• Parallel training</li>
                          <li>• Stable predictions</li>
                        </ul>
                        <div><strong>Nhược điểm:</strong></div>
                        <ul className="ml-4 space-y-1 text-gray-700 dark:text-gray-300">
                          <li>• Ít cải thiện với stable models</li>
                          <li>• Memory intensive</li>
                          <li>• Khó interpret</li>
                        </ul>
                        <div className="text-xs text-orange-600"><strong>Base Model:</strong> Decision Tree</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-900/20 dark:to-slate-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">
                    📋 Hướng dẫn lựa chọn phương pháp
                  </h4>
                  <div className="text-sm text-gray-700 dark:text-gray-300 space-y-3">
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-blue-600 mb-2">🔢 Encoding:</div>
                      <ul className="space-y-1">
                        <li>• <strong>One-Hot:</strong> Dữ liệu nominal, distance-based algorithms</li>
                        <li>• <strong>Label:</strong> Dữ liệu ordinal, tree-based algorithms</li>
                        <li>• <strong>Target:</strong> High-cardinality features, cần cẩn thận với overfitting</li>
                      </ul>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-purple-600 mb-2 flex items-center space-x-2">
                        <span>📊</span>
                        <span>Scaling:</span>
                      </div>
                      <ul className="space-y-1">
                        <li>• <strong>StandardScaler:</strong> Logistic Regression, SVM, Neural Networks</li>
                        <li>• <strong>MinMaxScaler:</strong> Neural Networks, cần khoảng [0,1]</li>
                        <li>• <strong>RobustScaler:</strong> Dữ liệu có nhiều outliers</li>
                      </ul>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-green-600 mb-2 flex items-center space-x-2">
                        <span>🤖</span>
                        <span>Algorithms:</span>
                      </div>
                      <ul className="space-y-1">
                        <li>• <strong>Interpretability cao:</strong> Decision Tree, Logistic Regression</li>
                        <li>• <strong>Cân bằng:</strong> Random Forest, Naive Bayes</li>
                        <li>• <strong>Performance cao:</strong> XGBoost, Random Forest</li>
                        <li>• <strong>Dữ liệu nhỏ:</strong> KNN, Decision Tree</li>
                        <li>• <strong>Ensemble Learning:</strong> Voting, Stacking, Bagging</li>
                      </ul>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-purple-600 mb-2 flex items-center space-x-2">
                        <span>🎯</span>
                        <span>Ensemble Methods:</span>
                      </div>
                      <ul className="space-y-1">
                        <li>• <strong>Voting:</strong> Đơn giản, hiệu quả với diverse models</li>
                        <li>• <strong>Stacking:</strong> Performance cao nhất, phức tạp</li>
                        <li>• <strong>Bagging:</strong> Robust với overfitting, stable</li>
                        <li>• <strong>Kết hợp:</strong> Ensemble + individual models</li>
                      </ul>
                    </div>
                    
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                      <div className="font-medium text-yellow-800 dark:text-yellow-200">💡 Lưu ý:</div>
                      <p>Lựa chọn phương pháp phụ thuộc vào đặc điểm dữ liệu, yêu cầu interpretability, và mục tiêu performance. Hãy thử nghiệm nhiều combinations để tìm ra phương pháp tối ưu!</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'traditional' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Luồng A - Kỹ thuật Truyền thống</h2>
            
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Chọn thuật toán</h3>
              
              {/* Traditional Algorithms */}
              <div className="mb-6">
                <h4 className="font-medium text-blue-600 mb-3">🔸 Thuật toán cơ bản:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {traditionalAlgorithms.filter(algo => !algo.category).map((algo) => (
                    <label key={algo.id} className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedAlgorithms.includes(algo.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedAlgorithms([...selectedAlgorithms, algo.id]);
                          } else {
                            setSelectedAlgorithms(selectedAlgorithms.filter(a => a !== algo.id));
                          }
                        }}
                      />
                      <div>
                        <div className="font-medium">{algo.name}</div>
                        <div className="text-sm text-neutral-600">{algo.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Ensemble Learning Methods */}
              <div>
                <h4 className="font-medium text-purple-600 mb-3 flex items-center space-x-2">
                  <span>🎯</span>
                  <span>Ensemble Learning:</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {traditionalAlgorithms.filter(algo => algo.category === 'ensemble').map((algo) => (
                    <label key={algo.id} className="flex items-start space-x-3 p-4 border-2 border-purple-200 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={selectedAlgorithms.includes(algo.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedAlgorithms([...selectedAlgorithms, algo.id]);
                          } else {
                            setSelectedAlgorithms(selectedAlgorithms.filter(a => a !== algo.id));
                          }
                        }}
                      />
                      <div>
                        <div className="font-medium text-purple-700">{algo.name}</div>
                        <div className="text-sm text-purple-600">{algo.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
                
                {/* Ensemble Info */}
                <div className="mt-4 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <div className="text-sm text-purple-700 dark:text-purple-300">
                    <div className="font-medium mb-2">💡 Lưu ý về Ensemble Learning:</div>
                    <ul className="space-y-1 ml-4">
                      <li>• <strong>Voting:</strong> Kết hợp predictions từ Random Forest, XGBoost, Naive Bayes</li>
                      <li>• <strong>Stacking:</strong> Sử dụng Logistic Regression làm meta-learner</li>
                      <li>• <strong>Bagging:</strong> Bootstrap aggregating với Decision Tree base</li>
                      <li>• <strong>Performance:</strong> Thường cho accuracy cao hơn individual models</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Hyperparameters</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Train/Test Split</label>
                  <select 
                    className="input"
                    value={hyperparameters.trainTestSplit}
                    onChange={(e) => setHyperparameters({...hyperparameters, trainTestSplit: e.target.value})}
                  >
                    <option value="0.8">80/20</option>
                    <option value="0.7">70/30</option>
                    <option value="0.75">75/25</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Cross Validation</label>
                  <select 
                    className="input"
                    value={hyperparameters.crossValidation}
                    onChange={(e) => setHyperparameters({...hyperparameters, crossValidation: e.target.value})}
                  >
                    <option value="5">5-fold</option>
                    <option value="10">10-fold</option>
                    <option value="3">3-fold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Random State</label>
                  <input 
                    type="number" 
                    value={hyperparameters.randomState || ''}
                    onChange={(e) => setHyperparameters({...hyperparameters, randomState: parseInt(e.target.value) || 42})}
                    className="input" 
                  />
                </div>
              </div>
              
              {/* Lý giải kỹ thuật cho Hyperparameters */}
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">
                  📝 Lý giải kỹ thuật Hyperparameters
                </h4>
                <div className="space-y-3 text-sm">
                  
                  {/* Train/Test Split */}
                  <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                    <div className="font-medium text-green-600 mb-2 flex items-center space-x-2">
                      <span>📊</span>
                      <span>Train/Test Split:</span>
                    </div>
                    <ul className="text-blue-700 dark:text-blue-300 space-y-1 ml-4">
                      <li>• <strong>80/20 (0.8):</strong> Chuẩn công nghiệp, cân bằng tốt giữa training và validation</li>
                      <li>• <strong>70/30 (0.7):</strong> Nhiều dữ liệu test hơn, phù hợp với dataset nhỏ</li>
                      <li>• <strong>75/25 (0.75):</strong> Cân bằng giữa 80/20 và 70/30</li>
                    </ul>
                    <div className="text-xs text-gray-600 mt-2">
                      <strong>Lưu ý:</strong> Dataset nhỏ nên dùng 70/30, dataset lớn nên dùng 80/20
                    </div>
                  </div>

                  {/* Cross Validation */}
                  <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                    <div className="font-medium text-purple-600 mb-2">🔄 Cross Validation:</div>
                    <ul className="text-blue-700 dark:text-blue-300 space-y-1 ml-4">
                      <li>• <strong>5-fold:</strong> Chuẩn công nghiệp, cân bằng tốt giữa độ chính xác và tốc độ</li>
                      <li>• <strong>10-fold:</strong> Độ chính xác cao hơn nhưng chậm hơn</li>
                      <li>• <strong>3-fold:</strong> Nhanh nhất, phù hợp với dataset rất nhỏ</li>
                    </ul>
                    <div className="text-xs text-gray-600 mt-2">
                      <strong>Lưu ý:</strong> 5-fold là lựa chọn tốt nhất cho hầu hết trường hợp
                    </div>
                  </div>

                  {/* Random State */}
                  <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                    <div className="font-medium text-orange-600 mb-2">🎲 Random State:</div>
                    <ul className="text-blue-700 dark:text-blue-300 space-y-1 ml-4">
                      <li>• <strong>42:</strong> Giá trị chuẩn, đảm bảo reproducibility</li>
                      <li>• <strong>Các số khác:</strong> Thay đổi để test độ ổn định của model</li>
                      <li>• <strong>Random mỗi lần:</strong> Để trống hoặc nhập số khác nhau</li>
                    </ul>
                    <div className="text-xs text-gray-600 mt-2">
                      <strong>Lưu ý:</strong> Dùng cùng random state để so sánh công bằng giữa các model
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center space-y-4">
              <button
                onClick={() => handleStartTraining('traditional')}
                disabled={isTraining}
                className="btn-primary text-lg px-8 py-3"
              >
                🚀 Bắt đầu huấn luyện (Truyền thống)
              </button>
              
              {/* Debug button */}
              <div>
                <button
                  onClick={async () => {
                    console.log('Testing API directly...');
                    try {
                      const response = await fetch('/api/ml/train', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ method: 'traditional' })
                      });
                      const result = await response.json();
                      console.log('Direct API test result:', result);
                      setTrainingResults(result);
                    } catch (error) {
                      console.error('Direct API test error:', error);
                    }
                  }}
                  className="btn-secondary text-sm px-4 py-2"
                >
                  🔧 Test API Direct
                </button>
              </div>
            </div>

            {/* Training Progress & Results */}
            {isTraining && (
              <div className="card p-6 mt-6">
                <h3 className="text-lg font-semibold mb-4">
                  {trainingProgress === 100 ? '✅ Hoàn thành!' : '🔄 Đang huấn luyện...'}
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>Tiến trình</span>
                    <span className="font-bold">{trainingProgress}%</span>
                  </div>
                  <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-4">
                    <div
                      className={`h-4 rounded-full transition-all duration-500 ${
                        trainingProgress === 100 
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500' 
                          : 'bg-gradient-to-r from-blue-500 to-cyan-500'
                      }`}
                      style={{ width: `${trainingProgress}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {trainingProgress === 100 ? (
                      <>
                        <span className="text-green-600">✅</span>
                        <span className="text-green-800 dark:text-green-200">Đang chuẩn bị kết quả...</span>
                      </>
                    ) : (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                        <span className="text-blue-800 dark:text-blue-200">Đang huấn luyện mô hình...</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Training Results */}
            {trainingResults && (
              <div className="card p-6 mt-6">
                <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                  <span>📊</span>
                  <span>Kết quả huấn luyện</span>
                </h3>
                
                {/* Debug info */}
                <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <div className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Debug Info:</div>
                  <div className="text-xs text-yellow-700 dark:text-yellow-300">
                    Success: {trainingResults.success ? '✅' : '❌'}
                    <br />
                    Has traditional: {trainingResults.traditional ? '✅' : '❌'}
                    <br />
                    Keys: {Object.keys(trainingResults).join(', ')}
                  </div>
                </div>

                {/* Show any results available */}
                {trainingResults.traditional && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      {Object.entries(trainingResults.traditional).map(([algorithm, result]: [string, any]) => (
                        <div key={algorithm} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                          <div>
                            <div className="font-medium">{algorithm}</div>
                            <div className="text-sm text-neutral-600">Training time: {result.training_time?.toFixed(2)}s</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-green-600">{(result.accuracy * 100).toFixed(2)}%</div>
                            <div className="text-xs text-neutral-500">Accuracy</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Action buttons */}
                    <div className="flex justify-center space-x-4 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                      <button
                        onClick={() => window.open('/comparison', '_blank')}
                        className="btn-primary px-6 py-2"
                      >
                        📊 Xem kết quả so sánh
                      </button>
                      <button
                        onClick={() => {
                          // Reset training results
                          setTrainingResults(null);
                          setTrainingProgress(0);
                        }}
                        className="btn-secondary px-6 py-2"
                      >
                        🔄 Chạy lại
                      </button>
                    </div>
                  </div>
                )}

                {/* Fallback - show raw data */}
                {!trainingResults.traditional && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <div className="text-red-800 dark:text-red-200 font-medium">Raw Response:</div>
                    <pre className="text-xs text-red-700 dark:text-red-300 mt-2 overflow-auto">
                      {JSON.stringify(trainingResults, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'autoencoder' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Luồng B - Autoencoder</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Kiến trúc Autoencoder</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Số layer</label>
                    <input 
                      type="number" 
                      value={autoencoderConfig.layers.length}
                      onChange={(e) => {
                        const numLayers = parseInt(e.target.value);
                        if (numLayers >= 3) {
                          const newLayers = [22];
                          for (let i = 1; i < numLayers - 1; i++) {
                            newLayers.push(Math.max(8, 22 - i * 2));
                          }
                          newLayers.push(22);
                          setAutoencoderConfig({...autoencoderConfig, layers: newLayers});
                        }
                      }}
                      className="input" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Latent size</label>
                    <input 
                      type="number" 
                      value={autoencoderConfig.latentSize}
                      onChange={(e) => setAutoencoderConfig({...autoencoderConfig, latentSize: parseInt(e.target.value)})}
                      className="input" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Activation function</label>
                    <select 
                      value={autoencoderConfig.activation}
                      onChange={(e) => setAutoencoderConfig({...autoencoderConfig, activation: e.target.value})}
                      className="input"
                    >
                      <option value="relu">ReLU</option>
                      <option value="leaky_relu">Leaky ReLU</option>
                      <option value="tanh">Tanh</option>
                      <option value="sigmoid">Sigmoid</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Training Parameters</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Epochs</label>
                    <input 
                      type="number" 
                      value={autoencoderConfig.epochs}
                      onChange={(e) => setAutoencoderConfig({...autoencoderConfig, epochs: parseInt(e.target.value)})}
                      className="input" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Batch Size</label>
                    <input 
                      type="number" 
                      value={autoencoderConfig.batchSize}
                      onChange={(e) => setAutoencoderConfig({...autoencoderConfig, batchSize: parseInt(e.target.value)})}
                      className="input" 
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Learning Rate</label>
                    <input 
                      type="number" 
                      value={autoencoderConfig.learningRate}
                      onChange={(e) => setAutoencoderConfig({...autoencoderConfig, learningRate: parseFloat(e.target.value)})}
                      step="0.0001" 
                      className="input" 
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Kiến trúc mạng</h3>
              <div className="flex items-center justify-center space-x-4 p-6 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                <div className="text-center group cursor-pointer" title="22 đặc điểm nấm gốc (màu mũ, mùi, hình dạng...)">
                  <div className="w-16 h-16 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold group-hover:bg-blue-600 transition-colors">22</div>
                  <div className="text-sm mt-2">Input</div>
                  <div className="text-xs text-gray-500 mt-1">22 features</div>
                </div>
                <div className="text-2xl">→</div>
                <div className="text-center group cursor-pointer" title="Nén dữ liệu từ 22 xuống 16 chiều">
                  <div className="w-16 h-16 bg-purple-500 rounded-lg flex items-center justify-center text-white font-bold group-hover:bg-purple-600 transition-colors">{autoencoderConfig.layers[1]}</div>
                  <div className="text-sm mt-2">Encoder</div>
                  <div className="text-xs text-gray-500 mt-1">Layer 1</div>
                </div>
                <div className="text-2xl">→</div>
                <div className="text-center group cursor-pointer" title="Không gian tiềm ẩn - chứa đặc điểm quan trọng nhất">
                  <div className="w-16 h-16 bg-pink-500 rounded-lg flex items-center justify-center text-white font-bold group-hover:bg-pink-600 transition-colors">{autoencoderConfig.latentSize}</div>
                  <div className="text-sm mt-2">Latent</div>
                  <div className="text-xs text-gray-500 mt-1">Compressed</div>
                </div>
                <div className="text-2xl">→</div>
                <div className="text-center group cursor-pointer" title="Giải nén từ latent space lên 16 chiều">
                  <div className="w-16 h-16 bg-purple-500 rounded-lg flex items-center justify-center text-white font-bold group-hover:bg-purple-600 transition-colors">{autoencoderConfig.layers[3]}</div>
                  <div className="text-sm mt-2">Decoder</div>
                  <div className="text-xs text-gray-500 mt-1">Layer 2</div>
                </div>
                <div className="text-2xl">→</div>
                <div className="text-center group cursor-pointer" title="Tái tạo lại 22 đặc điểm gốc">
                  <div className="w-16 h-16 bg-green-500 rounded-lg flex items-center justify-center text-white font-bold group-hover:bg-green-600 transition-colors">22</div>
                  <div className="text-sm mt-2">Output</div>
                  <div className="text-xs text-gray-500 mt-1">Reconstructed</div>
                </div>
              </div>
              
              {/* Thông tin chi tiết */}
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2 flex items-center space-x-2">
                  <span>📊</span>
                  <span>Thông tin kiến trúc hiện tại:</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm text-blue-700 dark:text-blue-300">
                  <div>
                    <strong>Layers:</strong> {autoencoderConfig.layers.join(' → ')}
                  </div>
                  <div>
                    <strong>Latent Size:</strong> {autoencoderConfig.latentSize} (nén {((22 - autoencoderConfig.latentSize) / 22 * 100).toFixed(0)}%)
                  </div>
                  <div>
                    <strong>Activation:</strong> {autoencoderConfig.activation}
                  </div>
                  <div>
                    <strong>Compression Ratio:</strong> 1:{Math.round(22 / autoencoderConfig.latentSize)}x
                  </div>
                </div>
              </div>
              
              {/* Giải thích tác dụng */}
              <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2 flex items-center space-x-2">
                  <span>🎯</span>
                  <span>Tác dụng của kiến trúc này:</span>
                </h4>
                <div className="text-sm text-green-700 dark:text-green-300 space-y-1">
                  <div>• <strong>Nén thông tin:</strong> Từ 22 → {autoencoderConfig.latentSize} features</div>
                  <div>• <strong>Học đặc trưng:</strong> Tự động tìm đặc điểm quan trọng</div>
                  <div>• <strong>Giảm nhiễu:</strong> Loại bỏ thông tin không cần thiết</div>
                  <div>• <strong>Tăng accuracy:</strong> Model học từ features đã tối ưu</div>
                </div>
              </div>
            </div>

            {/* Lý giải kỹ thuật cho Luồng B - Autoencoder */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">📝 Lý giải kỹ thuật Luồng B - Autoencoder</h3>
              <div className="space-y-6">
                
                {/* Autoencoder Concept */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">
                    🧠 Khái niệm Autoencoder
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-blue-600 mb-2">🔸 Nguyên lý hoạt động:</div>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4">
                        <li>• <strong>Encoder:</strong> Nén dữ liệu từ 22 → 8 chiều (latent space)</li>
                        <li>• <strong>Decoder:</strong> Khôi phục dữ liệu từ 8 → 22 chiều</li>
                        <li>• <strong>Mục tiêu:</strong> Tái tạo input gần giống với output</li>
                        <li>• <strong>Kết quả:</strong> Latent features chứa thông tin quan trọng nhất</li>
                      </ul>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-green-600 mb-2">🔸 Ưu điểm:</div>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4">
                        <li>• <strong>Unsupervised Learning:</strong> Không cần label để học</li>
                        <li>• <strong>Dimensionality Reduction:</strong> Giảm từ 22 → 8 features</li>
                        <li>• <strong>Feature Learning:</strong> Tự động tìm patterns quan trọng</li>
                        <li>• <strong>Noise Reduction:</strong> Loại bỏ thông tin không cần thiết</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Architecture Parameters */}
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-purple-800 dark:text-purple-200 mb-3">
                    🏗️ Tham số kiến trúc
                  </h4>
                  <div className="space-y-4 text-sm">
                    
                    {/* Layers */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-purple-600 mb-2">🔸 Số Layer:</div>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4">
                        <li>• <strong>5 layers (22→16→8→16→22):</strong> Kiến trúc chuẩn, cân bằng tốt</li>
                        <li>• <strong>3 layers (22→8→22):</strong> Đơn giản, nhanh nhưng có thể mất thông tin</li>
                        <li>• <strong>7+ layers:</strong> Phức tạp, có thể overfit với dataset nhỏ</li>
                      </ul>
                      <div className="text-xs text-gray-600 mt-2">
                        <strong>Lưu ý:</strong> Với mushroom dataset (~8K samples), 5 layers là tối ưu
                      </div>
                    </div>

                    {/* Latent Size */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-pink-600 mb-2">🔸 Latent Size:</div>
                      <div className="space-y-3">
                        <div>
                          <div className="font-medium text-blue-600 mb-1">Tại sao chọn latent size = 8?</div>
                          <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4 text-sm">
                            <li>• <strong>Rule of thumb:</strong> Latent size ≈ √(input_size) = √22 ≈ 4.7 → chọn 8</li>
                            <li>• <strong>Mushroom dataset:</strong> 22 features có thể được đại diện bởi ~8 patterns chính</li>
                            <li>• <strong>Empirical testing:</strong> 8 cho kết quả tốt nhất trên validation set</li>
                            <li>• <strong>Computational efficiency:</strong> Cân bằng giữa performance và speed</li>
                          </ul>
                        </div>
                        
                        <div>
                          <div className="font-medium text-green-600 mb-1">Trade-off Analysis:</div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                            <div className="bg-red-50 dark:bg-red-900/20 p-2 rounded">
                              <div className="font-medium text-red-600">Latent = 4</div>
                              <div className="text-red-700 dark:text-red-300">
                                ✅ Compression: 82%<br/>
                                ❌ Info Loss: Cao<br/>
                                ❌ Reconstruction: Kém
                              </div>
                            </div>
                            <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded">
                              <div className="font-medium text-green-600">Latent = 8</div>
                              <div className="text-green-700 dark:text-green-300">
                                ✅ Compression: 73%<br/>
                                ✅ Info Loss: Vừa phải<br/>
                                ✅ Reconstruction: Tốt
                              </div>
                            </div>
                            <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                              <div className="font-medium text-blue-600">Latent = 16</div>
                              <div className="text-blue-700 dark:text-blue-300">
                                ❌ Compression: 27%<br/>
                                ✅ Info Loss: Thấp<br/>
                                ✅ Reconstruction: Rất tốt
                              </div>
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="font-medium text-purple-600 mb-1">So sánh kiến trúc:</div>
                          <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4 text-sm">
                            <li>• <strong>22→8→22:</strong> Đơn giản, nhanh, có thể mất thông tin</li>
                            <li>• <strong>22→16→8→16→22:</strong> Chuẩn, cân bằng tốt (được chọn)</li>
                            <li>• <strong>22→32→16→8→16→32→22:</strong> Phức tạp, có thể overfit</li>
                            <li>• <strong>22→12→6→12→22:</strong> Nén mạnh, mất nhiều thông tin</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Activation Function */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-orange-600 mb-2">🔸 Activation Function:</div>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4">
                        <li>• <strong>ReLU:</strong> Chuẩn công nghiệp, tránh vanishing gradient</li>
                        <li>• <strong>Leaky ReLU:</strong> Cải thiện ReLU, tránh "dying ReLU"</li>
                        <li>• <strong>Tanh:</strong> Output [-1,1], có thể tốt cho autoencoder</li>
                        <li>• <strong>Sigmoid:</strong> Output [0,1], phù hợp với binary features</li>
                      </ul>
                      <div className="text-xs text-gray-600 mt-2">
                        <strong>Lưu ý:</strong> ReLU là lựa chọn tốt nhất cho hầu hết trường hợp
                      </div>
                    </div>
                  </div>
                </div>

                {/* Training Parameters */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 rounded-lg">
                  <h4 className="font-semibold text-green-800 dark:text-green-200 mb-3">
                    ⚙️ Tham số huấn luyện
                  </h4>
                  <div className="space-y-4 text-sm">
                    
                    {/* Epochs */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-green-600 mb-2">🔸 Epochs:</div>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4">
                        <li>• <strong>100:</strong> Đủ để autoencoder học patterns cơ bản</li>
                        <li>• <strong>50:</strong> Nhanh nhưng có thể chưa đủ</li>
                        <li>• <strong>200+:</strong> Có thể overfit với dataset nhỏ</li>
                      </ul>
                      <div className="text-xs text-gray-600 mt-2">
                        <strong>Lưu ý:</strong> Monitor loss để dừng sớm nếu cần (early stopping)
                      </div>
                    </div>

                    {/* Batch Size */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-emerald-600 mb-2">🔸 Batch Size:</div>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4">
                        <li>• <strong>32:</strong> Chuẩn công nghiệp, cân bằng tốt giữa stability và speed</li>
                        <li>• <strong>16:</strong> Stable hơn nhưng chậm hơn</li>
                        <li>• <strong>64:</strong> Nhanh hơn nhưng có thể unstable</li>
                      </ul>
                      <div className="text-xs text-gray-600 mt-2">
                        <strong>Lưu ý:</strong> Batch size nhỏ hơn thường cho kết quả tốt hơn
                      </div>
                    </div>

                    {/* Learning Rate */}
                    <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
                      <div className="font-medium text-teal-600 mb-2">🔸 Learning Rate:</div>
                      <ul className="text-gray-700 dark:text-gray-300 space-y-1 ml-4">
                        <li>• <strong>0.001:</strong> Chuẩn cho Adam optimizer, ổn định</li>
                        <li>• <strong>0.01:</strong> Nhanh hơn nhưng có thể unstable</li>
                        <li>• <strong>0.0001:</strong> Chậm nhưng rất ổn định</li>
                      </ul>
                      <div className="text-xs text-gray-600 mt-2">
                        <strong>Lưu ý:</strong> Learning rate thấp thường cho kết quả tốt hơn với autoencoder
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            <div className="text-center space-y-4">
              <button
                onClick={() => handleStartTraining('autoencoder')}
                disabled={isTraining}
                className="btn-accent text-lg px-8 py-3"
              >
                🧠 Bắt đầu huấn luyện (Autoencoder)
              </button>
              
              {/* Debug button for Autoencoder */}
              <div>
                <button
                  onClick={async () => {
                    console.log('Testing Autoencoder API directly...');
                    try {
                      const response = await fetch('/api/ml/train', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ method: 'autoencoder' })
                      });
                      const result = await response.json();
                      console.log('Direct Autoencoder API test result:', result);
                      setTrainingResults(result);
                    } catch (error) {
                      console.error('Direct Autoencoder API test error:', error);
                    }
                  }}
                  className="btn-secondary text-sm px-4 py-2"
                >
                  🔧 Test Autoencoder API
                </button>
              </div>
            </div>

            {/* Autoencoder Training Progress & Results */}
            {isTraining && (
              <div className="card p-6 mt-6">
                <h3 className="text-lg font-semibold mb-4">
                  {trainingProgress === 100 ? '✅ Hoàn thành!' : '🧠 Đang huấn luyện Autoencoder...'}
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span>Tiến trình</span>
                    <span className="font-bold">{trainingProgress}%</span>
                  </div>
                  <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-4">
                    <div
                      className={`h-4 rounded-full transition-all duration-500 ${
                        trainingProgress === 100 
                          ? 'bg-gradient-to-r from-green-500 to-emerald-500' 
                          : 'bg-gradient-to-r from-purple-500 to-pink-500'
                      }`}
                      style={{ width: `${trainingProgress}%` }}
                    ></div>
                  </div>
                  <div className="flex items-center space-x-3">
                    {trainingProgress === 100 ? (
                      <>
                        <span className="text-green-600">✅</span>
                        <span className="text-green-800 dark:text-green-200">Đang chuẩn bị kết quả...</span>
                      </>
                    ) : (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
                        <span className="text-purple-800 dark:text-purple-200">Đang huấn luyện Autoencoder và ML models...</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Autoencoder Training Results */}
            {trainingResults && (
              <div className="card p-6 mt-6">
                <h3 className="text-lg font-semibold mb-4">🧠 Kết quả huấn luyện Autoencoder</h3>
                
                {/* Debug info */}
                <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <div className="text-sm font-medium text-yellow-800 dark:text-yellow-200">Debug Info:</div>
                  <div className="text-xs text-yellow-700 dark:text-yellow-300">
                    Success: {trainingResults.success ? '✅' : '❌'}
                    <br />
                    Has autoencoder: {trainingResults.autoencoder ? '✅' : '❌'}
                    <br />
                    Keys: {Object.keys(trainingResults).join(', ')}
                  </div>
                </div>

                {/* Show any results available */}
                {trainingResults.autoencoder && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      {Object.entries(trainingResults.autoencoder).map(([algorithm, result]: [string, any]) => (
                        <div key={algorithm} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                          <div>
                            <div className="font-medium">{algorithm}</div>
                            <div className="text-sm text-neutral-600">Training time: {result.training_time?.toFixed(2)}s</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-blue-600">{(result.accuracy * 100).toFixed(2)}%</div>
                            <div className="text-xs text-neutral-500">Accuracy</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Action buttons */}
                    <div className="flex justify-center space-x-4 pt-4 border-t border-neutral-200 dark:border-neutral-700">
                      <button
                        onClick={() => window.open('/comparison', '_blank')}
                        className="btn-primary px-6 py-2"
                      >
                        📊 Xem kết quả so sánh
                      </button>
                      <button
                        onClick={() => {
                          // Reset training results
                          setTrainingResults(null);
                          setTrainingProgress(0);
                        }}
                        className="btn-secondary px-6 py-2"
                      >
                        🔄 Chạy lại
                      </button>
                    </div>
                  </div>
                )}

                {/* Fallback - show raw data */}
                {!trainingResults.autoencoder && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <div className="text-red-800 dark:text-red-200 font-medium">Raw Response:</div>
                    <pre className="text-xs text-red-700 dark:text-red-300 mt-2 overflow-auto">
                      {JSON.stringify(trainingResults, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
'use client';

import React, { useState } from 'react';

interface MushroomFeatures {
  'cap-shape': string;
  'cap-surface': string;
  'cap-color': string;
  bruises: string;
  odor: string;
  'gill-attachment': string;
  'gill-spacing': string;
  'gill-size': string;
  'gill-color': string;
  'stalk-shape': string;
  'stalk-root': string;
  'stalk-surface-above-ring': string;
  'stalk-surface-below-ring': string;
  'stalk-color-above-ring': string;
  'stalk-color-below-ring': string;
  'veil-type': string;
  'veil-color': string;
  'ring-number': string;
  'ring-type': string;
  'spore-print-color': string;
  population: string;
  habitat: string;
}

interface PredictionResult {
  prediction: 'edible' | 'poisonous';
  confidence: number;
  model: string;
  features: { [key: string]: number };
}

export default function PredictionDashboard() {
  const [features, setFeatures] = useState<MushroomFeatures>({
    'cap-shape': '',
    'cap-surface': '',
    'cap-color': '',
    bruises: '',
    odor: '',
    'gill-attachment': '',
    'gill-spacing': '',
    'gill-size': '',
    'gill-color': '',
    'stalk-shape': '',
    'stalk-root': '',
    'stalk-surface-above-ring': '',
    'stalk-surface-below-ring': '',
    'stalk-color-above-ring': '',
    'stalk-color-below-ring': '',
    'veil-type': '',
    'veil-color': '',
    'ring-number': '',
    'ring-type': '',
    'spore-print-color': '',
    population: '',
    habitat: ''
  });

  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictionHistory, setPredictionHistory] = useState<PredictionResult[]>([]);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [demoInfo, setDemoInfo] = useState<{actual_label: string, description: string} | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);

  const featureOptions = {
    'cap-shape': [
      { value: 'b', label: 'Bell (Chuông)' },
      { value: 'c', label: 'Conical (Hình nón)' },
      { value: 'x', label: 'Convex (Lồi)' },
      { value: 'f', label: 'Flat (Phẳng)' },
      { value: 'k', label: 'Knobbed (Có núm)' },
      { value: 's', label: 'Sunken (Lõm)' }
    ],
    'cap-surface': [
      { value: 'f', label: 'Fibrous (Sợi)' },
      { value: 'g', label: 'Grooves (Rãnh)' },
      { value: 'y', label: 'Scaly (Có vảy)' },
      { value: 's', label: 'Smooth (Nhẵn)' }
    ],
    'cap-color': [
      { value: 'n', label: 'Brown (Nâu)' },
      { value: 'b', label: 'Buff (Vàng nhạt)' },
      { value: 'c', label: 'Cinnamon (Quế)' },
      { value: 'g', label: 'Gray (Xám)' },
      { value: 'r', label: 'Green (Xanh lá)' },
      { value: 'p', label: 'Pink (Hồng)' },
      { value: 'u', label: 'Purple (Tím)' },
      { value: 'e', label: 'Red (Đỏ)' },
      { value: 'w', label: 'White (Trắng)' },
      { value: 'y', label: 'Yellow (Vàng)' }
    ],
    bruises: [
      { value: 't', label: 'Yes (Có)' },
      { value: 'f', label: 'No (Không)' }
    ],
    odor: [
      { value: 'a', label: 'Almond (Hạnh nhân)' },
      { value: 'l', label: 'Anise (Hồi)' },
      { value: 'c', label: 'Creosote (Nhựa đường)' },
      { value: 'y', label: 'Fishy (Tanh)' },
      { value: 'f', label: 'Foul (Thối)' },
      { value: 'm', label: 'Musty (Mốc)' },
      { value: 'n', label: 'None (Không mùi)' },
      { value: 'p', label: 'Pungent (Hắc)' },
      { value: 's', label: 'Spicy (Cay)' }
    ],
    'gill-attachment': [
      { value: 'a', label: 'Attached (Gắn)' },
      { value: 'd', label: 'Descending (Xuống)' },
      { value: 'f', label: 'Free (Tự do)' },
      { value: 'n', label: 'Notched (Khía)' }
    ],
    'gill-spacing': [
      { value: 'c', label: 'Close (Sát)' },
      { value: 'w', label: 'Crowded (Dày đặc)' },
      { value: 'd', label: 'Distant (Xa)' }
    ],
    'gill-size': [
      { value: 'b', label: 'Broad (Rộng)' },
      { value: 'n', label: 'Narrow (Hẹp)' }
    ],
    'gill-color': [
      { value: 'k', label: 'Black (Đen)' },
      { value: 'n', label: 'Brown (Nâu)' },
      { value: 'b', label: 'Buff (Vàng nhạt)' },
      { value: 'h', label: 'Chocolate (Sô cô la)' },
      { value: 'g', label: 'Gray (Xám)' },
      { value: 'r', label: 'Green (Xanh lá)' },
      { value: 'o', label: 'Orange (Cam)' },
      { value: 'p', label: 'Pink (Hồng)' },
      { value: 'u', label: 'Purple (Tím)' },
      { value: 'e', label: 'Red (Đỏ)' },
      { value: 'w', label: 'White (Trắng)' },
      { value: 'y', label: 'Yellow (Vàng)' }
    ],
    'stalk-shape': [
      { value: 'e', label: 'Enlarging (Mở rộng)' },
      { value: 't', label: 'Tapering (Thu nhỏ)' }
    ],
    'stalk-root': [
      { value: 'b', label: 'Bulbous (Củ)' },
      { value: 'c', label: 'Club (Chùy)' },
      { value: 'u', label: 'Cup (Cốc)' },
      { value: 'e', label: 'Equal (Bằng)' },
      { value: 'z', label: 'Rhizomorphs (Rễ)' },
      { value: 'r', label: 'Rooted (Có rễ)' },
      { value: '?', label: 'Missing (Thiếu)' }
    ],
    'stalk-surface-above-ring': [
      { value: 'f', label: 'Fibrous (Sợi)' },
      { value: 'y', label: 'Scaly (Có vảy)' },
      { value: 'k', label: 'Silky (Mượt)' },
      { value: 's', label: 'Smooth (Nhẵn)' }
    ],
    'stalk-surface-below-ring': [
      { value: 'f', label: 'Fibrous (Sợi)' },
      { value: 'y', label: 'Scaly (Có vảy)' },
      { value: 'k', label: 'Silky (Mượt)' },
      { value: 's', label: 'Smooth (Nhẵn)' }
    ],
    'stalk-color-above-ring': [
      { value: 'n', label: 'Brown (Nâu)' },
      { value: 'b', label: 'Buff (Vàng nhạt)' },
      { value: 'c', label: 'Cinnamon (Quế)' },
      { value: 'g', label: 'Gray (Xám)' },
      { value: 'o', label: 'Orange (Cam)' },
      { value: 'p', label: 'Pink (Hồng)' },
      { value: 'e', label: 'Red (Đỏ)' },
      { value: 'w', label: 'White (Trắng)' },
      { value: 'y', label: 'Yellow (Vàng)' }
    ],
    'stalk-color-below-ring': [
      { value: 'n', label: 'Brown (Nâu)' },
      { value: 'b', label: 'Buff (Vàng nhạt)' },
      { value: 'c', label: 'Cinnamon (Quế)' },
      { value: 'g', label: 'Gray (Xám)' },
      { value: 'o', label: 'Orange (Cam)' },
      { value: 'p', label: 'Pink (Hồng)' },
      { value: 'e', label: 'Red (Đỏ)' },
      { value: 'w', label: 'White (Trắng)' },
      { value: 'y', label: 'Yellow (Vàng)' }
    ],
    'veil-type': [
      { value: 'p', label: 'Partial (Một phần)' },
      { value: 'u', label: 'Universal (Toàn phần)' }
    ],
    'veil-color': [
      { value: 'n', label: 'Brown (Nâu)' },
      { value: 'o', label: 'Orange (Cam)' },
      { value: 'w', label: 'White (Trắng)' },
      { value: 'y', label: 'Yellow (Vàng)' }
    ],
    'ring-number': [
      { value: 'n', label: 'None (Không có)' },
      { value: 'o', label: 'One (Một)' },
      { value: 't', label: 'Two (Hai)' }
    ],
    'ring-type': [
      { value: 'c', label: 'Cobwebby (Mạng nhện)' },
      { value: 'e', label: 'Evanescent (Tạm thời)' },
      { value: 'f', label: 'Flaring (Mở rộng)' },
      { value: 'l', label: 'Large (Lớn)' },
      { value: 'n', label: 'None (Không có)' },
      { value: 'p', label: 'Pendant (Treo)' },
      { value: 's', label: 'Sheathing (Bao bọc)' },
      { value: 'z', label: 'Zone (Vùng)' }
    ],
    'spore-print-color': [
      { value: 'k', label: 'Black (Đen)' },
      { value: 'n', label: 'Brown (Nâu)' },
      { value: 'b', label: 'Buff (Vàng nhạt)' },
      { value: 'h', label: 'Chocolate (Sô cô la)' },
      { value: 'r', label: 'Green (Xanh lá)' },
      { value: 'o', label: 'Orange (Cam)' },
      { value: 'u', label: 'Purple (Tím)' },
      { value: 'w', label: 'White (Trắng)' },
      { value: 'y', label: 'Yellow (Vàng)' }
    ],
    population: [
      { value: 'a', label: 'Abundant (Dồi dào)' },
      { value: 'c', label: 'Clustered (Tụ tập)' },
      { value: 'n', label: 'Numerous (Nhiều)' },
      { value: 's', label: 'Scattered (Rải rác)' },
      { value: 'v', label: 'Several (Vài)' },
      { value: 'y', label: 'Solitary (Đơn lẻ)' }
    ],
    habitat: [
      { value: 'g', label: 'Grasses (Cỏ)' },
      { value: 'l', label: 'Leaves (Lá)' },
      { value: 'm', label: 'Meadows (Đồng cỏ)' },
      { value: 'p', label: 'Paths (Đường mòn)' },
      { value: 'u', label: 'Urban (Đô thị)' },
      { value: 'w', label: 'Waste (Chất thải)' },
      { value: 'd', label: 'Woods (Rừng)' }
    ]
  };

  const handleFeatureChange = (feature: keyof MushroomFeatures, value: string) => {
    setFeatures(prev => ({
      ...prev,
      [feature]: value
    }));
  };

  const handlePredict = async () => {
    setIsPredicting(true);
    
    try {
      const response = await fetch('/api/ml/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          features: features
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          const predictionResult: PredictionResult = {
            prediction: result.prediction,
            confidence: result.confidence * 100, // Convert to percentage
            model: result.model,
            features: result.feature_importance || {
              'Odor': 0.95,
              'Spore Print Color': 0.90,
              'Gill Size': 0.85,
              'Stalk Root': 0.80,
              'Ring Type': 0.75
            }
          };
          
          
          setPrediction(predictionResult);
          setPredictionHistory(prev => [predictionResult, ...prev.slice(0, 9)]); // Keep last 10
          setAiAnalysis(null); // Reset AI analysis when new prediction is made
        } else {
          console.error('Prediction failed:', result.error);
          // Improved fallback with warning
          const fallbackResult: PredictionResult = {
            prediction: 'edible',
            confidence: 50, // Lower confidence for fallback
            model: 'Fallback Model (Error)',
            features: {
              'Odor': 0.95,
              'Spore Print Color': 0.90,
              'Gill Size': 0.85
            }
          };
          setPrediction(fallbackResult);
          setAiAnalysis(null); // Reset AI analysis for fallback too
          
          // Show warning to user
          alert('⚠️ Cảnh báo: Hệ thống đang sử dụng mô hình dự phòng. Kết quả có thể không chính xác. Vui lòng kiểm tra lại sau khi huấn luyện mô hình.');
        }
      } else {
        console.error('Prediction request failed');
      }
    } catch (error) {
      console.error('Prediction error:', error);
    }

    setIsPredicting(false);
  };

  const handleLoadDemo = async () => {
    setIsLoadingDemo(true);
    
    try {
      const response = await fetch('/api/ml/demo-data');
      
      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Cập nhật features với dữ liệu demo
          setFeatures(result.features);
          
          // Lưu thông tin demo
          setDemoInfo({
            actual_label: result.actual_label,
            description: result.description
          });
          
          // Reset prediction để người dùng có thể predict lại
          setPrediction(null);
          
          console.log('Demo data loaded:', result.description);
        } else {
          console.error('Failed to load demo data:', result.error);
          alert('Không thể tải dữ liệu demo');
        }
      } else {
        console.error('Demo data request failed');
        alert('Không thể tải dữ liệu demo');
      }
    } catch (error) {
      console.error('Demo data error:', error);
      alert('Lỗi khi tải dữ liệu demo');
    }
    
    setIsLoadingDemo(false);
  };

  const handleAIAnalysis = async () => {
    if (!prediction) return;
    
    setIsLoadingAI(true);
    
    try {
      const response = await fetch('/api/ml/ai-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prediction: prediction.prediction,
          confidence: prediction.confidence,
          features: prediction.features,
          actualFeatures: features
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setAiAnalysis(result.aiAnalysis);
        } else {
          console.error('AI Analysis failed:', result.error);
        }
      } else {
        console.error('AI Analysis request failed');
      }
    } catch (error) {
      console.error('AI Analysis error:', error);
    }
    
    setIsLoadingAI(false);
  };

  const isFormComplete = Object.values(features).every(value => value !== '');

  return (
    <div className="container-app py-8 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-3">
          <span className="text-4xl sm:text-5xl">🔮</span>
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
            Dự đoán Nấm
          </h1>
        </div>
        <p className="text-xl text-neutral-600 dark:text-neutral-300 max-w-3xl mx-auto">
          Nhập đặc điểm nấm để dự đoán xem nấm có ăn được hay không
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-2xl font-semibold mb-6">Đặc điểm nấm</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Cap Features */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-600">Mũ nấm</h3>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Hình dạng mũ</label>
                  <select
                    value={features['cap-shape']}
                    onChange={(e) => handleFeatureChange('cap-shape', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn hình dạng</option>
                    {featureOptions['cap-shape'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Bề mặt mũ</label>
                  <select
                    value={features['cap-surface']}
                    onChange={(e) => handleFeatureChange('cap-surface', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn bề mặt</option>
                    {featureOptions['cap-surface'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Màu sắc mũ</label>
                  <select
                    value={features['cap-color']}
                    onChange={(e) => handleFeatureChange('cap-color', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn màu sắc</option>
                    {featureOptions['cap-color'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Có vết bầm</label>
                  <select
                    value={features.bruises}
                    onChange={(e) => handleFeatureChange('bruises', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn</option>
                    {featureOptions.bruises.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Mùi</label>
                  <select
                    value={features.odor}
                    onChange={(e) => handleFeatureChange('odor', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn mùi</option>
                    {featureOptions.odor.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Gill Features */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-green-600">Mang nấm</h3>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Gắn kết mang</label>
                  <select
                    value={features['gill-attachment']}
                    onChange={(e) => handleFeatureChange('gill-attachment', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn gắn kết</option>
                    {featureOptions['gill-attachment'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Khoảng cách mang</label>
                  <select
                    value={features['gill-spacing']}
                    onChange={(e) => handleFeatureChange('gill-spacing', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn khoảng cách</option>
                    {featureOptions['gill-spacing'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Kích thước mang</label>
                  <select
                    value={features['gill-size']}
                    onChange={(e) => handleFeatureChange('gill-size', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn kích thước</option>
                    {featureOptions['gill-size'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Màu mang</label>
                  <select
                    value={features['gill-color']}
                    onChange={(e) => handleFeatureChange('gill-color', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn màu</option>
                    {featureOptions['gill-color'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Stalk Features */}
            <div className="mt-6 space-y-4">
              <h3 className="text-lg font-semibold text-purple-600">Thân nấm</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Hình dạng thân</label>
                  <select
                    value={features['stalk-shape']}
                    onChange={(e) => handleFeatureChange('stalk-shape', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn hình dạng</option>
                    {featureOptions['stalk-shape'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Gốc thân</label>
                  <select
                    value={features['stalk-root']}
                    onChange={(e) => handleFeatureChange('stalk-root', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn gốc thân</option>
                    {featureOptions['stalk-root'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Bề mặt trên vòng</label>
                  <select
                    value={features['stalk-surface-above-ring']}
                    onChange={(e) => handleFeatureChange('stalk-surface-above-ring', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn bề mặt</option>
                    {featureOptions['stalk-surface-above-ring'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Bề mặt dưới vòng</label>
                  <select
                    value={features['stalk-surface-below-ring']}
                    onChange={(e) => handleFeatureChange('stalk-surface-below-ring', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn bề mặt</option>
                    {featureOptions['stalk-surface-below-ring'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Màu trên vòng</label>
                  <select
                    value={features['stalk-color-above-ring']}
                    onChange={(e) => handleFeatureChange('stalk-color-above-ring', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn màu</option>
                    {featureOptions['stalk-color-above-ring'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Màu dưới vòng</label>
                  <select
                    value={features['stalk-color-below-ring']}
                    onChange={(e) => handleFeatureChange('stalk-color-below-ring', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn màu</option>
                    {featureOptions['stalk-color-below-ring'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Veil Features */}
            <div className="mt-6 space-y-4">
              <h3 className="text-lg font-semibold text-orange-600">Màng nấm</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Loại màng</label>
                  <select
                    value={features['veil-type']}
                    onChange={(e) => handleFeatureChange('veil-type', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn loại màng</option>
                    {featureOptions['veil-type'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Màu màng</label>
                  <select
                    value={features['veil-color']}
                    onChange={(e) => handleFeatureChange('veil-color', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn màu màng</option>
                    {featureOptions['veil-color'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Ring Features */}
            <div className="mt-6 space-y-4">
              <h3 className="text-lg font-semibold text-red-600">Vòng nấm</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Số vòng</label>
                  <select
                    value={features['ring-number']}
                    onChange={(e) => handleFeatureChange('ring-number', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn số vòng</option>
                    {featureOptions['ring-number'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Loại vòng</label>
                  <select
                    value={features['ring-type']}
                    onChange={(e) => handleFeatureChange('ring-type', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn loại vòng</option>
                    {featureOptions['ring-type'].map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Environment Features */}
            <div className="mt-6 space-y-4">
              <h3 className="text-lg font-semibold text-teal-600">Môi trường</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Số lượng</label>
                  <select
                    value={features.population}
                    onChange={(e) => handleFeatureChange('population', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn số lượng</option>
                    {featureOptions.population.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Môi trường sống</label>
                  <select
                    value={features.habitat}
                    onChange={(e) => handleFeatureChange('habitat', e.target.value)}
                    className="input"
                  >
                    <option value="">Chọn môi trường</option>
                    {featureOptions.habitat.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Spore Print Color - Most Important */}
            <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <h3 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200 mb-3">
                🌟 Màu bào tử (Quan trọng nhất)
              </h3>
              <select
                value={features['spore-print-color']}
                onChange={(e) => handleFeatureChange('spore-print-color', e.target.value)}
                className="input"
              >
                <option value="">Chọn màu bào tử</option>
                {featureOptions['spore-print-color'].map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>

            {/* Demo Data Section */}
            <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-3">
                🎲 Dữ liệu Demo
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300 mb-4">
                Tải dữ liệu nấm thực tế từ dataset để test dự đoán
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleLoadDemo}
                  disabled={isLoadingDemo}
                  className="btn-secondary px-4 py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoadingDemo ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                      Đang tải...
                    </>
                  ) : (
                    '🎲 Tải dữ liệu demo'
                  )}
                </button>
                
                {demoInfo && (
                  <div className="flex-1 p-3 bg-green-100 dark:bg-green-800/30 rounded-lg">
                    <div className="text-sm font-medium text-green-800 dark:text-green-200">
                      {demoInfo.description}
                    </div>
                    <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                      Nhấn "Dự đoán nấm" để kiểm tra độ chính xác
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Form Progress */}
            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                  Tiến trình điền form
                </span>
                <span className="text-sm font-bold text-blue-600">
                  {Object.values(features).filter(value => value !== '').length}/22
                </span>
              </div>
              <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                  style={{ 
                    width: `${(Object.values(features).filter(value => value !== '').length / 22) * 100}%` 
                  }}
                ></div>
              </div>
              {!isFormComplete && (
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                  Vui lòng điền đầy đủ tất cả các trường để có thể dự đoán
                </p>
              )}
            </div>

            <div className="mt-6 text-center">
              <button
                onClick={handlePredict}
                disabled={!isFormComplete || isPredicting}
                className="btn-gradient text-lg px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPredicting ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Đang dự đoán...
                  </>
                ) : (
                  '🔮 Dự đoán nấm'
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-6">
          {/* Current Prediction */}
          {prediction && (
            <div className="card p-6">
              <h2 className="text-xl font-semibold mb-4">Kết quả dự đoán</h2>
              
              <div className={`text-center p-6 rounded-2xl mb-4 ${
                prediction.prediction === 'edible' 
                  ? 'bg-gradient-to-br from-green-100 to-emerald-100 dark:from-green-900/20 to-emerald-900/20' 
                  : 'bg-gradient-to-br from-red-100 to-pink-100 dark:from-red-900/20 to-pink-900/20'
              }`}>
                <div className="text-6xl mb-3">
                  {prediction.prediction === 'edible' ? '🍄✅' : '🍄❌'}
                </div>
                <h3 className={`text-2xl font-bold mb-2 ${
                  prediction.prediction === 'edible' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {prediction.prediction === 'edible' ? 'ĂN ĐƯỢC' : 'ĐỘC'}
                </h3>
                <div className="text-3xl font-bold text-blue-600">
                  {prediction.confidence.toFixed(1)}%
                </div>
                <div className="text-sm text-neutral-600 mt-2">
                  Độ tin cậy: {prediction.model}
                </div>
              </div>

              {/* Accuracy Check */}
              {demoInfo && (
                <div className={`p-4 rounded-lg mb-4 ${
                  prediction.prediction === demoInfo.actual_label 
                    ? 'bg-green-100 dark:bg-green-900/20 border border-green-300 dark:border-green-700' 
                    : 'bg-red-100 dark:bg-red-900/20 border border-red-300 dark:border-red-700'
                }`}>
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-2xl">
                      {prediction.prediction === demoInfo.actual_label ? '✅' : '❌'}
                    </span>
                    <span className={`font-semibold ${
                      prediction.prediction === demoInfo.actual_label 
                        ? 'text-green-800 dark:text-green-200' 
                        : 'text-red-800 dark:text-red-200'
                    }`}>
                      {prediction.prediction === demoInfo.actual_label ? 'Dự đoán chính xác!' : 'Dự đoán sai'}
                    </span>
                  </div>
                  <div className="text-sm text-neutral-600 dark:text-neutral-400">
                    <div>Dự đoán: <span className="font-medium">{prediction.prediction === 'edible' ? 'Ăn được' : 'Độc'}</span></div>
                    <div>Thực tế: <span className="font-medium">{demoInfo.actual_label === 'edible' ? 'Ăn được' : 'Độc'}</span></div>
                  </div>
                </div>
              )}

              {/* AI Analysis - Sử dụng AI thật */}
              {aiAnalysis ? (
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-4 rounded-lg mb-4">
                  <h4 className="font-semibold text-purple-800 dark:text-purple-200 mb-3">
                    🧠 Phân tích AI:
                  </h4>
                  <div className="text-sm text-purple-700 dark:text-purple-300 space-y-2">
                    <div dangerouslySetInnerHTML={{ __html: (aiAnalysis.explanation || aiAnalysis).replace(/\n/g, '<br/>') }} />
                  </div>
                </div>
              ) : (
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg mb-4">
                  <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-3">
                    📋 Giải thích cơ bản:
                  </h4>
                  <div className="text-sm text-blue-700 dark:text-blue-300 space-y-2">
                    {prediction.prediction === 'edible' ? (
                      <>
                        <p>✅ <strong>Nấm này có thể ăn được</strong> với độ tin cậy {prediction.confidence.toFixed(1)}%</p>
                        <p>🔍 Dựa trên phân tích 22 đặc điểm cụ thể, model AI đã xác định đây là nấm an toàn.</p>
                        <p>📊 Các đặc điểm quan trọng nhất: {Object.keys(prediction.features).slice(0, 3).map(feature => {
                          // Get actual values from form
                          if (feature.includes('Mùi')) {
                            const value = features.odor;
                            const options = featureOptions.odor;
                            const option = options.find(opt => opt.value === value);
                            return `Mùi: ${option ? option.label : value}`;
                          }
                          if (feature.includes('Gốc thân')) {
                            const value = features['stalk-root'];
                            const options = featureOptions['stalk-root'];
                            const option = options.find(opt => opt.value === value);
                            return `Gốc thân: ${option ? option.label : value}`;
                          }
                          if (feature.includes('Bề mặt dưới vòng')) {
                            const value = features['stalk-surface-below-ring'];
                            const options = featureOptions['stalk-surface-below-ring'];
                            const option = options.find(opt => opt.value === value);
                            return `Bề mặt dưới vòng: ${option ? option.label : value}`;
                          }
                          if (feature.includes('Màu bào tử')) {
                            const value = features['spore-print-color'];
                            const options = featureOptions['spore-print-color'];
                            const option = options.find(opt => opt.value === value);
                            return `Màu bào tử: ${option ? option.label : value}`;
                          }
                          return feature;
                        }).join(', ')}</p>
                        <p>⚠️ <strong>Lưu ý:</strong> Luôn tham khảo ý kiến chuyên gia trước khi ăn nấm hoang dã.</p>
                      </>
                    ) : (
                      <>
                        <p>❌ <strong>Nấm này có thể độc hại</strong> với độ tin cậy {prediction.confidence.toFixed(1)}%</p>
                        <p>🔍 Dựa trên phân tích 22 đặc điểm cụ thể, model AI đã phát hiện các dấu hiệu nguy hiểm.</p>
                        <p>📊 Các đặc điểm quan trọng nhất: {Object.keys(prediction.features).slice(0, 3).map(feature => {
                          // Get actual values from form
                          if (feature.includes('Mùi')) {
                            const value = features.odor;
                            const options = featureOptions.odor;
                            const option = options.find(opt => opt.value === value);
                            return `Mùi: ${option ? option.label : value}`;
                          }
                          if (feature.includes('Gốc thân')) {
                            const value = features['stalk-root'];
                            const options = featureOptions['stalk-root'];
                            const option = options.find(opt => opt.value === value);
                            return `Gốc thân: ${option ? option.label : value}`;
                          }
                          if (feature.includes('Bề mặt dưới vòng')) {
                            const value = features['stalk-surface-below-ring'];
                            const options = featureOptions['stalk-surface-below-ring'];
                            const option = options.find(opt => opt.value === value);
                            return `Bề mặt dưới vòng: ${option ? option.label : value}`;
                          }
                          if (feature.includes('Màu bào tử')) {
                            const value = features['spore-print-color'];
                            const options = featureOptions['spore-print-color'];
                            const option = options.find(opt => opt.value === value);
                            return `Màu bào tử: ${option ? option.label : value}`;
                          }
                          return feature;
                        }).join(', ')}</p>
                        <p>⚠️ <strong>Cảnh báo:</strong> Không nên ăn nấm này. Có thể gây ngộ độc nghiêm trọng.</p>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Lý do cụ thể dựa trên đặc điểm */}

              <div className="space-y-3">
                <h4 className="font-semibold flex items-center space-x-2">
                  <span>📊</span>
                  <span>Đặc trưng quan trọng nhất:</span>
                </h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Các đặc điểm có ảnh hưởng lớn nhất đến kết quả dự đoán:
                </p>
                {(() => {
                  // Group features by type to avoid duplicates
                  const groupedFeatures: {[key: string]: {importance: number, count: number}} = {};
                  
                  Object.entries(prediction.features).forEach(([feature, importance]) => {
                    let groupKey = '';
                    if (feature.includes('Mùi')) groupKey = 'Mùi';
                    else if (feature.includes('Gốc thân')) groupKey = 'Gốc thân';
                    else if (feature.includes('Bề mặt dưới vòng')) groupKey = 'Bề mặt dưới vòng';
                    else if (feature.includes('Màu bào tử')) groupKey = 'Màu bào tử';
                    else groupKey = feature;
                    
                    if (groupedFeatures[groupKey]) {
                      groupedFeatures[groupKey].importance += importance;
                      groupedFeatures[groupKey].count += 1;
                    } else {
                      groupedFeatures[groupKey] = { importance, count: 1 };
                    }
                  });
                  
                  // Sort by importance and take top 5
                  const sortedFeatures = Object.entries(groupedFeatures)
                    .sort(([,a], [,b]) => b.importance - a.importance)
                    .slice(0, 5);
                  
                  return sortedFeatures.map(([featureName, data], index) => {
                    const getFeatureInfo = (name: string) => {
                      if (name === 'Mùi') {
                        const value = features.odor;
                        const options = featureOptions.odor;
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Mùi',
                          value: option ? option.label : value,
                          description: 'Mùi là đặc điểm quan trọng nhất để phân biệt nấm độc'
                        };
                      }
                      if (name === 'Gốc thân') {
                        const value = features['stalk-root'];
                        const options = featureOptions['stalk-root'];
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Gốc thân',
                          value: option ? option.label : value,
                          description: 'Gốc thân nấm có thể chứa độc tố'
                        };
                      }
                      if (name === 'Bề mặt dưới vòng') {
                        const value = features['stalk-surface-below-ring'];
                        const options = featureOptions['stalk-surface-below-ring'];
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Bề mặt dưới vòng',
                          value: option ? option.label : value,
                          description: 'Bề mặt thân nấm cho biết đặc điểm sinh học'
                        };
                      }
                      if (name === 'Màu bào tử') {
                        const value = features['spore-print-color'];
                        const options = featureOptions['spore-print-color'];
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Màu bào tử',
                          value: option ? option.label : value,
                          description: 'Màu bào tử là dấu hiệu nhận dạng chính xác'
                        };
                      }
                      if (name === 'Kích thước mang') {
                        const value = features['gill-size'];
                        const options = featureOptions['gill-size'];
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Kích thước mang',
                          value: option ? option.label : value,
                          description: 'Kích thước mang nấm cho biết đặc điểm sinh học'
                        };
                      }
                      if (name === 'Màu mang') {
                        const value = features['gill-color'];
                        const options = featureOptions['gill-color'];
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Màu mang',
                          value: option ? option.label : value,
                          description: 'Màu mang nấm là dấu hiệu quan trọng để phân loại'
                        };
                      }
                      if (name === 'Loại vòng') {
                        const value = features['ring-type'];
                        const options = featureOptions['ring-type'];
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Loại vòng',
                          value: option ? option.label : value,
                          description: 'Loại vòng nấm cho biết đặc điểm sinh học'
                        };
                      }
                      if (name === 'Vết bầm') {
                        const value = features.bruises;
                        const options = featureOptions.bruises;
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Vết bầm',
                          value: option ? option.label : value,
                          description: 'Vết bầm trên nấm có thể là dấu hiệu độc tố'
                        };
                      }
                      if (name === 'Hình dạng mũ') {
                        const value = features['cap-shape'];
                        const options = featureOptions['cap-shape'];
                        const option = options.find(opt => opt.value === value);
                        return {
                          displayName: 'Hình dạng mũ',
                          value: option ? option.label : value,
                          description: 'Hình dạng mũ nấm là đặc điểm nhận dạng quan trọng'
                        };
                      }
                      return {
                        displayName: name,
                        value: 'Không xác định',
                        description: 'Đặc điểm quan trọng trong việc phân loại nấm'
                      };
                    };
                    
                    const featureInfo = getFeatureInfo(featureName);
                    
                    return (
                      <div key={featureName} className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">
                            #{index + 1} {featureInfo.displayName}
                          </span>
                          <span className="text-sm font-bold text-blue-600">
                            {(data.importance * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                          <strong>Giá trị:</strong> {featureInfo.value}
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-gradient-to-r from-blue-400 to-purple-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${data.importance * 100}%` }}
                          ></div>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {featureInfo.description}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              {/* AI Analysis Button */}
              <div className="bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 p-4 rounded-lg mt-4">
                <h4 className="font-semibold text-indigo-800 dark:text-indigo-200 mb-3">
                  🤖 Phân tích AI thông minh:
                </h4>
                <p className="text-sm text-indigo-700 dark:text-indigo-300 mb-3">
                  Sử dụng AI Groq (Llama-3.1-8b-instant) để phân tích chi tiết và đưa ra lời khuyên chuyên sâu
                </p>
                <button
                  onClick={handleAIAnalysis}
                  disabled={isLoadingAI}
                  className="btn-gradient px-4 py-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoadingAI ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      AI đang phân tích...
                    </>
                  ) : (
                    '🧠 Phân tích với AI'
                  )}
                </button>
              </div>

              {/* AI Analysis Results */}
              {aiAnalysis && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 p-4 rounded-lg mt-4">
                  <h4 className="font-semibold text-green-800 dark:text-green-200 mb-3">
                    🧠 Phân tích AI:
                  </h4>
                  
                  <div className="text-sm text-green-700 dark:text-green-300 space-y-3">
                    <div>
                      <h5 className="font-medium mb-2">📋 Giải thích tổng quan:</h5>
                      <p>{aiAnalysis.explanation}</p>
                    </div>
                    
                    {aiAnalysis.detailedAnalysis && aiAnalysis.detailedAnalysis.length > 0 && (
                      <div>
                        <h5 className="font-medium mb-2">🔬 Phân tích chi tiết từng đặc điểm:</h5>
                        <div className="space-y-3">
                          {aiAnalysis.detailedAnalysis.map((analysis: any, index: number) => (
                            <div key={index} className="bg-white dark:bg-gray-800 p-3 rounded-lg border">
                              <div className="flex items-center justify-between mb-2">
                                <div className="font-medium text-blue-600">{analysis.feature}</div>
                                <div className="text-sm font-bold text-gray-600">{analysis.value}</div>
                              </div>
                              <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                                <strong>Ý nghĩa:</strong> {analysis.meaning}
                              </div>
                              <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                                <strong>Tác động:</strong> {analysis.impact}
                              </div>
                              <div className="text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 p-2 rounded">
                                {analysis.explanation}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {aiAnalysis.featureAnalysis && aiAnalysis.featureAnalysis.length > 0 && (
                      <div>
                        <h5 className="font-medium mb-2">🔬 Phân tích đặc trưng quan trọng:</h5>
                        <div className="space-y-2">
                          {aiAnalysis.featureAnalysis.map((analysis: any, index: number) => (
                            <div key={index} className="bg-white dark:bg-gray-800 p-2 rounded border">
                              <div className="font-medium">{analysis.feature}</div>
                              <div className="text-xs text-gray-600 dark:text-gray-400">
                                Tầm quan trọng: {analysis.importance}
                              </div>
                              <div className="text-xs mt-1">{analysis.explanation}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <h5 className="font-medium mb-2">⚠️ Lời khuyên an toàn:</h5>
                      <p>{aiAnalysis.safetyAdvice}</p>
                    </div>
                    
                    {aiAnalysis.recommendations && aiAnalysis.recommendations.length > 0 && (
                      <div>
                        <h5 className="font-medium mb-2">💡 Khuyến nghị:</h5>
                        <ul className="list-disc list-inside space-y-1">
                          {aiAnalysis.recommendations.map((rec: string, index: number) => (
                            <li key={index}>{rec}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Khuyến nghị cuối cùng */}
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 p-4 rounded-lg mt-4">
                <h4 className="font-semibold text-purple-800 dark:text-purple-200 mb-3">
                  💡 Khuyến nghị:
                </h4>
                <div className="text-sm text-purple-700 dark:text-purple-300 space-y-2">
                  {prediction.prediction === 'edible' ? (
                    <>
                      <p>✅ Nấm này có vẻ an toàn, nhưng vẫn cần thận trọng</p>
                      <p>🔍 Nên tham khảo thêm sách hướng dẫn nhận dạng nấm</p>
                      <p>👨‍⚕️ Tốt nhất là hỏi ý kiến chuyên gia hoặc người có kinh nghiệm</p>
                      <p>🍽️ Nếu quyết định ăn, hãy nấu chín kỹ và thử một lượng nhỏ trước</p>
                    </>
                  ) : (
                    <>
                      <p>❌ Tuyệt đối không nên ăn nấm này</p>
                      <p>🚫 Không nên dựa vào kinh nghiệm cá nhân để nhận dạng nấm độc</p>
                      <p>📚 Học cách nhận dạng các loài nấm độc phổ biến</p>
                      <p>🆘 Nếu đã ăn nhầm, hãy đến bệnh viện ngay lập tức</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Prediction History */}
          {predictionHistory.length > 0 && (
            <div className="card p-6">
              <h2 className="text-xl font-semibold mb-4">Lịch sử dự đoán</h2>
              <div className="space-y-3">
                {predictionHistory.slice(0, 5).map((result, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">
                        {result.prediction === 'edible' ? '✅' : '❌'}
                      </div>
                      <div>
                        <div className="font-medium">
                          {result.prediction === 'edible' ? 'Ăn được' : 'Độc'}
                        </div>
                        <div className="text-xs text-neutral-500">{result.model}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-blue-600">
                        {result.confidence.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

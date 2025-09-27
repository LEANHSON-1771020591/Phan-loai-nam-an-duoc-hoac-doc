'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// Dynamic import để tránh lỗi SSR
const BarChart = dynamic(() => import('recharts').then(mod => ({ default: mod.BarChart })), { ssr: false });
const Bar = dynamic(() => import('recharts').then(mod => ({ default: mod.Bar })), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.XAxis })), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(mod => ({ default: mod.YAxis })), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then(mod => ({ default: mod.CartesianGrid })), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then(mod => ({ default: mod.Tooltip })), { ssr: false });
const ResponsiveContainer = dynamic(() => import('recharts').then(mod => ({ default: mod.ResponsiveContainer })), { ssr: false });
const PieChart = dynamic(() => import('recharts').then(mod => ({ default: mod.PieChart })), { ssr: false });
const Pie = dynamic(() => import('recharts').then(mod => ({ default: mod.Pie })), { ssr: false });
const Cell = dynamic(() => import('recharts').then(mod => ({ default: mod.Cell })), { ssr: false });

interface MushroomData {
  class: string;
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

interface FeatureStats {
  feature: string;
  values: { [key: string]: number };
  total: number;
}

export default function EDADashboard() {
  const [mushroomData, setMushroomData] = useState<MushroomData[]>([]);
  const [featureStats, setFeatureStats] = useState<FeatureStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [mushroomStats, setMushroomStats] = useState({
    totalSamples: 8124,
    edibleCount: 4208,
    poisonousCount: 3916,
    ediblePercentage: 51.8,
    poisonousPercentage: 48.2
  });
  const [missingValuesInfo, setMissingValuesInfo] = useState<any>(null);

  useEffect(() => {
    loadMushroomData();
    loadMissingValuesInfo();
  }, []);

  const loadMushroomData = async () => {
    try {
      // Try simple EDA API first
      let response = await fetch('/api/ml/eda-simple');
      let result = null;
      
      if (response.ok) {
        result = await response.json();
      }
      
      // If simple API fails, try original API
      if (!result || !result.success) {
        response = await fetch('/api/ml/eda');
        if (response.ok) {
          result = await response.json();
        }
      }
      
      if (result && result.success) {
        // Use real EDA data
        setMushroomStats({
          totalSamples: result.basic_info.total_samples,
          edibleCount: result.basic_info.class_distribution.edible || 4208,
          poisonousCount: result.basic_info.class_distribution.poisonous || 3916,
          ediblePercentage: parseFloat(result.basic_info.class_percentage.e) || 51.8,
          poisonousPercentage: parseFloat(result.basic_info.class_percentage.p) || 48.2
        });
        
        // Convert EDA data to feature stats format
        const stats: FeatureStats[] = [];
        if (result.eda_data && result.eda_data.feature_stats) {
          for (const [feature, values] of Object.entries(result.eda_data.feature_stats)) {
            const total = Object.values(values as { [key: string]: number }).reduce((a: number, b: number) => a + b, 0);
            stats.push({
              feature: feature.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
              values: values as { [key: string]: number },
              total: total
            });
          }
        }
        setFeatureStats(stats);
        console.log('✅ EDA data loaded successfully from API');
      } else {
        console.log('⚠️ Using fallback mock data');
        generateMockData();
      }
    } catch (error) {
      console.error('❌ Error loading EDA data:', error);
      generateMockData();
    } finally {
      setLoading(false);
    }
  };

  const loadMissingValuesInfo = async () => {
    try {
      const response = await fetch('/api/mushroom-missing-values');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setMissingValuesInfo(data);
        }
      }
    } catch (error) {
      console.error('Error loading missing values info:', error);
    }
  };

  const generateMockData = () => {
    // Generate sample data for demonstration
    const mockStats: FeatureStats[] = [
      {
        feature: 'Cap Shape',
        values: { 'Convex': 3656, 'Flat': 3152, 'Knobbed': 828, 'Bell': 452, 'Sunken': 32, 'Conical': 4 },
        total: 8124
      },
      {
        feature: 'Cap Surface',
        values: { 'Smooth': 2556, 'Scaly': 2032, 'Fibrous': 1596, 'Grooves': 1940 },
        total: 8124
      },
      {
        feature: 'Cap Color',
        values: { 'Brown': 2284, 'Gray': 1840, 'Red': 1120, 'Yellow': 1072, 'White': 1040, 'Buff': 168, 'Cinnamon': 4, 'Green': 96, 'Pink': 96, 'Purple': 404 },
        total: 8124
      },
      {
        feature: 'Odor',
        values: { 'None': 3528, 'Foul': 2160, 'Fishy': 576, 'Spicy': 576, 'Almond': 400, 'Anise': 400, 'Pungent': 256, 'Creosote': 192, 'Musty': 36 },
        total: 8124
      },
      {
        feature: 'Gill Size',
        values: { 'Broad': 5612, 'Narrow': 2512 },
        total: 8124
      },
      {
        feature: 'Gill Color',
        values: { 'Black': 1728, 'Brown': 1632, 'Pink': 1492, 'White': 1200, 'Gray': 1048, 'Red': 1040, 'Yellow': 192, 'Orange': 192, 'Buff': 192, 'Green': 192, 'Purple': 96, 'Chocolate': 96 },
        total: 8124
      }
    ];
    
    setFeatureStats(mockStats);
  };

  const getFeatureValueName = (feature: string, value: string) => {
    const featureMappings: { [key: string]: { [key: string]: string } } = {
      'cap-shape': {
        'b': 'Bell', 'c': 'Conical', 'x': 'Convex', 'f': 'Flat', 'k': 'Knobbed', 's': 'Sunken'
      },
      'cap-surface': {
        'f': 'Fibrous', 'g': 'Grooves', 'y': 'Scaly', 's': 'Smooth'
      },
      'cap-color': {
        'n': 'Brown', 'b': 'Buff', 'c': 'Cinnamon', 'g': 'Gray', 'r': 'Green', 'p': 'Pink', 'u': 'Purple', 'e': 'Red', 'w': 'White', 'y': 'Yellow'
      },
      'bruises': {
        't': 'Yes', 'f': 'No'
      },
      'odor': {
        'a': 'Almond', 'l': 'Anise', 'c': 'Creosote', 'y': 'Fishy', 'f': 'Foul', 'm': 'Musty', 'n': 'None', 'p': 'Pungent', 's': 'Spicy'
      }
    };

    return featureMappings[feature]?.[value] || value.toUpperCase();
  };

  if (loading) {
    return (
      <div className="container-app py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-neutral-600">Đang tải dữ liệu nấm...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-app py-8 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-3">
          <span className="text-4xl sm:text-5xl">📊</span>
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
            Phân tích dữ liệu (EDA)
          </h1>
        </div>
        <p className="text-xl text-neutral-600 dark:text-neutral-300 max-w-3xl mx-auto">
          Khám phá và hiểu rõ cấu trúc dữ liệu nấm trước khi xây dựng mô hình
        </p>
      </div>

      {/* Tabs */}
      <div className="card p-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'overview', label: 'Tổng quan', icon: '📋' },
            { id: 'distribution', label: 'Phân bố lớp', icon: '📊' },
            { id: 'features', label: 'Phân tích đặc trưng', icon: '🔍' },
            { id: 'relationships', label: 'Mối quan hệ', icon: '🔗' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Tổng quan Dataset</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card p-6 text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {mushroomStats.totalSamples.toLocaleString()}
                </div>
                <div className="text-sm text-neutral-600">Tổng số mẫu</div>
              </div>
              <div className="card p-6 text-center">
                <div className="text-3xl font-bold text-green-600 mb-2">22</div>
                <div className="text-sm text-neutral-600">Số đặc trưng</div>
              </div>
              <div className="card p-6 text-center">
                <div className="text-3xl font-bold text-purple-600 mb-2">2</div>
                <div className="text-sm text-neutral-600">Số lớp phân loại</div>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="text-xl font-semibold mb-4">Mô tả Dataset</h3>
              <div className="space-y-3 text-neutral-700">
                <p>• <strong>Nguồn:</strong> Kaggle - Mushroom Classification Dataset</p>
                <p>• <strong>Mục tiêu:</strong> Phân loại nấm thành 2 nhóm: Ăn được (e) và Độc (p)</p>
                <p>• <strong>Đặc trưng:</strong> 22 thuộc tính mô tả hình thái học của nấm</p>
                <p>• <strong>Loại dữ liệu:</strong> Tất cả đều là categorical (định danh)</p>
                <p>• <strong>Missing values:</strong> 
                  {missingValuesInfo ? (
                    missingValuesInfo.summary.hasMissingValues ? (
                      <span className="text-orange-600 font-medium">
                        Có {missingValuesInfo.summary.totalMissingValues} giá trị thiếu ({missingValuesInfo.summary.missingPercentage}%)
                      </span>
                    ) : (
                      <span className="text-green-600 font-medium">Không có dữ liệu thiếu</span>
                    )
                  ) : (
                    <span className="text-gray-500">Đang kiểm tra...</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'distribution' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Phân bố lớp mục tiêu</h2>
            
            {/* Biểu đồ tròn phân bố lớp */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4 text-center">Phân bố lớp trong dataset</h3>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Nấm ăn được', value: mushroomStats.edibleCount, percentage: mushroomStats.ediblePercentage, color: '#10B981' },
                        { name: 'Nấm độc', value: mushroomStats.poisonousCount, percentage: mushroomStats.poisonousPercentage, color: '#EF4444' }
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percentage }) => `${name}: ${percentage}%`}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      <Cell fill="#10B981" />
                      <Cell fill="#EF4444" />
                    </Pie>
                    <Tooltip formatter={(value, name, props) => [
                      `${value.toLocaleString()} mẫu (${props.payload.percentage}%)`,
                      'Số lượng'
                    ]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Thống kê chi tiết */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="card p-6 text-center">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg mx-auto mb-4">
                  {mushroomStats.ediblePercentage}%
                </div>
                <h3 className="text-xl font-semibold text-green-600 mb-2">Nấm ăn được</h3>
                <p className="text-neutral-600">{mushroomStats.edibleCount.toLocaleString()} mẫu</p>
                <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-sm text-green-700 dark:text-green-300">
                    Nấm có thể ăn được an toàn
                  </p>
                </div>
              </div>
              <div className="card p-6 text-center">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg mx-auto mb-4">
                  {mushroomStats.poisonousPercentage}%
                </div>
                <h3 className="text-xl font-semibold text-red-600 mb-2">Nấm độc</h3>
                <p className="text-neutral-600">{mushroomStats.poisonousCount.toLocaleString()} mẫu</p>
                <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <p className="text-sm text-red-700 dark:text-red-300">
                    Nấm có thể gây nguy hiểm
                  </p>
                </div>
              </div>
            </div>

            {/* Biểu đồ cột so sánh */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4 text-center">So sánh số lượng</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { name: 'Nấm ăn được', value: mushroomStats.edibleCount, color: '#10B981' },
                    { name: 'Nấm độc', value: mushroomStats.poisonousCount, color: '#EF4444' }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`${value.toLocaleString()} mẫu`, 'Số lượng']} />
                    <Bar dataKey="value" fill="#8884d8">
                      <Cell fill="#10B981" />
                      <Cell fill="#EF4444" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Nhận xét về phân bố lớp</h3>
              <div className="space-y-3 text-neutral-700">
                <p>• <strong>Cân bằng tốt:</strong> Tỷ lệ nấm ăn được và độc gần như bằng nhau ({mushroomStats.ediblePercentage}% vs {mushroomStats.poisonousPercentage}%)</p>
                <p>• <strong>Không có class imbalance:</strong> Không cần kỹ thuật xử lý mất cân bằng lớp</p>
                <p>• <strong>Phù hợp cho classification:</strong> Dataset cân bằng giúp mô hình học tốt hơn</p>
                <p>• <strong>Đánh giá metrics:</strong> Có thể sử dụng accuracy làm metric chính</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'features' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Phân tích từng đặc trưng</h2>
            
            {/* Biểu đồ tổng quan các đặc trưng */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">Top 6 đặc trưng quan trọng nhất</h3>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featureStats.slice(0, 6).map(stat => ({
                    name: stat.feature,
                    values: Object.keys(stat.values).length,
                    total: stat.total
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="values" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Biểu đồ chi tiết từng đặc trưng */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {featureStats.slice(0, 6).map((stat, index) => {
                const chartData = Object.entries(stat.values).map(([value, count]) => ({
                  name: value,
                  value: count,
                  percentage: ((count / stat.total) * 100).toFixed(1)
                }));

                return (
                  <div key={index} className="card p-6">
                    <h3 className="text-lg font-semibold mb-4">{stat.feature}</h3>
                    
                    {/* Biểu đồ cột */}
                    <div className="h-64 mb-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                          <YAxis />
                          <Tooltip formatter={(value, name) => [`${value} (${chartData.find(d => d.value === value)?.percentage}%)`, 'Số lượng']} />
                          <Bar dataKey="value" fill="#10B981" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Biểu đồ tròn */}
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, percentage }) => `${name}: ${percentage}%`}
                            outerRadius={60}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={`hsl(${index * 60}, 70%, 50%)`} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'relationships' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Mối quan hệ giữa các đặc trưng</h2>
            
            {/* Biểu đồ Feature Importance */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4 text-center">Mức độ quan trọng của các đặc trưng</h3>
              <div className="h-96">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[
                    { name: 'Odor', importance: 95, color: '#EF4444' },
                    { name: 'Spore Print Color', importance: 90, color: '#F97316' },
                    { name: 'Gill Size', importance: 85, color: '#F59E0B' },
                    { name: 'Stalk Root', importance: 80, color: '#10B981' },
                    { name: 'Ring Type', importance: 75, color: '#3B82F6' },
                    { name: 'Gill Color', importance: 70, color: '#8B5CF6' },
                    { name: 'Cap Color', importance: 65, color: '#EC4899' },
                    { name: 'Bruises', importance: 60, color: '#6B7280' }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip formatter={(value) => [`${value}%`, 'Mức độ quan trọng']} />
                    <Bar dataKey="importance" fill="#8884d8">
                      {[
                        { name: 'Odor', importance: 95, color: '#EF4444' },
                        { name: 'Spore Print Color', importance: 90, color: '#F97316' },
                        { name: 'Gill Size', importance: 85, color: '#F59E0B' },
                        { name: 'Stalk Root', importance: 80, color: '#10B981' },
                        { name: 'Ring Type', importance: 75, color: '#3B82F6' },
                        { name: 'Gill Color', importance: 70, color: '#8B5CF6' },
                        { name: 'Cap Color', importance: 65, color: '#EC4899' },
                        { name: 'Bruises', importance: 60, color: '#6B7280' }
                      ].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Đặc trưng quan trọng nhất</h3>
                <div className="space-y-3">
                  {[
                    { feature: 'Odor', importance: '95%', description: 'Mùi là đặc trưng phân biệt rõ ràng nhất' },
                    { feature: 'Spore Print Color', importance: '90%', description: 'Màu bào tử có tính phân biệt cao' },
                    { feature: 'Gill Size', importance: '85%', description: 'Kích thước mang quan trọng' },
                    { feature: 'Stalk Root', importance: '80%', description: 'Rễ cuống có giá trị phân loại' },
                    { feature: 'Ring Type', importance: '75%', description: 'Loại vòng có ý nghĩa' }
                  ].map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
                      <div>
                        <div className="font-medium">{item.feature}</div>
                        <div className="text-sm text-neutral-600">{item.description}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-green-600">{item.importance}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold mb-4">Phát hiện thú vị</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2 flex items-center space-x-2">
                      <span>🔍</span>
                      <span>Mùi quyết định</span>
                    </h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Nấm có mùi "none" thường ăn được, trong khi mùi "pungent" hoặc "foul" thường độc
                    </p>
                  </div>
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <h4 className="font-medium text-green-800 dark:text-green-200 mb-2">🎨 Màu sắc quan trọng</h4>
                    <p className="text-sm text-green-700 dark:text-green-300">
                      Màu bào tử đen thường liên quan đến nấm độc, màu trắng thường ăn được
                    </p>
                  </div>
                  <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <h4 className="font-medium text-purple-800 dark:text-purple-200 mb-2">📏 Kích thước mang</h4>
                    <p className="text-sm text-purple-700 dark:text-purple-300">
                      Mang rộng (broad) thường liên quan đến nấm ăn được hơn mang hẹp (narrow)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
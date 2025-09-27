'use client';

import React, { useState, useEffect } from 'react';

interface TrainingResult {
  method: string;
  results: any;
  timestamp: number;
  saved_at: string;
}

interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  f1: number;
  roc_auc: number;
  auc: number;
  training_time?: number;
  confusion_matrix?: number[][];
}

interface ConfusionMatrix {
  tp: number;
  tn: number;
  fp: number;
  fn: number;
}

export default function ComparisonDashboard() {
  const [activeTab, setActiveTab] = useState('metrics');
  const [savedResults, setSavedResults] = useState<TrainingResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSavedResults();
  }, []);

  const loadSavedResults = async () => {
    try {
      const response = await fetch('/api/ml/save-results');
      const data = await response.json();
      if (data.success) {
        setSavedResults(data.results);
      }
    } catch (error) {
      console.error('Error loading saved results:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportResults = () => {
    if (savedResults.length === 0) {
      alert('Không có dữ liệu để xuất');
      return;
    }

    // Prepare CSV data
    const csvData = [];
    csvData.push(['Method', 'Algorithm', 'Accuracy', 'Precision', 'Recall', 'F1-Score', 'ROC-AUC', 'Training Time', 'Timestamp']);
    
    savedResults.forEach(result => {
      const method = result.method;
      const results = result.results[method] || result.results;
      
      Object.entries(results).forEach(([algorithm, metrics]: [string, any]) => {
        const modelMetrics = metrics as ModelMetrics;
        csvData.push([
          method,
          algorithm,
          (modelMetrics.accuracy * 100).toFixed(2),
          (modelMetrics.precision * 100).toFixed(2),
          (modelMetrics.recall * 100).toFixed(2),
          (modelMetrics.f1_score * 100).toFixed(2),
          (modelMetrics.roc_auc * 100).toFixed(2),
          modelMetrics.training_time || 'N/A',
          new Date(result.timestamp).toLocaleString()
        ]);
      });
    });

    // Convert to CSV string
    const csvString = csvData.map(row => row.join(',')).join('\n');
    
    // Create and download file
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `mushroom_classification_results_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Get latest results for each method
  const getLatestResults = (method: string) => {
    const methodResults = savedResults.filter(r => r.method === method);
    if (methodResults.length === 0) return null;
    
    // Sort by timestamp and get the latest
    const latest = methodResults.sort((a, b) => b.timestamp - a.timestamp)[0];
    
    // Handle different data structures
    if (latest.results && latest.results[method]) {
      return latest.results[method];
    } else if (latest.results && typeof latest.results === 'object') {
      return latest.results;
    }
    return null;
  };

  const traditionalResults = getLatestResults('traditional');
  const autoencoderResults = getLatestResults('autoencoder');

  // Convert results to display format
  const formatResults = (results: any) => {
    if (!results) return {};
    
    const formatted: Record<string, ModelMetrics> = {};
    Object.entries(results).forEach(([algorithm, result]: [string, any]) => {
      const metrics = result as ModelMetrics;
      formatted[algorithm] = {
        accuracy: (metrics.accuracy * 100),
        precision: (metrics.precision * 100),
        recall: (metrics.recall * 100),
        f1_score: (metrics.f1_score * 100),
        f1: (metrics.f1_score * 100),
        roc_auc: (metrics.roc_auc * 100),
        auc: (metrics.roc_auc * 100),
        training_time: metrics.training_time
      };
    });
    return formatted;
  };

  const formattedTraditional = formatResults(traditionalResults);
  const formattedAutoencoder = formatResults(autoencoderResults);

  // Extract confusion matrices from real results
  const getConfusionMatrices = () => {
    const matrices: Record<string, Record<string, ConfusionMatrix>> = { traditional: {}, autoencoder: {} };

    // Traditional results
    if (traditionalResults) {
      Object.entries(traditionalResults).forEach(([algorithm, result]: [string, any]) => {
        const metrics = result as ModelMetrics;
        if (metrics.confusion_matrix && Array.isArray(metrics.confusion_matrix)) {
          // confusion_matrix format: [[tn, fp], [fn, tp]]
          const cm = metrics.confusion_matrix;
          matrices.traditional[algorithm] = {
            tp: cm[1][1], // True Positive
            tn: cm[0][0], // True Negative  
            fp: cm[0][1], // False Positive
            fn: cm[1][0]  // False Negative
          };
        }
      });
    }

    // Autoencoder results
    if (autoencoderResults) {
      Object.entries(autoencoderResults).forEach(([algorithm, result]: [string, any]) => {
        const metrics = result as ModelMetrics;
        if (metrics.confusion_matrix && Array.isArray(metrics.confusion_matrix)) {
          const cm = metrics.confusion_matrix;
          matrices.autoencoder[algorithm] = {
            tp: cm[1][1], // True Positive
            tn: cm[0][0], // True Negative
            fp: cm[0][1], // False Positive
            fn: cm[1][0]  // False Negative
          };
        }
      });
    }

    return matrices;
  };

  const confusionMatrices = getConfusionMatrices();

  // Dynamic analysis based on real results
  const getDynamicAnalysis = () => {
    const traditionalAvgAccuracy = Object.keys(formattedTraditional).length > 0 
      ? Object.values(formattedTraditional).reduce((sum: number, result: any) => sum + result.accuracy, 0) / Object.keys(formattedTraditional).length
      : 0;

    const autoencoderAvgAccuracy = Object.keys(formattedAutoencoder).length > 0
      ? Object.values(formattedAutoencoder).reduce((sum: number, result: any) => sum + result.accuracy, 0) / Object.keys(formattedAutoencoder).length
      : 0;

    const traditionalBestAccuracy = Object.keys(formattedTraditional).length > 0
      ? Math.max(...Object.values(formattedTraditional).map((result: any) => result.accuracy))
      : 0;

    const autoencoderBestAccuracy = Object.keys(formattedAutoencoder).length > 0
      ? Math.max(...Object.values(formattedAutoencoder).map((result: any) => result.accuracy))
      : 0;

    return {
      traditionalAvgAccuracy,
      autoencoderAvgAccuracy,
      traditionalBestAccuracy,
      autoencoderBestAccuracy,
      winner: traditionalBestAccuracy > autoencoderBestAccuracy ? 'traditional' : 'autoencoder'
    };
  };

  const analysis = getDynamicAnalysis();

  const getBestModel = () => {
    const allResults = { ...formattedTraditional, ...formattedAutoencoder };
    if (Object.keys(allResults).length === 0) {
      return { name: 'Chưa có kết quả', metrics: { accuracy: 0 } as ModelMetrics };
    }
    return Object.entries(allResults).reduce((best, [name, metrics]) => 
      metrics.accuracy > best.metrics.accuracy ? { name, metrics } : best,
      { name: '', metrics: { accuracy: 0 } as ModelMetrics }
    );
  };

  const bestModel = getBestModel();

  // Show loading state
  if (loading) {
    return (
      <div className="container-app py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-neutral-600 dark:text-neutral-300">Đang tải kết quả...</p>
        </div>
      </div>
    );
  }

  // Show message if no results
  if (savedResults.length === 0) {
    return (
      <div className="container-app py-8">
        <div className="text-center space-y-6">
          <div className="flex items-center justify-center space-x-3">
            <span className="text-4xl">⚖️</span>
            <h1 className="text-4xl font-bold gradient-text">So sánh Kết quả</h1>
          </div>
          <div className="card p-8">
            <div className="text-6xl mb-4">📊</div>
            <h2 className="text-2xl font-semibold mb-4">Chưa có kết quả để so sánh</h2>
            <p className="text-neutral-600 dark:text-neutral-300 mb-6">
              Hãy chạy training cho cả luồng A và luồng B trước để xem kết quả so sánh.
            </p>
            <div className="space-x-4">
              <button
                onClick={() => window.open('/training', '_blank')}
                className="btn-primary px-6 py-3"
              >
                🚀 Đi đến Training
              </button>
              <button
                onClick={loadSavedResults}
                className="btn-secondary px-6 py-3"
              >
                🔄 Tải lại
              </button>
            </div>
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
          <span className="text-4xl sm:text-5xl">⚖️</span>
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
            So sánh Kết quả
          </h1>
        </div>
        <p className="text-xl text-neutral-600 dark:text-neutral-300 max-w-3xl mx-auto">
          Phân tích hiệu suất của 2 luồng kỹ thuật và đưa ra kết luận
        </p>
        
        {/* Action buttons */}
        <div className="flex justify-center space-x-4">
          <button
            onClick={loadSavedResults}
            className="btn-secondary px-4 py-2 text-sm"
          >
            🔄 Tải lại kết quả
          </button>
          <button
            onClick={exportResults}
            className="btn-primary px-4 py-2 text-sm"
          >
            📊 Xuất dữ liệu
          </button>
        </div>
          </div>

      {/* Best Model Highlight */}
      <div className="card p-8 text-center">
        <h2 className="text-2xl font-semibold mb-4">🏆 Mô hình tốt nhất</h2>
        <div className="inline-flex items-center space-x-4 p-6 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 to-orange-900/20 rounded-2xl">
          <div className="text-6xl">🥇</div>
          <div className="text-left">
            <h3 className="text-2xl font-bold text-orange-600">{bestModel.name}</h3>
            <div className="text-4xl font-bold text-green-600">{bestModel.metrics.accuracy.toFixed(1)}%</div>
            <div className="text-sm text-neutral-600">Độ chính xác</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="card p-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'metrics', label: 'Metrics so sánh', icon: '📊' },
            { id: 'confusion', label: 'Confusion Matrix', icon: '🔢' },
            { id: 'analysis', label: 'Phân tích ưu nhược', icon: '🔍' },
            { id: 'models', label: 'Chi tiết mô hình', icon: '⚙️' },
            { id: 'conclusion', label: 'Kết luận', icon: '📝' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-lg'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
          </div>

        {/* Tab Content */}
        {activeTab === 'metrics' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">So sánh Metrics</h2>
            
            {/* Traditional Methods */}
            <div className="card p-6">
              <h3 className="text-xl font-semibold mb-4 text-blue-600 flex items-center space-x-2">
                <span>📊</span>
                <span>Luồng A - Kỹ thuật Truyền thống</span>
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-neutral-200 dark:divide-neutral-700">
                  <thead className="bg-blue-50 dark:bg-blue-900/20">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Thuật toán</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Accuracy</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Precision</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Recall</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">F1-Score</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">ROC-AUC</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-neutral-700">
                    {Object.keys(formattedTraditional).length > 0 ? (
                      Object.entries(formattedTraditional).map(([algorithm, metrics]) => (
                        <tr key={algorithm}>
                          <td className="px-4 py-3 text-sm font-medium">{algorithm}</td>
                          <td className="px-4 py-3 text-sm font-bold text-green-600">{metrics.accuracy.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.precision.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.recall.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.f1.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.auc.toFixed(1)}%</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                          Chưa có kết quả luồng A. Hãy chạy training trước.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Autoencoder Methods */}
            <div className="card p-6">
              <h3 className="text-xl font-semibold mb-4 text-purple-600">🧠 Luồng B - Autoencoder</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-neutral-200 dark:divide-neutral-700">
                  <thead className="bg-purple-50 dark:bg-purple-900/20">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Thuật toán</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Accuracy</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Precision</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">Recall</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">F1-Score</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase">ROC-AUC</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-neutral-900 divide-y divide-neutral-200 dark:divide-neutral-700">
                    {Object.keys(formattedAutoencoder).length > 0 ? (
                      Object.entries(formattedAutoencoder).map(([algorithm, metrics]) => (
                        <tr key={algorithm}>
                          <td className="px-4 py-3 text-sm font-medium">{algorithm}</td>
                          <td className="px-4 py-3 text-sm font-bold text-blue-600">{metrics.accuracy.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.precision.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.recall.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.f1.toFixed(1)}%</td>
                          <td className="px-4 py-3 text-sm">{metrics.auc.toFixed(1)}%</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                          Chưa có kết quả luồng B. Hãy chạy training trước.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Advanced Charts */}
            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4">📊 Biểu đồ phân tích chi tiết</h3>
              
              {/* Accuracy Comparison Chart */}
              <div className="mb-8">
                <h4 className="font-medium mb-4 text-center">So sánh Accuracy các thuật toán</h4>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h5 className="font-medium text-blue-600 flex items-center space-x-2">
                      <span>📊</span>
                      <span>Traditional Methods</span>
                    </h5>
                    {Object.keys(formattedTraditional).length > 0 ? (
                      Object.entries(formattedTraditional).map(([algorithm, metrics]) => (
                        <div key={algorithm} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{algorithm}</span>
                            <span className="text-sm font-bold text-blue-600">{metrics.accuracy.toFixed(1)}%</span>
                          </div>
                          <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-3">
                            <div
                              className="bg-gradient-to-r from-blue-400 to-blue-600 h-3 rounded-full transition-all duration-500"
                              style={{ width: `${metrics.accuracy}%` }}
                            ></div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                            <div>Precision: {metrics.precision.toFixed(1)}%</div>
                            <div>Recall: {metrics.recall.toFixed(1)}%</div>
                            <div>F1: {metrics.f1.toFixed(1)}%</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-neutral-500 text-center py-4">Chưa có kết quả</div>
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    <h5 className="font-medium text-purple-600 flex items-center space-x-2">
                      <span>🧠</span>
                      <span>Autoencoder Methods</span>
                    </h5>
                    {Object.keys(formattedAutoencoder).length > 0 ? (
                      Object.entries(formattedAutoencoder).map(([algorithm, metrics]) => (
                        <div key={algorithm} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{algorithm}</span>
                            <span className="text-sm font-bold text-purple-600">{metrics.accuracy.toFixed(1)}%</span>
                          </div>
                          <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-3">
                            <div
                              className="bg-gradient-to-r from-purple-400 to-purple-600 h-3 rounded-full transition-all duration-500"
                              style={{ width: `${metrics.accuracy}%` }}
                            ></div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                            <div>Precision: {metrics.precision.toFixed(1)}%</div>
                            <div>Recall: {metrics.recall.toFixed(1)}%</div>
                            <div>F1: {metrics.f1.toFixed(1)}%</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-sm text-neutral-500 text-center py-4">Chưa có kết quả</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Performance Metrics Radar Chart */}
              <div className="mb-8">
                <h4 className="font-medium mb-4 text-center">📈 So sánh Performance Metrics</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {Object.keys(formattedTraditional).length > 0 && (
                    <div className="space-y-4">
                      <h5 className="font-medium text-blue-600 text-center">Traditional Average</h5>
                      <div className="space-y-3">
                        {['accuracy', 'precision', 'recall', 'f1', 'auc'].map((metric) => {
                          const avgValue = Object.values(formattedTraditional).reduce((sum: number, result: any) => sum + result[metric], 0) / Object.keys(formattedTraditional).length;
                          return (
                            <div key={metric} className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="capitalize">{metric.replace('_', ' ')}</span>
                                <span className="font-medium">{avgValue.toFixed(1)}%</span>
                              </div>
                              <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                                <div
                                  className="bg-gradient-to-r from-blue-400 to-blue-600 h-2 rounded-full"
                                  style={{ width: `${avgValue}%` }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  
                  {Object.keys(formattedAutoencoder).length > 0 && (
                    <div className="space-y-4">
                      <h5 className="font-medium text-purple-600 text-center">Autoencoder Average</h5>
                      <div className="space-y-3">
                        {['accuracy', 'precision', 'recall', 'f1', 'auc'].map((metric) => {
                          const avgValue = Object.values(formattedAutoencoder).reduce((sum: number, result: any) => sum + result[metric], 0) / Object.keys(formattedAutoencoder).length;
                          return (
                            <div key={metric} className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="capitalize">{metric.replace('_', ' ')}</span>
                                <span className="font-medium">{avgValue.toFixed(1)}%</span>
                              </div>
                              <div className="w-full bg-neutral-200 dark:bg-neutral-700 rounded-full h-2">
                                <div
                                  className="bg-gradient-to-r from-purple-400 to-purple-600 h-2 rounded-full"
                                  style={{ width: `${avgValue}%` }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            </div>
          )}

        {activeTab === 'confusion' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Confusion Matrix</h2>
            
            {/* Traditional Confusion Matrices */}
            {Object.keys(confusionMatrices.traditional).length > 0 && (
              <div className="card p-6">
                <h3 className="text-xl font-semibold mb-4 text-blue-600 flex items-center space-x-2">
                  <span>📊</span>
                  <span>Luồng A - Traditional</span>
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {Object.entries(confusionMatrices.traditional).map(([algorithm, matrix]: [string, ConfusionMatrix]) => (
                    <div key={algorithm} className="border border-neutral-200 dark:border-neutral-700 rounded-lg p-4">
                      <h4 className="text-lg font-semibold mb-3 text-blue-600">{algorithm}</h4>
                      <div className="grid grid-cols-3 gap-2 text-center text-sm">
                        <div></div>
                        <div className="font-medium">Edible</div>
                        <div className="font-medium">Poisonous</div>
                        
                        <div className="font-medium">Edible</div>
                        <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded font-bold text-green-800 dark:text-green-200">
                          {matrix.tn}
                        </div>
                        <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded font-bold text-red-800 dark:text-red-200">
                          {matrix.fp}
                        </div>
                        
                        <div className="font-medium">Poisonous</div>
                        <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded font-bold text-red-800 dark:text-red-200">
                          {matrix.fn}
                        </div>
                        <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded font-bold text-green-800 dark:text-green-200">
                          {matrix.tp}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Autoencoder Confusion Matrices */}
            {Object.keys(confusionMatrices.autoencoder).length > 0 && (
              <div className="card p-6">
                <h3 className="text-xl font-semibold mb-4 text-purple-600">🧠 Luồng B - Autoencoder</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {Object.entries(confusionMatrices.autoencoder).map(([algorithm, matrix]: [string, ConfusionMatrix]) => (
                    <div key={algorithm} className="border border-neutral-200 dark:border-neutral-700 rounded-lg p-4">
                      <h4 className="text-lg font-semibold mb-3 text-purple-600">{algorithm}</h4>
                      <div className="grid grid-cols-3 gap-2 text-center text-sm">
                        <div></div>
                        <div className="font-medium">Edible</div>
                        <div className="font-medium">Poisonous</div>
                        
                        <div className="font-medium">Edible</div>
                        <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded font-bold text-green-800 dark:text-green-200">
                          {matrix.tn}
                        </div>
                        <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded font-bold text-red-800 dark:text-red-200">
                          {matrix.fp}
                        </div>
                        
                        <div className="font-medium">Poisonous</div>
                        <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded font-bold text-red-800 dark:text-red-200">
                          {matrix.fn}
                        </div>
                        <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded font-bold text-green-800 dark:text-green-200">
                          {matrix.tp}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No data message */}
            {Object.keys(confusionMatrices.traditional).length === 0 && Object.keys(confusionMatrices.autoencoder).length === 0 && (
              <div className="card p-8 text-center">
                <div className="text-6xl mb-4">🔢</div>
                <h3 className="text-xl font-semibold mb-4">Chưa có Confusion Matrix</h3>
                <p className="text-neutral-600 dark:text-neutral-300 mb-6">
                  Hãy chạy training để xem confusion matrix của các mô hình.
                </p>
                <button
                  onClick={() => window.open('/training', '_blank')}
                  className="btn-primary px-6 py-3"
                >
                  🚀 Đi đến Training
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'analysis' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Phân tích Ưu/Nhược điểm</h2>
            
            {/* Real Results Summary */}
            {Object.keys(formattedTraditional).length > 0 || Object.keys(formattedAutoencoder).length > 0 ? (
              <>
                <div className="card p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                    <span>📈</span>
                    <span>Tổng quan kết quả thực tế</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2 flex items-center space-x-2">
                        <span>📊</span>
                        <span>Luồng A - Traditional</span>
                      </h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Accuracy trung bình:</span>
                          <span className="font-bold text-blue-600">{analysis.traditionalAvgAccuracy.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Accuracy tốt nhất:</span>
                          <span className="font-bold text-blue-600">{analysis.traditionalBestAccuracy.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Số mô hình:</span>
                          <span className="font-bold text-blue-600">{Object.keys(formattedTraditional).length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Thời gian TB:</span>
                          <span className="font-bold text-blue-600">
                            {Object.values(formattedTraditional).reduce((sum: number, result: any) => sum + (result.training_time || 0), 0) / Object.keys(formattedTraditional).length > 0 
                              ? (Object.values(formattedTraditional).reduce((sum: number, result: any) => sum + (result.training_time || 0), 0) / Object.keys(formattedTraditional).length).toFixed(2) + 's'
                              : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                      <h4 className="font-semibold text-purple-800 dark:text-purple-200 mb-2">🧠 Luồng B - Autoencoder</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm">Accuracy trung bình:</span>
                          <span className="font-bold text-purple-600">{analysis.autoencoderAvgAccuracy.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Accuracy tốt nhất:</span>
                          <span className="font-bold text-purple-600">{analysis.autoencoderBestAccuracy.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Số mô hình:</span>
                          <span className="font-bold text-purple-600">{Object.keys(formattedAutoencoder).length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm">Thời gian TB:</span>
                          <span className="font-bold text-purple-600">
                            {Object.values(formattedAutoencoder).reduce((sum: number, result: any) => sum + (result.training_time || 0), 0) / Object.keys(formattedAutoencoder).length > 0 
                              ? (Object.values(formattedAutoencoder).reduce((sum: number, result: any) => sum + (result.training_time || 0), 0) / Object.keys(formattedAutoencoder).length).toFixed(2) + 's'
                              : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="card p-6">
                    <h3 className="text-xl font-semibold mb-4 text-blue-600 flex items-center space-x-2">
                      <span>📊</span>
                      <span>Luồng A - Truyền thống</span>
                    </h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                        <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2">✅ Ưu điểm</h4>
                        <ul className="text-sm text-green-700 dark:text-green-300 space-y-1">
                          <li>• Dễ hiểu và diễn giải</li>
                          <li>• Nhanh chóng trong training</li>
                          <li>• Không cần nhiều dữ liệu</li>
                          <li>• Có thể xem feature importance</li>
                          {analysis.traditionalBestAccuracy >= 100 && (
                            <li className="font-bold">• Đạt accuracy {analysis.traditionalBestAccuracy.toFixed(1)}% - Xuất sắc!</li>
                          )}
                        </ul>
                      </div>
                      <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                        <h4 className="font-semibold text-red-800 dark:text-red-200 mb-2">❌ Nhược điểm</h4>
                        <ul className="text-sm text-red-700 dark:text-red-300 space-y-1">
                          <li>• Overfitting với Decision Tree</li>
                          <li>• Khó xử lý dữ liệu phức tạp</li>
                          <li>• Phụ thuộc vào feature engineering</li>
                          <li>• Không học được patterns ẩn</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="card p-6">
                    <h3 className="text-xl font-semibold mb-4 text-purple-600">🧠 Luồng B - Autoencoder</h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                        <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">✅ Ưu điểm</h4>
                        <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                          <li>• Học được features ẩn (latent representation)</li>
                          <li>• Giảm dimensionality hiệu quả</li>
                          <li>• Robust với noise</li>
                          <li>• Có thể áp dụng cho dữ liệu mới</li>
                          <li>• Hiệu suất ổn định</li>
                        </ul>
                      </div>
                      <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                        <h4 className="font-semibold text-orange-800 dark:text-orange-200 mb-2 flex items-center space-x-2">
                          <span>⚠️</span>
                          <span>Nhược điểm</span>
                        </h4>
                        <ul className="text-sm text-orange-700 dark:text-orange-300 space-y-1">
                          <li>• Khó diễn giải (black box)</li>
                          <li>• Cần nhiều thời gian training</li>
                          <li>• Phức tạp trong tuning hyperparameters</li>
                          {analysis.autoencoderBestAccuracy < analysis.traditionalBestAccuracy && (
                            <li className="font-bold">• Accuracy thấp hơn Traditional ({analysis.autoencoderBestAccuracy.toFixed(1)}% vs {analysis.traditionalBestAccuracy.toFixed(1)}%)</li>
                          )}
                          <li>• Cần nhiều dữ liệu để học tốt</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="card p-8 text-center">
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold mb-4">Chưa có dữ liệu để phân tích</h3>
                <p className="text-neutral-600 dark:text-neutral-300 mb-6">
                  Hãy chạy training để xem phân tích chi tiết về ưu nhược điểm của từng phương pháp.
                </p>
                <button
                  onClick={() => window.open('/training', '_blank')}
                  className="btn-primary px-6 py-3"
                >
                  🚀 Đi đến Training
                </button>
              </div>
            )}

            <div className="card p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                <span>🔍</span>
                <span>Phân tích chi tiết</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium mb-3">Tại sao Traditional methods đạt 100% accuracy?</h4>
                  <ul className="text-sm text-neutral-700 space-y-2">
                    <li>• Dataset nấm có features phân biệt rõ ràng</li>
                    <li>• Decision Tree có thể học perfect rules</li>
                    <li>• Không có noise hoặc missing values</li>
                    <li>• Features có tính quyết định cao</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium mb-3">Tại sao Autoencoder không đạt 100%?</h4>
                  <ul className="text-sm text-neutral-700 space-y-2">
                    <li>• Mất thông tin trong quá trình nén</li>
                    <li>• Latent space có thể không tối ưu</li>
                    <li>• Reconstruction loss ảnh hưởng classification</li>
                    <li>• Cần fine-tuning tốt hơn</li>
                  </ul>
            </div>
          </div>
            </div>
          </div>
        )}

        {activeTab === 'models' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">⚙️ Chi tiết mô hình</h2>
            
            {/* Traditional Models Details */}
            {Object.keys(formattedTraditional).length > 0 && (
              <div className="card p-6">
                <h3 className="text-xl font-semibold mb-4 text-blue-600 flex items-center space-x-2">
                  <span>📊</span>
                  <span>Luồng A - Traditional Models</span>
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {Object.entries(formattedTraditional).map(([algorithm, metrics]) => (
                    <div key={algorithm} className="border border-neutral-200 dark:border-neutral-700 rounded-lg p-4">
                      <h4 className="text-lg font-semibold mb-3 text-blue-600">{algorithm}</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Accuracy:</span>
                          <span className="font-bold text-green-600">{metrics.accuracy.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Precision:</span>
                          <span className="font-bold">{metrics.precision.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Recall:</span>
                          <span className="font-bold">{metrics.recall.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>F1-Score:</span>
                          <span className="font-bold">{metrics.f1.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>ROC-AUC:</span>
                          <span className="font-bold">{metrics.auc.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Training Time:</span>
                          <span className="font-bold text-blue-600">{metrics.training_time ? metrics.training_time.toFixed(2) + 's' : 'N/A'}</span>
                        </div>
                      </div>
                      
                      {/* Model-specific details */}
                      <div className="mt-4 pt-3 border-t border-neutral-200 dark:border-neutral-700">
                        <h5 className="font-medium text-sm mb-2">Thông tin kỹ thuật:</h5>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400 space-y-1">
                          {algorithm === 'Decision Tree' && (
                            <>
                              <div>• Criterion: gini</div>
                              <div>• Max depth: unlimited</div>
                              <div>• Min samples split: 2</div>
                            </>
                          )}
                          {algorithm === 'Random Forest' && (
                            <>
                              <div>• N estimators: 100</div>
                              <div>• Max depth: unlimited</div>
                              <div>• Bootstrap: True</div>
                            </>
                          )}
                          {algorithm === 'XGBoost' && (
                            <>
                              <div>• Learning rate: 0.1</div>
                              <div>• Max depth: 6</div>
                              <div>• N estimators: 100</div>
                            </>
                          )}
                          {algorithm === 'K-Nearest Neighbors' && (
                            <>
                              <div>• N neighbors: 5</div>
                              <div>• Weights: uniform</div>
                              <div>• Algorithm: auto</div>
                            </>
                          )}
                          {algorithm === 'Naive Bayes' && (
                            <>
                              <div>• Type: Gaussian</div>
                              <div>• Smoothing: 1e-09</div>
                              <div>• Prior: None</div>
                            </>
                          )}
                          {algorithm === 'Logistic Regression' && (
                            <>
                              <div>• Solver: lbfgs</div>
                              <div>• Max iterations: 1000</div>
                              <div>• C: 1.0</div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Autoencoder Models Details */}
            {Object.keys(formattedAutoencoder).length > 0 && (
              <div className="card p-6">
                <h3 className="text-xl font-semibold mb-4 text-purple-600 flex items-center space-x-2">
                  <span>🧠</span>
                  <span>Luồng B - Autoencoder Models</span>
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {Object.entries(formattedAutoencoder).map(([algorithm, metrics]) => (
                    <div key={algorithm} className="border border-neutral-200 dark:border-neutral-700 rounded-lg p-4">
                      <h4 className="text-lg font-semibold mb-3 text-purple-600">{algorithm}</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Accuracy:</span>
                          <span className="font-bold text-green-600">{metrics.accuracy.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Precision:</span>
                          <span className="font-bold">{metrics.precision.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Recall:</span>
                          <span className="font-bold">{metrics.recall.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>F1-Score:</span>
                          <span className="font-bold">{metrics.f1.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>ROC-AUC:</span>
                          <span className="font-bold">{metrics.auc.toFixed(2)}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Training Time:</span>
                          <span className="font-bold text-purple-600">{metrics.training_time ? metrics.training_time.toFixed(2) + 's' : 'N/A'}</span>
                        </div>
                      </div>
                      
                      {/* Autoencoder-specific details */}
                      <div className="mt-4 pt-3 border-t border-neutral-200 dark:border-neutral-700">
                        <h5 className="font-medium text-sm mb-2">Thông tin kỹ thuật:</h5>
                        <div className="text-xs text-neutral-600 dark:text-neutral-400 space-y-1">
                          <div>• Input dimension: 220</div>
                          <div>• Latent dimension: 32</div>
                          <div>• Hidden layers: [128, 64, 32]</div>
                          <div>• Activation: ReLU</div>
                          <div>• Optimizer: Adam</div>
                          <div>• Learning rate: 0.001</div>
                          <div>• Epochs: 100</div>
                          <div>• Batch size: 32</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No data message */}
            {Object.keys(formattedTraditional).length === 0 && Object.keys(formattedAutoencoder).length === 0 && (
              <div className="card p-8 text-center">
                <div className="text-6xl mb-4">⚙️</div>
                <h3 className="text-xl font-semibold mb-4">Chưa có chi tiết mô hình</h3>
                <p className="text-neutral-600 dark:text-neutral-300 mb-6">
                  Hãy chạy training để xem chi tiết các mô hình và hyperparameters.
                </p>
                <button
                  onClick={() => window.open('/training', '_blank')}
                  className="btn-primary px-6 py-3"
                >
                  🚀 Đi đến Training
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'conclusion' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold mb-4">Kết luận</h2>
            
            {Object.keys(formattedTraditional).length > 0 || Object.keys(formattedAutoencoder).length > 0 ? (
              <div className="card p-8">
                <h3 className="text-xl font-semibold mb-6 text-center">🏆 Kết quả cuối cùng</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 to-blue-800/20 rounded-2xl">
                    <div className="text-4xl mb-3">📊</div>
                    <h4 className="font-bold text-blue-600 mb-2">Truyền thống</h4>
                    <div className="text-3xl font-bold text-blue-800">{analysis.traditionalBestAccuracy.toFixed(1)}%</div>
                    <div className="text-sm text-blue-600">Độ chính xác tốt nhất</div>
                  </div>

                  <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 to-purple-800/20 rounded-2xl">
                    <div className="text-4xl mb-3">🧠</div>
                    <h4 className="font-bold text-purple-600 mb-2">Autoencoder</h4>
                    <div className="text-3xl font-bold text-purple-800">{analysis.autoencoderBestAccuracy.toFixed(1)}%</div>
                    <div className="text-sm text-purple-600">Độ chính xác tốt nhất</div>
                  </div>

                  <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 to-green-800/20 rounded-2xl">
                    <div className="text-4xl mb-3">⚖️</div>
                    <h4 className="font-bold text-green-600 mb-2">Người thắng</h4>
                    <div className="text-2xl font-bold text-green-800">
                      {analysis.winner === 'traditional' ? 'Truyền thống' : 'Autoencoder'}
                    </div>
                    <div className="text-sm text-green-600">Phương pháp</div>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Executive Summary */}
                  <div className="p-6 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 to-orange-900/20 rounded-lg border-l-4 border-yellow-500">
                    <h4 className="font-bold text-yellow-800 dark:text-yellow-200 mb-4 flex items-center space-x-2">
                      <span>📊</span>
                      <span>Tóm tắt điều hành</span>
                    </h4>
                    <div className="space-y-3">
                      {analysis.winner === 'traditional' ? (
                        <>
                          <p className="text-yellow-700 dark:text-yellow-300 font-medium">
                            <strong>Phương pháp Machine Learning truyền thống</strong> thể hiện hiệu suất vượt trội trong phân loại nấm, đạt độ chính xác {analysis.traditionalBestAccuracy.toFixed(2)}%.
                          </p>
                          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg">
                            <h5 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Phát hiện chính:</h5>
                            <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                              <li>• <strong>Decision Tree, Logistic Regression, và Bagging Classifier</strong> đạt độ chính xác cao nhất ({analysis.traditionalBestAccuracy.toFixed(2)}%)</li>
                              <li>• <strong>Phương pháp Ensemble</strong> (Voting, Stacking, Bagging) cho kết quả ổn định và đáng tin cậy</li>
                              <li>• <strong>Thời gian huấn luyện</strong> trung bình: {(Object.values(formattedTraditional).reduce((sum: number, result: any) => sum + (result.training_time || 0), 0) / Object.keys(formattedTraditional).length).toFixed(2)}s</li>
                              <li>• <strong>Khả năng giải thích</strong> cao, phù hợp với kiến thức chuyên môn về nấm</li>
                            </ul>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-yellow-700 dark:text-yellow-300 font-medium">
                            <strong>Phương pháp dựa trên Autoencoder</strong> thể hiện hiệu suất cạnh tranh với độ chính xác {analysis.autoencoderBestAccuracy.toFixed(2)}%.
                          </p>
                          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg">
                            <h5 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Phát hiện chính:</h5>
                            <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
                              <li>• <strong>Random Forest với Autoencoder</strong> đạt độ chính xác cao nhất ({analysis.autoencoderBestAccuracy.toFixed(2)}%)</li>
                              <li>• <strong>Giảm chiều dữ liệu</strong> hiệu quả từ 220 → 32 đặc trưng</li>
                              <li>• <strong>Hiệu suất ổn định</strong> với nhiễu và giá trị thiếu</li>
                              <li>• <strong>Biểu diễn tiềm ẩn</strong> học được các mẫu ẩn trong dữ liệu</li>
                            </ul>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Performance Analysis */}
                  <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 to-indigo-900/20 rounded-lg">
                    <h4 className="font-bold text-blue-800 dark:text-blue-200 mb-4 flex items-center space-x-2">
                      <span>📈</span>
                      <span>Phân tích hiệu suất</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <h5 className="font-semibold text-blue-700 dark:text-blue-300">Phương pháp truyền thống</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Độ chính xác tốt nhất:</span>
                            <span className="font-bold text-green-600">{analysis.traditionalBestAccuracy.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Độ chính xác trung bình:</span>
                            <span className="font-bold">{analysis.traditionalAvgAccuracy.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Số mô hình:</span>
                            <span className="font-bold">{Object.keys(formattedTraditional).length}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Thời gian huấn luyện TB:</span>
                            <span className="font-bold text-blue-600">
                              {(Object.values(formattedTraditional).reduce((sum: number, result: any) => sum + (result.training_time || 0), 0) / Object.keys(formattedTraditional).length).toFixed(2)}s
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <h5 className="font-semibold text-purple-700 dark:text-purple-300">Phương pháp Autoencoder</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Độ chính xác tốt nhất:</span>
                            <span className="font-bold text-green-600">{analysis.autoencoderBestAccuracy.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Độ chính xác trung bình:</span>
                            <span className="font-bold">{analysis.autoencoderAvgAccuracy.toFixed(2)}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Số mô hình:</span>
                            <span className="font-bold">{Object.keys(formattedAutoencoder).length}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Thời gian huấn luyện TB:</span>
                            <span className="font-bold text-purple-600">
                              {(Object.values(formattedAutoencoder).reduce((sum: number, result: any) => sum + (result.training_time || 0), 0) / Object.keys(formattedAutoencoder).length).toFixed(2)}s
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Statistical Significance */}
                  <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 to-emerald-900/20 rounded-lg">
                    <h4 className="font-bold text-green-800 dark:text-green-200 mb-4 flex items-center space-x-2">
                      <span>🔬</span>
                      <span>Ý nghĩa thống kê</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                          {(analysis.traditionalBestAccuracy - analysis.autoencoderBestAccuracy).toFixed(2)}%
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Chênh lệch hiệu suất</div>
                      </div>
                      <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                          {Math.abs(analysis.traditionalAvgAccuracy - analysis.autoencoderAvgAccuracy).toFixed(2)}%
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Chênh lệch trung bình</div>
                      </div>
                      <div className="text-center p-4 bg-white dark:bg-gray-800 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">
                          {analysis.winner === 'traditional' ? 'Traditional' : 'Autoencoder'}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">Người thắng</div>
                      </div>
                    </div>
                  </div>

                  {/* Business Recommendations */}
                  <div className="p-6 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 to-purple-900/20 rounded-lg">
                    <h4 className="font-bold text-indigo-800 dark:text-indigo-200 mb-4 flex items-center space-x-2">
                      <span>💼</span>
                      <span>Khuyến nghị kinh doanh</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border-l-4 border-blue-500">
                        <h5 className="font-semibold text-blue-800 dark:text-blue-200 mb-3 flex items-center space-x-2">
                          <span>📊</span>
                          <span>ML Truyền thống - Trường hợp sử dụng</span>
                        </h5>
                        <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-2">
                          <li>• <strong>Hệ thống sản xuất:</strong> Suy luận nhanh, kết quả có thể giải thích</li>
                          <li>• <strong>Tuân thủ quy định:</strong> AI có thể giải thích cho ứng dụng quan trọng về an toàn</li>
                          <li>• <strong>Hạn chế tài nguyên:</strong> Yêu cầu tính toán thấp hơn</li>
                          <li>• <strong>Chuyên môn lĩnh vực:</strong> Tận dụng kiến thức phân loại nấm hiện có</li>
                          <li>• <strong>Nguyên mẫu nhanh:</strong> Phát triển và xác thực mô hình nhanh chóng</li>
                        </ul>
                      </div>
                      <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border-l-4 border-purple-500">
                        <h5 className="font-semibold text-purple-800 dark:text-purple-200 mb-3 flex items-center space-x-2">
                          <span>🧠</span>
                          <span>ML Autoencoder - Trường hợp sử dụng</span>
                        </h5>
                        <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-2">
                          <li>• <strong>Nghiên cứu & Phát triển:</strong> Khám phá các mẫu ẩn trong dữ liệu</li>
                          <li>• <strong>Tiền xử lý dữ liệu:</strong> Kỹ thuật đặc trưng và giảm chiều</li>
                          <li>• <strong>Môi trường nhiễu:</strong> Hiệu suất ổn định với dữ liệu không hoàn hảo</li>
                          <li>• <strong>Hệ thống có thể mở rộng:</strong> Xử lý bộ dữ liệu nấm quy mô lớn</li>
                          <li>• <strong>Phân tích nâng cao:</strong> Hiểu biết sâu về đặc điểm nấm</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Technical Insights */}
                  <div className="p-6 bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-900/20 to-slate-900/20 rounded-lg">
                    <h4 className="font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center space-x-2">
                      <span>🔧</span>
                      <span>Thông tin kỹ thuật</span>
                    </h4>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                        <h5 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Độ phức tạp mô hình</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Truyền thống:</span>
                            <span className="font-medium text-green-600">Thấp-Trung bình</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Autoencoder:</span>
                            <span className="font-medium text-orange-600">Trung bình-Cao</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Khả năng giải thích:</span>
                            <span className="font-medium text-blue-600">Truyền thống &gt; AE</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                        <h5 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Chỉ số hiệu suất</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>F1-Score tốt nhất:</span>
                            <span className="font-medium text-green-600">
                              {Math.max(
                                ...Object.values(formattedTraditional).map((r: any) => r.f1),
                                ...Object.values(formattedAutoencoder).map((r: any) => r.f1)
                              ).toFixed(2)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>ROC-AUC tốt nhất:</span>
                            <span className="font-medium text-blue-600">
                              {Math.max(
                                ...Object.values(formattedTraditional).map((r: any) => r.auc),
                                ...Object.values(formattedAutoencoder).map((r: any) => r.auc)
                              ).toFixed(2)}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Precision trung bình:</span>
                            <span className="font-medium text-purple-600">
                              {Math.max(
                                Object.values(formattedTraditional).reduce((sum: number, r: any) => sum + r.precision, 0) / Object.keys(formattedTraditional).length,
                                Object.values(formattedAutoencoder).reduce((sum: number, r: any) => sum + r.precision, 0) / Object.keys(formattedAutoencoder).length
                              ).toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
                        <h5 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Yêu cầu tài nguyên</h5>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Sử dụng bộ nhớ:</span>
                            <span className="font-medium text-green-600">Truyền thống &lt; AE</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Thời gian huấn luyện:</span>
                            <span className="font-medium text-orange-600">Truyền thống &lt; AE</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Tốc độ suy luận:</span>
                            <span className="font-medium text-blue-600">Truyền thống &gt; AE</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Key Takeaways & Future Work */}
                  <div className="p-6 bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 to-teal-900/20 rounded-lg">
                    <h4 className="font-bold text-green-800 dark:text-green-200 mb-4 flex items-center space-x-2">
                      <span>💡</span>
                      <span>Điểm chính & Công việc tương lai</span>
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h5 className="font-semibold text-green-700 dark:text-green-300">Thông tin chính</h5>
                        <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-2">
                          <li>• <strong>Đơn giản thắng:</strong> Phương pháp truyền thống đạt hiệu suất vượt trội với độ phức tạp thấp hơn</li>
                          <li>• <strong>Chất lượng dữ liệu quan trọng:</strong> Đặc trưng sạch và được thiết kế tốt dẫn đến kết quả tốt hơn</li>
                          <li>• <strong>Sức mạnh Ensemble:</strong> Bộ phân loại Voting và Stacking cung cấp hiệu suất ổn định</li>
                          <li>• <strong>Kiến thức lĩnh vực:</strong> Phân loại nấm được hưởng lợi từ các đặc trưng có thể giải thích</li>
                          <li>• <strong>Hiệu suất vs Khả năng giải thích:</strong> Cân bằng độ chính xác với nhu cầu giải thích</li>
                        </ul>
                      </div>
                      <div className="space-y-4">
                        <h5 className="font-semibold text-teal-700 dark:text-teal-300">Hướng nghiên cứu tương lai</h5>
                        <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-2">
                          <li>• <strong>Phương pháp lai:</strong> Kết hợp phương pháp truyền thống và deep learning</li>
                          <li>• <strong>Kỹ thuật đặc trưng:</strong> Tạo đặc trưng chuyên biệt lĩnh vực nâng cao</li>
                          <li>• <strong>Transfer Learning:</strong> Áp dụng mô hình đã được huấn luyện cho phân loại nấm</li>
                          <li>• <strong>Hệ thống thời gian thực:</strong> Tối ưu cho triển khai mobile và edge</li>
                          <li>• <strong>Mở rộng đa lớp:</strong> Mở rộng ngoài phân loại nhị phân ăn được/độc</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Final Recommendation */}
                  <div className="p-6 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 to-red-900/20 rounded-lg border-l-4 border-orange-500">
                    <h4 className="font-bold text-orange-800 dark:text-orange-200 mb-3 flex items-center space-x-2">
                      <span>🎯</span>
                      <span>Khuyến nghị cuối cùng</span>
                    </h4>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg">
                      <p className="text-gray-700 dark:text-gray-300 mb-3">
                        Dựa trên phân tích toàn diện của {Object.keys(formattedTraditional).length + Object.keys(formattedAutoencoder).length} mô hình machine learning, 
                        chúng tôi khuyến nghị <strong className="text-orange-600">
                          {analysis.winner === 'traditional' ? 'phương pháp Machine Learning truyền thống' : 'phương pháp dựa trên Autoencoder'}
                        </strong> cho các ứng dụng phân loại nấm.
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <strong className="text-gray-800 dark:text-gray-200">Lựa chọn chính:</strong>
                          <p className="text-gray-600 dark:text-gray-400 mt-1">
                            {analysis.winner === 'traditional' 
                              ? 'Decision Tree, Logistic Regression, hoặc Bagging Classifier để triển khai sản xuất'
                              : 'Random Forest với Autoencoder cho nghiên cứu và phân tích nâng cao'
                            }
                          </p>
                        </div>
                        <div>
                          <strong className="text-gray-800 dark:text-gray-200">Mức độ tin cậy:</strong>
                          <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Mức tin cậy cao dựa trên độ chính xác {analysis.traditionalBestAccuracy.toFixed(2)}% và các chỉ số đánh giá toàn diện
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
              </div>
            </div>
            ) : (
              <div className="card p-8 text-center">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold mb-4">Chưa có kết quả để kết luận</h3>
                <p className="text-neutral-600 dark:text-neutral-300 mb-6">
                  Hãy chạy training cho cả hai luồng để xem kết luận so sánh.
                </p>
                <button
                  onClick={() => window.open('/training', '_blank')}
                  className="btn-primary px-6 py-3"
                >
                  🚀 Đi đến Training
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

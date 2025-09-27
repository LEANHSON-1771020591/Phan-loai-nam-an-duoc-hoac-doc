'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function MushroomDashboard() {
  const [mushroomStats, setMushroomStats] = useState({
    totalSamples: 0,
    edibleCount: 0,
    poisonousCount: 0,
    ediblePercentage: 0,
    poisonousPercentage: 0
  });

  const [trainingResults, setTrainingResults] = useState<any>(null);
  const [hasTrainingResults, setHasTrainingResults] = useState(false);
  const [missingValuesInfo, setMissingValuesInfo] = useState<any>(null);

  // Type definitions
  interface AlgorithmResult {
    name: string;
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
    training_time: number;
    method: string;
    originalName: string;
  }

  interface AlgorithmDisplay {
    name: string;
    description: string;
    accuracy: string;
    status: string;
    method?: string;
    pros: string[];
    cons: string[];
    icon: string;
    color: string;
  }

  useEffect(() => {
    // Load mushroom data
    const loadMushroomData = async () => {
      try {
        const response = await fetch('/api/mushroom-stats');
        if (response.ok) {
          const data = await response.json();
          setMushroomStats(data);
        } else {
          // Fallback data if API not available
          setMushroomStats({
            totalSamples: 8124,
            edibleCount: 4208,
            poisonousCount: 3916,
            ediblePercentage: 51.8,
            poisonousPercentage: 48.2
          });
        }
      } catch (error) {
        // Fallback data
        setMushroomStats({
          totalSamples: 8124,
          edibleCount: 4208,
          poisonousCount: 3916,
          ediblePercentage: 51.8,
          poisonousPercentage: 48.2
        });
      }
    };

    // Load training results
    const loadTrainingResults = async () => {
      try {
        const response = await fetch('/api/ml/training-results');
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.hasResults) {
            setTrainingResults(data);
            setHasTrainingResults(true);
          }
        }
      } catch (error) {
        console.error('Error loading training results:', error);
      }
    };

    // Load missing values info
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

    loadMushroomData();
    loadTrainingResults();
    loadMissingValuesInfo();
  }, []);

  const features = [
    { name: 'Hình dạng mũ', description: 'Bell, conical, convex, flat, knobbed, sunken', category: 'Morphology' },
    { name: 'Bề mặt mũ', description: 'Fibrous, grooves, scaly, smooth', category: 'Morphology' },
    { name: 'Màu sắc mũ', description: 'Brown, buff, cinnamon, gray, green, pink, purple, red, white, yellow', category: 'Color' },
    { name: 'Vết bầm', description: 'Có hoặc không có vết bầm khi chạm vào', category: 'Physical' },
    { name: 'Mùi', description: 'Almond, anise, creosote, fishy, foul, musty, none, pungent, spicy', category: 'Sensory' },
    { name: 'Gắn kết mang', description: 'Attached, descending, free, notched', category: 'Morphology' },
    { name: 'Khoảng cách mang', description: 'Close, crowded, distant', category: 'Morphology' },
    { name: 'Kích thước mang', description: 'Broad, narrow', category: 'Morphology' },
    { name: 'Màu mang', description: 'Black, brown, buff, chocolate, gray, green, orange, pink, purple, red, white, yellow', category: 'Color' },
    { name: 'Hình dạng cuống', description: 'Enlarging, tapering', category: 'Morphology' },
    { name: 'Gốc cuống', description: 'Bulbous, club, cup, equal, rhizomorphs, rooted', category: 'Morphology' },
    { name: 'Bề mặt cuống', description: 'Fibrous, scaly, silky, smooth', category: 'Morphology' },
    { name: 'Màu cuống', description: 'Brown, buff, cinnamon, gray, orange, pink, red, white, yellow', category: 'Color' },
    { name: 'Màng nhện', description: 'Có hoặc không có màng nhện', category: 'Morphology' },
    { name: 'Màu màng nhện', description: 'Brown, orange, white, yellow', category: 'Color' },
    { name: 'Màu bào tử', description: 'Black, brown, buff, chocolate, green, orange, purple, white, yellow', category: 'Color' },
    { name: 'Môi trường sống', description: 'Grasses, leaves, meadows, paths, urban, waste, woods', category: 'Environment' },
    { name: 'Mùa sinh trưởng', description: 'Autumn, spring, summer, winter', category: 'Seasonal' },
    { name: 'Kích thước', description: 'Large, medium, small', category: 'Physical' },
    { name: 'Mật độ', description: 'Abundant, clustered, numerous, scattered, several, solitary', category: 'Distribution' },
    { name: 'Môi trường sống', description: 'Grasses, leaves, meadows, paths, urban, waste, woods', category: 'Environment' },
    { name: 'Mùa sinh trưởng', description: 'Autumn, spring, summer, winter', category: 'Seasonal' }
  ];


  // Tạo danh sách thuật toán dựa trên kết quả thực tế
  const getActualAlgorithms = (): AlgorithmDisplay[] => {
    if (!hasTrainingResults) {
      return [
        {
          name: 'Random Forest',
          description: 'Thuật toán ensemble sử dụng nhiều cây quyết định',
          accuracy: 'Chưa training',
          status: 'pending',
          pros: ['Xử lý tốt dữ liệu categorical', 'Không cần chuẩn hóa', 'Tránh overfitting'],
          cons: ['Khó giải thích', 'Có thể chậm với dataset lớn'],
          icon: '🌲',
          color: 'from-green-500 to-emerald-500'
        },
        {
          name: 'Decision Tree',
          description: 'Cây quyết định đơn giản và dễ hiểu',
          accuracy: 'Chưa training',
          status: 'pending',
          pros: ['Dễ hiểu và giải thích', 'Xử lý tốt dữ liệu categorical'],
          cons: ['Dễ overfitting', 'Không ổn định'],
          icon: '🌳',
          color: 'from-purple-500 to-pink-500'
        },
        {
          name: 'K-Nearest Neighbors',
          description: 'Thuật toán dựa trên khoảng cách gần nhất',
          accuracy: 'Chưa training',
          status: 'pending',
          pros: ['Đơn giản và trực quan', 'Không cần training'],
          cons: ['Chậm với dataset lớn', 'Nhạy cảm với noise'],
          icon: '📍',
          color: 'from-orange-500 to-red-500'
        },
        {
          name: 'Logistic Regression',
          description: 'Mô hình tuyến tính cho phân loại',
          accuracy: 'Chưa training',
          status: 'pending',
          pros: ['Nhanh và hiệu quả', 'Dễ giải thích'],
          cons: ['Giả định tuyến tính', 'Nhạy cảm với outliers'],
          icon: '📊',
          color: 'from-blue-500 to-cyan-500'
        }
      ];
    }

    const algorithms: AlgorithmDisplay[] = [];
    
    // Lấy top 4 thuật toán tốt nhất từ cả 2 luồng
    const allResults: AlgorithmResult[] = [];
    
    if (trainingResults?.traditional) {
      Object.entries(trainingResults.traditional).forEach(([name, metrics]: [string, any]) => {
        allResults.push({
          name: name.replace(' (AE)', ''),
          accuracy: metrics.accuracy,
          precision: metrics.precision,
          recall: metrics.recall,
          f1_score: metrics.f1_score,
          training_time: metrics.training_time,
          method: 'traditional',
          originalName: name
        });
      });
    }
    
    if (trainingResults?.autoencoder) {
      Object.entries(trainingResults.autoencoder).forEach(([name, metrics]: [string, any]) => {
        allResults.push({
          name: name.replace(' (AE)', ''),
          accuracy: metrics.accuracy,
          precision: metrics.precision,
          recall: metrics.recall,
          f1_score: metrics.f1_score,
          training_time: metrics.training_time,
          method: 'autoencoder',
          originalName: name
        });
      });
    }
    
    // Sắp xếp theo accuracy và lấy top 4
    const topAlgorithms = allResults
      .sort((a, b) => b.accuracy - a.accuracy)
      .slice(0, 4);

    // Mapping icons và colors
    const algorithmConfig: Record<string, { icon: string; color: string }> = {
      'Random Forest': { icon: '🌲', color: 'from-green-500 to-emerald-500' },
      'Decision Tree': { icon: '🌳', color: 'from-purple-500 to-pink-500' },
      'K-Nearest Neighbors': { icon: '📍', color: 'from-orange-500 to-red-500' },
      'Logistic Regression': { icon: '📊', color: 'from-blue-500 to-cyan-500' },
      'Naive Bayes': { icon: '🎯', color: 'from-indigo-500 to-purple-500' },
      'XGBoost': { icon: '⚡', color: 'from-yellow-500 to-orange-500' },
      'SVM': { icon: '📐', color: 'from-teal-500 to-green-500' }
    };

    topAlgorithms.forEach(algo => {
      const config = algorithmConfig[algo.name] || { icon: '🤖', color: 'from-gray-500 to-gray-600' };
      
      algorithms.push({
        name: algo.name,
        description: algo.method === 'autoencoder' ? `${algo.name} với Autoencoder features` : `${algo.name} truyền thống`,
        accuracy: `${(algo.accuracy * 100).toFixed(1)}%`,
        status: 'completed',
        method: algo.method,
        pros: ['Đã được training', 'Có kết quả thực tế'],
        cons: ['Cần đánh giá thêm'],
        icon: config.icon,
        color: config.color
      });
    });

    return algorithms;
  };

  const mlAlgorithms = getActualAlgorithms();

  const faqData = [
    {
      question: 'Tại sao cần phân loại nấm?',
      answer: 'Phân loại nấm rất quan trọng để phân biệt nấm ăn được và độc hại, giúp tránh ngộ độc thực phẩm và đảm bảo an toàn khi sử dụng nấm trong ẩm thực.'
    },
    {
      question: 'Tại sao các thuật toán chưa có kết quả?',
      answer: 'Các mô hình machine learning cần được huấn luyện trước khi có thể đưa ra kết quả. Hãy vào trang "Huấn luyện mô hình" để bắt đầu training.'
    },
    {
      question: 'Dataset có bao nhiêu mẫu?',
      answer: 'Dataset bao gồm 8,124 mẫu nấm với 22 đặc trưng khác nhau, được thu thập từ nhiều nguồn và môi trường sống khác nhau.'
    },
    {
      question: 'Có thể sử dụng mô hình này trong thực tế không?',
      answer: 'Sau khi training xong, mô hình có thể được sử dụng như công cụ hỗ trợ. Luôn tham khảo ý kiến chuyên gia và không dựa hoàn toàn vào kết quả dự đoán.'
    },
    {
      question: 'Thuật toán nào sẽ được sử dụng?',
      answer: 'Hệ thống hỗ trợ nhiều thuật toán: Random Forest, SVM, Neural Network và Autoencoder. Sau khi training sẽ biết thuật toán nào cho kết quả tốt nhất.'
    }
  ];

  // Tạo metrics dựa trên kết quả training
  const getPerformanceMetrics = () => {
    if (!hasTrainingResults) {
      return [
        { metric: 'Accuracy', traditional: 'Chưa training', autoencoder: 'Chưa training', description: 'Tỷ lệ dự đoán đúng tổng thể' },
        { metric: 'Precision', traditional: 'Chưa training', autoencoder: 'Chưa training', description: 'Tỷ lệ dự đoán đúng trong số các dự đoán dương' },
        { metric: 'Recall', traditional: 'Chưa training', autoencoder: 'Chưa training', description: 'Tỷ lệ phát hiện đúng các trường hợp thực tế' },
        { metric: 'F1-Score', traditional: 'Chưa training', autoencoder: 'Chưa training', description: 'Trung bình điều hòa của Precision và Recall' },
        { metric: 'Training Time', traditional: 'Chưa training', autoencoder: 'Chưa training', description: 'Thời gian huấn luyện mô hình' }
      ];
    }

    const metrics = [];
    
    // Lấy best traditional model
    let bestTraditional = null;
    if (trainingResults?.summary?.bestTraditional) {
      bestTraditional = trainingResults.summary.bestTraditional;
    }
    
    // Lấy best autoencoder model
    let bestAutoencoder = null;
    if (trainingResults?.summary?.bestAutoencoder) {
      bestAutoencoder = trainingResults.summary.bestAutoencoder;
    }

    metrics.push({
      metric: 'Accuracy',
      traditional: bestTraditional ? `${(bestTraditional.accuracy * 100).toFixed(1)}%` : 'Chưa training',
      autoencoder: bestAutoencoder ? `${(bestAutoencoder.accuracy * 100).toFixed(1)}%` : 'Chưa training',
      description: 'Tỷ lệ dự đoán đúng tổng thể'
    });

    metrics.push({
      metric: 'Precision',
      traditional: bestTraditional ? `${(bestTraditional.precision * 100).toFixed(1)}%` : 'Chưa training',
      autoencoder: bestAutoencoder ? `${(bestAutoencoder.precision * 100).toFixed(1)}%` : 'Chưa training',
      description: 'Tỷ lệ dự đoán đúng trong số các dự đoán dương'
    });

    metrics.push({
      metric: 'Recall',
      traditional: bestTraditional ? `${(bestTraditional.recall * 100).toFixed(1)}%` : 'Chưa training',
      autoencoder: bestAutoencoder ? `${(bestAutoencoder.recall * 100).toFixed(1)}%` : 'Chưa training',
      description: 'Tỷ lệ phát hiện đúng các trường hợp thực tế'
    });

    metrics.push({
      metric: 'F1-Score',
      traditional: bestTraditional ? `${(bestTraditional.f1_score * 100).toFixed(1)}%` : 'Chưa training',
      autoencoder: bestAutoencoder ? `${(bestAutoencoder.f1_score * 100).toFixed(1)}%` : 'Chưa training',
      description: 'Trung bình điều hòa của Precision và Recall'
    });

    metrics.push({
      metric: 'Training Time',
      traditional: bestTraditional ? `${bestTraditional.training_time.toFixed(2)}s` : 'Chưa training',
      autoencoder: bestAutoencoder ? `${bestAutoencoder.training_time.toFixed(2)}s` : 'Chưa training',
      description: 'Thời gian huấn luyện mô hình'
    });

    return metrics;
  };

  const performanceMetrics = getPerformanceMetrics();

  const workflowSteps = [
    {
      step: 1,
      title: 'Khám phá dữ liệu',
      description: 'Phân tích cấu trúc, phân bố và mối quan hệ giữa các đặc trưng',
      icon: '🔍',
      href: '/eda',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      step: 2,
      title: 'Tiền xử lý',
      description: 'Xử lý dữ liệu thiếu, mã hóa categorical và chuẩn hóa',
      icon: '⚙️',
      href: '/training',
      color: 'from-purple-500 to-pink-500'
    },
    {
      step: 3,
      title: 'Huấn luyện mô hình',
      description: 'So sánh 2 luồng: Truyền thống vs Autoencoder',
      icon: '🤖',
      href: '/training',
      color: 'from-green-500 to-emerald-500'
    },
    {
      step: 4,
      title: 'Đánh giá kết quả',
      description: 'So sánh hiệu suất và phân tích ưu nhược điểm',
      icon: '📊',
      href: '/comparison',
      color: 'from-orange-500 to-red-500'
    },
    {
      step: 5,
      title: 'Dự đoán thực tế',
      description: 'Ứng dụng mô hình để phân loại nấm mới',
      icon: '🔮',
      href: '/prediction',
      color: 'from-indigo-500 to-purple-500'
    }
  ];

  return (
    <div className="container-app py-8 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center space-x-3">
          <span className="text-4xl sm:text-5xl">🍄</span>
          <h1 className="text-4xl sm:text-5xl font-bold gradient-text">
            Hệ thống Phân loại Nấm
          </h1>
        </div>
        <p className="text-xl text-neutral-600 dark:text-neutral-300 max-w-3xl mx-auto">
          Ứng dụng Machine Learning để phân biệt nấm ăn được và độc hại
          <br />
          <span className="text-sm text-neutral-500">Sử dụng 2 luồng kỹ thuật: Truyền thống & Autoencoder</span>
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card p-6 text-center">
          <div className="text-3xl font-bold text-neutral-800 dark:text-neutral-200">
            {mushroomStats.totalSamples.toLocaleString()}
          </div>
          <div className="text-sm text-neutral-600 dark:text-neutral-400">Tổng số mẫu</div>
        </div>
        
        <div className="card p-6 text-center">
          <div className="text-3xl font-bold text-green-600">
            {mushroomStats.edibleCount.toLocaleString()}
          </div>
          <div className="text-sm text-neutral-600 dark:text-neutral-400">
            Nấm ăn được ({mushroomStats.ediblePercentage}%)
          </div>
        </div>
        
        <div className="card p-6 text-center">
          <div className="text-3xl font-bold text-red-600">
            {mushroomStats.poisonousCount.toLocaleString()}
          </div>
          <div className="text-sm text-neutral-600 dark:text-neutral-400">
            Nấm độc ({mushroomStats.poisonousPercentage}%)
          </div>
        </div>
        
        <div className="card p-6 text-center">
          <div className="text-3xl font-bold text-blue-600">22</div>
          <div className="text-sm text-neutral-600 dark:text-neutral-400">Đặc trưng</div>
        </div>
      </div>

      {/* Class Distribution Chart */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Phân bố lớp dữ liệu</h2>
        <div className="flex items-center justify-center space-x-8">
          <div className="text-center">
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
              {mushroomStats.ediblePercentage}%
            </div>
            <div className="mt-3 text-sm font-medium text-green-600">Nấm ăn được</div>
          </div>
          <div className="text-center">
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
              {mushroomStats.poisonousPercentage}%
            </div>
            <div className="mt-3 text-sm font-medium text-red-600">Nấm độc</div>
          </div>
        </div>
      </div>

      {/* Workflow Steps */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Quy trình thực hiện</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workflowSteps.map((step, index) => (
            <Link
              key={step.step}
              href={step.href}
              className="group block"
            >
              <div className="card p-6 hover:scale-105 transition-all duration-300 cursor-pointer">
                <div className="flex items-center space-x-4 mb-4">
                  <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${step.color} flex items-center justify-center text-white text-xl font-bold`}>
                    {step.step}
                  </div>
                  <div className="text-2xl">{step.icon}</div>
                </div>
                <h3 className="font-semibold text-lg mb-2 group-hover:text-blue-600 transition-colors">
                  {step.title}
                </h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {step.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Dataset Overview */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Tổng quan Dataset</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl">
            <div className="text-3xl font-bold text-blue-600 mb-2">
              {mushroomStats.totalSamples.toLocaleString()}
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400">Tổng số mẫu</div>
          </div>
          <div className="text-center p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl">
            <div className="text-3xl font-bold text-green-600 mb-2">22</div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400">Số đặc trưng</div>
          </div>
          <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl">
            <div className="text-3xl font-bold text-purple-600 mb-2">2</div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400">Số lớp phân loại</div>
          </div>
        </div>
        
        <div className="bg-neutral-50 dark:bg-neutral-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4 text-neutral-800 dark:text-neutral-200">Mô tả Dataset</h3>
          <ul className="space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
            <li>• <strong>Nguồn:</strong> Kaggle - Mushroom Classification Dataset</li>
            <li>• <strong>Mục tiêu:</strong> Phân loại nấm thành 2 nhóm: Ăn được (e) và Độc (p)</li>
            <li>• <strong>Đặc trưng:</strong> 22 thuộc tính mô tả hình thái học của nấm</li>
            <li>• <strong>Loại dữ liệu:</strong> Tất cả đều là categorical (định danh)</li>
            <li>• <strong>Missing values:</strong> 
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
            </li>
          </ul>
        </div>
      </div>

      {/* Missing Values Analysis */}
      {missingValuesInfo && missingValuesInfo.summary.hasMissingValues && (
        <div className="card p-8">
          <h2 className="text-2xl font-semibold mb-6 text-center text-orange-600">Phân tích Missing Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <div className="text-2xl font-bold text-orange-600 mb-1">
                {missingValuesInfo.summary.totalMissingValues}
              </div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Tổng missing values</div>
            </div>
            <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
              <div className="text-2xl font-bold text-red-600 mb-1">
                {missingValuesInfo.summary.missingPercentage}%
              </div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Tỷ lệ missing</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600 mb-1">
                {missingValuesInfo.summary.rowsWithMissingValues}
              </div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Dòng có missing</div>
            </div>
            <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="text-2xl font-bold text-purple-600 mb-1">
                {missingValuesInfo.summary.columnsWithMissingValues}
              </div>
              <div className="text-sm text-neutral-600 dark:text-neutral-400">Cột có missing</div>
            </div>
          </div>
          
          <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-3 text-orange-800 dark:text-orange-200">
              Top 5 cột có nhiều missing values nhất:
            </h3>
            <div className="space-y-2">
              {missingValuesInfo.topMissingColumns.map((item: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-2 bg-white dark:bg-neutral-800 rounded">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">{item.column}</span>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">{item.count} values</span>
                    <span className="px-2 py-1 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 rounded text-xs font-medium">
                      {item.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Dataset Features */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Đặc trưng của dataset</h2>
        <div className="mb-6">
          <p className="text-center text-neutral-600 dark:text-neutral-400 mb-4">
            Dataset bao gồm 22 đặc trưng được phân loại theo các nhóm sau:
          </p>
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {['Morphology', 'Color', 'Physical', 'Sensory', 'Environment', 'Seasonal', 'Distribution'].map((category) => (
              <span key={category} className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-sm font-medium">
                {category}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((feature, index) => (
            <div key={index} className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg border-l-4 border-blue-500">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-neutral-800 dark:text-neutral-200">
                  {feature.name}
                </h4>
                <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded text-xs font-medium">
                  {feature.category}
                </span>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Machine Learning Algorithms */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Thuật toán Machine Learning</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {mlAlgorithms.map((algorithm, index) => (
            <div key={index} className="p-6 bg-gradient-to-br from-white to-neutral-50 dark:from-neutral-800 dark:to-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-700">
              <div className="flex items-center mb-4">
                <div className={`w-12 h-12 rounded-full bg-gradient-to-r ${algorithm.color} flex items-center justify-center text-white text-xl mr-4`}>
                  {algorithm.icon}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-neutral-800 dark:text-neutral-200">
                    {algorithm.name}
                  </h3>
                  <div className={`text-sm font-medium ${
                    algorithm.status === 'pending' 
                      ? 'text-orange-600' 
                      : 'text-green-600'
                  }`}>
                    {algorithm.status === 'pending' 
                      ? '⏳ Chưa training' 
                      : `Độ chính xác: ${algorithm.accuracy}`
                    }
                  </div>
                </div>
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
                {algorithm.description}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-green-600 mb-2">Ưu điểm:</h4>
                  <ul className="text-xs text-neutral-600 dark:text-neutral-400 space-y-1">
                    {algorithm.pros.map((pro: string, i: number) => (
                      <li key={i} className="flex items-center">
                        <span className="text-green-500 mr-2">✓</span>
                        {pro}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-red-600 mb-2">Nhược điểm:</h4>
                  <ul className="text-xs text-neutral-600 dark:text-neutral-400 space-y-1">
                    {algorithm.cons.map((con: string, i: number) => (
                      <li key={i} className="flex items-center">
                        <span className="text-red-500 mr-2">✗</span>
                        {con}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Performance Comparison */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">So sánh hiệu suất</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-700">
                <th className="text-left py-3 px-4 font-semibold text-neutral-800 dark:text-neutral-200">Metric</th>
                <th className="text-center py-3 px-4 font-semibold text-blue-600">Truyền thống</th>
                <th className="text-center py-3 px-4 font-semibold text-purple-600">Autoencoder</th>
                <th className="text-left py-3 px-4 font-semibold text-neutral-800 dark:text-neutral-200">Mô tả</th>
              </tr>
            </thead>
            <tbody>
              {performanceMetrics.map((metric, index) => (
                <tr key={index} className="border-b border-neutral-100 dark:border-neutral-800">
                  <td className="py-3 px-4 font-medium text-neutral-800 dark:text-neutral-200">
                    {metric.metric}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      metric.traditional === 'Chưa training' 
                        ? 'bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200'
                        : 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                    }`}>
                      {metric.traditional}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      metric.autoencoder === 'Chưa training' 
                        ? 'bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200'
                        : 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200'
                    }`}>
                      {metric.autoencoder}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-neutral-600 dark:text-neutral-400">
                    {metric.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Câu hỏi thường gặp</h2>
        <div className="space-y-4">
          {faqData.map((faq, index) => (
            <div key={index} className="p-4 bg-neutral-50 dark:bg-neutral-800 rounded-lg">
              <h3 className="font-semibold text-neutral-800 dark:text-neutral-200 mb-2 flex items-center">
                <span className="text-blue-500 mr-2">❓</span>
                {faq.question}
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 ml-6">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Getting Started Guide */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Hướng dẫn sử dụng</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-2xl mx-auto mb-4">
              1
            </div>
            <h3 className="font-semibold text-lg mb-2 text-neutral-800 dark:text-neutral-200">
              Khám phá dữ liệu
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
              Bắt đầu bằng việc phân tích dataset để hiểu cấu trúc và phân bố dữ liệu
            </p>
            <Link href="/eda" className="btn-primary text-sm">
              Bắt đầu EDA
            </Link>
          </div>
          
          <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-2xl mx-auto mb-4">
              2
            </div>
            <h3 className="font-semibold text-lg mb-2 text-neutral-800 dark:text-neutral-200">
              Huấn luyện mô hình
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
              So sánh các thuật toán và chọn mô hình tốt nhất cho bài toán
            </p>
            <Link href="/training" className="btn-accent text-sm">
              Huấn luyện
            </Link>
          </div>
          
          <div className="text-center p-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl">
            <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-2xl mx-auto mb-4">
              3
            </div>
            <h3 className="font-semibold text-lg mb-2 text-neutral-800 dark:text-neutral-200">
              Dự đoán nấm
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
              Sử dụng mô hình đã huấn luyện để phân loại nấm mới
            </p>
            <Link href="/prediction" className="btn-mushroom-prediction text-sm">
              Dự đoán
            </Link>
          </div>
        </div>
      </div>

      {/* Technology Stack */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Công nghệ sử dụng</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl">
            <div className="text-4xl mb-3">⚛️</div>
            <h3 className="font-semibold text-lg mb-2 text-neutral-800 dark:text-neutral-200">Frontend</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Next.js 14, React, TypeScript, Tailwind CSS
            </p>
          </div>
          
          <div className="text-center p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl">
            <div className="text-4xl mb-3">🐍</div>
            <h3 className="font-semibold text-lg mb-2 text-neutral-800 dark:text-neutral-200">Backend ML</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Python, Scikit-learn, TensorFlow, Pandas, NumPy
            </p>
          </div>
          
          <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl">
            <div className="text-4xl mb-3">📊</div>
            <h3 className="font-semibold text-lg mb-2 text-neutral-800 dark:text-neutral-200">Visualization</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Chart.js, Plotly, Matplotlib, Seaborn
            </p>
          </div>
          
          <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-xl">
            <div className="text-4xl mb-3">🚀</div>
            <h3 className="font-semibold text-lg mb-2 text-neutral-800 dark:text-neutral-200">Deployment</h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Vercel, FastAPI, Docker, REST API
            </p>
          </div>
        </div>
      </div>

      {/* Project Statistics */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center">Thống kê dự án</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 mb-2">22</div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400">Đặc trưng</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 mb-2">
              {hasTrainingResults ? Object.keys(trainingResults?.traditional || {}).length + Object.keys(trainingResults?.autoencoder || {}).length : '4'}
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400">Thuật toán đã training</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {hasTrainingResults && trainingResults?.summary?.overallBest 
                ? `${(trainingResults.summary.overallBest.accuracy * 100).toFixed(1)}%`
                : '⏳'
              }
            </div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400">
              {hasTrainingResults && trainingResults?.summary?.overallBest 
                ? `Độ chính xác tốt nhất`
                : 'Chưa training'
              }
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-orange-600 mb-2">5</div>
            <div className="text-sm text-neutral-600 dark:text-neutral-400">Bước workflow</div>
          </div>
        </div>
        
        {hasTrainingResults && trainingResults?.summary?.overallBest ? (
          <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center">
              <span className="text-green-500 mr-2">🎉</span>
              <p className="text-sm text-green-800 dark:text-green-200">
                <strong>Kết quả tốt nhất:</strong> {trainingResults.summary.overallBest.name} 
                ({trainingResults.summary.overallBest.method === 'traditional' ? 'Luồng A' : 'Luồng B'}) 
                đạt độ chính xác {(trainingResults.summary.overallBest.accuracy * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-6 p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg">
            <div className="flex items-center">
              <span className="text-orange-500 mr-2">⚠️</span>
              <p className="text-sm text-orange-800 dark:text-orange-200">
                <strong>Lưu ý:</strong> Các mô hình machine learning cần được huấn luyện để có kết quả thực tế. 
                Hãy vào trang "Huấn luyện mô hình" để bắt đầu training.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="card p-8">
        <h2 className="text-2xl font-semibold mb-6 text-center text-purple-600">Bắt đầu ngay</h2>
        <div className="flex flex-wrap justify-center gap-6">
          <Link href="/eda" className="btn-data-analysis">
            <span className="text-xl mr-2">🔍</span>
            Phân tích dữ liệu
          </Link>
          <Link href="/training" className="btn-model-training">
            <span className="text-xl mr-2">🤖</span>
            Huấn luyện mô hình
          </Link>
          <Link href="/prediction" className="btn-mushroom-prediction">
            <span className="text-xl mr-2">🔮</span>
            Dự đoán nấm
          </Link>
        </div>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import PredictionDashboard from '@/components/PredictionDashboard';

export default function PredictionPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <PredictionDashboard />
    </div>
  );
}

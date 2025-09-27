'use client';

import React from 'react';
import TrainingDashboard from '@/components/TrainingDashboard';

export default function TrainingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-red-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <TrainingDashboard />
    </div>
  );
}

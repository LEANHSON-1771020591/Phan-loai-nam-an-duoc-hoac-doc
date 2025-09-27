'use client';

import React from 'react';
import ComparisonDashboard from '@/components/ComparisonDashboard';

export default function ComparisonPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-red-50 to-pink-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <ComparisonDashboard />
    </div>
  );
}

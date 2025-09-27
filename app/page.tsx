'use client';

import React from 'react';
import MushroomDashboard from '@/components/MushroomDashboard';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <MushroomDashboard />
    </div>
  );
}

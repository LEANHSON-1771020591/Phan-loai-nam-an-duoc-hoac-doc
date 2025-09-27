'use client';

import React from 'react';
import EDADashboard from '@/components/EDADashboard';

export default function EDAPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <EDADashboard />
    </div>
  );
}

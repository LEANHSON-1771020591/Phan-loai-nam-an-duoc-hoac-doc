import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const csvPath = path.join(process.cwd(), 'mushrooms.csv');
    
    if (!fs.existsSync(csvPath)) {
      return NextResponse.json({
        success: false,
        error: 'File mushrooms.csv not found'
      });
    }

    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.trim().split('\n');
    const header = lines[0].split(',');
    const data = lines.slice(1); // Skip header

    // Basic info
    const basicInfo = {
      total_samples: data.length,
      total_features: header.length - 1, // Exclude target column
      missing_values: 0
    };

    // Class distribution
    const classDistribution = { edible: 0, poisonous: 0 };
    const classPercentage = { e: 0, p: 0 };

    data.forEach(line => {
      const classValue = line.split(',')[0];
      if (classValue === 'e') {
        classDistribution.edible++;
      } else if (classValue === 'p') {
        classDistribution.poisonous++;
      }
    });

    const total = classDistribution.edible + classDistribution.poisonous;
    classPercentage.e = ((classDistribution.edible / total) * 100).toFixed(1);
    classPercentage.p = ((classDistribution.poisonous / total) * 100).toFixed(1);

    // Feature statistics
    const featureStats: { [key: string]: { [key: string]: number } } = {};
    
    // Initialize feature stats
    header.slice(1).forEach(feature => {
      featureStats[feature] = {};
    });

    // Count values for each feature
    data.forEach(line => {
      const values = line.split(',');
      values.slice(1).forEach((value, index) => {
        const feature = header[index + 1];
        if (value === '?') {
          basicInfo.missing_values++;
        } else {
          featureStats[feature][value] = (featureStats[feature][value] || 0) + 1;
        }
      });
    });

    // Missing values by feature
    const missingValues: { [key: string]: number } = {};
    header.slice(1).forEach(feature => {
      missingValues[feature] = 0;
    });

    data.forEach(line => {
      const values = line.split(',');
      values.slice(1).forEach((value, index) => {
        if (value === '?') {
          const feature = header[index + 1];
          missingValues[feature]++;
        }
      });
    });

    const result = {
      success: true,
      basic_info: {
        ...basicInfo,
        class_distribution: classDistribution,
        class_percentage: classPercentage
      },
      eda_data: {
        feature_stats: featureStats,
        missing_values: missingValues
      }
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error('Error in EDA API:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

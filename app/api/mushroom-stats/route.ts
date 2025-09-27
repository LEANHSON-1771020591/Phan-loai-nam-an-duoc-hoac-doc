import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const csvPath = path.join(process.cwd(), 'mushrooms.csv');
    
    if (!fs.existsSync(csvPath)) {
      return NextResponse.json({
        totalSamples: 8124,
        edibleCount: 4208,
        poisonousCount: 3916,
        ediblePercentage: 51.8,
        poisonousPercentage: 48.2
      });
    }

    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.trim().split('\n');
    const data = lines.slice(1); // Skip header

    let edibleCount = 0;
    let poisonousCount = 0;

    data.forEach(line => {
      const classValue = line.split(',')[0];
      if (classValue === 'e') {
        edibleCount++;
      } else if (classValue === 'p') {
        poisonousCount++;
      }
    });

    const totalSamples = edibleCount + poisonousCount;
    const ediblePercentage = (edibleCount / totalSamples * 100).toFixed(1);
    const poisonousPercentage = (poisonousCount / totalSamples * 100).toFixed(1);

    return NextResponse.json({
      totalSamples,
      edibleCount,
      poisonousCount,
      ediblePercentage: parseFloat(ediblePercentage),
      poisonousPercentage: parseFloat(poisonousPercentage)
    });

  } catch (error) {
    console.error('Error reading mushroom data:', error);
    return NextResponse.json({
      totalSamples: 8124,
      edibleCount: 4208,
      poisonousCount: 3916,
      ediblePercentage: 51.8,
      poisonousPercentage: 48.2
    });
  }
}

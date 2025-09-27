import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const csvPath = path.join(process.cwd(), 'mushrooms.csv');
    
    if (!fs.existsSync(csvPath)) {
      return NextResponse.json([]);
    }

    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.trim().split('\n');
    const header = lines[0].split(',');
    
    const data = lines.slice(1, 101).map(line => { // Get first 100 samples
      const values = line.split(',');
      const row: any = {};
      header.forEach((col, index) => {
        row[col] = values[index];
      });
      return row;
    });

    return NextResponse.json(data);

  } catch (error) {
    console.error('Error reading mushroom data:', error);
    return NextResponse.json([]);
  }
}

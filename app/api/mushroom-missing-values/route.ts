import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const csvPath = path.join(process.cwd(), 'mushrooms.csv');
    
    if (!fs.existsSync(csvPath)) {
      return NextResponse.json({
        success: false,
        message: 'Không tìm thấy file mushrooms.csv'
      });
    }

    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = csvContent.trim().split('\n');
    const header = lines[0].split(',');
    const data = lines.slice(1); // Skip header

    // Phân tích missing values
    const missingValuesAnalysis = {
      totalRows: data.length,
      totalColumns: header.length,
      missingValuesByColumn: {} as Record<string, number>,
      totalMissingValues: 0,
      rowsWithMissingValues: 0,
      missingValueSymbol: '?'
    };

    // Đếm missing values cho từng cột
    header.forEach((column, colIndex) => {
      missingValuesAnalysis.missingValuesByColumn[column] = 0;
    });

    // Phân tích từng dòng
    data.forEach((line, rowIndex) => {
      const values = line.split(',');
      let hasMissingInRow = false;
      
      values.forEach((value, colIndex) => {
        if (value === '?' || value.trim() === '') {
          missingValuesAnalysis.missingValuesByColumn[header[colIndex]]++;
          missingValuesAnalysis.totalMissingValues++;
          hasMissingInRow = true;
        }
      });
      
      if (hasMissingInRow) {
        missingValuesAnalysis.rowsWithMissingValues++;
      }
    });

    // Tính phần trăm missing values
    const totalPossibleValues = missingValuesAnalysis.totalRows * missingValuesAnalysis.totalColumns;
    const missingPercentage = (missingValuesAnalysis.totalMissingValues / totalPossibleValues) * 100;

    // Thống kê tổng quan
    const summary = {
      hasMissingValues: missingValuesAnalysis.totalMissingValues > 0,
      totalMissingValues: missingValuesAnalysis.totalMissingValues,
      missingPercentage: missingPercentage.toFixed(2),
      rowsWithMissingValues: missingValuesAnalysis.rowsWithMissingValues,
      rowsWithMissingPercentage: ((missingValuesAnalysis.rowsWithMissingValues / missingValuesAnalysis.totalRows) * 100).toFixed(2),
      columnsWithMissingValues: Object.values(missingValuesAnalysis.missingValuesByColumn).filter(count => count > 0).length
    };

    // Top 5 cột có nhiều missing values nhất
    const topMissingColumns = Object.entries(missingValuesAnalysis.missingValuesByColumn)
      .filter(([_, count]) => count > 0)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([column, count]) => ({
        column,
        count,
        percentage: ((count / missingValuesAnalysis.totalRows) * 100).toFixed(2)
      }));

    return NextResponse.json({
      success: true,
      summary,
      missingValuesByColumn: missingValuesAnalysis.missingValuesByColumn,
      topMissingColumns,
      analysis: missingValuesAnalysis
    });

  } catch (error) {
    console.error('Error analyzing missing values:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

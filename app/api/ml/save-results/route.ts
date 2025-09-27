import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { method, results, timestamp } = body;

    // Tạo thư mục results nếu chưa có
    const resultsDir = path.join(process.cwd(), 'data', 'results');
    if (!fs.existsSync(resultsDir)) {
      fs.mkdirSync(resultsDir, { recursive: true });
    }

    // Tạo tên file dựa trên method và timestamp
    const filename = `${method}_results_${Date.now()}.json`;
    const filepath = path.join(resultsDir, filename);

    // Lưu kết quả
    const resultData = {
      method,
      results,
      timestamp: timestamp || Date.now(),
      saved_at: new Date().toISOString()
    };

    fs.writeFileSync(filepath, JSON.stringify(resultData, null, 2));

    return NextResponse.json({
      success: true,
      message: `Kết quả ${method} đã được lưu`,
      filename,
      filepath
    });

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

export async function GET() {
  try {
    // Đọc tất cả kết quả đã lưu
    const resultsDir = path.join(process.cwd(), 'data', 'results');
    
    if (!fs.existsSync(resultsDir)) {
      return NextResponse.json({
        success: true,
        results: [],
        hasData: false
      });
    }

    const files = fs.readdirSync(resultsDir).filter(file => file.endsWith('.json'));
    const allResults = [];

    for (const file of files) {
      try {
        const filepath = path.join(resultsDir, file);
        const content = fs.readFileSync(filepath, 'utf-8');
        const result = JSON.parse(content);
        allResults.push(result);
      } catch (error) {
        console.error(`Error reading file ${file}:`, error);
      }
    }

    // Sắp xếp theo thời gian lưu (mới nhất trước)
    allResults.sort((a, b) => b.timestamp - a.timestamp);

    return NextResponse.json({
      success: true,
      results: allResults,
      hasData: allResults.length > 0
    });

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

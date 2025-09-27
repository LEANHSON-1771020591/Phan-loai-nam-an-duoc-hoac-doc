import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const resultsDir = path.join(process.cwd(), 'data', 'results');
    
    if (!fs.existsSync(resultsDir)) {
      return NextResponse.json({
        success: false,
        message: 'Chưa có kết quả training',
        hasResults: false
      });
    }

    const files = fs.readdirSync(resultsDir);
    const resultFiles = files.filter(file => file.endsWith('.json'));
    
    if (resultFiles.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'Chưa có kết quả training',
        hasResults: false
      });
    }

    // Lấy file mới nhất
    const latestFiles = {
      traditional: resultFiles.filter(f => f.startsWith('traditional_')).sort().pop(),
      autoencoder: resultFiles.filter(f => f.startsWith('autoencoder_')).sort().pop()
    };

    const results: any = {
      hasResults: true,
      traditional: null,
      autoencoder: null,
      summary: {
        bestTraditional: null,
        bestAutoencoder: null,
        overallBest: null
      }
    };

    // Đọc kết quả traditional
    if (latestFiles.traditional) {
      const traditionalPath = path.join(resultsDir, latestFiles.traditional);
      const traditionalData = JSON.parse(fs.readFileSync(traditionalPath, 'utf-8'));
      results.traditional = traditionalData.results.traditional;
      
      // Tìm thuật toán tốt nhất trong traditional
      const traditionalAlgorithms = Object.entries(results.traditional);
      const bestTraditional = traditionalAlgorithms.reduce((best, [name, metrics]: [string, any]) => {
        return metrics.accuracy > best.accuracy ? { name, ...metrics } : best;
      }, { name: '', accuracy: 0 });
      
      results.summary.bestTraditional = bestTraditional;
    }

    // Đọc kết quả autoencoder
    if (latestFiles.autoencoder) {
      const autoencoderPath = path.join(resultsDir, latestFiles.autoencoder);
      const autoencoderData = JSON.parse(fs.readFileSync(autoencoderPath, 'utf-8'));
      results.autoencoder = autoencoderData.results.autoencoder;
      
      // Tìm thuật toán tốt nhất trong autoencoder
      const autoencoderAlgorithms = Object.entries(results.autoencoder);
      const bestAutoencoder = autoencoderAlgorithms.reduce((best, [name, metrics]: [string, any]) => {
        return metrics.accuracy > best.accuracy ? { name, ...metrics } : best;
      }, { name: '', accuracy: 0 });
      
      results.summary.bestAutoencoder = bestAutoencoder;
    }

    // So sánh overall best
    if (results.summary.bestTraditional && results.summary.bestAutoencoder) {
      if (results.summary.bestTraditional.accuracy > results.summary.bestAutoencoder.accuracy) {
        results.summary.overallBest = {
          method: 'traditional',
          ...results.summary.bestTraditional
        };
      } else {
        results.summary.overallBest = {
          method: 'autoencoder',
          ...results.summary.bestAutoencoder
        };
      }
    } else if (results.summary.bestTraditional) {
      results.summary.overallBest = {
        method: 'traditional',
        ...results.summary.bestTraditional
      };
    } else if (results.summary.bestAutoencoder) {
      results.summary.overallBest = {
        method: 'autoencoder',
        ...results.summary.bestAutoencoder
      };
    }

    return NextResponse.json({
      success: true,
      ...results
    });

  } catch (error) {
    console.error('Error reading training results:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      hasResults: false
    });
  }
}

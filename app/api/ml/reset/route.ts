import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST() {
  try {
    // Xóa các file kết quả training cũ
    const resultsDir = path.join(process.cwd(), 'data', 'results');
    const modelsDir = path.join(process.cwd(), 'models');
    
    let deletedFiles: string[] = [];
    let errors: string[] = [];

    // Xóa file kết quả trong data/results
    if (fs.existsSync(resultsDir)) {
      const resultFiles = fs.readdirSync(resultsDir);
      resultFiles.forEach(file => {
        if (file.endsWith('.json')) {
          try {
            fs.unlinkSync(path.join(resultsDir, file));
            deletedFiles.push(`data/results/${file}`);
          } catch (error) {
            errors.push(`Không thể xóa ${file}: ${error}`);
          }
        }
      });
    }

    // Xóa các model files (cả traditional và autoencoder)
    const modelFiles = ['traditional_model.pkl', 'autoencoder_model.pkl', 'best_model.pkl'];
    modelFiles.forEach(fileName => {
      const filePath = path.join(modelsDir, fileName);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
          deletedFiles.push(`models/${fileName}`);
        } catch (error) {
          errors.push(`Không thể xóa model ${fileName}: ${error}`);
        }
      }
    });

    // Xóa các file tạm thời khác
    const tempFiles = [
      'ml_backend/autoencoder_model.h5',
      'ml_backend/traditional_models.pkl',
      'ml_backend/autoencoder_models.pkl'
    ];

    tempFiles.forEach(filePath => {
      const fullPath = path.join(process.cwd(), filePath);
      if (fs.existsSync(fullPath)) {
        try {
          fs.unlinkSync(fullPath);
          deletedFiles.push(filePath);
        } catch (error) {
          errors.push(`Không thể xóa ${filePath}: ${error}`);
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Đã reset thành công tất cả dữ liệu training',
      deletedFiles,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    console.error('Reset error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

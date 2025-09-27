import { NextResponse } from 'next/server';
import { spawn } from 'child_process';

export async function GET() {
  try {
    // Tạo script Python để lấy dữ liệu demo ngẫu nhiên
    const pythonScript = `
import sys
import os
import pandas as pd
import json
import random

try:
    # Load CSV data
    df = pd.read_csv('mushrooms.csv')
    
    # Lấy một mẫu ngẫu nhiên (không bao gồm class)
    random_sample = df.sample(n=1).iloc[0]
    
    # Tạo features object (loại bỏ cột 'class')
    features = {}
    for col in df.columns:
        if col != 'class':
            features[col] = random_sample[col]
    
    # Lấy class để biết kết quả thực tế
    actual_class = random_sample['class']
    actual_label = 'edible' if actual_class == 'e' else 'poisonous'
    
    result = {
        'success': True,
        'features': features,
        'actual_class': actual_class,
        'actual_label': actual_label,
        'description': f'Mẫu nấm thực tế: {\"Ăn được\" if actual_class == \"e\" else \"Độc\"}'
    }
    
    print(json.dumps(result))
    
except Exception as e:
    error_result = {
        'success': False,
        'error': str(e)
    }
    print(json.dumps(error_result))
`;

    // Chạy Python script
    // Detect Python executable based on platform
    const isWindows = process.platform === 'win32';
    const pythonExecutable = isWindows ? 'python' : '/usr/bin/python3';
    
    const python = spawn(pythonExecutable, ['-c', pythonScript], {
      cwd: process.cwd(),
      env: { 
        ...process.env, 
        PYTHONPATH: process.cwd(),
        PYTHONIOENCODING: 'utf-8',
        PYTHONUTF8: '1'
      }
    });

    let output = '';
    let error = '';

    python.stdout.on('data', (data) => {
      output += data.toString();
    });

    python.stderr.on('data', (data) => {
      error += data.toString();
    });

    return new Promise((resolve) => {
      python.on('close', (code) => {
        if (code === 0) {
          try {
            // Tìm dòng JSON cuối cùng
            const lines = output.split('\n');
            let jsonLine = '';
            for (let i = lines.length - 1; i >= 0; i--) {
              if (lines[i].trim().startsWith('{')) {
                jsonLine = lines[i].trim();
                break;
              }
            }
            
            if (jsonLine) {
              const result = JSON.parse(jsonLine);
              resolve(NextResponse.json(result));
            } else {
              throw new Error('No JSON found in output');
            }
          } catch (e) {
            resolve(NextResponse.json({
              success: false,
              error: 'Failed to parse Python output',
              output: output
            }));
          }
        } else {
          resolve(NextResponse.json({
            success: false,
            error: 'Python script failed',
            stderr: error
          }));
        }
      });
    });

  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

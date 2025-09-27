import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function GET() {
  try {
    // Tạo script Python để chạy EDA
    const pythonScript = `
import sys
import os
import numpy as np
sys.path.append('ml_backend')
from data_loader import MushroomDataLoader
import json

# Custom JSON encoder để xử lý numpy types
class NumpyEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, np.integer):
            return int(obj)
        elif isinstance(obj, np.floating):
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        return super(NumpyEncoder, self).default(obj)

# Load data và tạo EDA
loader = MushroomDataLoader('mushrooms.csv')
df = loader.load_data()

if df is not None:
    # Basic info
    info = loader.get_basic_info()
    
    # EDA plots data
    eda_data = loader.get_eda_plots_data()
    
    # Combine results
    result = {
        'basic_info': info,
        'eda_data': eda_data,
        'success': True
    }
    
    print(json.dumps(result, cls=NumpyEncoder))
else:
    print(json.dumps({'success': False, 'error': 'Cannot load data'}, cls=NumpyEncoder))
`;

    // Chạy Python script với python3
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
            const result = JSON.parse(output);
            resolve(NextResponse.json(result));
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
            stderr: error,
            stdout: output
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

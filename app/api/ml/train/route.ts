import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      method, 
      latent_dim = 8, 
      epochs = 50,
      algorithms = ['knn', 'naive', 'tree', 'logistic', 'forest', 'xgboost'],
      hyperparameters = { trainTestSplit: '0.8', crossValidation: '5', randomState: 42 },
      encoding = 'onehot',
      scaling = 'standard',
      features = ['Odor', 'Spore Print Color', 'Gill Size', 'Stalk Root', 'Ring Type', 'Bruises', 'Cap Shape', 'Gill Color'],
      enableFeatureEngineering = true,
      autoencoderConfig = {
        layers: [22, 16, 8, 16, 22],
        latentSize: 8,
        activation: 'relu',
        epochs: 100,
        batchSize: 32,
        learningRate: 0.001
      }
    } = body;

    console.log('🔍 Debug - Received parameters:', {
      method,
      algorithms,
      hyperparameters,
      encoding,
      scaling,
      features,
      autoencoderConfig
    });

    // Chạy Python script với method parameter và các tham số
    const scriptPath = path.join(process.cwd(), 'ml_backend', 'train_models.py');
    
    // Detect Python executable based on platform
    const isWindows = process.platform === 'win32';
    const pythonExecutable = isWindows ? 'python' : '/usr/bin/python3';
    
    const python = spawn(pythonExecutable, [scriptPath, method], {
      cwd: process.cwd(),
      env: { 
        ...process.env, 
        PYTHONIOENCODING: 'utf-8', 
        PYTHONPATH: process.cwd(),
        // Truyền tham số qua environment variables
        ALGORITHMS: JSON.stringify(algorithms),
        HYPERPARAMETERS: JSON.stringify(hyperparameters),
        ENCODING: encoding,
        SCALING: scaling,
        FEATURES: JSON.stringify(features),
        ENABLE_FEATURE_ENGINEERING: enableFeatureEngineering.toString(),
        AUTOENCODER_CONFIG: JSON.stringify(autoencoderConfig)
      }
    });

    let output = '';
    let error = '';

    python.stdout.on('data', (data) => {
      output += data.toString();
      console.log('🐍 Python stdout:', data.toString());
    });

    python.stderr.on('data', (data) => {
      error += data.toString();
      console.log('🐍 Python stderr:', data.toString());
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
              
              // Debug: Kiểm tra xem model có được lưu không
              const fs = require('fs');
              const path = require('path');
              const traditionalModelPath = path.join(process.cwd(), 'models', 'traditional_model.pkl');
              const autoencoderModelPath = path.join(process.cwd(), 'models', 'autoencoder_model.pkl');
              const bestModelPath = path.join(process.cwd(), 'models', 'best_model.pkl');
              
              const traditionalExists = fs.existsSync(traditionalModelPath);
              const autoencoderExists = fs.existsSync(autoencoderModelPath);
              const bestExists = fs.existsSync(bestModelPath);
              
              console.log('🔍 Debug - Traditional model saved:', traditionalExists);
              console.log('🔍 Debug - Autoencoder model saved:', autoencoderExists);
              console.log('🔍 Debug - Best model exists:', bestExists);
              console.log('🔍 Debug - Traditional path:', traditionalModelPath);
              
              resolve(NextResponse.json({
                ...result,
                debug: {
                  traditionalModelSaved: traditionalExists,
                  autoencoderModelSaved: autoencoderExists,
                  bestModelExists: bestExists,
                  traditionalModelPath: traditionalModelPath,
                  autoencoderModelPath: autoencoderModelPath
                }
              }));
            } else {
              throw new Error('No JSON found in output');
            }
          } catch (e) {
            resolve(NextResponse.json({
              success: false,
              error: 'Failed to parse Python output',
              output: output,
              stderr: error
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

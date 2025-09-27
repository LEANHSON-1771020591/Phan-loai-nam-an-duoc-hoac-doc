import { NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// Helper function để làm sạch và sửa JSON
function cleanAndFixJSON(jsonString: string): string {
  let cleaned = jsonString.trim();
  
  // Loại bỏ markdown code blocks
  cleaned = cleaned.replace(/```json\s*/g, '').replace(/```/g, '');
  
  // Tìm JSON trong response
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    cleaned = jsonMatch[0];
  }
  
  // Loại bỏ các ký tự không cần thiết
  cleaned = cleaned.replace(/\n/g, ' ').replace(/\r/g, ' ');
  cleaned = cleaned.replace(/\s+/g, ' ');
  
  // Sửa các lỗi JSON phổ biến
  cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1'); // Loại bỏ dấu phẩy thừa
  cleaned = cleaned.replace(/([^\\])\\([^"\\\/bfnrt])/g, '$1\\\\$2'); // Escape backslashes
  
  // Xử lý trường hợp bị cắt cụt ở giữa string - cải thiện logic
  const lastQuote = cleaned.lastIndexOf('"');
  const lastColon = cleaned.lastIndexOf(':');
  
  // Nếu có string không đóng ở cuối
  if (lastQuote > lastColon && lastQuote > cleaned.length - 100) {
    console.log('Detected incomplete string at end, fixing...');
    
    // Tìm vị trí cuối cùng có thể cắt an toàn
    const searchPositions = [
      cleaned.lastIndexOf('",'),
      cleaned.lastIndexOf('"}'),
      cleaned.lastIndexOf('"]'),
      cleaned.lastIndexOf('}'),
      cleaned.lastIndexOf(']')
    ].filter(pos => pos > 0);
    
    if (searchPositions.length > 0) {
      const lastSafePosition = Math.max(...searchPositions);
      cleaned = cleaned.substring(0, lastSafePosition + 1);
      console.log('Cut JSON at position:', lastSafePosition);
    } else {
      // Nếu không tìm thấy vị trí an toàn, cắt ở vị trí cuối cùng có thể
      const lastComma = cleaned.lastIndexOf(',');
      const lastBrace = cleaned.lastIndexOf('}');
      const lastBracket = cleaned.lastIndexOf(']');
      
      const cutPosition = Math.max(lastComma, lastBrace, lastBracket);
      if (cutPosition > 0) {
        cleaned = cleaned.substring(0, cutPosition);
        // Đóng JSON một cách an toàn
        if (cleaned.includes('[') && !cleaned.includes(']')) {
          cleaned += ']';
        }
        if (cleaned.includes('{') && !cleaned.includes('}')) {
          cleaned += '}';
        }
        console.log('Emergency cut at position:', cutPosition);
      }
    }
  }
  
  // Loại bỏ dấu phẩy thừa một lần nữa sau khi cắt
  cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1');
  
  // Đóng các bracket/brace còn thiếu một cách thông minh
  let openBraces = (cleaned.match(/\{/g) || []).length;
  let closeBraces = (cleaned.match(/\}/g) || []).length;
  let openBrackets = (cleaned.match(/\[/g) || []).length;
  let closeBrackets = (cleaned.match(/\]/g) || []).length;
  
  console.log(`Brackets: ${openBrackets} open, ${closeBrackets} close`);
  console.log(`Braces: ${openBraces} open, ${closeBraces} close`);
  
  // Đóng brackets trước
  for (let i = 0; i < openBrackets - closeBrackets; i++) {
    cleaned += ']';
  }
  // Sau đó đóng braces
  for (let i = 0; i < openBraces - closeBraces; i++) {
    cleaned += '}';
  }
  
  return cleaned;
}

export async function POST(request: Request) {
  try {
    const { prediction, confidence, features, actualFeatures } = await request.json();

    if (!prediction || !features) {
      return NextResponse.json({
        success: false,
        error: 'Missing required parameters'
      });
    }

    // Tạo prompt cho AI - Đơn giản và tập trung
    const topFeatures = Object.entries(features)
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([feature, importance]) => `${feature}: ${((importance as number) * 100).toFixed(0)}%`)
      .join(', ');

    const prompt = `
Bạn là chuyên gia nấm học. Phân tích nấm này dựa trên kết quả AI:

KẾT QUẢ: ${prediction === 'edible' ? 'Ăn được' : 'Độc'} (${confidence}%)

ĐẶC ĐIỂM QUAN TRỌNG NHẤT (theo AI):
${topFeatures}

ĐẶC ĐIỂM CỤ THỂ:
${Object.entries(actualFeatures).map(([feature, value]) => {
  const featureNames: {[key: string]: string} = {
    'cap-shape': 'Hình dạng mũ',
    'cap-surface': 'Bề mặt mũ', 
    'cap-color': 'Màu sắc mũ',
    'bruises': 'Có vết bầm',
    'odor': 'Mùi',
    'gill-attachment': 'Gắn kết mang',
    'gill-spacing': 'Khoảng cách mang',
    'gill-size': 'Kích thước mang',
    'gill-color': 'Màu mang',
    'stalk-shape': 'Hình dạng thân',
    'stalk-root': 'Gốc thân',
    'stalk-surface-above-ring': 'Bề mặt trên vòng',
    'stalk-surface-below-ring': 'Bề mặt dưới vòng',
    'stalk-color-above-ring': 'Màu trên vòng',
    'stalk-color-below-ring': 'Màu dưới vòng',
    'veil-type': 'Loại màng',
    'veil-color': 'Màu màng',
    'ring-number': 'Số vòng',
    'ring-type': 'Loại vòng',
    'spore-print-color': 'Màu bào tử',
    'population': 'Số lượng',
    'habitat': 'Môi trường sống'
  };
  return `${featureNames[feature] || feature}: ${value}`;
}).join('\n')}

YÊU CẦU:
1. Phân tích CHỈ 3-4 đặc điểm quan trọng nhất (theo AI)
2. Giải thích tại sao từng đặc điểm cho thấy nấm ${prediction === 'edible' ? 'ăn được' : 'độc'}
3. Đưa ra lời khuyên cụ thể và thực tế
4. Tập trung vào đặc điểm có tác động lớn nhất

QUAN TRỌNG: 
- Chỉ trả về JSON thuần túy
- Phân tích ngắn gọn và súc tích
- Tập trung vào đặc điểm quan trọng nhất

JSON:
{
  "explanation": "Giải thích ngắn gọn tại sao nấm này được dự đoán là ${prediction === 'edible' ? 'ăn được' : 'độc'} với độ tin cậy ${confidence}%",
  "detailedAnalysis": [
    {
      "feature": "Tên đặc điểm quan trọng",
      "value": "Giá trị cụ thể", 
      "meaning": "Ý nghĩa ngắn gọn",
      "impact": "Tác động đến kết quả",
      "explanation": "Giải thích tại sao quan trọng"
    }
  ],
  "safetyAdvice": "Lời khuyên an toàn cụ thể",
  "recommendations": ["Khuyến nghị 1", "Khuyến nghị 2"]
}
`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: "Bạn là một chuyên gia nấm học có kinh nghiệm, chuyên phân tích và giải thích về độ an toàn của nấm. Hãy trả lời bằng tiếng Việt và luôn ưu tiên an toàn. QUAN TRỌNG: Chỉ trả về JSON thuần túy, không dùng markdown code block."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      model: "llama-3.1-8b-instant",
      temperature: 0.7,
      max_tokens: 3000,
    });

    const aiResponse = completion.choices[0]?.message?.content;
    
    if (!aiResponse) {
      throw new Error('No response from AI');
    }

    console.log('AI Response length:', aiResponse.length);
    console.log('AI Response first 500 chars:', aiResponse.substring(0, 500));

    // Parse JSON response
    let aiAnalysis;
    try {
      console.log('Cleaning and fixing JSON response...');
      let cleanedJSON = cleanAndFixJSON(aiResponse);
      
      console.log('Extracted JSON:', cleanedJSON.substring(0, 200) + '...');
      console.log('JSON length:', cleanedJSON.length);
      
      // Thử parse JSON
      try {
        aiAnalysis = JSON.parse(cleanedJSON);
      } catch (parseError) {
        console.log('First parse attempt failed, trying alternative approach...');
        
        // Thử cắt JSON một cách thủ công hơn
        const jsonStart = cleanedJSON.indexOf('{');
        if (jsonStart !== -1) {
          cleanedJSON = cleanedJSON.substring(jsonStart);
        }
        
        // Tìm vị trí cuối cùng có thể cắt
        let lastValidPos = -1;
        const patterns = ['"}', '"]', '}', ']'];
        
        for (const pattern of patterns) {
          const pos = cleanedJSON.lastIndexOf(pattern);
          if (pos > lastValidPos) {
            lastValidPos = pos + pattern.length - 1;
          }
        }
        
        if (lastValidPos > 0) {
          cleanedJSON = cleanedJSON.substring(0, lastValidPos + 1);
          console.log('Manually cut JSON at position:', lastValidPos);
          
          // Thử parse lại
          aiAnalysis = JSON.parse(cleanedJSON);
        } else {
          throw parseError;
        }
      }
    } catch (error) {
      console.error('JSON Parse Error:', error);
      console.log('Raw response:', aiResponse.substring(0, 500));
      console.log('Cleaned JSON attempt:', cleanAndFixJSON(aiResponse).substring(0, 200));
      
      // Fallback nếu AI không trả về JSON hợp lệ
      // Tạo JSON từ text response
      const cleanText = aiResponse.replace(/"/g, '\\"').replace(/\n/g, ' ').substring(0, 1000);
      
      // Thử tạo detailedAnalysis từ text nếu có thể
      const detailedAnalysis = [];
      const lines = aiResponse.split('\n');
      let currentFeature = null;
      
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.includes('feature') || trimmed.includes('đặc điểm') || trimmed.includes(':')) {
          const parts = trimmed.split(':');
          if (parts.length >= 2) {
            detailedAnalysis.push({
              feature: parts[0].replace(/[^\w\s]/g, '').trim(),
              value: parts[1].trim(),
              meaning: "Phân tích từ AI",
              impact: "Quan trọng trong việc phân loại",
              explanation: trimmed.substring(0, 200)
            });
          }
        }
      }
      
      aiAnalysis = {
        explanation: cleanText || "Không thể phân tích với AI. Hãy tham khảo ý kiến chuyên gia.",
        detailedAnalysis: detailedAnalysis.slice(0, 5), // Giới hạn 5 phân tích
        safetyAdvice: "⚠️ Lời khuyên an toàn: Hãy thận trọng và tham khảo ý kiến chuyên gia trước khi sử dụng.",
        recommendations: [
          "Tham khảo sách hướng dẫn nhận dạng nấm chuyên nghiệp",
          "Hỏi ý kiến chuyên gia nấm học có kinh nghiệm", 
          "Không ăn nấm hoang dã nếu không chắc chắn 100%"
        ]
      };
    }

    return NextResponse.json({
      success: true,
      aiAnalysis
    });

  } catch (error) {
    console.error('Groq AI error:', error);
    
    // Fallback response nếu có lỗi
    const fallbackAnalysis = {
      explanation: "Không thể phân tích với AI. Hãy tham khảo ý kiến chuyên gia.",
      featureAnalysis: [],
      safetyAdvice: "Hãy thận trọng và tham khảo ý kiến chuyên gia.",
      recommendations: ["Tham khảo sách hướng dẫn nhận dạng nấm", "Hỏi ý kiến chuyên gia"]
    };

    return NextResponse.json({
      success: true,
      aiAnalysis: fallbackAnalysis,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}

@echo off
title Mushroom Classification AI - Auto Installer

echo.
echo 🍄 MUSHROOM CLASSIFICATION AI - AUTO INSTALLER
echo ==============================================
echo.
echo 🤖 Tự động cài đặt dependencies cho hệ thống AI phân loại nấm
echo.
echo ⚠️  LƯU Ý: Đảm bảo đã cài đặt Node.js và Python trước khi chạy script này
echo.

REM Kiểm tra Node.js
echo 📋 Kiểm tra Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js chưa được cài đặt!
    echo    Vui lòng cài đặt Node.js từ: https://nodejs.org/
    echo    Sau đó chạy lại script này.
    pause
    exit /b 1
)
echo ✅ Node.js đã được cài đặt

REM Kiểm tra Python
echo 📋 Kiểm tra Python...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Python chưa được cài đặt!
    echo    Vui lòng cài đặt Python từ: https://python.org/
    echo    Sau đó chạy lại script này.
    pause
    exit /b 1
)
echo ✅ Python đã được cài đặt

echo.
echo 🔄 Bắt đầu cài đặt dependencies...
echo.

REM Cài đặt Node.js dependencies
echo 📦 Cài đặt Node.js packages...
echo    Điều này có thể mất 2-5 phút...
npm install
if %errorlevel% neq 0 (
    echo ❌ Lỗi khi cài đặt Node.js packages!
    echo    Thử chạy: npm install --force
    pause
    exit /b 1
)
echo ✅ Node.js packages đã được cài đặt

echo.
REM Cài đặt Python dependencies
echo 🐍 Cài đặt Python packages...
echo    Điều này có thể mất 3-10 phút...
pip install -r requirements.txt
if %errorlevel% neq 0 (
    echo ⚠️  Một số Python packages có thể không cài được
    echo    Thử cài thủ công: pip install pandas numpy scikit-learn xgboost
    echo    Hoặc bỏ qua nếu không cần tính năng nâng cao
)

echo.
echo 🎉 CÀI ĐẶT HOÀN TẤT!
echo.
echo 📋 Các bước tiếp theo:
echo    1. Chạy file "start.bat" để khởi động hệ thống
echo    2. Mở trình duyệt và vào: http://localhost:3000
echo    3. Đọc file "README.txt" để biết cách sử dụng
echo.
echo 🚀 Sẵn sàng sử dụng hệ thống AI phân loại nấm!
echo.

pause

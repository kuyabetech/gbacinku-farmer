@echo off
title Expo Local APK Builder
color 0a

echo ==========================================
echo     🚀 GbacinkuFarmers APK Builder
echo ==========================================

REM Step 1: Check Node and Java installation
echo Checking Node.js...
node -v || (echo ❌ Node.js not found! Install Node.js first. & pause & exit /b)
echo Checking Java...
java -version || (echo ❌ Java not found! Install JDK 17 or higher and set JAVA_HOME. & pause & exit /b)

REM Step 2: Install dependencies
echo.
echo Installing npm dependencies...
call npm install

REM Step 3: Prebuild Expo project (generate android/ if missing)
if not exist android (
  echo.
  echo Running Expo prebuild to generate native code...
  call npx expo prebuild
)

REM Step 4: Navigate to Android folder
cd android

REM Step 5: Clean Gradle cache
echo.
echo Cleaning Gradle project...
call gradlew clean

REM Step 6: Build release APK
echo.
echo Building release APK...
call gradlew assembleRelease

REM Step 7: Return to project root
cd ..

REM Step 8: Show output path
echo.
echo ==========================================
echo ✅ Build complete!
echo APK located at:
echo android\app\build\outputs\apk\release\app-release.apk
echo ==========================================

pause

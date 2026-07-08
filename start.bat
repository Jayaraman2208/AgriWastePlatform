@echo off
title Agri-Waste Platform
color 0A
echo ========================================
echo    ?? AGRI-WASTE PLATFORM
echo    Agriculture Theme Edition
echo ========================================
echo.
echo ?? Owner Login: owner@agriwaste.com / owner123
echo.
echo ?? Opening browser...
start http://localhost:3000
echo.
echo ?? Starting server...
echo ========================================
cd /d E:\AgriWastePlatform
node backend/server.js
pause

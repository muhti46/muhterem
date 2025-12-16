@echo off
REM ================================================
REM Weilburg Market Fiyat Güncelleyici
REM 
REM Bu scripti Windows Task Scheduler ile çalıştırın:
REM 1. Task Scheduler aç
REM 2. Create Basic Task
REM 3. Weekly olarak ayarla (her Pazartesi gibi)
REM 4. Bu .bat dosyasını çalıştır
REM ================================================

cd /d %~dp0..
echo.
echo ====================================
echo  Fiyatlar Güncelleniyor...
echo  Tarih: %date% %time%
echo ====================================
echo.

call npx ts-node scripts/scraper/scraper.ts update

echo.
echo ====================================
echo  Güncelleme Tamamlandı!
echo ====================================
pause

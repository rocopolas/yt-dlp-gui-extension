@echo off
setlocal
if "%~1"=="" (
  echo ERROR: Usage: install_host.bat ^<Extension-ID^>
  echo Load the extension in Chromium/Chrome first (chrome://extensions^), copy its ID, and pass it.
  echo Example: install_host.bat aabbccddeeffgghhiijjkkllmmnnoopp
  pause
  exit /b 1
)

set EXT_ID=%~1
set HOST_NAME=com.rocopolas.ytdlp

rem Get absolute directory path with double backslashes for JSON escaping
set "DIR=%~dp0"
set "DIR=%DIR:\=\\%"

rem Create the manifest JSON file
echo {> "%HOST_NAME%.json"
echo   "name": "%HOST_NAME%",>> "%HOST_NAME%.json"
echo   "description": "yt-dlp Native Messaging Host",>> "%HOST_NAME%.json"
echo   "path": "%DIR%host.bat",>> "%HOST_NAME%.json"
echo   "type": "stdio",>> "%HOST_NAME%.json"
echo   "allowed_origins": [>> "%HOST_NAME%.json"
echo     "chrome-extension://%EXT_ID%/">> "%HOST_NAME%.json"
echo   ]>> "%HOST_NAME%.json"
echo }>> "%HOST_NAME%.json"

set "JSON_PATH=%~dp0%HOST_NAME%.json"

rem Chrome
REG ADD "HKCU\Software\Google\Chrome\NativeMessagingHosts\%HOST_NAME%" /ve /t REG_SZ /d "%JSON_PATH%" /f
echo Installed for Google Chrome.

rem Chromium
REG ADD "HKCU\Software\Chromium\NativeMessagingHosts\%HOST_NAME%" /ve /t REG_SZ /d "%JSON_PATH%" /f
echo Installed for Chromium.

rem Brave
REG ADD "HKCU\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts\%HOST_NAME%" /ve /t REG_SZ /d "%JSON_PATH%" /f
echo Installed for Brave.

rem Edge
REG ADD "HKCU\Software\Microsoft\Edge\NativeMessagingHosts\%HOST_NAME%" /ve /t REG_SZ /d "%JSON_PATH%" /f
echo Installed for Microsoft Edge.

echo Installation complete! The host is ready to communicate with extension ID: %EXT_ID%
pause

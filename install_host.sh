#!/bin/bash
if [ -z "$1" ]; then
  echo -e "\033[1;31mERROR:\033[0m Usage: ./install_host.sh <Extension-ID>"
  echo "Load the extension in Chromium first (chrome://extensions), copy its ID, and pass it."
  echo "Example: ./install_host.sh aabbccddeeffgghhiijjkkllmmnnoopp"
  exit 1
fi

EXT_ID=$1
HOST_NAME="com.rocopolas.ytdlp"
DIR="$( cd "$( dirname "$0" )" && pwd )"
HOST_PATH="$DIR/host.py"

chmod +x "$HOST_PATH"

MANIFEST_CONTENT="{
  \"name\": \"$HOST_NAME\",
  \"description\": \"yt-dlp Native Messaging Host\",
  \"path\": \"$HOST_PATH\",
  \"type\": \"stdio\",
  \"allowed_origins\": [
    \"chrome-extension://$EXT_ID/\"
  ]
}"

# Local Chromium config dir
TARGET_DIR_CHROMIUM="$HOME/.config/chromium/NativeMessagingHosts"
mkdir -p "$TARGET_DIR_CHROMIUM"
echo "$MANIFEST_CONTENT" > "$TARGET_DIR_CHROMIUM/$HOST_NAME.json"
echo -e "✅ Installed for \033[1;36mChromium\033[0m at $TARGET_DIR_CHROMIUM/$HOST_NAME.json"

# Local Google Chrome config dir
TARGET_DIR_CHROME="$HOME/.config/google-chrome/NativeMessagingHosts"
mkdir -p "$TARGET_DIR_CHROME"
echo "$MANIFEST_CONTENT" > "$TARGET_DIR_CHROME/$HOST_NAME.json"
echo -e "✅ Installed for \033[1;36mGoogle Chrome\033[0m at $TARGET_DIR_CHROME/$HOST_NAME.json"

# Local Brave config dir
TARGET_DIR_BRAVE="$HOME/.config/BraveSoftware/Brave-Browser/NativeMessagingHosts"
mkdir -p "$TARGET_DIR_BRAVE"
echo "$MANIFEST_CONTENT" > "$TARGET_DIR_BRAVE/$HOST_NAME.json"
echo -e "✅ Installed for \033[1;36mBrave\033[0m at $TARGET_DIR_BRAVE/$HOST_NAME.json"

echo -e "\n\033[1;32mInstallation complete!\033[0m The host is ready to communicate with extension ID: $EXT_ID"

# YT-DLP GUI Extension

![alt text](img/1.png)

A Chromium/Chrome extension with a "Neo-Brutalist" aesthetic that acts as a graphical interface for the `yt-dlp` command-line tool.

Due to browser security restrictions, extensions cannot execute commands directly on the operating system. For this reason, this project uses the **Native Messaging** API, which consists of a Python script (`host.py`) that serves as a bridge between the extension and your terminal.

## Prerequisites

1. **Python 3**: Required to run the local messaging host.
2. **yt-dlp**: Must be installed and globally accessible on your system.
   * On Debian/Ubuntu-based systems: `sudo apt install yt-dlp`
   * Or you can download it directly from its [official repository](https://github.com/yt-dlp/yt-dlp/wiki/Installation).
3. **ffmpeg**: Required by yt-dlp to slice and merge media streams quickly.
   * On Debian/Ubuntu-based systems: `sudo apt install ffmpeg`

## Installation Guide

Follow these steps carefully to link the browser extension with the local script:

### Step 1: Install the Extension in the Browser

1. Open your browser (Google Chrome, Chromium, Brave, etc.).
2. Navigate to the extensions page by typing in the address bar: `chrome://extensions/`
3. In the upper right corner, turn on the **Developer mode** toggle.
4. Click the **"Load unpacked"** button that will appear on the top left.
5. Select the folder where you downloaded this project (example: `/home/rocopolas/Documentos/yt-dlp-extension`).

### Step 2: Get the Extension ID

Once loaded, you will see the extension card on the `chrome://extensions/` page.
* Look for the extension's **ID** (it's a long string of random letters, something like `abcdefghijklmnop...`).
* **Copy this ID**, you will need it in the next step.

### Step 3: Install and Authorize the Native Messaging Host

We need to tell the browser that our extension is authorized to communicate with our Python script (`host.py`).

**For Mac/Linux:**
1. Open a terminal.
2. Navigate to the project folder:
   ```bash
   cd /path/to/yt-dlp-extension
   ```
3. Run the automatic installation script passing the **ID** you copied in Step 2:
   ```bash
   ./install_host.sh <PASTE-EXTENSION-ID-HERE>
   ```

**For Windows:**
1. Open a Command Prompt (cmd) or PowerShell.
2. Navigate to the project folder where you extracted the extension.
3. Run the automatic Windows installation script passing the **ID** you copied in Step 2:
   ```cmd
   install_host.bat <PASTE-EXTENSION-ID-HERE>
   ```
This script will register the host locally in your Windows Registry for Chrome, Edge, and Brave.

## How to Use It?

1. Go to any YouTube video.
2. Click on the extension icon (top right of the browser).
3. You will see that the video URL is auto-filled. If the status says "SYSTEM READY" in green, the connection was successful.
4. Choose if you want Audio and Video (`MKV`) or just Audio (`MP3`).
5. Click on **INITIATE SEQUENCE**.
6. All completed files will be saved directly in your main `~/Downloads/` folder.

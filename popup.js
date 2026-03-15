document.addEventListener('DOMContentLoaded', () => {
    const urlInput = document.getElementById('url-input');
    const sliderBlock = document.getElementById('slider-block');
    const startLabel = document.getElementById('start-label');
    const endLabel = document.getElementById('end-label');
    const startSlider = document.getElementById('start-slider');
    const endSlider = document.getElementById('end-slider');
    const sliderFill = document.getElementById('slider-fill');
    
    const downloadBtn = document.getElementById('download-btn');
    const logStream = document.getElementById('log-stream');
    const progressMeter = document.getElementById('progress-meter');
    const progressText = document.getElementById('progress-text');
    const hostStatusNode = document.getElementById('host-status');
    const hostLedNode = document.getElementById('host-led');

    let videoDuration = 0;

    function formatTime(seconds) {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) {
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        }
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updateSliderVisuals() {
        let startVal = parseInt(startSlider.value);
        let endVal = parseInt(endSlider.value);

        if (startVal > endVal) {
            let tmp = startVal;
            startVal = endVal;
            endVal = tmp;
        }

        startLabel.textContent = formatTime(startVal);
        endLabel.textContent = formatTime(endVal);

        const trackWidth = startSlider.offsetWidth;
        const max = parseInt(startSlider.max) || 100;
        if (max > 0) {
            const leftPercent = (startVal / max) * 100;
            const diffPercent = ((endVal - startVal) / max) * 100;
            sliderFill.style.left = `${leftPercent}%`;
            sliderFill.style.width = `${diffPercent}%`;
        }
    }

    startSlider.addEventListener('input', () => {
        if (parseInt(startSlider.value) >= parseInt(endSlider.value)) {
            startSlider.value = endSlider.value;
        }
        updateSliderVisuals();
    });

    endSlider.addEventListener('input', () => {
        if (parseInt(endSlider.value) <= parseInt(startSlider.value)) {
            endSlider.value = startSlider.value;
        }
        updateSliderVisuals();
    });

    // Auto-fill active tab
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        if (tabs[0] && tabs[0].url && tabs[0].url.includes('youtube.com/watch')) {
            urlInput.value = tabs[0].url;
            appendLog(`AUTO-DETECT: ${tabs[0].url.substring(0, 40)}...`);

            // Try to get video duration natively
            chrome.scripting.executeScript({
                target: { tabId: tabs[0].id },
                func: () => {
                    const video = document.querySelector('video');
                    return video ? video.duration : null;
                }
            }).then((results) => {
                if (results && results[0] && results[0].result) {
                    videoDuration = Math.floor(results[0].result);
                    sliderBlock.style.display = 'flex';
                    startSlider.min = 0;
                    startSlider.max = videoDuration;
                    startSlider.value = 0;
                    
                    endSlider.min = 0;
                    endSlider.max = videoDuration;
                    endSlider.value = videoDuration;

                    updateSliderVisuals();
                    appendLog(`VIDEO DURATION DETECTED: ${formatTime(videoDuration)}`);
                } else {
                    appendLog('WARN: Could not detect video duration. Trimming disabled.', 'error');
                }
            }).catch((err) => {
                appendLog(`WARN: Scripting error - ${err.message}`, 'error');
            });
        } else {
            appendLog('WARN: Not a YouTube watch page.', 'error');
        }
    });

    function setHostStatus(status, isError=false) {
        hostStatusNode.textContent = status;
        hostLedNode.className = 'led';
        if (status === 'READY') {
            hostLedNode.classList.add('on');
        } else if (isError) {
            hostLedNode.classList.add('err');
        }
    }

    function appendLog(text, type='info') {
        const item = document.createElement('div');
        item.className = `log-entry ${type}`;
        item.textContent = `> ${text}`;
        logStream.appendChild(item);
        logStream.scrollTop = logStream.scrollHeight;
    }

    // Ping host
    chrome.runtime.sendMessage({ action: 'ping' }, (res) => {
        if (chrome.runtime.lastError || res?.status === 'error') {
            setHostStatus('HOST_FAILED', true);
            appendLog('Connection to backend failed. Install host script!', 'error');
        } else {
            setHostStatus('READY');
        }
    });

    downloadBtn.addEventListener('click', () => {
        const url = urlInput.value.trim();
        if (!url) {
            appendLog('ERR: MISSING_TARGET_URL', 'error');
            return;
        }

        const format = document.querySelector('input[name="format"]:checked').value;
        appendLog(`[SEQ_INIT] Target: ${url.substring(0,30)}...`, 'system');
        appendLog(`[SEQ_INIT] Format: ${format.toUpperCase()}`);
        
        let trimParams = {};
        if (videoDuration > 0) {
            const startVal = parseInt(startSlider.value);
            const endVal = parseInt(endSlider.value);
            
            // Only send boundaries if they don't encompass the full video roughly
            if (startVal > 0 || endVal < videoDuration) {
                trimParams.startTime = formatTime(startVal);
                trimParams.endTime = formatTime(endVal);
                appendLog(`[SEQ_INIT] Trim: ${trimParams.startTime} -> ${trimParams.endTime}`);
            }
        }

        // UI lock
        downloadBtn.disabled = true;
        document.querySelector('.btn-text').textContent = 'PROCESSING...';
        progressMeter.style.width = '0%';
        progressText.textContent = '0.0%';
        progressMeter.style.backgroundColor = 'rgba(223, 255, 0, 0.2)';

        chrome.runtime.sendMessage({
            action: 'download',
            url: url,
            format: format,
            ...trimParams
        });
    });

    // Message receiver
    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === 'log') {
            appendLog(msg.data, 'info');
        } else if (msg.type === 'progress') {
            const p = msg.data.percent;
            if (p) {
                progressMeter.style.width = `${p}%`;
                progressText.textContent = `${p.toFixed(1)}%`;
            }
        } else if (msg.type === 'error') {
            appendLog(`[FATAL] ${msg.data}`, 'error');
            resetUI();
        } else if (msg.type === 'finished') {
            appendLog('[DONE] SEQUENCE_COMPLETE', 'system');
            progressMeter.style.width = `100%`;
            progressText.textContent = `100.0%`;
            progressMeter.style.backgroundColor = 'var(--acc-primary)';
            progressMeter.style.opacity = '0.5';
            resetUI();
        }
    });

    function resetUI() {
        downloadBtn.disabled = false;
        document.querySelector('.btn-text').textContent = 'INITIATE sequence';
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const urlInput = document.getElementById('url-input');
    const downloadBtn = document.getElementById('download-btn');
    const logStream = document.getElementById('log-stream');
    const progressMeter = document.getElementById('progress-meter');
    const progressText = document.getElementById('progress-text');
    const hostStatusNode = document.getElementById('host-status');
    const hostLedNode = document.getElementById('host-led');

    // Auto-fill active tab
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        if (tabs[0] && tabs[0].url && tabs[0].url.includes('youtube.com/watch')) {
            urlInput.value = tabs[0].url;
            appendLog(`AUTO-DETECT: ${tabs[0].url.substring(0, 40)}...`);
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
        
        // UI lock
        downloadBtn.disabled = true;
        document.querySelector('.btn-text').textContent = 'PROCESSING...';
        progressMeter.style.width = '0%';
        progressText.textContent = '0.0%';
        progressMeter.style.backgroundColor = 'rgba(223, 255, 0, 0.2)';

        chrome.runtime.sendMessage({
            action: 'download',
            url: url,
            format: format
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

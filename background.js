let port = null;

function connectHost() {
    port = chrome.runtime.connectNative('com.rocopolas.ytdlp');
    
    port.onMessage.addListener((msg) => {
        chrome.runtime.sendMessage(msg).catch(() => {});
    });

    port.onDisconnect.addListener(() => {
        console.error("Native host disconnected.");
        port = null;
    });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'ping') {
        if (!port) connectHost();
        sendResponse({status: port ? 'ok' : 'error'});
        return true;
    }

    if (message.action === 'download') {
        if (!port) connectHost();
        
        if (port) {
            port.postMessage({
                cmd: "download",
                url: message.url,
                format: message.format,
                startTime: message.startTime,
                endTime: message.endTime
            });
        } else {
            chrome.runtime.sendMessage({type: 'error', data: 'Host unattached. Check install.'});
        }
        return true;
    }
});

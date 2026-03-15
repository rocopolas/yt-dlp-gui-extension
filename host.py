#!/usr/bin/env python3
import sys
import json
import struct
import subprocess
import threading
import os
import re

def read_message():
    raw_length = sys.stdin.buffer.read(4)
    if len(raw_length) == 0:
        return None
    message_length = struct.unpack('@I', raw_length)[0]
    message = sys.stdin.buffer.read(message_length).decode('utf-8')
    return json.loads(message)

def send_message(message):
    try:
        encoded_message = json.dumps(message).encode('utf-8')
        sys.stdout.buffer.write(struct.pack('@I', len(encoded_message)))
        sys.stdout.buffer.write(encoded_message)
        sys.stdout.buffer.flush()
    except Exception:
        pass

def strip_ansi(text):
    ansi_escape = re.compile(r'\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])')
    return ansi_escape.sub('', text)

def download_video(url, format_type, start_time=None, end_time=None):
    # Determine formats
    if format_type == 'audio':
        fmt = 'bestaudio/best'
        args = ['yt-dlp', '--newline', '-f', fmt, '-x', '--audio-format', 'mp3', '-o', '~/Downloads/%(title)s.%(ext)s']
    else:
        fmt = 'bestvideo+bestaudio/best'
        args = ['yt-dlp', '--newline', '-f', fmt, '--merge-output-format', 'mkv', '-o', '~/Downloads/%(title)s.%(ext)s']

    if start_time or end_time:
        st = start_time if start_time else '0'
        et = end_time if end_time else 'inf'
        args.extend(['--download-sections', f'*{st}-{et}'])
        args.extend(['--downloader-args', 'ffmpeg:-c copy'])

    args.append(url)

    # Expand output path
    o_index = args.index('-o')
    args[o_index + 1] = os.path.expanduser(args[o_index + 1])

    try:
        process = subprocess.Popen(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
        for line in process.stdout:
            line = strip_ansi(line.strip())
            if not line:
                continue
            
            if "[download]" in line and "%" in line:
                try:
                    parts = line.split()
                    for p in parts:
                        if "%" in p:
                            percent_str = p.replace("%", "")
                            # Sometimes yt-dlp outputs something like >100% or ~100%, clean it
                            percent_str = re.sub(r'[^0-9.]', '', percent_str)
                            if percent_str:
                                percent = float(percent_str)
                                send_message({'type': 'progress', 'data': {'percent': percent}})
                            break
                except ValueError:
                    pass
            send_message({'type': 'log', 'data': line})
            
        process.wait()
        if process.returncode == 0:
            send_message({'type': 'finished'})
        else:
            send_message({'type': 'error', 'data': f"yt-dlp exited with code {process.returncode}"})
    except FileNotFoundError:
        send_message({'type': 'error', 'data': "yt-dlp not found. Please install it on your system."})
    except Exception as e:
        send_message({'type': 'error', 'data': str(e)})

def main():
    while True:
        try:
            msg = read_message()
            if msg is None:
                break
            
            if msg.get('cmd') == 'download':
                url = msg.get('url')
                fmt = msg.get('format', 'video')
                start_time = msg.get('startTime')
                end_time = msg.get('endTime')
                t = threading.Thread(target=download_video, args=(url, fmt, start_time, end_time))
                t.daemon = True
                t.start()
        except Exception as e:
            send_message({'type': 'error', 'data': f"Host error: {e}"})
            break

if __name__ == '__main__':
    main()

import os
import json
import re
from datetime import datetime

SOURCE_DIR = "./NewTestSet"  # Your test folders
OUTPUT_FILE = "./static/data/test_history.json"

def extract_js_data(js_path):
    with open(js_path, "r", encoding="utf-8") as f:
        js_content = f.read()

    match = re.search(r"var DATA\s*=\s*(\{.*\});?", js_content, re.DOTALL)
    if not match:
        return None

    try:
        json_text = match.group(1)
        return json.loads(json_text)
    except json.JSONDecodeError as e:
        print(f"❌ Failed to parse JSON from: {js_path}: {e}")
        return None

def parse_duration(start_str, end_str):
    try:
        fmt = "%d-%b-%Y %H:%M:%S.%f"
        start = datetime.strptime(start_str, fmt)
        end = datetime.strptime(end_str, fmt)
        duration = end - start
        return str(duration)
    except Exception:
        return "N/A"

def extract_summary(folder_path):
    js_path = os.path.join(folder_path, "data.js")
    data = extract_js_data(js_path)
    if not data or "EXECUTIONS" not in data:
        return None

    total, passed, failed = 0, 0, 0
    for exe in data["EXECUTIONS"]:
        total += int(exe.get("noTests", 0))
        passed += int(exe.get("nopassTests", 0))
        failed += int(exe.get("nofailTests", 0))

    duration = parse_duration(data.get("startTime", ""), data.get("endTime", ""))
    timestamp = os.path.basename(folder_path).replace("_", ":")

    return {
        "timestamp": timestamp,
        "total": total,
        "passed": passed,
        "failed": failed,
        "skipped": total - passed - failed,
        "duration": duration
    }

def main():
    history_data = []
    for folder in sorted(os.listdir(SOURCE_DIR)):
        full_path = os.path.join(SOURCE_DIR, folder)
        if os.path.isdir(full_path):
            summary = extract_summary(full_path)
            if summary:
                history_data.append(summary)

    with open(OUTPUT_FILE, "w") as f:
        json.dump(history_data, f, indent=2)

    print(f"✅ test_history.json updated with {len(history_data)} runs")

if __name__ == "__main__":
    main()


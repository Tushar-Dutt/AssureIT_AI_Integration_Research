import json
import os

# Paths
RAW_DATA_PATH = os.path.join("static", "data", "data.js")
TRANSFORMED_OUTPUT_PATH = os.path.join("static", "data", "transformed_data.json")

def extract_error_from_steps(steps):
    """
    Returns first failing step's error message if available.
    """
    for step_group in steps:
        for step in step_group.get("data", []):
            step_data = step.get("data", {})
            if isinstance(step_data, dict):
                if step_data.get("status") == "FAIL":
                    return step_data.get("description")
    return None

def transform_data(full_data):
    output = {"EXECUTIONS": [{"tests": []}]}
    test_cases = full_data.get("EXECUTIONS", [])

    for test in test_cases:
        testcase_name = test.get("testcaseName")
        status = test.get("status", "").lower()

        # Pull error if available
        error = extract_error_from_steps(test.get("STEPS", []))

        output["EXECUTIONS"][0]["tests"].append({
            "name": testcase_name,
            "status": status,
            "error": error
        })

    return output

def strip_js_wrapper(js_path):
    """
    Strips 'var DATA=' wrapper from JS file to get pure JSON.
    """
    with open(js_path, "r") as f:
        js_content = f.read().strip()
        if js_content.startswith("var DATA="):
            js_content = js_content[len("var DATA="):]
        if js_content.endswith(";"):
            js_content = js_content[:-1]
        return json.loads(js_content)

def main():
    print("🔄 Transforming data.js to simplified JSON...")

    full_data = strip_js_wrapper(RAW_DATA_PATH)
    transformed = transform_data(full_data)

    with open(TRANSFORMED_OUTPUT_PATH, "w") as f:
        json.dump(transformed, f, indent=2)

    print("✅ Transformed data written to", TRANSFORMED_OUTPUT_PATH)

if __name__ == "__main__":
    main()


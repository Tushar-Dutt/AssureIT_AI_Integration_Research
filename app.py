from flask import Flask, render_template, jsonify
import json
from vector_query import get_ai_summary

app = Flask(__name__)


@app.route("/")
def dashboard():
    return render_template("report.html")


@app.route("/get_summary", methods=["GET"])
def summary():
    try:
        summary = get_ai_summary()
        return jsonify({"summary": summary})
    except Exception as e:
        return jsonify({"summary": f"❌ Error: {str(e)}"}), 500


@app.route("/api/transformed_data", methods=["GET"])
def api_data():
    try:
        transformed = transform_data_from_file()
        return jsonify(transformed)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True)


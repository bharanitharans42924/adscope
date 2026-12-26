"""
AdScope Python NLP Analysis Microservice v2.0
Runs on http://127.0.0.1:8000 (configurable via ANALYSIS_PORT).
"""

import os
from flask import Flask, jsonify, request
from flask_cors import CORS

from analyzer import CLASSIFIER, analyze_ad, generate_insights

app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "service": "AdScope Python NLP Analysis Engine",
        "version": "2.0.0",
        "model": "Explainable TF-IDF + Multinomial Naive Bayes",
        "categories": CLASSIFIER.categories,
        "trainingSamples": CLASSIFIER.doc_count,
    })


@app.route("/analyze", methods=["POST"])
def analyze_single():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Invalid JSON body. Expected an advertisement object."}), 400

    headline = str(payload.get("headline") or "").strip()
    description = str(payload.get("description") or "").strip()
    ad_copy = str(payload.get("adCopy") or "").strip()
    if not headline and not description and not ad_copy:
        return jsonify({"error": "Provide at least a headline, description, or adCopy to analyze."}), 400

    try:
        result = analyze_ad(payload)
        return jsonify(result)
    except Exception as exc:
        return jsonify({"error": f"Analysis engine error: {exc}"}), 500


@app.route("/analyze/batch", methods=["POST"])
def analyze_batch():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get("ads"), list):
        return jsonify({"error": "Expected JSON body with an 'ads' array."}), 400

    results = []
    errors = []
    for idx, ad in enumerate(payload["ads"]):
        if not isinstance(ad, dict):
            errors.append({"index": idx, "error": "Invalid advertisement object."})
            continue
        ad_id = ad.get("id") or ad.get("_id")
        try:
            results.append({
                "id": ad_id,
                "status": "analyzed",
                "analysis": analyze_ad(ad),
            })
        except Exception as exc:
            errors.append({"id": ad_id, "index": idx, "status": "failed", "error": str(exc)})

    return jsonify({
        "count": len(results),
        "failedCount": len(errors),
        "results": results,
        "errors": errors,
    })


@app.route("/insights", methods=["POST"])
def insights():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not isinstance(payload.get("ads"), list):
        return jsonify({"error": "Expected JSON body with an 'ads' array."}), 400

    try:
        return jsonify(generate_insights(payload["ads"]))
    except Exception as exc:
        return jsonify({"error": f"Insights engine error: {exc}"}), 500


if __name__ == "__main__":
    port = int(os.environ.get("ANALYSIS_PORT", 8000))
    host = os.environ.get("ANALYSIS_HOST", "127.0.0.1")
    print(f"AdScope Python NLP Service v2.0 listening on http://{host}:{port}")
    app.run(host=host, port=port, debug=False)

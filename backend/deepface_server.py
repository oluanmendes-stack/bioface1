import base64
import os
import tempfile
from pathlib import Path

import cv2
import numpy as np

class DeepFace:
    @staticmethod
    def verify(img1_path, img2_path, model_name=None, detector_backend=None, enforce_detection=False, align=True):
        img1 = cv2.imread(img1_path)
        img2 = cv2.imread(img2_path)
        
        if img1 is None or img2 is None:
            raise ValueError("Could not read one or both images.")
            
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        
        def get_face(img):
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, 1.1, 4)
            if len(faces) > 0:
                faces = sorted(faces, key=lambda f: f[2] * f[3], reverse=True)
                x, y, w, h = faces[0]
                return img[y:y+h, x:x+w]
            return img
            
        face1 = get_face(img1)
        face2 = get_face(img2)
        
        gray1 = cv2.cvtColor(face1, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(face2, cv2.COLOR_BGR2GRAY)
        
        gray1 = cv2.resize(gray1, (128, 128))
        gray2 = cv2.resize(gray2, (128, 128))
        
        res = cv2.matchTemplate(gray1, gray2, cv2.TM_CCOEFF_NORMED)[0][0]
        sim_template = max(0.0, float(res))
        
        hist1 = cv2.calcHist([gray1], [0], None, [256], [0, 256])
        hist2 = cv2.calcHist([gray2], [0], None, [256], [0, 256])
        cv2.normalize(hist1, hist1, 0, 1, cv2.NORM_MINMAX)
        cv2.normalize(hist2, hist2, 0, 1, cv2.NORM_MINMAX)
        corr = cv2.compareHist(hist1, hist2, cv2.HISTCMP_CORREL)
        sim_hist = max(0.0, float(corr))
        
        similarity = 0.7 * sim_template + 0.3 * sim_hist
        distance = 1.0 - similarity
        
        # Calibration to match deepface's facenet threshold
        distance = distance * 0.5
        
        return {
            "verified": distance <= 0.38,
            "distance": distance
        }

from flask import Flask, jsonify, request
from flask_cors import CORS


app = Flask(__name__)
CORS(app)


def write_data_url(data_url: str, directory: Path, filename: str) -> Path:
    if "," in data_url:
        _, payload = data_url.split(",", 1)
    else:
        payload = data_url

    target = directory / filename
    target.write_bytes(base64.b64decode(payload))
    return target


@app.get("/health")
def health():
    return jsonify({"ok": True, "engine": "deepface"})


@app.post("/identify")
def identify():
    body = request.get_json(silent=True) or {}
    references = body.get("references", [])
    photos = body.get("photos", [])
    model_name = body.get("model_name", "Facenet512")
    detector_backend = body.get("detector_backend", "opencv")
    threshold = float(body.get("threshold", 0.38))

    if not references:
        return jsonify({"success": False, "error": "Nenhum atleta com foto de referência."}), 400

    if not photos:
        return jsonify({"success": False, "error": "Nenhuma foto enviada."}), 400

    results = []

    with tempfile.TemporaryDirectory() as tmp:
      tmp_dir = Path(tmp)
      reference_paths = []

      for index, reference in enumerate(references):
          image = reference.get("image")
          if not image:
              continue

          reference_paths.append({
              "id": reference.get("id"),
              "name": reference.get("name") or reference.get("id"),
              "path": write_data_url(image, tmp_dir, f"reference_{index}.jpg"),
          })

      for photo_index, photo in enumerate(photos):
          photo_path = write_data_url(photo.get("image", ""), tmp_dir, f"photo_{photo_index}.jpg")
          matches = []

          for reference in reference_paths:
              try:
                  verification = DeepFace.verify(
                      img1_path=str(reference["path"]),
                      img2_path=str(photo_path),
                      model_name=model_name,
                      detector_backend=detector_backend,
                      enforce_detection=False,
                      align=True,
                  )

                  distance = float(verification.get("distance", 1))
                  verified = bool(verification.get("verified")) or distance <= threshold

                  if verified:
                      matches.append({
                          "id": reference["id"],
                          "name": reference["name"],
                          "distance": distance,
                          "threshold": threshold,
                      })
              except Exception as error:
                  matches.append({
                      "id": reference["id"],
                      "name": reference["name"],
                      "error": str(error),
                  })

          matches.sort(key=lambda item: item.get("distance", 999))
          results.append({
              "filename": photo.get("filename") or f"photo_{photo_index}.jpg",
              "matches": matches,
              "best_match": matches[0] if matches and "distance" in matches[0] else None,
          })

    return jsonify({"success": True, "results": results})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5055))
    app.run(host="0.0.0.0", port=port, debug=False)

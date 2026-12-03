import os
import re
import tempfile
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from app import db
from app.models.scan import Scan
from app.services.medicine_service import analyze_medicine_image, search_medicine_info

medicine_bp = Blueprint("medicine", __name__)
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

def is_allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

@medicine_bp.post("/scan")
@jwt_required(optional=True)
def scan_medicine():
    if "image" not in request.files:
        return jsonify(message="No image file provided. Please attach a valid medicine photo."), 400
        
    image = request.files["image"]
    language = request.form.get("language", "en")
    
    if not image or image.filename == "":
        return jsonify(message="No selected file."), 400
        
    if not is_allowed_file(image.filename):
        return jsonify(message="Invalid file format. Please upload a PNG, JPG, JPEG, or WEBP image."), 400

    # Save to temporary file for processing
    ext = "." + secure_filename(image.filename).rsplit(".", 1)[1].lower()
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=ext)
    try:
        image.save(temp_file.name)
        temp_file.close()
        
        # Analyze using Gemini Vision Multimodal & OCR Fallback
        result_data = analyze_medicine_image(temp_file.name, language=language)
        
        current_identity = get_jwt_identity()
        user_id = int(current_identity) if current_identity else None
        med_name = result_data.get("medicine_name") or "Unidentified Medicine"
        ocr_text = result_data.get("ocr_text", "")
        
        scan_public = {
            "id": None,
            "medicineName": med_name[:180],
            "ocrText": ocr_text,
            "result": result_data,
            "isSaved": False,
            "createdAt": None
        }

        # Save to database if user is authenticated
        if user_id:
            record = Scan(
                user_id=user_id,
                medicine_name=med_name[:180],
                ocr_text=ocr_text,
                result=result_data,
                is_saved=False
            )
            db.session.add(record)
            db.session.commit()
            scan_public = record.public()
        
        return jsonify(scan=scan_public), 200
    except Exception as e:
        db.session.rollback()
        print(f"[Scan Error]: {e}")
        return jsonify(message="An error occurred while processing the medicine image. Please try again with a clearer photo."), 500
    finally:
        if os.path.exists(temp_file.name):
            try:
                os.unlink(temp_file.name)
            except Exception:
                pass

@medicine_bp.get("/search")
@jwt_required(optional=True)
def search_medicine():
    query = request.args.get("q", "").strip()
    language = request.args.get("language", "en")
    
    if not query:
        return jsonify(message="Please provide a medicine name to search."), 400
        
    result_data = search_medicine_info(query, language=language)
    return jsonify(result=result_data), 200

@medicine_bp.get("/history")
@jwt_required()
def get_history():
    current_identity = get_jwt_identity()
    if not current_identity:
        return jsonify(message="Please sign in to view your scan history."), 401
        
    user_id = int(current_identity)
    saved_only = request.args.get("saved") == "true"
    
    query = Scan.query.filter_by(user_id=user_id)
    if saved_only:
        query = query.filter_by(is_saved=True)
        
    scans = query.order_by(Scan.created_at.desc()).all()
    return jsonify(scans=[s.public() for s in scans]), 200

@medicine_bp.patch("/<int:scan_id>/save")
@jwt_required()
def toggle_save_scan(scan_id):
    current_identity = get_jwt_identity()
    if not current_identity:
        return jsonify(message="Please sign in to save medicines."), 401
        
    user_id = int(current_identity)
    scan_item = Scan.query.filter_by(id=scan_id, user_id=user_id).first()
    
    if not scan_item:
        return jsonify(message="Scan record not found."), 404
        
    scan_item.is_saved = not scan_item.is_saved
    db.session.commit()
    return jsonify(scan=scan_item.public()), 200

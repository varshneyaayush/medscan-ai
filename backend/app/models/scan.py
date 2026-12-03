from datetime import datetime
from app import db

class Scan(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    medicine_name = db.Column(db.String(180), nullable=False)
    ocr_text = db.Column(db.Text)
    result = db.Column(db.JSON, nullable=False)
    is_saved = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    def public(self): return {"id": self.id, "medicineName": self.medicine_name, "ocrText": self.ocr_text, "result": self.result, "isSaved": self.is_saved, "createdAt": self.created_at.isoformat()}

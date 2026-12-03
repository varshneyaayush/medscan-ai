from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app import db
from app.models.user import User

auth_bp = Blueprint("auth", __name__)

@auth_bp.post("/register")
def register():
    data = request.get_json() or {}; name, email, password = data.get("name", "").strip(), data.get("email", "").lower().strip(), data.get("password", "")
    if not name or not email or len(password) < 8: return jsonify(message="Name, valid email, and an 8-character password are required."), 400
    if User.query.filter_by(email=email).first(): return jsonify(message="An account with that email already exists."), 409
    user = User(name=name, email=email); user.set_password(password); db.session.add(user); db.session.commit()
    return jsonify(user=user.public(), token=create_access_token(identity=str(user.id))), 201

@auth_bp.post("/login")
def login():
    data = request.get_json() or {}; user = User.query.filter_by(email=data.get("email", "").lower().strip()).first()
    if not user or not user.check_password(data.get("password", "")): return jsonify(message="Incorrect email or password."), 401
    return jsonify(user=user.public(), token=create_access_token(identity=str(user.id)))

@auth_bp.get("/me")
@jwt_required()
def me(): return jsonify(user=User.query.get_or_404(int(get_jwt_identity())).public())

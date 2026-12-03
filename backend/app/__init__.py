import os
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

db = SQLAlchemy()
jwt = JWTManager()

def create_app():
    load_dotenv()
    app = Flask(__name__)
    
    # Configure Flask App
    db_path = os.getenv("DATABASE_URL", "sqlite:///medscan.db")
    
    app.config.update(
        SECRET_KEY=os.getenv("SECRET_KEY", "medscan-secret-key-production-2026"),
        JWT_SECRET_KEY=os.getenv("JWT_SECRET_KEY", "medscan-jwt-secret-key-2026"),
        SQLALCHEMY_DATABASE_URI=db_path,
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        MAX_CONTENT_LENGTH=int(os.getenv("MAX_CONTENT_LENGTH", 15 * 1024 * 1024)), # 15 MB limit
    )
    
    # Configure CORS for all origins and headers in production/dev
    cors_origins_raw = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,*")
    cors_origins = [o.strip() for o in cors_origins_raw.split(",") if o.strip()]
    
    CORS(
        app,
        resources={r"/api/*": {"origins": "*" if "*" in cors_origins else cors_origins}},
        allow_headers=["Content-Type", "Authorization", "X-Requested-With", "Accept"],
        methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        supports_credentials=True if "*" not in cors_origins else False
    )
    
    db.init_app(app)
    jwt.init_app(app)
    
    # Custom JWT Error Loaders for standardized JSON payload: {"message": "..."}
    @jwt.unauthorized_loader
    def custom_unauthorized_response(callback):
        return jsonify(message="Authentication is required to access this resource. Please sign in."), 401

    @jwt.invalid_token_loader
    def custom_invalid_token_response(callback):
        return jsonify(message="Your session token is invalid. Please sign in again."), 401

    @jwt.expired_token_loader
    def custom_expired_token_response(jwt_header, jwt_payload):
        return jsonify(message="Your session has expired. Please sign in again."), 401
    
    # Register Blueprints
    from .routes.auth import auth_bp
    from .routes.medicine import medicine_bp
    
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(medicine_bp, url_prefix="/api/medicines")
    
    # Global Error Handlers
    @app.errorhandler(413)
    def request_entity_too_large(error):
        return jsonify(message="File size is too large. Maximum allowed image size is 15MB."), 413

    @app.errorhandler(404)
    def not_found(error):
        return jsonify(message="Requested API endpoint not found."), 404

    @app.errorhandler(500)
    def internal_server_error(error):
        return jsonify(message="An internal server error occurred. Please try again later."), 500
        
    with app.app_context():
        from .models import user, scan
        db.create_all()
        
    return app

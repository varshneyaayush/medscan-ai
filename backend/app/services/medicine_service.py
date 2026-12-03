import os
import json
import re
import requests

DISCLAIMER_EN = "This information is provided for educational and informational purposes only. It is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified physician or pharmacist before taking or changing any medication."
DISCLAIMER_HI = "यह जानकारी केवल शैक्षिक और सूचनात्मक उद्देश्यों के लिए प्रदान की गई है। यह पेशेवर चिकित्सीय सलाह, निदान या उपचार का विकल्प नहीं है। कोई भी दवा लेने या बदलने से पहले हमेशा किसी योग्य डॉक्टर या फार्मासिस्ट से परामर्श लें।"

# International & Brand Drug Synonym Mapping for openFDA lookup
DRUG_SYNONYMS = {
    "paracetamol": "acetaminophen",
    "crocin": "acetaminophen",
    "calpol": "acetaminophen",
    "tylenol": "acetaminophen",
    "panadol": "acetaminophen",
    "dolo": "acetaminophen",
    "dolo 650": "acetaminophen",
    "brufen": "ibuprofen",
    "advil": "ibuprofen",
    "motrin": "ibuprofen",
    "combiflam": "ibuprofen",
    "zithromax": "azithromycin",
    "azithral": "azithromycin",
    "augmentin": "amoxicillin",
    "mox": "amoxicillin",
    "cetzine": "cetirizine",
    "zyrtec": "cetirizine",
    "alerid": "cetirizine",
    "pantocid": "pantoprazole",
    "pan 40": "pantoprazole",
    "disprin": "aspirin",
    "ecosprin": "aspirin",
    "gelusil": "antacid",
    "pantodac": "pantoprazole",
    "meftal": "mefenamic acid",
    "meftal spas": "mefenamic acid",
    "voveran": "diclofenac",
}

def get_search_candidates(name):
    """Return a list of drug name variations (lowercase, stripped, mapped generic)."""
    if not name:
        return []
    clean = re.sub(r"[^\w\s]", "", name).strip().lower()
    candidates = [clean]
    if clean in DRUG_SYNONYMS:
        candidates.append(DRUG_SYNONYMS[clean])
    words = clean.split()
    if words and words[0] not in candidates:
        candidates.append(words[0])
        if words[0] in DRUG_SYNONYMS:
            candidates.append(DRUG_SYNONYMS[words[0]])
    return list(dict.fromkeys(candidates))

def openfda_lookup(name):
    """Fetch official drug label data from openFDA API with synonym mapping."""
    candidates = get_search_candidates(name)
    if not candidates:
        return {}

    for cand in candidates:
        try:
            url = f'https://api.fda.gov/drug/label.json?search=(openfda.brand_name:"{cand}"+OR+openfda.generic_name:"{cand}"+OR+substance_name:"{cand}")&limit=1'
            response = requests.get(url, timeout=6)
            if response.status_code != 200:
                continue
            results = response.json().get("results", [])
            if not results:
                continue
            item = results[0]
            openfda = item.get("openfda", {})

            def clean_field(field_name):
                vals = item.get(field_name, [])
                if not vals:
                    return None
                text = " ".join(vals).strip()
                text = re.sub(r"\s+", " ", text)
                return text[:1200] if text else None

            brand = openfda.get("brand_name", [name.capitalize()])[0] if openfda.get("brand_name") else name.capitalize()
            generic = openfda.get("generic_name", [""])[0] if openfda.get("generic_name") else ""
            active = openfda.get("substance_name", [generic or brand])[0] if openfda.get("substance_name") else (generic or brand)

            data = {
                "medicine_name": brand,
                "generic_name": generic or brand,
                "active_ingredient": active,
                "uses": clean_field("indications_and_usage"),
                "dosage_information": clean_field("dosage_and_administration"),
                "side_effects": clean_field("adverse_reactions"),
                "warnings": clean_field("warnings") or clean_field("warnings_and_cautions") or clean_field("boxed_warning"),
                "interactions": clean_field("drug_interactions"),
                "who_should_avoid": clean_field("contraindications"),
                "source": "openFDA Official Drug Database"
            }
            if any(data[k] for k in ["uses", "dosage_information", "side_effects", "warnings", "interactions", "who_should_avoid"]):
                return data
        except Exception as e:
            print(f"[openFDA Lookup Error for '{cand}']: {e}")
            continue
            
    return {}

def gemini_enrich_medicine(name, language="en", base_data=None):
    """
    Enrich medicine information using Gemini AI.
    Translates output into natural, readable Hindi when language == 'hi'.
    """
    key = os.getenv("GEMINI_API_KEY")
    if not key or not name:
        return base_data or {}
        
    try:
        import google.generativeai as genai
        genai.configure(api_key=key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        
        if language == "hi":
            prompt = f"""
You are an expert medical assistant and clinical translator.
Provide accurate, medicine-specific information for the medicine: '{name}'.

CRITICAL TRANSLATION INSTRUCTIONS:
- Translate all medical user-facing fields (uses, dosage_information, side_effects, warnings, interactions, who_should_avoid) into clear, natural, patient-friendly Hindi.
- Keep the medicine brand name '{name}' recognizable (e.g. write "{name}").
- Do NOT generate generic boilerplate text. Translate the actual factual data for '{name}'.

Reference label data available:
{json.dumps(base_data or {})}

Respond strictly with a single valid JSON object (keys in English, text values in fluent Hindi):
{{
  "medicine_name": "{name.capitalize()}",
  "generic_name": "Generic drug name (or English transliteration)",
  "active_ingredient": "Active chemical compound",
  "uses": "चिकित्सीय उपयोग और लाभ (Hindi)",
  "dosage_information": "सामान्य खुराक और सेवन का तरीका (Hindi)",
  "side_effects": "मुख्य दुष्प्रभाव (Hindi)",
  "warnings": "महत्वपूर्ण चेतावनियाँ और सावधानियाँ (Hindi)",
  "interactions": "दवा की परस्पर क्रियाएँ (Hindi)",
  "who_should_avoid": "किन रोगियों को इस दवा से बचना चाहिए (Hindi)",
  "identification_confidence": "high"
}}
"""
        else:
            prompt = f"""
You are an expert clinical pharmacology assistant.
Provide accurate, medicine-specific information for the medicine: '{name}'.

CRITICAL INSTRUCTIONS:
- Do NOT generate generic boilerplate text or static placeholders.
- Every field must contain factual information specific to '{name}'.
- If specific information for a field is genuinely unknown or not applicable to '{name}', return null for that field.

Respond strictly with a single valid JSON object in English:
{{
  "medicine_name": "{name.capitalize()}",
  "generic_name": "Generic drug name equivalent",
  "active_ingredient": "Active chemical compound(s)",
  "uses": "Specific indications and what '{name}' is prescribed/used for",
  "dosage_information": "Standard dosage guidance and administration instructions for '{name}'",
  "side_effects": "Common and notable side effects of '{name}'",
  "warnings": "Important safety warnings, precautions, and black box warnings for '{name}'",
  "interactions": "Known drug-drug or drug-food interactions for '{name}'",
  "who_should_avoid": "Contraindications, vulnerable populations (e.g. pregnancy, kidney/liver impairment) who should avoid '{name}'",
  "identification_confidence": "high"
}}
Base data reference: {json.dumps(base_data or {})}
"""

        response = model.generate_content(prompt)
        text = response.text.strip()
        text = re.sub(r"^```(json)?", "", text, flags=re.MULTILINE)
        text = re.sub(r"```$", "", text, flags=re.MULTILINE).strip()
        
        data = json.loads(text)
        return data
    except Exception as e:
        print(f"[Gemini Enrich Error for '{name}']: {e}")
        return base_data or {}

def build_structured_response(name, language="en", confidence="uncertain", ocr_text="", source="System Lookup", fda_data=None, gemini_data=None):
    """
    Assemble structured response.
    Respects language choice (Hindi / English) for disclaimer and missing field messages.
    """
    is_hi = (language == "hi")
    disclaimer = DISCLAIMER_HI if is_hi else DISCLAIMER_EN
    not_avail = "सत्यापित स्रोत से जानकारी उपलब्ध नहीं है।" if is_hi else "Information not available from verified source for this medicine."

    fda = fda_data or {}
    gem = gemini_data or {}

    med_name = gem.get("medicine_name") or fda.get("medicine_name") or (name.capitalize() if name else ("पहचाना नहीं गया" if is_hi else "Uncertain Identification"))
    generic_name = gem.get("generic_name") or fda.get("generic_name") or med_name
    active_ingredient = gem.get("active_ingredient") or fda.get("active_ingredient") or generic_name

    def pick_field(field_key):
        # Gemini data contains translated text when language == 'hi'
        val = gem.get(field_key) or fda.get(field_key)
        if isinstance(val, list):
            val = ", ".join([str(v) for v in val if v])
        if isinstance(val, str) and val.strip():
            return val.strip()
        return not_avail

    sources_used = []
    if fda:
        sources_used.append("openFDA Official Drug Database")
    if gem:
        sources_used.append("Gemini AI Medical Intelligence")
    if not sources_used:
        sources_used.append(source)

    if confidence == "uncertain" or not name:
        unconfident_msg = "दवा की निश्चित पहचान नहीं हो सकी। कृपया साफ़ फोटो अपलोड करें या नाम से खोजें।" if is_hi else "Could not confidently identify this medicine. Please upload a clearer image or search by name."
        return {
            "medicine_name": med_name if name else ("अनिश्चित पहचान" if is_hi else "Uncertain Identification"),
            "generic_name": generic_name,
            "active_ingredient": active_ingredient,
            "uses": unconfident_msg,
            "dosage_information": not_avail,
            "side_effects": not_avail,
            "warnings": not_avail,
            "interactions": not_avail,
            "who_should_avoid": not_avail,
            "identification_confidence": "uncertain",
            "sources": sources_used,
            "source": " + ".join(sources_used),
            "ocr_text": ocr_text,
            "disclaimer": disclaimer
        }

    return {
        "medicine_name": med_name,
        "generic_name": generic_name,
        "active_ingredient": active_ingredient,
        "uses": pick_field("uses"),
        "dosage_information": pick_field("dosage_information"),
        "side_effects": pick_field("side_effects"),
        "warnings": pick_field("warnings"),
        "interactions": pick_field("interactions"),
        "who_should_avoid": pick_field("who_should_avoid"),
        "identification_confidence": confidence if confidence != "uncertain" else (gem.get("identification_confidence") or "uncertain"),
        "sources": sources_used,
        "source": " + ".join(sources_used),
        "ocr_text": ocr_text,
        "disclaimer": disclaimer
    }

def gemini_extract_medicine_name_from_image(image_path):
    """
    Extract the exact medicine name and active ingredient from package photo using Gemini Vision API.
    Returns (extracted_name, confidence, ocr_text).
    """
    key = os.getenv("GEMINI_API_KEY")
    if not key:
        return None, "uncertain", ""
        
    try:
        import google.generativeai as genai
        from PIL import Image
        
        genai.configure(api_key=key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        img = Image.open(image_path)
        
        prompt = """
Analyze this medicine package/bottle/strip image carefully.
Identify the EXACT medicine brand name, generic name, or primary active ingredient printed on the package.

RULES:
- Extract the clear medicine name (e.g., "Paracetamol 500 mg", "Amoxicillin", "Ibuprofen").
- If the image is blurry, unreadable, or not a medicine package, set identification_confidence to "uncertain" and medicine_name to null.

Respond strictly with a single valid JSON object:
{
  "medicine_name": "Extracted medicine brand or generic name",
  "active_ingredient": "Chemical compound or active substance",
  "identification_confidence": "high / medium / low / uncertain",
  "ocr_text": "All raw visible text on the packaging"
}
"""
        response = model.generate_content([prompt, img])
        text = response.text.strip()
        text = re.sub(r"^```(json)?", "", text, flags=re.MULTILINE)
        text = re.sub(r"```$", "", text, flags=re.MULTILINE).strip()
        
        data = json.loads(text)
        med_name = data.get("medicine_name") or data.get("active_ingredient")
        conf = data.get("identification_confidence", "uncertain")
        ocr_text = data.get("ocr_text", "")
        return med_name, conf, ocr_text
    except Exception as e:
        print(f"[Gemini Vision Extract Error]: {e}")
        return None, "uncertain", ""

def search_medicine_info(query_name, language="en"):
    """
    Search medicine by exact name.
    1. Query openFDA with synonym mapping.
    2. Query Gemini AI for strict medicine-specific facts (translated to Hindi if language=='hi').
    3. Return non-generic structured data.
    """
    if not query_name or not query_name.strip():
        return build_structured_response("", language=language, confidence="uncertain", source="Invalid Query")

    q = query_name.strip()
    
    # 1. Fetch openFDA
    fda_data = openfda_lookup(q)
    
    # 2. Fetch Gemini AI (enriches and translates to selected language)
    gemini_data = gemini_enrich_medicine(q, language=language, base_data=fda_data)
    
    confidence = "high" if (fda_data or gemini_data) else "uncertain"
    
    return build_structured_response(
        q, 
        language=language, 
        confidence=confidence, 
        source="Search API", 
        fda_data=fda_data, 
        gemini_data=gemini_data
    )

def analyze_medicine_image(image_path, language="en"):
    """
    Medicine Scan Flow:
    1. OCR / Gemini Vision extracts the medicine name from the image.
    2. Passes the identified medicine name through the EXISTING WORKING MEDICINE INFORMATION PIPELINE (search_medicine_info).
    3. Returns exact medicine-specific result in the selected language.
    """
    # 1. Extract medicine name from image
    extracted_name, confidence, ocr_text = gemini_extract_medicine_name_from_image(image_path)
    
    # Fallback to EasyOCR text extraction if Gemini Vision did not get a clear name
    if not extracted_name:
        try:
            from app.services.ocr_service import extract_text
            ocr_text = extract_text(image_path)
            if ocr_text.strip():
                lines = [line.strip() for line in re.split(r"[\n|,;\.]", ocr_text) if len(line.strip()) >= 3]
                if lines:
                    extracted_name = lines[0]
                    confidence = "medium"
        except Exception as e:
            print(f"[EasyOCR Extract Error]: {e}")

    # If unconfident or no medicine name identified
    if not extracted_name or confidence == "uncertain":
        res = build_structured_response("", language=language, confidence="uncertain", ocr_text=ocr_text, source="Image Scanner")
        return res

    # 2. REUSE THE WORKING PIPELINE: Send extracted medicine name through search_medicine_info
    full_result = search_medicine_info(extracted_name, language=language)
    
    # Attach scanner metadata
    full_result["ocr_text"] = ocr_text
    full_result["identification_confidence"] = confidence
    full_result["sources"] = ["Gemini AI Package Vision"] + full_result.get("sources", [])
    full_result["source"] = " + ".join(dict.fromkeys(full_result["sources"]))
    
    return full_result

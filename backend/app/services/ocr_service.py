import easyocr

_reader = None
def extract_text(image_path):
    global _reader
    if _reader is None: _reader = easyocr.Reader(["en"], gpu=False)
    return " ".join(_reader.readtext(image_path, detail=0))

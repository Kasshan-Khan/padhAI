import base64
import os
import re

import google.generativeai as genai
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from youtube_transcript_api import YouTubeTranscriptApi

load_dotenv()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024
CORS(app)

# Validate API key
if not os.getenv("GOOGLE_API_KEY"):
    print("ERROR: Google API Key not found")
    exit(1)

genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))

# Change the model without touching code when Google retires one
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-2.5-flash-lite")

# The first bytes of each photo type that is accepted
IMAGE_SIGNATURES = {
    "image/jpeg": b"\xff\xd8\xff",
    "image/png": b"\x89PNG",
    "image/webp": b"RIFF",
}

NOTES_PROMPT = """You turn lecture transcripts into study notes for a student revising for an exam.
Write in Markdown:
- Start with a "## " heading that names the topic of the lecture.
- Group ideas under "### " headings with bullet points.
- Put key terms in **bold** and formulas in `code`. Do not use LaTeX.
- Use a table when comparing things.
- End with a "### Quick recap" list of 3 to 5 points.
- Leave out greetings, sponsors and channel promotion. Only use what the lecture says.
"""


class UserFacingError(Exception):
    """An error whose message is safe and useful to show to a student."""

    def __init__(self, message, status=400):
        super().__init__(message)
        self.message = message
        self.status = status


@app.errorhandler(UserFacingError)
def handle_user_error(error):
    return jsonify({"error": error.message}), error.status


@app.errorhandler(413)
def handle_too_large(_error):
    return jsonify({"error": "That file is too large."}), 413


def extract_video_id(youtube_url):
    """Extract the video ID from any common YouTube URL format"""
    if not youtube_url:
        return None

    patterns = [
        r'(?:youtu\.be/|youtube\.com/(?:embed|shorts|live|v)/)([a-zA-Z0-9_-]{11})',
        r'youtube\.com/watch.*[?&]v=([a-zA-Z0-9_-]{11})',
    ]

    for pattern in patterns:
        match = re.search(pattern, youtube_url)
        if match:
            return match.group(1)

    return None


def fetch_transcript(video_id):
    """Prefer English or Hindi captions, then fall back to any language"""
    api = YouTubeTranscriptApi()
    try:
        return api.fetch(video_id, languages=['en', 'hi'])
    except Exception as error:
        if type(error).__name__ != "NoTranscriptFound":
            raise
        for transcript in api.list(video_id):
            return transcript.fetch()
        raise


def extract_transcript_details(youtube_video_url):
    video_id = extract_video_id(youtube_video_url)
    if not video_id:
        raise UserFacingError("That does not look like a link to a YouTube video.")

    try:
        transcript = fetch_transcript(video_id)
    except Exception as error:
        name = type(error).__name__
        app.logger.warning("Transcript failed for %s: %s", video_id, name)
        if name in ("TranscriptsDisabled", "NoTranscriptFound"):
            raise UserFacingError("This video has no captions, so there is nothing to read. Try another lecture.", 404)
        if name in ("VideoUnavailable", "VideoUnplayable", "InvalidVideoId", "AgeRestricted"):
            raise UserFacingError("This video is private, restricted or no longer available.", 404)
        raise

    return " ".join(snippet.text for snippet in transcript).strip()


def generate_gemini_content(contents, as_json=False):
    config = {"response_mime_type": "application/json"} if as_json else None
    model = genai.GenerativeModel(MODEL_NAME, generation_config=config)
    return model.generate_content(contents).text


def ai_failure(error):
    # Details stay in the server log. They can include quota and key information.
    app.logger.error("AI generation failed: %s", error)
    return jsonify({"error": "AI generation failed"}), 502


@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "service": "python-model-server", "model": MODEL_NAME})


@app.route('/api/transcript/summary', methods=['POST'])
def get_transcript_summary():
    data = request.get_json(silent=True) or {}
    # The backend sends a rule such as "Write in simple Hindi" when a student has picked one
    language = str(data.get('language') or 'Write in English.')[:400]
    if not data.get('youtube_url'):
        raise UserFacingError("YouTube URL is required")

    try:
        transcript_text = extract_transcript_details(data['youtube_url'])
        if not transcript_text:
            raise UserFacingError("No transcript available for this video", 404)

        return jsonify({
            "success": True,
            "summary": generate_gemini_content(f"{NOTES_PROMPT}- {language}\n\nTranscript:\n{transcript_text}"),
            "transcript_length": len(transcript_text),
        })
    except UserFacingError:
        raise
    except Exception as error:
        return ai_failure(error)


@app.route('/api/generate', methods=['POST'])
def generate_content():
    data = request.get_json(silent=True) or {}
    if not data.get('prompt'):
        raise UserFacingError("Prompt is required")

    try:
        text = generate_gemini_content(data['prompt'], as_json=bool(data.get('json')))
        return jsonify({"success": True, "text": text})
    except Exception as error:
        return ai_failure(error)


def decode_upload(data, what):
    try:
        return base64.b64decode(data, validate=True)
    except ValueError:
        raise UserFacingError(f"The {what} could not be read")


@app.route('/api/image', methods=['POST'])
def answer_from_image():
    """Answer a prompt about a photo, such as a question from a book"""
    data = request.get_json(silent=True) or {}
    if data.get('mime') not in IMAGE_SIGNATURES or not data.get('data') or not data.get('prompt'):
        raise UserFacingError("A photo and a prompt are required")

    photo = decode_upload(data['data'], "photo")
    if not photo.startswith(IMAGE_SIGNATURES[data['mime']]):
        raise UserFacingError("That file is not a photo")

    try:
        text = generate_gemini_content([data['prompt'], {"mime_type": data['mime'], "data": photo}])
        return jsonify({"success": True, "text": text})
    except Exception as error:
        return ai_failure(error)


@app.route('/api/notes/document', methods=['POST'])
def generate_document_notes():
    """Read a PDF directly with Gemini, including scanned pages and diagrams"""
    data = request.get_json(silent=True) or {}
    if data.get('mime') != 'application/pdf' or not data.get('data') or not data.get('prompt'):
        raise UserFacingError("A PDF and a prompt are required")

    pdf = decode_upload(data['data'], "PDF")
    if not pdf.startswith(b'%PDF'):
        raise UserFacingError("That file is not a PDF")

    try:
        text = generate_gemini_content([data['prompt'], {"mime_type": "application/pdf", "data": pdf}])
        return jsonify({"success": True, "text": text})
    except Exception as error:
        return ai_failure(error)


if __name__ == '__main__':
    # Flask's debugger can run code, so it stays off unless you ask for it,
    # and the server only listens on this machine by default.
    app.run(
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", "8000")),
        debug=os.getenv("FLASK_DEBUG") == "1",
    )

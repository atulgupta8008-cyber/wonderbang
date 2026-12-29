"""Runtime configuration for Wonderbang.

Secrets are read from environment variables (or a local, git-ignored .env file).
Never add fallback keys to this module: source code is not a secrets store.
"""

import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

def _key(environment_name: str) -> str:
    return os.getenv(environment_name, "").strip()

GROQ_API_KEY = _key("GROQ_API_KEY")
GEMINI_API_KEY = _key("GEMINI_API_KEY")
SUPABASE_URL = _key("SUPABASE_URL")
SUPABASE_KEY = _key("SUPABASE_KEY")

# Groq fallback model
LLM_MODEL = "openai/gpt-oss-120b"

"""
Application configuration.
Reads all settings from environment variables (via .env file).
Never hardcode secrets here — use .env or system env vars.
"""

import os
from dotenv import load_dotenv

# Load .env file from the backend root directory
load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "..", "..", ".env"))


class Settings:
    """Central configuration — every value comes from an env var with a safe default."""

    # Server
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    DEBUG: bool = os.getenv("DEBUG", "true").lower() == "true"

    # CORS — allow all origins in development
    CORS_ORIGINS: list[str] = ["*"]

    # AI provider settings
    AI_PROVIDER: str = os.getenv("AI_PROVIDER", "openai")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")

    # Football data API
    API_FOOTBALL_KEY: str = os.getenv("API_FOOTBALL_KEY", "")

    # Data directory (relative to backend root)
    DATA_DIR: str = os.getenv(
        "DATA_DIR",
        os.path.join(os.path.dirname(__file__), "..", "..", "data"),
    )


# Singleton instance used across the app
settings = Settings()

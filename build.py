"""Rebuild the offline dashboard after editing any source files or sample data."""
from pathlib import Path
from app import dashboard_html

if __name__ == "__main__":
    Path(__file__).with_name("Flowlytics.html").write_text(dashboard_html(), encoding="utf-8")

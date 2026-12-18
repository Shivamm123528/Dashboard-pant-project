"""Streamlit launcher for the browser-local product dashboard."""
from base64 import b64encode
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components

ROOT = Path(__file__).resolve().parent


def dashboard_html() -> str:
    # The sample and typeface travel with the app. No asset server is needed.
    page = (ROOT / "assets/index.html").read_text(encoding="utf-8")
    for token, filename in (
        ("__SAMPLE__", "data/synthetic_sales.csv"),
        ("__FONT__", "assets/DMSans_400Regular.ttf"),
    ):
        encoded = b64encode((ROOT / filename).read_bytes()).decode("ascii")
        page = page.replace(token, encoded)
    return page


def main() -> None:
    st.set_page_config(page_title="The Pant Project | Overview", layout="wide")
    st.markdown(
        """<style>
        .stApp {background:#090909}
        [data-testid="stHeader"] {background:transparent; height:0}
        .stMainBlockContainer {max-width:100%;padding:0}
        iframe {height:100dvh; border:0;display:block}
        </style>""",
        unsafe_allow_html=True,
    )
    components.html(dashboard_html(), height=1060, scrolling=True)


if __name__ == "__main__":
    main()

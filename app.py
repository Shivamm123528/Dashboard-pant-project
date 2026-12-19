"""Streamlit launcher for the browser-local product dashboard."""
from base64 import b64encode
import gzip
import json
from pathlib import Path



ROOT = Path(__file__).resolve().parent


def dashboard_html() -> str:
    # The sample and typeface travel with the app. No asset server is needed.
    page = (ROOT / "assets/index.html").read_text(encoding="utf-8")
    for marker, name in (("__THEME__", "flow.css"), ("__LOGO__", "flowlytics.svg"), ("__SERVICE__", "service.js")):
        page = page.replace(marker, (ROOT / "assets" / name).read_text(encoding="utf-8"))
    for token, filename in (
        ("__SAMPLE__", "data/synthetic_sales.csv"),
        ("__FONT__", "assets/DMSans_400Regular.ttf"),
    ):
        encoded = b64encode((ROOT / filename).read_bytes()).decode("ascii")
        page = page.replace(token, encoded)
    monthly = (ROOT / "assets/monthly.js").read_text(encoding="utf-8")
    files = {f.name: f.read_text(encoding="utf-8-sig")
             for f in (ROOT / "data").glob("*.csv") if f.name != "synthetic_sales.csv"}
    bundle = gzip.compress(json.dumps(files).encode(), compresslevel=5, mtime=0)
    return page.replace("__MONTHLY__", monthly).replace(
        "__PACK__", b64encode(bundle).decode("ascii")
    )


def main() -> None:
    import streamlit as st
    import streamlit.components.v1 as components
    st.set_page_config(page_title="Flowlytics | Demand and fabric planning", page_icon=str(ROOT / "assets/flowlytics.png"), layout="wide")
    st.markdown(
        """<style>
        .stApp {background:#0c1020}
        [data-testid="stHeader"] {background:transparent; height:0}
        .stMainBlockContainer {max-width:100%;padding:0}
        iframe {height:100dvh; border:0;display:block}
        </style>""",
        unsafe_allow_html=True,
    )
    components.html(dashboard_html(), height=1060, scrolling=True)


if __name__ == "__main__":
    main()


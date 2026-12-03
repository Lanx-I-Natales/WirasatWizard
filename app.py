"""WirasatWizard - Streamlit frontend.   Run:  streamlit run app.py"""
import altair as alt
import pandas as pd
import streamlit as st

from engine.explain import fmt, format_report, to_rows
from engine.heirs import HEIRS, Case, InputError
from engine.inference import distribute

st.set_page_config(page_title="WirasatWizard", page_icon="⚖️", layout="wide")
st.title("⚖️ WirasatWizard")
st.caption("Rule-based expert system for Islamic inheritance (Faraid), Hanafi school")
st.warning("Educational tool only. Consult a qualified scholar or court for actual distribution.")

# ------------------------------------------------------------ sidebar: money
with st.sidebar:
    st.header("Estate (Rs.)")
    estate = st.number_input("Total estate", min_value=0.0, value=1_000_000.0, step=10_000.0)
    funeral = st.number_input("Funeral costs", min_value=0.0, value=0.0, step=1_000.0)
    debts = st.number_input("Debts", min_value=0.0, value=0.0, step=1_000.0)
    will = st.number_input("Will (bequest to non-heirs)", min_value=0.0, value=0.0, step=1_000.0,
                           help="Capped at 1/3 of the net estate.")
    st.divider()
    st.markdown("**Order applied:** funeral → debts → will (≤ 1/3) → heirs")

# ------------------------------------------------------------ main: heirs
st.subheader("Who survived the deceased?")
heirs: dict[str, int] = {}

spouse = st.radio("Surviving spouse", ["None", "Husband", "Wife / Wives"], horizontal=True)
if spouse == "Husband":
    heirs["husband"] = 1
elif spouse == "Wife / Wives":
    heirs["wife"] = st.number_input("Number of wives", 1, 4, 1)

GROUPS = {
    "Children and grandchildren": ["son", "daughter", "son_son", "son_daughter"],
    "Parents and grandparents": ["father", "mother", "grandfather",
                                 "grandmother_paternal", "grandmother_maternal"],
    "Siblings": ["full_brother", "full_sister", "consanguine_brother", "consanguine_sister",
                 "uterine_brother", "uterine_sister"],
}
tabs = st.tabs(list(GROUPS))
for tab, keys in zip(tabs, GROUPS.values()):
    with tab:
        cols = st.columns(3)
        for i, k in enumerate(keys):
            label, mx = HEIRS[k]
            with cols[i % 3]:
                heirs[k] = st.number_input(label, 0, min(mx, 20), 0, key=k)

if st.button("Calculate distribution", type="primary"):
    try:
        d = distribute(Case(heirs={k: v for k, v in heirs.items() if v},
                            estate=estate, funeral=funeral, debts=debts, will=will))
    except InputError as e:
        st.error(str(e))
        st.stop()

    c1, c2, c3 = st.columns(3)
    c1.metric("Net estate", f"Rs. {float(d.net_estate):,.0f}")
    c2.metric("Will applied", f"Rs. {float(d.will_applied):,.0f}")
    c3.metric("Distributable", f"Rs. {float(d.distributable):,.0f}")

    for note in d.notes:
        st.info(note)

    df = pd.DataFrame(to_rows(d))
    left, right = st.columns([3, 2])
    with left:
        st.subheader("Shares")
        st.dataframe(df, width="stretch", hide_index=True)
    with right:
        shares = df[df["Share (%)"] > 0]
        if not shares.empty:
            chart = (alt.Chart(shares).mark_arc(innerRadius=50)
                     .encode(theta="Share (%)", color=alt.Color("Heir", legend=alt.Legend(orient="bottom")),
                             tooltip=["Heir", "Share (fraction)", "Share (%)", "Amount (Rs.)"]))
            st.altair_chart(chart, width="stretch")

    st.subheader("Why? (explanation)")
    for r in d.results:
        icon = "🚫" if r.status == "blocked" else "✅"
        with st.expander(f"{icon} {r.label} × {r.count}: {fmt(r.share)}  [{r.status}]"):
            for why in r.reasons:
                st.markdown(f"- {why.text}  \n  <small>Source: {why.source} · rule `{why.rule_id}`</small>",
                            unsafe_allow_html=True)

    with st.expander("Inference trace (rules fired, in order)"):
        st.code("\n".join(d.trace))
    st.download_button("Download report (.txt)", format_report(d), "wirasat_report.txt")

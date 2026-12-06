"""WirasatWizard - Streamlit frontend.   Run:  streamlit run app.py"""
import altair as alt
import pandas as pd
import streamlit as st

from engine.explain import fmt, format_report, to_rows
from engine.heirs import HEIRS, MODES, Case, InputError, PredeceasedChild
from engine.inference import EngineError, distribute, mode_label

st.set_page_config(page_title="WirasatWizard", page_icon="⚖️", layout="wide")
st.title("⚖️ WirasatWizard")
st.caption("Rule-based expert system for Islamic inheritance (Faraid), Hanafi school")
st.warning("Educational tool only. Consult a qualified scholar or court for actual distribution.")

# ------------------------------------------------------------ sidebar: rules + money
with st.sidebar:
    st.header("Rules")
    mode = st.radio("Law to apply", list(MODES), format_func=MODES.get,
                    help="Pakistan law adds MFLO 1961 s.4: children of a son or daughter who "
                         "died before the deceased inherit their parent's share.")
    spouse_rest = st.radio(
        "If only a spouse survives",
        ["Give the remainder to the spouse", "Leave the remainder unallocated"],
        help="With no other heir, the spouse's fixed share leaves a remainder. Many later "
             "Hanafi jurists return it to the spouse.")

    st.header("Estate (Rs.)")
    estate = st.number_input("Total estate", min_value=0.0, value=1_000_000.0, step=10_000.0)
    funeral = st.number_input("Funeral costs", min_value=0.0, value=0.0, step=1_000.0)
    debts = st.number_input("Debts", min_value=0.0, value=0.0, step=1_000.0)
    will = st.number_input("Will (bequest to non-heirs)", min_value=0.0, value=0.0, step=1_000.0,
                           help="Capped at 1/3 of the net estate.")
    will_to_heir = st.number_input(
        "Bequest to an heir", min_value=0.0, value=0.0, step=1_000.0,
        help="Not applied: valid only if all other heirs consent after the death.")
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

children = ["son", "daughter"] if mode == "pakistan" else ["son", "daughter", "son_son", "son_daughter"]
GROUPS = {
    "Children and grandchildren": children,
    "Parents and grandparents": ["father", "mother", "grandfather",
                                 "grandmother_paternal", "grandmother_maternal"],
    "Siblings": ["full_brother", "full_sister", "consanguine_brother", "consanguine_sister",
                 "uterine_brother", "uterine_sister"],
    "Nephews, uncles and cousins": ["full_nephew", "consanguine_nephew", "full_uncle",
                                    "consanguine_uncle", "full_cousin", "consanguine_cousin"],
}
tabs = st.tabs(list(GROUPS))
for tab, keys in zip(tabs, GROUPS.values()):
    with tab:
        cols = st.columns(3)
        for i, k in enumerate(keys):
            label, mx = HEIRS[k]
            with cols[i % 3]:
                heirs[k] = st.number_input(label, 0, mx, 0, key=k)

predeceased: list[PredeceasedChild] = []
if mode == "pakistan":
    with tabs[0]:
        st.markdown("**Children who died before the deceased** and left children of their own. "
                    "Their children inherit the parent's share (MFLO 1961 s.4). Enter grandchildren "
                    "only here.")
        n_pre = st.number_input("How many such children?", 0, 20, 0, key="n_pre")
        for i in range(int(n_pre)):
            c = st.columns(4)
            gender = c[0].selectbox(f"#{i + 1} was a", ["son", "daughter"], key=f"pg{i}")
            name = c[1].text_input("Name (optional)", key=f"pn{i}")
            sons = c[2].number_input("Their living sons", 0, 50, 0, key=f"ps{i}")
            daughters = c[3].number_input("Their living daughters", 0, 50, 0, key=f"pd{i}")
            predeceased.append(PredeceasedChild(gender, int(sons), int(daughters), name.strip()))

if st.button("Calculate distribution", type="primary"):
    try:
        d = distribute(Case(heirs={k: int(v) for k, v in heirs.items() if v},
                            estate=estate, funeral=funeral, debts=debts, will=will,
                            will_to_heir=will_to_heir, mode=mode, predeceased=predeceased,
                            spouse_takes_remainder=spouse_rest.startswith("Give")))
    except InputError as e:
        st.error(str(e))
        st.stop()
    except EngineError as e:
        st.error(f"{e} The result was not shown because it would be wrong.")
        st.stop()

    st.caption(f"Rules applied: {mode_label(d.mode)}")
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

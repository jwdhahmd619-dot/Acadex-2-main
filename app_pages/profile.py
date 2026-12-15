from __future__ import annotations

import streamlit as st

from streamlit_data import STUDENT


st.caption("بطاقة حسابك وإنجازاتك")

with st.container(border=True):
    st.subheader(STUDENT["name"], icon=":material/person:")
    st.caption(f"كود المتدرب: {STUDENT['code']}")

    columns = st.columns(3)
    columns[0].metric("التخصص", STUDENT["track"])
    columns[1].metric("الالتزام", f"{STUDENT['attendance']}%")
    columns[2].metric("حالة الحساب", STUDENT["status"])

st.subheader("التقدم والإنجازات", icon=":material/emoji_events:")
st.progress(
    min(int(STUDENT["completed"]) / int(STUDENT["total"]), 1.0),
    text="إتمام الواجبات",
)

for title, description in [
    ("مستكشف المسارات", "حفظت دورة في قائمتك."),
    ("خطوة نحو التطور", "رفعت طلب تسجيل."),
    ("متعلم موثوق", "بدأت دورة معتمدة."),
]:
    with st.container(border=True):
        st.markdown(f"**{title}**")
        st.caption(description)

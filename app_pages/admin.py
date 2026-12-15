from __future__ import annotations

import streamlit as st

from streamlit_data import COURSES, STUDENT


st.caption("لوحة الإدارة")

columns = st.columns(3)
columns[0].metric("الدورات", len(COURSES), border=True)
columns[1].metric("المتدربون", 4, border=True)
columns[2].metric("طلبات الدعم", len(st.session_state.support_requests), border=True)

st.subheader("الطلاب", icon=":material/group:")
st.dataframe(
    [
        {
            "الكود": STUDENT["code"],
            "الاسم": STUDENT["name"],
            "التخصص": STUDENT["track"],
            "الالتزام": f"{STUDENT['attendance']}%",
            "الحالة": STUDENT["status"],
        }
    ],
    width="stretch",
    alt="جدول الطلاب مع الكود والاسم والتخصص والالتزام والحالة",
)

st.subheader("طلبات الدعم", icon=":material/support_agent:")
if st.session_state.support_requests:
    for request in st.session_state.support_requests:
        with st.container(border=True):
            st.markdown(f"**{request['subject']}**")
            st.write(request["message"])
            st.badge(request["status"], icon=":material/pending:", color="orange")
else:
    st.info("لا توجد طلبات دعم جديدة.")

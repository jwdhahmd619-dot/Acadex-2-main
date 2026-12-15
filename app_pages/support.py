from __future__ import annotations

import streamlit as st


st.caption("الدعم والاستفسارات")

with st.container(border=True):
    st.subheader("قنوات الدعم", icon=":material/support_agent:")
    columns = st.columns(3)
    columns[0].metric("الدعم الأكاديمي", "+962*********", border=True)
    columns[1].metric("الدعم الفني", "+962*********", border=True)
    columns[2].metric("استفسارات عامة", "+962*********", border=True)

with st.form("support_form", border=True):
    subject = st.text_input("موضوع الاستفسار")
    message = st.text_area("تفاصيل الاستفسار")
    submitted = st.form_submit_button("إرسال الاستفسار", type="primary", icon=":material/send:")

if submitted and subject.strip() and message.strip():
    st.session_state.support_requests.append(
        {"subject": subject.strip(), "message": message.strip(), "status": "جديد"}
    )
    st.toast("تم إرسال استفسارك.", icon=":material/check_circle:")

st.subheader("أسئلة شائعة", icon=":material/help:")
with st.expander("كيف أرفع طلب تسجيل؟"):
    st.write("اختر الدورة والشعبة من صفحة الدورات، ثم اضغط تقديم طلب تسجيل.")
with st.expander("متى يتم اعتماد الطلب؟"):
    st.write("يراجعه مسؤول الأكاديمية وتظهر النتيجة في صفحة دوراتي.")

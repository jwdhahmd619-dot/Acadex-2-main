from __future__ import annotations

import streamlit as st

from streamlit_data import COURSES, STUDENT


st.caption("رحلتك التعليمية اليوم")

with st.container(border=True):
    st.subheader(f"أهلاً {STUDENT['name']} 👋", icon=":material/waving_hand:")
    st.write("كل خطوة صغيرة تقرّبك من هدفك. شاهد تقدمك واختر خطوتك التالية.")

    columns = st.columns(3)
    columns[0].metric("الدورات المتاحة", len(COURSES), border=True)
    columns[1].metric("نسبة الالتزام", f"{STUDENT['attendance']}%", border=True)
    columns[2].metric("الواجبات", f"{STUDENT['completed']}/{STUDENT['total']}", border=True)

st.subheader("توصيات ذكية تناسبك", icon=":material/auto_awesome:")

recommendations = COURSES[:3]
columns = st.columns(3)
for column, course in zip(columns, recommendations, strict=True):
    with column.container(border=True):
        st.badge("96% توافق", icon=":material/verified:", color="violet")
        st.markdown(f"**{course.title}**")
        st.caption(f"{course.level} · {course.weeks} أسابيع · {course.fee} د.أ")
        st.write(course.reason if hasattr(course, "reason") else "يتوافق مع خلفيتك ويقوّي مهاراتك.")

st.subheader("استكشف بسرعة", icon=":material/explore:")
with st.container(horizontal=True):
    st.page_link("app_pages/courses.py", label="عرض الدورات", icon=":material/menu_book:")
    st.page_link("app_pages/assistant.py", label="اسأل المساعد", icon=":material/psychology:")
    st.page_link("app_pages/calendar.py", label="فتح التقويم", icon=":material/calendar_month:")

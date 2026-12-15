from __future__ import annotations

import streamlit as st

from streamlit_data import COURSES


st.caption("استكشف المسارات والشُعب المتاحة")

query = st.text_input(
    "البحث في الدورات",
    placeholder="اسم الدورة، الرمز، أو المسار",
    key="course_search",
)

track = st.segmented_control(
    "المسار",
    ["الكل", "البرمجة والويب", "الذكاء والبيانات", "قواعد البيانات", "الأمن السيبراني"],
    default="الكل",
    key="course_track",
)

filtered = [
    course
    for course in COURSES
    if (not query or query.lower() in f"{course.code} {course.title} {course.track}".lower())
    and (
        track == "الكل"
        or (track == "البرمجة والويب" and "البرمجيات" in course.track)
        or (track == "الذكاء والبيانات" and "الذكاء" in course.track)
        or (track == "قواعد البيانات" and "قواعد البيانات" in course.track)
        or (track == "الأمن السيبراني" and "الأمن" in course.track)
    )
]

for course in filtered:
    with st.container(border=True):
        left, right = st.columns([3, 1], vertical_alignment="center")
        with left:
            st.markdown(f"**{course.code} · {course.title}**")
            st.caption(f"{course.track} · {course.level} · {course.mode}")
            st.write(f"{course.schedule} · {course.seats} مقعدًا متاحًا")
        with right:
            st.metric("الرسوم", f"{course.fee} د.أ")
            if st.button(
                "حفظ الدورة",
                key=f"save_{course.code}",
                icon=":material/bookmark:",
                width="stretch",
            ):
                st.session_state.saved_courses.add(course.code)
                st.toast("تمت إضافة الدورة إلى محفوظاتك.", icon=":material/check_circle:")

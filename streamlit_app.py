from __future__ import annotations

import os

import streamlit as st

from streamlit_data import initialize_state


st.set_page_config(
    page_title="Acadex | منصة الأكاديمية الذكية",
    page_icon=":material/auto_awesome:",
    layout="wide",
)

initialize_state()


def login_screen() -> None:
    st.title("Acadex", icon=":material/auto_awesome:")
    st.caption("منصة أكاديمية ذكية للتدريب والدورات")

    with st.container(border=True):
        st.subheader("تسجيل الدخول", icon=":material/login:")
        identifier = st.text_input("اسم المستخدم أو البريد", key="login_identifier")
        password = st.text_input("كلمة المرور", type="password", key="login_password")

        admin_user = os.getenv("ADMIN_USERNAME", "admin")
        admin_pass = os.getenv("ADMIN_PASSCODE", "acadex-admin")
        student_pass = os.getenv("STUDENT_PASSCODE", "1234")

        if st.button("تسجيل الدخول", type="primary", width="stretch"):
            is_admin = identifier.strip().lower() in {admin_user.lower(), "admin@acadex.local"}
            is_student = identifier.strip().lower() in {"student", "student@acadex.local"}

            if (is_admin and password == admin_pass) or (is_student and password == student_pass):
                st.session_state.authenticated = True
                st.session_state.role = "admin" if is_admin else "student"
                st.session_state.username = admin_user if is_admin else "student"
                st.rerun()
            else:
                st.error("بيانات الدخول غير صحيحة.")

        st.caption("للتجربة: student / 1234 أو admin / acadex-admin")


if not st.session_state.authenticated:
    login_screen()
    st.stop()


pages = [
    st.Page(
        "app_pages/home.py",
        title="الرئيسية",
        icon=":material/home:",
        help="نظرة عامة على الدورات والتوصيات وحالة التعلم.",
    ),
    st.Page(
        "app_pages/courses.py",
        title="الدورات",
        icon=":material/menu_book:",
        help="استكشف الدورات، القيم، المواعيد، والمقاعد المتاحة.",
    ),
    st.Page(
        "app_pages/assistant.py",
        title="المساعد الذكي",
        icon=":material/psychology:",
        help="تحدث نصيًا أو صوتيًا، وارفق صورًا وملفات للتحليل.",
    ),
    st.Page(
        "app_pages/calendar.py",
        title="التقويم",
        icon=":material/calendar_month:",
        help="نظّم المواعيد وأضف التذكيرات.",
    ),
    st.Page(
        "app_pages/profile.py",
        title="ملفي",
        icon=":material/person:",
        help="بيانات الحساب، التقدم، والإنجازات.",
    ),
    st.Page(
        "app_pages/support.py",
        title="الدعم",
        icon=":material/support_agent:",
        help="أرسل استفسارًا أو راجع الأسئلة الشائعة.",
    ),
]

if st.session_state.role == "admin":
    pages.append(
        st.Page(
            "app_pages/admin.py",
            title="الإدارة",
            icon=":material/admin_panel_settings:",
            help="إدارة الدورات والطلاب وطلبات الدعم.",
        )
    )

page = st.navigation(pages, position="top")

with st.container(horizontal=True, horizontal_alignment="distribute", vertical_alignment="center"):
    st.title(page.title, icon=page.icon)
    if st.button("تسجيل الخروج", icon=":material/logout:", width="content"):
        st.session_state.authenticated = False
        st.session_state.username = ""
        st.rerun()

page.run()

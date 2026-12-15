from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Course:
    code: str
    title: str
    track: str
    level: str
    fee: int
    weeks: int
    seats: int
    schedule: str
    mode: str


COURSES = [
    Course("CS101", "أساسيات البرمجة بلغة Python", "هندسة البرمجيات والويب", "مبتدئ", 65, 6, 18, "أحد وثلاثاء وخميس | 17:30", "حضوري"),
    Course("AI202", "مقدمة في الذكاء الاصطناعي والوكلاء", "الذكاء الاصطناعي والبيانات", "متوسط", 85, 8, 16, "أحد وثلاثاء | 18:00", "حضوري"),
    Course("DB201", "قواعد البيانات ونمذجة البيانات SQL", "قواعد البيانات والبيانات", "متوسط", 70, 6, 24, "أحد وثلاثاء | 17:30", "حضوري"),
    Course("DB302", "إدارة قواعد البيانات وتحسين الاستعلامات", "قواعد البيانات والبيانات", "متقدم", 85, 8, 20, "أحد وخميس | 18:00", "حضوري"),
    Course("BI240", "تحليل البيانات وبناء لوحات المتابعة", "الذكاء الاصطناعي والبيانات", "متوسط", 80, 6, 24, "إثنين وأربعاء | 16:30", "أونلاين"),
    Course("WEB210", "تطوير مواقع وتطبيقات الويب", "هندسة البرمجيات والويب", "مبتدئ - متوسط", 75, 7, 26, "أحد وثلاثاء | 17:30", "حضوري"),
    Course("DS230", "هياكل البيانات والخوارزميات العملية", "هندسة البرمجيات والويب", "متوسط", 75, 6, 22, "السبت | 11:00", "مدمج"),
    Course("SEC301", "أمن المعلومات والحماية السيبرانية", "الشبكات والأمن السيبراني", "متقدم", 90, 8, 19, "إثنين وأربعاء | 18:00", "حضوري"),
]


STUDENT = {
    "code": "STU-101",
    "name": "متدرب افتراضي 101",
    "track": "علوم الحاسوب",
    "attendance": 92,
    "completed": 5,
    "total": 5,
    "status": "نشط",
}


def initialize_state() -> None:
    import streamlit as st

    st.session_state.setdefault("authenticated", False)
    st.session_state.setdefault("role", "student")
    st.session_state.setdefault("username", "")
    st.session_state.setdefault("saved_courses", set())
    st.session_state.setdefault("calendar_events", [])
    st.session_state.setdefault("support_requests", [])
    st.session_state.setdefault("chat_messages", [])

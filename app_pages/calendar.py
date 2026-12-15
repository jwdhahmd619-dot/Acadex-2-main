from __future__ import annotations

from datetime import datetime, timedelta

import streamlit as st


st.caption("نظّم مواعيدك وتلقّ تذكيرًا قبل كل حدث")

with st.form("calendar_form", border=True):
    title = st.text_input("عنوان الحدث")
    description = st.text_area("تفاصيل الحدث", height=100)
    starts_at = st.datetime_input(
        "التاريخ والوقت",
        value=datetime.now() + timedelta(hours=1),
        key="calendar_datetime",
    )
    reminder = st.selectbox(
        "التذكير",
        [5, 10, 30, 60, 1440],
        format_func=lambda value: f"قبل {value} دقيقة" if value < 60 else ("قبل ساعة" if value == 60 else "قبل يوم"),
    )
    color = st.segmented_control("اللون", ["بنفسجي", "فيروزي", "وردي", "ذهبي"], default="بنفسجي")
    submitted = st.form_submit_button("إضافة للتقويم", type="primary", icon=":material/add:")

if submitted and title.strip():
    st.session_state.calendar_events.append(
        {
            "title": title.strip(),
            "description": description.strip(),
            "starts_at": starts_at,
            "reminder": reminder,
            "color": color,
            "done": False,
        }
    )
    st.toast("تمت إضافة الحدث.", icon=":material/check_circle:")

st.subheader("أحداثك", icon=":material/event:")
events = sorted(st.session_state.calendar_events, key=lambda event: event["starts_at"])
if not events:
    st.info("لا توجد أحداث بعد. أضف أول موعد لك.")
else:
    for index, event in enumerate(events):
        with st.container(border=True):
            left, right = st.columns([4, 1], vertical_alignment="center")
            with left:
                st.markdown(f"**{event['title']}**")
                st.caption(event["starts_at"].strftime("%Y-%m-%d · %H:%M"))
                if event["description"]:
                    st.write(event["description"])
            with right:
                if st.button(
                    "مكتمل" if not event["done"] else "إلغاء",
                    key=f"event_done_{index}",
                    icon=":material/check_circle:",
                    width="stretch",
                ):
                    event["done"] = not event["done"]
                    st.rerun()

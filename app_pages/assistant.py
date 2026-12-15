from __future__ import annotations

import os

import streamlit as st
from dotenv import load_dotenv

from streamlit_data import COURSES, STUDENT

load_dotenv()

st.caption("مساعد متعدد اللغات يفهم العربية، العامية الأردنية، والرسائل الصوتية")

if "chat_messages" not in st.session_state:
    st.session_state.chat_messages = []

for message in st.session_state.chat_messages:
    with st.chat_message(message["role"]):
        st.markdown(message["content"])

with st.container(horizontal=True):
    uploaded = st.file_uploader(
        "إرفاق صورة أو ملف",
        type=["png", "jpg", "jpeg", "pdf", "txt"],
        accept_multiple_files=True,
        key="assistant_files",
    )
    photo = st.camera_input("التقاط صورة", key="assistant_camera")

prompt = st.chat_input("اكتب بأي لغة أو لهجة… Acadex يفهم عليك")

if prompt:
    st.session_state.chat_messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    api_key = os.getenv("GEMINI_API_KEY") or st.secrets.get("GEMINI_API_KEY", "")
    reply = ""

    if api_key:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=api_key)
            catalog = "\n".join(
                f"{course.code}: {course.title} | {course.level} | {course.fee} د.أ | {course.seats} مقعد"
                for course in COURSES
            )
            parts: list[types.Part] = [
                types.Part.from_text(
                    text=f"المستخدم: {STUDENT['name']} ({STUDENT['code']}). الدورات المتاحة:\n{catalog}\nالسؤال: {prompt}"
                )
            ]
            if photo is not None:
                parts.append(types.Part.from_bytes(data=photo.getvalue(), mime_type="image/jpeg"))
            if uploaded:
                for item in uploaded:
                    mime = item.type or "application/octet-stream"
                    if mime.startswith("image/") or mime == "application/pdf":
                        parts.append(types.Part.from_bytes(data=item.getvalue(), mime_type=mime))

            response = client.models.generate_content(
                model=os.getenv("ACADEX_MODEL", "gemini-3.5-flash-lite"),
                contents=types.Content(role="user", parts=parts),
                config=types.GenerateContentConfig(
                    system_instruction=(
                        "أنت Acadex، مساعد أكاديمي ودود. افهم كل اللغات والعامية الأردنية، "
                        "استخدم بيانات الدورات فقط، ولا تخترع معلومات."
                    )
                ),
            )
            reply = response.text or "لم أتلقَ ردًا نصيًا. حاول مرة أخرى."
        except Exception as error:
            reply = f"تعذر الاتصال بالنموذج حالياً: {error}"
    else:
        lowered = prompt.lower()
        if "دورة" in lowered or "course" in lowered:
            reply = "أفضل بداية مناسبة لك هي CS101 أو AI202 حسب اهتمامك. CS101 لبناء أساس البرمجة، وAI202 إذا كنت مهتمًا بالذكاء الاصطناعي والوكلاء."
        elif "وضع" in lowered or "status" in lowered:
            reply = f"حالتك نشطة، نسبة الالتزام {STUDENT['attendance']}٪، وأكملت {STUDENT['completed']} من {STUDENT['total']} واجبات."
        else:
            reply = "أهلاً! أنا Acadex، جاهز أساعدك في الدورات، التسجيل، وضعك الدراسي، أو تنظيم وقتك."

    st.session_state.chat_messages.append({"role": "assistant", "content": reply})
    with st.chat_message("assistant"):
        st.markdown(reply)

from dotenv import load_dotenv
from langchain_groq import ChatGroq

load_dotenv()

writer_model = ChatGroq(model="openai/gpt-oss-120b", temperature=0.3, reasoning_effort="low", max_retries=5)

chat_model = ChatGroq(model="openai/gpt-oss-20b", temperature=0.3, reasoning_effort="low", max_retries=5)

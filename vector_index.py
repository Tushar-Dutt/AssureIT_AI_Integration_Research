import json
import os
from langchain_community.vectorstores import Chroma
from langchain_community.embeddings import OllamaEmbeddings
from langchain_community.document_loaders import TextLoader
from langchain.text_splitter import CharacterTextSplitter
from langchain.schema.document import Document
from langchain.vectorstores.base import VectorStore

VECTOR_DIR = "vector_store"
TRANSFORMED_JSON = "static/data/transformed_data.json"

def load_test_documents() -> list[Document]:
    with open(TRANSFORMED_JSON, "r") as f:
        data = json.load(f)

    docs = []
    for test in data["EXECUTIONS"][0]["tests"]:
        content = f"""
Test: {test['name']}
Status: {test['status']}
Module: {test.get('module', '')}
Platform: {test.get('platform', '')}
Browser: {test.get('browser', '')}
Error: {test.get('error', '')}
Steps:
""" + "\n".join([
    f"→ {step.get('stepName', '')}: {step.get('description', '')} ({step.get('status', '')})"
    for step in test.get("steps", [])
])

        docs.append(Document(page_content=content))

    return docs

def build_vector_db():
    print("🔄 Rebuilding vector database...")
    
    if os.path.exists(VECTOR_DIR):
        import shutil
        shutil.rmtree(VECTOR_DIR)

    docs = load_test_documents()
    splitter = CharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
    chunks = splitter.split_documents(docs)

    embeddings = OllamaEmbeddings(model="mistral")  # or "llama3", "phi3", etc.

    db = Chroma.from_documents(documents=chunks, embedding=embeddings, persist_directory=VECTOR_DIR)
    db.persist()
    print(f"✅ Vector DB built with {len(chunks)} chunks.")

if __name__ == "__main__":
    build_vector_db()


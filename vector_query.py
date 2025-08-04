from langchain.chains import RetrievalQA
from langchain.llms import Ollama
from langchain.vectorstores import Chroma
from langchain.embeddings import OllamaEmbeddings
from langchain.prompts import PromptTemplate

import json

# Load transformed data to summarize
TRANSFORMED_DATA_PATH = "static/data/transformed_data.json"

# Initialize vector store
def get_vector_store():
    embeddings = OllamaEmbeddings(model="mistral")
    vectordb = Chroma(persist_directory="./chroma_store", embedding_function=embeddings)
    return vectordb

# Prompt template for QA
prompt_template = PromptTemplate(
    input_variables=["context", "question"],
    template="""
You are an AI Test Analyst. Given the context from a test execution report, answer the question.

Context:
{context}

Question:
{question}
"""
)

# Ask LLM
def get_ai_summary():
    vectordb = get_vector_store()
    retriever = vectordb.as_retriever()

    qa = RetrievalQA.from_chain_type(
        llm=Ollama(model="mistral"),
        retriever=retriever,
        return_source_documents=False,
        chain_type_kwargs={"prompt": prompt_template}
    )

    # One intelligent prompt instead of 4 questions
    single_prompt = (
        "Summarize the test execution report. "
        "Include pass rate, major failure reasons and modules, flaky tests, and insights on module stability. "
        "Structure the summary in 2-4 sentences suitable for management."
    )

    result = qa.run(single_prompt)
    return result.strip()
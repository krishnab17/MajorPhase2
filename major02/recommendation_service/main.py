# PATH: recommendation_service/main.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Set
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from fastapi.middleware.cors import CORSMiddleware
import spacy
from spacy.matcher import PhraseMatcher
import re
import traceback

# ----------------------- App & CORS -----------------------
app = FastAPI(title="Recommendation Service", version="1.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

# ----------------------- NLP / Embeddings -----------------------
nlp = spacy.load("en_core_web_sm")
model = SentenceTransformer("all-MiniLM-L6-v2")

# === Skill dictionaries ===
WHITELIST_SINGLE: Set[str] = {
    "python","java","javascript","typescript","c","c++","c#","go","golang","rust","ruby","php","kotlin","swift","scala",
    "html","css","sass","tailwind","bootstrap",
    "react","next","vue","nuxt","angular","node","express","fastapi","django","flask","spring","springboot","spring-boot",
    "sql","mysql","postgres","postgresql","sqlite","mongodb","redis","elasticsearch","kafka","spark","hadoop",
    "pandas","numpy","matplotlib","scipy","scikit-learn","sklearn","tensorflow","pytorch","keras","xgboost","lightgbm",
    "docker","kubernetes","helm","terraform","ansible","jenkins","github actions","gitlab ci","aws","gcp","azure","lambda",
    "jest","cypress","playwright","pytest","unittest","mocha","chai","vitest","webpack","vite","babel","eslint","prettier",
    "rest","graphql","grpc","websocket","microservices","oop","object-oriented","functional","tdd","bdd",
    "linux","bash","shell","git","jira","airflow","snowflake","dbt","powerbi","tableau","spark sql"
}

MULTIWORD_SKILLS = [
    "machine learning","deep learning","natural language processing","computer vision",
    "data analysis","data engineering","data visualization","time series",
    "object oriented programming","object-oriented programming",
    "continuous integration","continuous deployment","continuous delivery",
    "responsive design","progressive web app","unit testing","integration testing",
    "rest api","graph traversal","data structures","system design","design patterns"
]

STOPWORDS = {
    "english","career","phone","whatsapp","weekday","institute","mysore","kannada","class","site","team","call",
    "process","update","ability","lead","coordinate","coordination","program","school","cbse","science","education",
    "computers","aspiration","goal","detail","incentive","month","year","day","office","remote","hybrid","candidate",
    "communication","coordination","mindset","teamwork","leadership","problem","skill","skills"
}

phrase_matcher = PhraseMatcher(nlp.vocab, attr="LOWER")
phrase_matcher.add("SKILLS", [nlp.make_doc(s) for s in MULTIWORD_SKILLS])

def normalize_token(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"[^a-z0-9+\-#\. ]", "", s)
    return s

def extract_skills(text: str) -> Set[str]:
    if not text:
        return set()
    doc = nlp(text)
    found: Set[str] = set()
    for m in phrase_matcher(doc):
        span = doc[m[1]:m[2]]
        phrase = normalize_token(span.text)
        if phrase and phrase not in STOPWORDS:
            found.add(phrase)
    for t in doc:
        if t.pos_ in {"NOUN","PROPN","ADJ"}:
            lemma = normalize_token(t.lemma_)
            lemma = lemma.replace(".js","").replace(" js","")
            if not lemma or lemma in STOPWORDS:
                continue
            if lemma in WHITELIST_SINGLE:
                found.add(lemma)
    return found

class Job(BaseModel):
    id: str
    title: Optional[str] = ""
    description: Optional[str] = ""
    requirements: Optional[str] = ""

class MatchRequest(BaseModel):
    resume: str
    jobs: List[Job]

@app.post("/recommend")
def recommend_jobs(req: MatchRequest):
    try:
        jobs = req.jobs[:30]
        resume_text = req.resume or ""
        resume_vec = model.encode([resume_text])
        resume_skills = extract_skills(resume_text)
        scores = []
        job_skills_map: Dict[str, Set[str]] = {}
        job_titles: Dict[str, str] = {}
        for job in jobs:
            text = " ".join([
                job.title or "",
                job.description or "",
                job.requirements or ""
            ]).strip()
            job_vec = model.encode([text])
            score = float(cosine_similarity(resume_vec, job_vec)[0][0])
            scores.append((job.id, score))
            job_titles[job.id] = job.title or "Unknown"
            job_skills = extract_skills((job.description or "") + " " + (job.requirements or ""))
            job_skills_map[job.id] = job_skills
        scores.sort(key=lambda x: x[1], reverse=True)
        top_jobs = scores[:10]
        recommendations = []
        for job_id, score in top_jobs:
            required = job_skills_map.get(job_id, set())
            missing = sorted(list(required - resume_skills))[:10]
            recommendations.append({
                "job_id": job_id,
                "job_title": job_titles.get(job_id, ""),
                "score": score,
                "missing_skills": missing,
            })
        return {"recommendations": recommendations}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

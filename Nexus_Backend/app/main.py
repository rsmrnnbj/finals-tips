from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import SQLModel, Session, select, Field
from app.routers import Users, Tasks
from app.database import create_db_and_tables, engine
from datetime import datetime, timezone 
from fastapi import Depends, HTTPException
from . import models


class Posts(SQLModel, table=True):
    __table_args__ = {'extend_existing': True}
    id: int | None = Field(default=None, primary_key=True)
    content: str
    user_id: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(Users.router)
app.include_router(Tasks.router)

@app.on_event("startup")
def on_startup():
    create_db_and_tables()

@app.post("/Posts/")
def create_post(post: Posts):
    with Session(engine) as session:
        session.add(post)
        session.commit()
        session.refresh(post)
        return post

@app.get("/Posts/")
def read_posts():
    with Session(engine) as session:
        statement = select(Posts)
        results = session.exec(statement).all()
        return results

@app.delete("/Posts/{post_id}")
def delete_post(post_id: int):
    with Session(engine) as session:
        statement = select(Posts).where(Posts.id == post_id)
        db_post = session.exec(statement).first()
        
        if not db_post:
            raise HTTPException(status_code=404, detail="Post not found")
        
        session.delete(db_post)
        session.commit()
        return {"message": "Post deleted successfully"}
from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_
from typing import List

from database import get_db, init_db
from models import Task, Journal, User, Tag
from schemas import (
    TagCreate, TagUpdate, TagResponse,
    TaskCreate, TaskUpdate, TaskResponse,
    JournalCreate, JournalUpdate, JournalResponse,
    TaskReorder,
    UserRegister, UserLogin, TokenResponse, UserResponse,
)
from auth import hash_password, verify_password, create_access_token, get_current_user


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="日事清 API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============ Auth ============

@app.post("/api/auth/register", response_model=TokenResponse)
def register(data: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.username == data.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    user = User(
        username=data.username,
        hashed_password=hash_password(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=token)


@app.post("/api/auth/login", response_model=TokenResponse)
def login(data: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=token)


@app.get("/api/auth/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)):
    return current_user

# ============ Users ============

@app.get("/api/users", response_model=List[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    users = db.query(User).filter(True).all()
    return users



# ============ Tags ============

@app.get("/api/tags", response_model=List[TagResponse])
def get_tags(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tags = db.query(Tag).filter(Tag.user_id == user.id).order_by(Tag.id).all()
    if not tags:
        defaults = [
            Tag(user_id=user.id, name="工作", color="bg-blue-500"),
            Tag(user_id=user.id, name="生活", color="bg-green-500"),
            Tag(user_id=user.id, name="学习", color="bg-orange-500"),
            Tag(user_id=user.id, name="回忆", color="bg-purple-500"),
            Tag(user_id=user.id, name="健身", color="bg-red-500"),
        ]
        db.add_all(defaults)
        db.commit()
        tags = defaults
    return tags


@app.post("/api/tags", response_model=TagResponse)
def create_tag(
    tag: TagCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db_tag = Tag(**tag.model_dump(), user_id=user.id)
    db.add(db_tag)
    db.commit()
    db.refresh(db_tag)
    return db_tag


@app.put("/api/tags/{tag_id}", response_model=TagResponse)
def update_tag(
    tag_id: int,
    tag: TagUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db_tag = db.query(Tag).filter(Tag.id == tag_id, Tag.user_id == user.id).first()
    if not db_tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    update_data = tag.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_tag, key, value)
    db.commit()
    db.refresh(db_tag)
    return db_tag


@app.delete("/api/tags/{tag_id}")
def delete_tag(
    tag_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db_tag = db.query(Tag).filter(Tag.id == tag_id, Tag.user_id == user.id).first()
    if not db_tag:
        raise HTTPException(status_code=404, detail="Tag not found")
    db.delete(db_tag)
    db.commit()
    return {"ok": True}



# ============ Tasks ============

@app.get("/api/tasks", response_model=List[TaskResponse])
def get_tasks(
    date: str = Query(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tasks = db.query(Task).filter(
        Task.date == date,
        or_(
            Task.user_id == user.id,
            and_(Task.members != None, Task.members.like('%' + str(user.id) + '%'))
        )
    ).order_by(Task.sort_order).all()
    return tasks


@app.post("/api/tasks", response_model=TaskResponse)
def create_task(
    task: TaskCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db_task = Task(**task.model_dump(), user_id=user.id)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


@app.put("/api/tasks/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    task: TaskUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db_task = db.query(Task).filter(
        Task.id == task_id,
        or_(Task.user_id == user.id, Task.members.like('%' + str(user.id) + '%'))
    ).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    update_data = task.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_task, key, value)
    db.commit()
    db.refresh(db_task)
    return db_task


@app.delete("/api/tasks/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db_task = db.query(Task).filter(
        Task.id == task_id,
        or_(Task.user_id == user.id, Task.members.like('%' + str(user.id) + '%'))
    ).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(db_task)
    db.commit()
    return {"ok": True}


@app.put("/api/tasks/reorder")
def reorder_tasks(
    items: List[TaskReorder],
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    for item in items:
        db.query(Task).filter(Task.id == item.id, Task.user_id == user.id).update({
            Task.quadrant: item.quadrant,
            Task.sort_order: item.sort_order,
        })
    db.commit()
    return {"ok": True}


# ============ Journals ============

@app.get("/api/journals/{date}", response_model=JournalResponse)
def get_journal(
    date: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    journal = db.query(Journal).filter(
        Journal.date == date,
        Journal.user_id == user.id,
    ).first()
    if not journal:
        raise HTTPException(status_code=404, detail="Journal not found")
    return journal


@app.put("/api/journals/{date}", response_model=JournalResponse)
def update_journal(
    date: str,
    journal: JournalUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    db_journal = db.query(Journal).filter(
        Journal.date == date,
        Journal.user_id == user.id,
    ).first()
    if not db_journal:
        db_journal = Journal(date=date, content=journal.content, user_id=user.id)
        db.add(db_journal)
    else:
        db_journal.content = journal.content
    db.commit()
    db.refresh(db_journal)
    return db_journal


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

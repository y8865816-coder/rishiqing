from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional


# --- Auth ---

class UserRegister(BaseModel):
    username: str = Field(..., min_length=2, max_length=50)
    password: str = Field(..., min_length=4, max_length=100)


class UserLogin(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    username: str

    model_config = {"from_attributes": True}


# --- Tasks ---

class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    quadrant: str = "q3"
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    sort_order: int = 0
    tag: str = ""
    priority: str = "普通"
    reminders: str = ""
    start_time: str = ""
    end_time: str = ""
    lined: bool = False
    progress: int = 0
    executor_id: int = 0
    members: str = ""


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    quadrant: Optional[str] = None
    status: Optional[str] = None
    sort_order: Optional[int] = None
    date: Optional[str] = None
    tag: Optional[str] = None
    priority: Optional[str] = None
    reminders: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    lined: Optional[bool] = None
    progress: Optional[int] = None
    executor_id: Optional[int] = None
    members: Optional[str] = None


class TaskResponse(BaseModel):
    id: int
    title: str
    description: str
    quadrant: str
    status: str
    date: str
    sort_order: int
    tag: str = ""
    priority: str = "普通"
    reminders: str = ""
    start_time: str = ""
    end_time: str = ""
    lined: bool = False
    progress: int = 0
    executor_id: int = 0
    members: Optional[str] = ""
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# --- Journals ---

class JournalCreate(BaseModel):
    date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    content: str = ""


class JournalUpdate(BaseModel):
    content: str = ""


class JournalResponse(BaseModel):
    id: int
    date: str
    content: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}

# --- Tags ---

class TagCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    color: str = "bg-blue-500"


class TagUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=50)
    color: Optional[str] = None


class TagResponse(BaseModel):
    id: int
    name: str
    color: str

    model_config = {"from_attributes": True}


# --- Reorder ---

class TaskReorder(BaseModel):
    id: int
    quadrant: str
    sort_order: int
from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, Enum as SAEnum
from datetime import datetime, timezone
import enum

from database import Base


class Quadrant(str, enum.Enum):
    Q1 = "q1"  # 重要紧急
    Q2 = "q2"  # 重要不紧急
    Q3 = "q3"  # 不重要紧急
    Q4 = "q4"  # 不重要不紧急


class TaskStatus(str, enum.Enum):
    TODO = "todo"
    DOING = "doing"
    DONE = "done"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    hashed_password = Column(String(200), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False, default=1)
    title = Column(String(200), nullable=False)
    description = Column(Text, default="")
    quadrant = Column(String(10), default=Quadrant.Q3.value)
    status = Column(String(10), default=TaskStatus.TODO.value)
    date = Column(String(10), nullable=False)
    sort_order = Column(Integer, default=0)
    tag = Column(String(50), default="")
    priority = Column(String(10), default="普通")
    reminders = Column(Text, default="")
    start_time = Column(String(16), default="")
    end_time = Column(String(16), default="")
    lined = Column(Boolean, default=False)
    progress = Column(Integer, default=0)
    executor_id = Column(Integer, default=0)
    members = Column(Text, default="")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))

class Tag(Base):
    __tablename__ = "tags"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False, index=True)
    name = Column(String(50), nullable=False)
    color = Column(String(20), nullable=False, default="bg-blue-500")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))



class Journal(Base):
    __tablename__ = "journals"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, nullable=False, default=1)
    date = Column(String(10), nullable=False)
    content = Column(Text, default="")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc),
                        onupdate=lambda: datetime.now(timezone.utc))
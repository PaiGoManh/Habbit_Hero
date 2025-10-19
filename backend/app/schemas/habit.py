from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from enum import Enum


class FrequencyType(str, Enum):
    DAILY = "daily"
    WEEKLY = "weekly"


class HabitBase(BaseModel):
    name: str
    description: Optional[str] = None
    frequency: FrequencyType = FrequencyType.DAILY
    category: str
    start_date: date


class HabitCreate(HabitBase):
    pass


class HabitUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    frequency: Optional[FrequencyType] = None
    category: Optional[str] = None
    start_date: Optional[date] = None


class HabitInDBBase(HabitBase):
    id: int
    user_id: int

    class Config:
        orm_mode = True


class Habit(HabitInDBBase):
    pass
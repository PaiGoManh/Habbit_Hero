from pydantic import BaseModel
from typing import Optional
from datetime import date


class CheckInBase(BaseModel):
    date: date
    completed: bool = False
    notes: Optional[str] = None


class CheckInCreate(CheckInBase):
    habit_id: int


class CheckInUpdate(BaseModel):
    date: Optional[date] = None
    completed: Optional[bool] = None
    notes: Optional[str] = None


class CheckInInDBBase(CheckInBase):
    id: int
    habit_id: int

    class Config:
        orm_mode = True


class CheckIn(CheckInInDBBase):
    pass
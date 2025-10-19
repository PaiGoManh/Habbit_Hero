from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date

from app.core.database import get_db
from app.schemas.checkin import CheckIn, CheckInCreate, CheckInUpdate
from app.models.checkin import CheckIn as CheckInModel
from app.models.habit import Habit as HabitModel
from app.api import deps  # Use the existing deps module

router = APIRouter(
    prefix="/checkins",
    tags=["checkins"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", response_model=CheckIn, status_code=status.HTTP_201_CREATED)
def create_checkin(
    checkin: CheckInCreate, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)  # Fixed import
):
    # Verify that the habit exists and belongs to the user
    db_habit = db.query(HabitModel).filter(
        HabitModel.id == checkin.habit_id,
        HabitModel.user_id == current_user.id
    ).first()
    
    if db_habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")
    
    # Check if a check-in already exists for this habit and date
    existing_checkin = db.query(CheckInModel).filter(
        CheckInModel.habit_id == checkin.habit_id,
        CheckInModel.date == checkin.date
    ).first()
    
    if existing_checkin:
        raise HTTPException(
            status_code=400, 
            detail="Check-in already exists for this date. Use PUT to update it."
        )
    
    db_checkin = CheckInModel(
        date=checkin.date,
        completed=checkin.completed,
        notes=checkin.notes,
        habit_id=checkin.habit_id
    )
    db.add(db_checkin)
    db.commit()
    db.refresh(db_checkin)
    return db_checkin

@router.get("/", response_model=List[CheckIn])
def read_checkins(
    skip: int = 0, 
    limit: int = 100, 
    habit_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)  # Fixed import
):
    # Join with habits to filter by user
    query = db.query(CheckInModel).join(HabitModel).filter(
        HabitModel.user_id == current_user.id
    )
    
    if habit_id:
        query = query.filter(CheckInModel.habit_id == habit_id)
    
    if start_date:
        query = query.filter(CheckInModel.date >= start_date)
    
    if end_date:
        query = query.filter(CheckInModel.date <= end_date)
    
    checkins = query.order_by(CheckInModel.date.desc()).offset(skip).limit(limit).all()
    return checkins

@router.get("/{checkin_id}", response_model=CheckIn)
def read_checkin(
    checkin_id: int, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)  # Fixed import
):
    db_checkin = db.query(CheckInModel).join(HabitModel).filter(
        CheckInModel.id == checkin_id,
        HabitModel.user_id == current_user.id
    ).first()
    
    if db_checkin is None:
        raise HTTPException(status_code=404, detail="Check-in not found")
    return db_checkin

@router.put("/{checkin_id}", response_model=CheckIn)
def update_checkin(
    checkin_id: int, 
    checkin: CheckInUpdate, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)  # Fixed import
):
    db_checkin = db.query(CheckInModel).join(HabitModel).filter(
        CheckInModel.id == checkin_id,
        HabitModel.user_id == current_user.id
    ).first()
    
    if db_checkin is None:
        raise HTTPException(status_code=404, detail="Check-in not found")
    
    update_data = checkin.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_checkin, key, value)
    
    db.add(db_checkin)
    db.commit()
    db.refresh(db_checkin)
    return db_checkin

@router.delete("/{checkin_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_checkin(
    checkin_id: int, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)  # Fixed import
):
    db_checkin = db.query(CheckInModel).join(HabitModel).filter(
        CheckInModel.id == checkin_id,
        HabitModel.user_id == current_user.id
    ).first()
    
    if db_checkin is None:
        raise HTTPException(status_code=404, detail="Check-in not found")
    
    db.delete(db_checkin)
    db.commit()
    return None
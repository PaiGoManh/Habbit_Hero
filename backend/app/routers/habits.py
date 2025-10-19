from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date, timedelta
from collections import Counter

from sqlalchemy import func, extract, cast, Integer  # Needed for analytics endpoint

from app.core.database import get_db
from app.schemas.habit import Habit, HabitCreate, HabitUpdate
from app.schemas.checkin import CheckIn
from app.models.habit import Habit as HabitModel
from app.models.checkin import CheckIn as CheckInModel
from app.api import deps

router = APIRouter(
    prefix="/habits",
    tags=["habits"],
    responses={404: {"description": "Not found"}},
)

@router.post("/", response_model=Habit, status_code=status.HTTP_201_CREATED)
def create_habit(
    habit: HabitCreate,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    user_id = getattr(habit, "user_id", None) or current_user.id
    db_habit = HabitModel(
        name=habit.name,
        description=habit.description,
        frequency=habit.frequency,
        category=habit.category,
        start_date=habit.start_date,
        user_id=user_id
    )
    db.add(db_habit)
    db.commit()
    db.refresh(db_habit)
    return db_habit

@router.get("/", response_model=List[Habit])
def read_habits(
    skip: int = 0, 
    limit: int = 100, 
    category: str = None,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    query = db.query(HabitModel).filter(HabitModel.user_id == current_user.id)
    if category:
        query = query.filter(HabitModel.category == category)
    habits = query.offset(skip).limit(limit).all()
    return habits

@router.get("/{habit_id}", response_model=Habit)
def read_habit(
    habit_id: int, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    db_habit = db.query(HabitModel).filter(
        HabitModel.id == habit_id,
        HabitModel.user_id == current_user.id
    ).first()
    if db_habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")
    return db_habit

@router.put("/{habit_id}", response_model=Habit)
def update_habit(
    habit_id: int, 
    habit: HabitUpdate, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    db_habit = db.query(HabitModel).filter(
        HabitModel.id == habit_id,
        HabitModel.user_id == current_user.id
    ).first()
    if db_habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")
    update_data = habit.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_habit, key, value)
    db.add(db_habit)
    db.commit()
    db.refresh(db_habit)
    return db_habit

@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(
    habit_id: int, 
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    db_habit = db.query(HabitModel).filter(
        HabitModel.id == habit_id,
        HabitModel.user_id == current_user.id
    ).first()
    if db_habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")
    db.delete(db_habit)
    db.commit()
    return None

@router.get("/{habit_id}/checkins/", response_model=List[CheckIn])
def get_habit_checkins(
    habit_id: int,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    db_habit = db.query(HabitModel).filter(
        HabitModel.id == habit_id,
        HabitModel.user_id == current_user.id
    ).first()
    if db_habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")
    query = db.query(CheckInModel).filter(CheckInModel.habit_id == habit_id)
    if start_date:
        query = query.filter(CheckInModel.date >= start_date)
    if end_date:
        query = query.filter(CheckInModel.date <= end_date)
    checkins = query.order_by(CheckInModel.date.desc()).all()
    return checkins

@router.get("/{habit_id}/statistics/")
def get_habit_statistics(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    db_habit = db.query(HabitModel).filter(
        HabitModel.id == habit_id,
        HabitModel.user_id == current_user.id
    ).first()
    if db_habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")
    checkins = db.query(CheckInModel).filter(
        CheckInModel.habit_id == habit_id,
        CheckInModel.completed == True
    ).order_by(CheckInModel.date.desc()).all()
    if not checkins:
        return {
            "habit_id": habit_id,
            "habit_name": db_habit.name,
            "total_checkins": 0,
            "current_streak": 0,
            "longest_streak": 0,
            "completion_rate": 0.0,
            "last_checkin_date": None,
            "habit_start_date": db_habit.start_date,
            "days_since_start": (date.today() - db_habit.start_date).days + 1,
            "best_day_of_week": None
        }
    current_streak = 0
    today = date.today()
    check_date = today
    checkin_dates = {c.date for c in checkins}
    if today in checkin_dates or (today - timedelta(days=1)) in checkin_dates:
        while check_date in checkin_dates:
            current_streak += 1
            check_date -= timedelta(days=1)
    longest_streak = 0
    temp_streak = 0
    sorted_dates = sorted([c.date for c in checkins])
    for i, current_date in enumerate(sorted_dates):
        if i == 0:
            temp_streak = 1
        else:
            if current_date == sorted_dates[i-1] + timedelta(days=1):
                temp_streak += 1
            else:
                longest_streak = max(longest_streak, temp_streak)
                temp_streak = 1
    longest_streak = max(longest_streak, temp_streak)
    days_since_start = (today - db_habit.start_date).days + 1
    completion_rate = (len(checkins) / days_since_start * 100) if days_since_start > 0 else 0.0
    day_counter = Counter([c.date.strftime('%A') for c in checkins])
    best_day_of_week = day_counter.most_common(1)[0][0] if day_counter else None
    return {
        "habit_id": habit_id,
        "habit_name": db_habit.name,
        "total_checkins": len(checkins),
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "completion_rate": round(completion_rate, 2),
        "last_checkin_date": checkins[0].date if checkins else None,
        "habit_start_date": db_habit.start_date,
        "days_since_start": days_since_start,
        "best_day_of_week": best_day_of_week,
        "weekly_breakdown": dict(day_counter)
    }

# --- NEW: CHART ANALYTICS ENDPOINT ---
@router.get("/{habit_id}/analytics/")
def habit_checkin_analytics(
    habit_id: int,
    db: Session = Depends(get_db),
    current_user = Depends(deps.get_current_user)
):
    """
    Returns check-in completion grouped for daily, weekly, monthly, yearly chart analytics.
    """
    db_habit = db.query(HabitModel).filter(
        HabitModel.id == habit_id,
        HabitModel.user_id == current_user.id
    ).first()
    if db_habit is None:
        raise HTTPException(status_code=404, detail="Habit not found")

    # --- Daily aggregation ---
    daily = db.query(
        CheckInModel.date,
        func.count(CheckInModel.id).label("count"),
        func.sum(cast(CheckInModel.completed, Integer)).label("completion")
    ).filter(
        CheckInModel.habit_id == habit_id
    ).group_by(CheckInModel.date).order_by(CheckInModel.date.asc()).all()
    daily_data = [
        {"date": d.date.strftime('%Y-%m-%d'), "completion": int(d.completion)} for d in daily
    ]

    # --- Weekly aggregation ---
    weekly = db.query(
        extract('year', CheckInModel.date).label("year"),
        extract('week', CheckInModel.date).label("week"),
        func.sum(cast(CheckInModel.completed, Integer)).label("completion")
    ).filter(
        CheckInModel.habit_id == habit_id
    ).group_by("year", "week").order_by("year", "week").all()
    weekly_data = [
        {"week": f"{int(w.year)}-W{int(w.week)}", "completion": int(w.completion)} for w in weekly
    ]

    # --- Monthly aggregation ---
    monthly = db.query(
        extract('year', CheckInModel.date).label("year"),
        extract('month', CheckInModel.date).label("month"),
        func.sum(cast(CheckInModel.completed, Integer)).label("completion")
    ).filter(
        CheckInModel.habit_id == habit_id
    ).group_by("year", "month").order_by("year", "month").all()
    monthly_data = [
        {"month": f"{int(m.year)}-{int(m.month):02d}", "completion": int(m.completion)} for m in monthly
    ]

    # --- Yearly aggregation ---
    yearly = db.query(
        extract('year', CheckInModel.date).label("year"),
        func.sum(cast(CheckInModel.completed, Integer)).label("completion")
    ).filter(
        CheckInModel.habit_id == habit_id
    ).group_by("year").order_by("year").all()
    yearly_data = [
        {"year": int(y.year), "completion": int(y.completion)} for y in yearly
    ]

    return {
        "daily": daily_data,
        "weekly": weekly_data,
        "monthly": monthly_data,
        "yearly": yearly_data,
    }

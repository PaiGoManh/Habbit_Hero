from sqlalchemy import Column, Integer, String, Date, Boolean, ForeignKey, Text
from sqlalchemy.orm import relationship

from app.models.base import Base, TimestampMixin

class CheckIn(Base, TimestampMixin):
    __tablename__ = "check_ins"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, index=True)
    completed = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)
    habit_id = Column(Integer, ForeignKey("habits.id"))
    
    # Relationships
    habit = relationship("Habit", back_populates="check_ins")
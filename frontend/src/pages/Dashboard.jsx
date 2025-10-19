import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import HabitDetailModal from './HabitDetailModal';

const Dashboard = () => {
  const navigate = useNavigate();
  const [habits, setHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [checkInModal, setCheckInModal] = useState({ isOpen: false, habitId: null, habitName: '' });
  const [checkInNote, setCheckInNote] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailHabitId, setDetailHabitId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const openDetailModal = async (habitId) => {
    setDetailHabitId(habitId);
    setDetailLoading(true);
    setDetailError('');
    setDetailModalOpen(true);

    try {
      const token = localStorage.getItem('token');
      const habitRes = await fetch(`http://localhost:8000/api/v1/habits/${habitId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!habitRes.ok) throw new Error('Failed to load habit details');
      const habit = await habitRes.json();

      const checkinsRes = await fetch(`http://localhost:8000/api/v1/habits/${habitId}/checkins/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!checkinsRes.ok) throw new Error('Failed to load habit check-ins');
      const checkins = await checkinsRes.json();

      const statsRes = await fetch(`http://localhost:8000/api/v1/habits/${habitId}/statistics/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!statsRes.ok) throw new Error('Failed to load habit stats');
      const stats = await statsRes.json();

      setDetailData({ habit, checkins, stats });
    } catch (error) {
      setDetailError(error.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetailModal = () => {
    setDetailModalOpen(false);
    setDetailHabitId(null);
    setDetailData(null);
    setDetailError('');
  };

  useEffect(() => {
    fetchHabits();
  }, []);

  const fetchHabits = async () => {
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch('http://localhost:8000/api/v1/habits/', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch habits');
      }

      const data = await response.json();
      
      // Fetch check-ins for each habit to calculate streaks and completion
      const habitsWithProgress = await Promise.all(
        data.map(async (habit) => {
          try {
            const checkInsResponse = await fetch(
              `http://localhost:8000/api/v1/habits/${habit.id}/checkins/`,
              {
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
              }
            );
            
            if (checkInsResponse.ok) {
              const checkIns = await checkInsResponse.json();
              return {
                ...habit,
                checkIns,
                currentStreak: calculateStreak(checkIns),
                totalCheckIns: checkIns.filter(c => c.completed).length,
                checkedInToday: isCheckedInToday(checkIns)
              };
            }
          } catch (err) {
            console.error(`Error fetching check-ins for habit ${habit.id}:`, err);
          }
          
          return { ...habit, checkIns: [], currentStreak: 0, totalCheckIns: 0, checkedInToday: false };
        })
      );
      
      setHabits(habitsWithProgress);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching habits:', err);
      setError('Failed to load habits. Please try again.');
      setLoading(false);
    }
  };

  const calculateStreak = (checkIns) => {
    if (!checkIns || checkIns.length === 0) return 0;
    
    const completedCheckIns = checkIns
      .filter(c => c.completed)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (completedCheckIns.length === 0) return 0;
    
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < completedCheckIns.length; i++) {
      const checkInDate = new Date(completedCheckIns[i].date);
      checkInDate.setHours(0, 0, 0, 0);
      
      const expectedDate = new Date(today);
      expectedDate.setDate(today.getDate() - streak);
      
      if (checkInDate.getTime() === expectedDate.getTime()) {
        streak++;
      } else if (streak > 0) {
        break;
      }
    }
    
    return streak;
  };

  const isCheckedInToday = (checkIns) => {
    const today = new Date().toISOString().split('T')[0];
    return checkIns.some(c => c.date === today && c.completed);
  };

  const openCheckInModal = (habitId, habitName) => {
    setCheckInModal({ isOpen: true, habitId, habitName });
    setCheckInNote('');
  };

  const closeCheckInModal = () => {
    setCheckInModal({ isOpen: false, habitId: null, habitName: '' });
    setCheckInNote('');
  };

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      const token = localStorage.getItem('token');
      
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch('http://localhost:8000/api/v1/checkins/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          habit_id: checkInModal.habitId,
          date: new Date().toISOString().split('T')[0],
          completed: true,
          notes: checkInNote || null
        }),
      });

      if (response.ok) {
        console.log(`Checked in for habit ${checkInModal.habitId}`);
        closeCheckInModal();
        // Refresh to update UI with new check-in status
        await fetchHabits();
      } else {
        const errorData = await response.json();
        alert(errorData.detail || 'Check-in failed');
      }
    } catch (err) {
      console.error('Error checking in:', err);
      alert('Failed to check in. Please try again.');
    } finally {
      setCheckingIn(false);
    }
  };

  const filteredHabits = filter === 'all' 
    ? habits 
    : habits.filter(habit => habit.category === filter);

  const categories = ['all', ...new Set(habits.map(habit => habit.category))];

  if (loading) {
    return (
      <div className="dashboard" style={{ textAlign: 'center', padding: '40px' }}>
        <div style={{ fontSize: '18px', color: '#666' }}>Loading habits...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard">
        <div className="error-message" style={{ color: 'red', marginBottom: '1rem' }}>
          {error}
        </div>
        <button onClick={fetchHabits} className="btn">Retry</button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1>My Habits</h1>
        <Link to="/habits/new" className="btn">Add New Habit</Link>
      </div>

      {habits.length > 0 && (
        <div className="filter-container" style={{ marginBottom: '20px' }}>
          <label htmlFor="category-filter">Filter by category: </label>
          <select 
            id="category-filter" 
            value={filter} 
            onChange={(e) => setFilter(e.target.value)}
            className="form-control"
            style={{ width: 'auto', display: 'inline-block', marginLeft: '10px' }}
          >
            {categories.map(category => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>
        </div>
      )}

      {filteredHabits.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <p>No habits found. Create your first habit to get started!</p>
          <Link to="/habits/new" className="btn" style={{ marginTop: '10px' }}>
            Create Your First Habit
          </Link>
        </div>
      ) : (
        <div className="habits-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {filteredHabits.map(habit => (
            <div key={habit.id} className="habit-card" style={{ 
              border: '1px solid #ddd', 
              borderRadius: '8px', 
              padding: '20px',
              backgroundColor: habit.checkedInToday ? '#f0fdf4' : 'white',
              borderLeft: habit.checkedInToday ? '4px solid #22c55e' : '1px solid #ddd',
              transition: 'all 0.3s ease'
            }}
            onClick={() => openDetailModal(habit.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span className="category" style={{ 
                  display: 'inline-block', 
                  padding: '4px 8px', 
                  backgroundColor: '#007bff', 
                  color: 'white', 
                  borderRadius: '4px', 
                  fontSize: '12px'
                }}>
                  {habit.category}
                </span>
                {habit.checkedInToday && (
                  <span style={{ 
                    color: '#22c55e', 
                    fontSize: '14px',
                    fontWeight: 'bold',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <span style={{ fontSize: '18px' }}>✓</span> Done Today!
                  </span>
                )}
              </div>
              
              <h3 style={{ margin: '10px 0' }}>{habit.name}</h3>
              <p style={{ color: '#666', marginBottom: '10px' }}>{habit.description}</p>
              
              {/* Progress Stats */}
              <div style={{ 
                display: 'flex', 
                gap: '15px', 
                marginTop: '15px',
                padding: '12px',
                backgroundColor: '#f8f9fa',
                borderRadius: '6px'
              }}>
                <div style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#007bff' }}>
                    {habit.currentStreak || 0}
                  </div>
                  <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                    🔥 Day Streak
                  </div>
                </div>
                <div style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#28a745' }}>
                    {habit.totalCheckIns || 0}
                  </div>
                  <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                    ✓ Total
                  </div>
                </div>
              </div>
              
              <div className="actions" style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                <button 
                  className="btn" 
                  onClick={(e) => {
                      e.stopPropagation();   // <--- ADD THIS
                      openCheckInModal(habit.id, habit.name);
                  }}                  disabled={habit.checkedInToday}
                  style={{ 
                    flex: 1,
                    backgroundColor: habit.checkedInToday ? '#10b981' : '#007bff',
                    cursor: habit.checkedInToday ? 'not-allowed' : 'pointer',
                    opacity: habit.checkedInToday ? 0.8 : 1,
                    border: 'none',
                    padding: '10px',
                    borderRadius: '6px',
                    color: 'white',
                    fontWeight: 'bold',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {habit.checkedInToday ? '✓ Checked In' : '+ Check In'}
                </button>
                <Link 
                  to={`/habits/edit/${habit.id}`} 
                  className="btn btn-secondary"
                  style={{ 
                    flex: 0.5, 
                    textAlign: 'center',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textDecoration: 'none',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#6c757d',
                    color: 'white',
                    border: 'none'
                  }}
                >
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Check-in Modal */}
      {checkInModal.isOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          animation: 'fadeIn 0.2s ease'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '30px',
            borderRadius: '12px',
            maxWidth: '500px',
            width: '90%',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            animation: 'slideUp 0.3s ease'
          }}>
            <h2 style={{ marginBottom: '20px', color: '#1f2937' }}>
              Check In: {checkInModal.habitName}
            </h2>
            
            <div style={{ marginBottom: '20px' }}>
              <label htmlFor="check-in-note" style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: '600',
                color: '#374151'
              }}>
                Add a note (optional):
              </label>
              <textarea
                id="check-in-note"
                value={checkInNote}
                onChange={(e) => setCheckInNote(e.target.value)}
                placeholder="How did it go? Any thoughts or observations..."
                rows="4"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  fontFamily: 'inherit',
                  resize: 'vertical',
                  outline: 'none',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = '#007bff'}
                onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={closeCheckInModal}
                disabled={checkingIn}
                className="btn btn-secondary"
                style={{ 
                  padding: '10px 20px',
                  backgroundColor: '#e5e7eb',
                  color: '#374151',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: checkingIn ? 'not-allowed' : 'pointer',
                  opacity: checkingIn ? 0.6 : 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleCheckIn}
                disabled={checkingIn}
                className="btn"
                style={{ 
                  padding: '10px 20px', 
                  backgroundColor: '#22c55e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  cursor: checkingIn ? 'not-allowed' : 'pointer',
                  opacity: checkingIn ? 0.6 : 1,
                  minWidth: '140px'
                }}
              >
                {checkingIn ? 'Checking In...' : '✓ Confirm Check-In'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(20px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        
        .habit-card:hover {
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
      `}</style>

      <HabitDetailModal
        isOpen={detailModalOpen}
        onClose={closeDetailModal}
        detailData={detailData}
        loading={detailLoading}
        error={detailError}
      />

    </div>
  );
};

export default Dashboard;
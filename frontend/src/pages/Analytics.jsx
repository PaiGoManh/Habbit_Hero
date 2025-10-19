import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Label
} from 'recharts';

const COLORS = ['#4CAF50', '#FF9800', '#F44336'];
const RING_SIZE = 140;
const PERIODS = ['Daily', 'Weekly', 'Monthly', 'Yearly'];

function ringData(value) {
  return [
    { name: 'streak', value },
    { name: 'rest', value: 100 - value }
  ];
}

const Analytics = () => {
  const navigate = useNavigate();
  const [habits, setHabits] = useState([]);
  const [analytics, setAnalytics] = useState(null); // store analytics for selected habit
  const [loading, setLoading] = useState(true);
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('Daily');

  useEffect(() => {
    const fetchHabits = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        const habitsRes = await fetch('http://localhost:8000/api/v1/habits/', {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        });

        if (habitsRes.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }

        if (!habitsRes.ok) throw new Error('Failed to fetch habits');
        const habitsData = await habitsRes.json();
        setHabits(habitsData);
        if (habitsData.length > 0) {
          setSelectedHabit(habitsData[0].id);
        }
        setLoading(false);
      } catch (err) {
        setError('Failed to load habits. Please try again.');
        setLoading(false);
      }
    };

    fetchHabits();
  }, [navigate]);

  // Fetch analytics data when habit or period changes
  useEffect(() => {
    if (!selectedHabit) return;

    const fetchAnalytics = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        const res = await fetch(`http://localhost:8000/api/v1/habits/${selectedHabit}/analytics/`, {
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        });

        if (res.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }

        if (!res.ok) throw new Error('Failed to fetch analytics');

        const data = await res.json();
        // Map backend data keys to recharts data format
        setAnalytics({
          Daily: data.daily.map(d => ({ label: d.date, value: d.completion })),
          Weekly: data.weekly.map(w => ({ label: w.week, value: w.completion })),
          Monthly: data.monthly.map(m => ({ label: m.month, value: m.completion })),
          Yearly: data.yearly.map(y => ({ label: y.year.toString(), value: y.completion })),
        });
      } catch (err) {
        setError('Failed to load analytics data. Please try again.');
      }
    };

    fetchAnalytics();
  }, [selectedHabit, navigate]);

  if (loading) return <p>Loading analytics data...</p>;
  if (error) return <p style={{ color: 'red' }}>{error}</p>;
  if (habits.length === 0) return <p>No habits found. Create habits to see analytics!</p>;

  const selectedHabitData = habits.find(habit => habit.id === selectedHabit) || {};
  const currentStreak = analytics?.Daily?.length > 0 ? Math.min(100, analytics.Daily[analytics.Daily.length -1].value) : 0;
  const currentStreakPercent = Math.min(100, currentStreak);

  return (
    <div style={{
      background: "white",
      borderRadius: 18,
      maxWidth: 900,
      margin: "32px auto",
      boxShadow: "0 6px 24px rgba(0,0,0,0.07)",
      paddingBottom: 32
    }}>
      <div style={{
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        background: "#f4f4f4",
        padding: "33px 35px 18px 35px",
        display: "flex",
        alignItems: "center",
        gap: 28,
        borderBottom: "1px solid #eee"
      }}>
        <h1 style={{ fontWeight: 700, fontSize: 32, margin: 0 }}>
          <span role="img" aria-label="bar-graph">📊</span> Analytics
        </h1>
       <div style={{ marginBottom: 20 }}>
  <label htmlFor="habit-select" style={{ fontWeight: 600, fontSize: 16, marginRight: 10 }}>
    Select Habit:
  </label>
  <select
    id="habit-select"
    value={selectedHabit || ''}
    onChange={(e) => setSelectedHabit(parseInt(e.target.value))}
    style={{
      fontSize: 18,
      padding: '6px 12px',
      borderRadius: 6,
      border: '1px solid #ccc',
      cursor: 'pointer',
      minWidth: 200
    }}
  >
    {habits.map(habit => (
      <option key={habit.id} value={habit.id}>
         {habit.name}
      </option>
    ))}
  </select>
</div>

      </div>

      {selectedHabit && analytics && (
        <div style={{ display: "flex", gap: 33, padding: "33px 35px 0 35px", flexWrap: "wrap" }}>
          {/* ring progress */}
          <div style={{ flex: "0 0 160px", textAlign: "center" }}>
            <PieChart width={RING_SIZE} height={RING_SIZE}>
              <Pie
                data={ringData(currentStreakPercent)}
                innerRadius={58}
                outerRadius={68}
                paddingAngle={3}
                dataKey="value"
                startAngle={90}
                endAngle={-270}
                stroke="none"
              >
                <Cell key="streak" fill="#4CAF50" />
                <Cell key="rest" fill="#e0e0e0" />
                <Label
                  value={currentStreak}
                  position="center"
                  fontSize="39"
                  fill="#4CAF50"
                  style={{ fontWeight: 700 }}
                />
              </Pie>
            </PieChart>
            <div style={{ fontWeight: 600, fontSize: 17, marginTop: -14, color: "#555" }}>Current Streak</div>
          </div>

          {/* chart cards */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              display: "flex",
              gap: 15,
              marginBottom: 12,
              alignItems: "center"
            }}>
              {PERIODS.map(p => (
                <button
                  key={p}
                  style={{
                    all: "unset",
                    padding: "6px 19px",
                    borderRadius: 10,
                    fontSize: 15,
                    background: period === p ? '#e9f1ff' : 'transparent',
                    color: period === p ? '#2068db' : '#222',
                    border: period === p ? '1.5px solid #2068db' : '1.5px solid #eee',
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                  onClick={() => setPeriod(p)}
                >
                  <span role="img" aria-label="graph">📊</span> {p}
                </button>
              ))}
            </div>
            <div style={{
              display: "flex",
              gap: 22,
              flexWrap: "wrap",
              justifyContent: "flex-start"
            }}>
              {PERIODS.map(p => (
                <div
                  key={p}
                  style={{
                    background: "#fff",
                    boxShadow: "0 2px 10px 0 rgba(74,144,226,0.06)",
                    padding: 14,
                    borderRadius: 10,
                    width: 170,
                    height: 195,
                    display: period === p ? "block" : "none"
                  }}
                >
                  <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 7 }}>{p}</div>
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart
                      data={analytics[p]}
                      barGap={1}
                    >
                      <CartesianGrid strokeDasharray="2 3" vertical={false} />
                      <XAxis dataKey="label" fontSize={10} />
                      <YAxis fontSize={10} domain={[0, 100]} tickCount={6} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#4CAF50" maxBarSize={16} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;

import React from 'react';
import { FaThermometerHalf, FaCalendarCheck, FaHistory, FaCheckCircle, FaPercent } from 'react-icons/fa';

const HabitDetailModal = ({ isOpen, onClose, detailData, loading, error }) => {
  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      zIndex: 10000, padding: 24
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: 16,
        maxWidth: 800,
        width: '100%',
        maxHeight: '85vh',
        overflowY: 'auto',
        padding: 32,
        boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
        position: 'relative'
      }}>
        <button 
          onClick={onClose} 
          style={{
            position: 'absolute',
            top: 18,
            right: 18,
            border: 'none',
            background: 'transparent',
            fontSize: 24,
            cursor: 'pointer',
            color: '#555',
            fontWeight: 'bold'
          }}
          aria-label="Close Modal"
        >
          ×
        </button>

        {loading && <p>Loading habit details...</p>}
        {error && <p style={{color: 'red', fontWeight: 'bold'}}>{error}</p>}

        {detailData && (
          <>
            <h1 style={{ fontSize: 28, marginBottom: 24 }}>{detailData.habit.name}</h1>
            <p style={{ fontSize: 16, color: '#444', marginBottom: 32 }}>
              {detailData.habit.description}
            </p>

            <div style={{ display: 'flex', gap: 40, marginBottom: 40 }}>
              {/* Frequency */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <FaThermometerHalf size={26} color="#2196F3" />
                <div>
                  <div style={{ fontWeight: '600', fontSize: 14, textTransform: 'uppercase', color: '#222' }}>
                    Frequency
                  </div>
                  <div style={{ fontSize: 16, color: '#555' }}>{detailData.habit.frequency}</div>
                </div>
              </div>

              {/* Started */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <FaCalendarCheck size={26} color="#4CAF50" />
                <div>
                  <div style={{ fontWeight: '600', fontSize: 14, textTransform: 'uppercase', color: '#222' }}>
                    Started
                  </div>
                  <div style={{ fontSize: 16, color: '#555' }}>
                    {new Date(detailData.habit.start_date).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Current Streak */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <FaHistory size={26} color="#FF9800" />
                <div>
                  <div style={{ fontWeight: '600', fontSize: 14, textTransform: 'uppercase', color: '#222' }}>
                    Current Streak
                  </div>
                  <div style={{ fontSize: 16, color: '#555' }}>
                    {detailData.stats.current_streak} days
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 40, marginBottom: 40 }}>
              {/* Longest Streak */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <FaCheckCircle size={26} color="#9C27B0" />
                <div>
                  <div style={{ fontWeight: '600', fontSize: 14, textTransform: 'uppercase', color: '#222' }}>
                    Longest Streak
                  </div>
                  <div style={{ fontSize: 16, color: '#555' }}>
                    {detailData.stats.longest_streak} days
                  </div>
                </div>
              </div>

              {/* Success Rate */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <FaPercent size={26} color="#F44336" />
                <div>
                  <div style={{ fontWeight: '600', fontSize: 14, textTransform: 'uppercase', color: '#222' }}>
                    Success Rate
                  </div>
                  <div style={{ fontSize: 16, color: '#555' }}>
                    {detailData.stats.completion_rate}%
                  </div>
                </div>
              </div>
            </div>

            {/* Check-In Notes Table */}
            <h2 style={{ fontSize: 22, marginBottom: 16 }}>Check-In Notes</h2>
            {detailData.checkins.length === 0 ? (
              <p>No check-ins found for this habit.</p>
            ) : (
              <div style={{ maxHeight: 300, overflowY: 'auto', border: '1px solid #ddd', borderRadius: 8 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead style={{ backgroundColor: '#f4f4f4' }}>
                    <tr>
                      <th style={{ padding: '10px', borderBottom: '1px solid #ddd', textAlign: 'left' }}>Date</th>
                      <th style={{ padding: '10px', borderBottom: '1px solid #ddd', textAlign: 'left' }}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailData.checkins.map(({ id, date, notes }) => (
                      <tr key={id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '10px' }}>{new Date(date).toLocaleDateString()}</td>
                        <td style={{ padding: '10px', whiteSpace: 'pre-wrap' }}>{notes || 'No notes'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HabitDetailModal;

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const HabitForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    frequency: 'daily',
    category: 'health',
    start_date: new Date().toISOString().split('T')[0]
  });

  const [loading, setLoading] = useState(isEditing);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEditing) {
      fetchHabit();
    }
  }, [id, isEditing]);

  const fetchHabit = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`http://localhost:8000/api/v1/habits/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch habit');
      }

      const data = await response.json();
      setFormData({
        name: data.name,
        description: data.description || '',
        frequency: data.frequency,
        category: data.category,
        start_date: data.start_date
      });
      setLoading(false);
    } catch (err) {
      console.error('Error fetching habit:', err);
      setError('Failed to load habit data');
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Habit name is required');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Please login first');
      navigate('/login');
      return;
    }

    const { name, frequency, description, category, start_date } = formData;
    const payload = { name, frequency, description, category, start_date };
    
    try {
      const url = isEditing 
        ? `http://localhost:8000/api/v1/habits/${id}`
        : 'http://localhost:8000/api/v1/habits';
      
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method: method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.status === 401) {
        setError('Session expired. Please login again.');
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        console.error('Request failed:', res.status, data);
        setError(data?.detail || `Failed to ${isEditing ? 'update' : 'create'} habit`);
        return;
      }

      const data = await res.json();
      console.log(`Habit ${isEditing ? 'updated' : 'created'}:`, data);
      navigate('/');
    } catch (err) {
      console.error('Error:', err);
      setError('An error occurred. Please try again.');
    }
  };

  const handleDelete = async () => {
    if (!isEditing) return;
    
    if (!window.confirm('Are you sure you want to delete this habit? This action cannot be undone.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`http://localhost:8000/api/v1/habits/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (response.status === 204 || response.ok) {
        console.log('Habit deleted successfully');
        navigate('/');
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.detail || 'Failed to delete habit');
      }
    } catch (err) {
      console.error('Error deleting habit:', err);
      setError('Failed to delete habit. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="form-container">
        <p>Loading habit data...</p>
      </div>
    );
  }

  return (
    <div className="form-container">
      <h1>{isEditing ? 'Edit Habit' : 'Create New Habit'}</h1>
      
      {error && (
        <div className="error-message" style={{ 
          color: 'white', 
          backgroundColor: '#dc3545',
          padding: '12px',
          borderRadius: '4px',
          marginBottom: '1rem' 
        }}>
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Habit Name *</label>
          <input
            type="text"
            id="name"
            name="name"
            className="form-control"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g., Morning Meditation"
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            className="form-control"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe your habit"
            rows="3"
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="frequency">Frequency *</label>
          <select
            id="frequency"
            name="frequency"
            className="form-control"
            value={formData.frequency}
            onChange={handleChange}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="category">Category *</label>
          <select
            id="category"
            name="category"
            className="form-control"
            value={formData.category}
            onChange={handleChange}
          >
            <option value="health">Health</option>
            <option value="fitness">Fitness</option>
            <option value="mental health">Mental Health</option>
            <option value="learning">Learning</option>
            <option value="work">Work</option>
            <option value="personal">Personal</option>
          </select>
        </div>
        
        <div className="form-group">
          <label htmlFor="start_date">Start Date *</label>
          <input
            type="date"
            id="start_date"
            name="start_date"
            className="form-control"
            value={formData.start_date}
            onChange={handleChange}
            required
          />
        </div>
        
        <div className="form-group" style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" className="btn btn-block" style={{ flex: 1 }}>
            {isEditing ? 'Update Habit' : 'Create Habit'}
          </button>
          
          {isEditing && (
            <button 
              type="button" 
              className="btn btn-danger btn-block" 
              onClick={handleDelete}
              style={{ flex: 1 }}
            >
              Delete Habit
            </button>
          )}
        </div>
        
        <div style={{ marginTop: '10px', textAlign: 'center' }}>
          <button 
            type="button" 
            onClick={() => navigate('/')} 
            className="btn btn-secondary"
            style={{ background: '#6c757d' }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default HabitForm;
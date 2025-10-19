import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
  setLoading(true);

  if (!formData.username || !formData.password) {
    setError('Please enter both username and password');
    setLoading(false);
    return;
  }

  try {
    const params = new URLSearchParams();
    params.append('username', formData.username);
    params.append('password', formData.password);

    // Debug logs
    console.log('Username:', formData.username);
    console.log('Password:', formData.password);
    console.log('Params string:', params.toString());
    console.log('Full URL:', 'http://localhost:8000/api/v1/auth/login');

    const response = await fetch('http://localhost:8000/api/v1/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    console.log('Response status:', response.status);
    
    // Read response body
    const responseText = await response.text();
    console.log('Response body:', responseText);

    if (!response.ok) {
      let errorData;
      try {
        errorData = JSON.parse(responseText);
      } catch {
        errorData = { detail: responseText };
      }
      console.error('Error data:', errorData);
      throw new Error(errorData.detail || 'Login failed');
    }

    const data = JSON.parse(responseText);
    console.log('Login successful:', data);
    
    localStorage.setItem('token', data.access_token);
    localStorage.setItem('token_type', data.token_type);
    
    navigate('/');
  } catch (err) {
    console.error('Login error:', err);
    setError(err.message || 'Login failed. Please check your credentials.');
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="form-container">
      <h1>Login to Habit Hero</h1>
      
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
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            name="username"
            className="form-control"
            value={formData.username}
            onChange={handleChange}
            placeholder="admin"
            required
            autoComplete="username"
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            name="password"
            className="form-control"
            value={formData.password}
            onChange={handleChange}
            placeholder="admin"
            required
            autoComplete="current-password"
          />
        </div>
        
        <button type="submit" className="btn btn-block" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      
      <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
        <p>Don't have an account? <Link to="/register">Register</Link></p>
        <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
          <small style={{ color: '#666' }}>
            <strong>Test Credentials:</strong><br/>
            Username: <code>admin</code><br/>
            Password: <code>admin</code>
          </small>
        </div>
      </div>
    </div>
  );
};

export default Login;
# Habit Hero

A full-stack habit tracking application designed to help users build better routines and stay consistent with their personal goals. The platform allows users to create, manage, and analyze habits, offering detailed analytics to visualize progress and consistency.

## Features

### Core Features
- **Habit Management**: Create, edit, and delete habits with name, frequency (daily/weekly), category, and start date
- **Progress Tracking**: Check-in daily/weekly and add notes about your progress
- **Analytics & Insights**: View streaks, success rates, and identify your best days
- **Categorization**: Filter habits by categories like health, work, learning, etc.

### Optional Features
- **AI Suggestions**: Get habit recommendations based on your existing routines
- **Gamification**: Earn badges and XP points for achieving streaks and milestones
- **PDF Export**: Export your progress summaries as PDF reports
- **Calendar Sync**: Sync your habit check-ins with Google Calendar

## Project Structure

```
/frontend         # React application
/backend          # FastAPI server
/database         # Database files (SQLite by default)
```

## Tech Stack

- **Frontend**: ReactJS
- **Backend**: Python with FastAPI
- **Database**: SQLite (default) or PostgreSQL (optional)

## Getting Started

### Prerequisites

- Node.js (v14+)
- Python (v3.8+)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
   ```
   cd backend
   ```

2. Create a virtual environment:
   ```
   python -m venv venv
   ```

3. Activate the virtual environment:
   - Windows:
     ```
     venv\Scripts\activate
     ```
   - macOS/Linux:
     ```
     source venv/bin/activate
     ```

4. Install dependencies:
   ```
   pip install -r requirements.txt
   ```

5. Run the server:
   ```
   python run.py
   ```
   The API will be available at http://localhost:8000

### Frontend Setup

1. Navigate to the frontend directory:
   ```
   cd frontend
   ```

2. Install dependencies:
   ```
   npm install
   ```

3. Start the development server:
   ```
   npm start
   ```
   The application will be available at http://localhost:3000

## API Endpoints

### Users
- `POST /api/v1/users`: Register a new user
- `GET /api/v1/users/me`: Get current user
- `PUT /api/v1/users/me`: Update current user

### Habits
- `GET /api/v1/habits`: List all habits
- `POST /api/v1/habits`: Create a new habit
- `GET /api/v1/habits/{id}`: Get a specific habit
- `PUT /api/v1/habits/{id}`: Update a habit
- `DELETE /api/v1/habits/{id}`: Delete a habit

### Check-ins
- `GET /api/v1/checkins`: List all check-ins
- `POST /api/v1/checkins`: Create a new check-in
- `PUT /api/v1/checkins/{id}`: Update a check-in
- `DELETE /api/v1/checkins/{id}`: Delete a check-in

### Analytics
- `GET /api/v1/habits/analytics/streaks/{id}`: Get streak data for a habit
- `GET /api/v1/habits/analytics/success-rate/{id}`: Get success rate for a habit
- `GET /api/v1/habits/analytics/best-days/{id}`: Get best days for a habit

## Deployment

### Frontend
The frontend can be deployed on platforms like Vercel or Netlify.

### Backend
The backend can be deployed on platforms like Railway, Render, or Heroku.

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- This project was created as a demonstration of full-stack development skills.
- Inspired by habit tracking applications and productivity tools.
# CampusSync — Full-Stack Class Attendance Management System

A production-style **Class Attendance Management System** built with the MERN stack (**MongoDB Atlas, Express.js, React + Vite, Node.js**). Designed with clean role-based access control for **Teachers/Admins** and **Students**, duplicate-proof attendance records, live percentage analytics, and CSV report exports.

---

## Features

### Teacher / Admin
- Register & log in securely with JWT authentication (`bcryptjs` password hashing)
- **Teacher Dashboard**: Total students, total subjects, today's present/absent count, today's attendance %, 7-day trend bar chart, subject statistics, student statistics, and recent activity
- **Student Management (CRUD)**: Add, edit, delete, and search students by name, roll number, or email
- **Subject Management (CRUD)**: Create, edit, delete, and organize semester/section subjects
- **Mark & Edit Attendance**: Load class/section sheets by subject and date, one-click *All Present* / *All Absent*, and seamlessly edit existing records without duplicates
- **Attendance History**: Filter by student, subject, specific date, date range, and status, plus inline status updates
- **Attendance Reports & Export**: View Student-wise, Subject-wise, Class-wise, and Date-wise reports with multi-filters and **Export to CSV**

### Student
- Secure student login & protected routes (cannot access teacher routes or modify attendance)
- **Student Dashboard**: Welcome banner, profile snapshot, overall attendance %, total/present/absent counts, subject-wise breakdown with progress bars, and recent attendance logs
- **Attendance History**: Filter personal attendance records by subject, date, or status
- **Profile**: View account and academic details (Roll Number, Class, Section, Semester)

---

## Technology Stack

- **Frontend**: React, Vite, React Router, Axios, CSS (responsive grid/container queries)
- **Backend**: Node.js, Express.js, CORS, dotenv, bcryptjs, jsonwebtoken (JWT)
- **Database**: MongoDB Atlas, Mongoose (with compound unique index on `studentId + subjectId + date`)
- **Deployment**: GitHub & Render

---

## Folder Structure

```text
attendance-system/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── attendanceController.js
│   │   ├── authController.js
│   │   ├── studentController.js
│   │   ├── subjectController.js
│   │   └── testController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── Attendance.js
│   │   ├── Student.js
│   │   ├── Subject.js
│   │   └── User.js
│   ├── routes/
│   │   ├── attendanceRoutes.js
│   │   ├── authRoutes.js
│   │   ├── studentRoutes.js
│   │   ├── subjectRoutes.js
│   │   └── testRoutes.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   └── validators.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Local Setup

### 1. Clone the repository
```bash
git clone <your-github-repo-url>
cd attendance-system
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Fill in `backend/.env`:
```env
PORT=5001
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_super_secret_jwt_key
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```
Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install
cp .env.example .env
```
Ensure `frontend/.env` points to your backend:
```env
VITE_API_URL=http://localhost:5001
```
Start the frontend dev server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## API Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register Teacher or Student |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT |
| `GET` | `/api/auth/profile` | Private | Get logged-in profile |
| `GET/POST` | `/api/students` | Private / Teacher | List or create students |
| `GET/PUT/DELETE` | `/api/students/:id` | Private / Teacher | Read, update, or delete student |
| `GET/POST` | `/api/subjects` | Private / Teacher | List or create subjects |
| `GET/PUT/DELETE` | `/api/subjects/:id` | Private / Teacher | Read, update, or delete subject |
| `GET` | `/api/attendance` | Private | Filtered attendance history & % |
| `GET` | `/api/attendance/sheet` | Private | Load class sheet by subject & date |
| `POST` | `/api/attendance/mark` | Teacher | Bulk mark/update attendance |
| `PUT` | `/api/attendance/:id` | Teacher | Update single attendance record |
| `GET` | `/api/attendance/student/:id` | Private | Student summary & subject-wise % |
| `GET` | `/api/attendance/subject/:id` | Teacher | Subject summary & student-wise % |
| `GET` | `/api/attendance/dashboard` | Teacher | Teacher dashboard overview & trends |
| `GET` | `/api/attendance/reports` | Teacher | Multi-view attendance reports |

---

## Screenshots

*(Add screenshots of your Landing Page, Teacher Dashboard, Mark Attendance, Reports, and Student Dashboard after deployment.)*

---

## Deployment on Render

### Backend (Web Service)
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your deployed frontend URL), `NODE_ENV=production`

### Frontend (Static Site)
- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Rewrite Rule (for React Router SPA)**: Source `/*` → Destination `/index.html` (`Rewrite`)
- **Environment Variable**: `VITE_API_URL` (your deployed Render backend URL)

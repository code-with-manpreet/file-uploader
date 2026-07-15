# File Uploader

A simple full-stack file upload app made in a beginner-friendly way.

- **Backend:** Node.js + Express + Multer  
- **Frontend:** React + Vite + Tailwind  
- **Storage:** Local `uploads/` folder (no database, no Docker)

---

## Features

- Upload one or many files
- List uploaded files
- Search by file name
- Preview images / PDF / video
- Download and delete files

---

## Project structure

```
fileUploder/
├── server/          # Express API
│   ├── index.js     # All backend code
│   ├── uploads/     # Saved files go here
│   └── package.json
└── client/          # React frontend
    ├── src/
    └── package.json
```

---

## Requirements

- Node.js 18+ installed  
- No Docker  
- No MongoDB  

---

## How to run

### 1. Start backend

```bash
cd server
npm install
npm run dev
```

Server runs at: **http://localhost:5000**

### 2. Start frontend (new terminal)

```bash
cd client
npm install
npm run dev
```

Open: **http://localhost:5173**

---

## API (simple)

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/api/health` | Check server |
| POST | `/api/upload` | Upload files (field: `files`) |
| GET | `/api/files` | List files (`?search=name` optional) |
| GET | `/api/files/:id/download` | Download |
| GET | `/api/files/:id/preview` | Preview |
| DELETE | `/api/files/:id` | Delete |

---

## Notes

- Max file size: **25 MB**
- Files are stored in `server/uploads/`
- CORS is open for `http://localhost:5173`

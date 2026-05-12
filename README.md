# CodeCraftHub

## Project Overview

CodeCraftHub is a small, beginner-friendly REST API built with Node.js and Express. It lets developers track learning courses using a simple JSON file as storage (no database). The API supports full CRUD operations under `/api/courses` and validates fields such as `name`, `description`, `target_date` (`YYYY-MM-DD`), and `status` (`Not Started`, `In Progress`, `Completed`). Data is stored in `data/courses.json` and the server runs on port `5000`.

## Features

- Create, read, update, and delete courses (CRUD)
- Auto-incrementing numeric `id` (starting from `1`)
- Validation for required fields and allowed statuses
- `target_date` validation in `YYYY-MM-DD` format
- `created_at` timestamp automatically added on creation
- Data persisted to a JSON file (`courses.json`)
- Automatic creation of data storage if missing
- No authentication or user management (learning focus only)

## Installation

### Prerequisites

- Node.js (>= 14.x recommended)
- npm (comes with Node.js)

### Steps

1. Clone or download the project repository.
2. Open a terminal in the project root.
3. Install dependencies:

```bash
npm install
```

## Running the Application

Start the server:

```bash
npm start
```

The API will be available at:

```
http://localhost:5000/api/courses
```

## API Reference

Base URL: `http://localhost:5000/api/courses`

### POST /api/courses

Add a new course.

- Required fields: `name`, `description`, `target_date`, `status`
- `status` must be one of: `Not Started`, `In Progress`, `Completed`
- Response: the created course object with `id` and `created_at`

Example request:

```bash
curl -X POST -H "Content-Type: application/json" \
  -d '{"name":"Learn Node.js Basics","description":"Intro to Node.js and Express","target_date":"2026-06-01","status":"Not Started"}' \
  http://localhost:5000/api/courses
```

Example response:

```json
{
  "id": 1,
  "name": "Learn Node.js Basics",
  "description": "Intro to Node.js and Express",
  "target_date": "2026-06-01",
  "status": "Not Started",
  "created_at": "2026-05-11T12:34:56.789Z"
}
```

### GET /api/courses

Get all courses.

- Response: array of course objects

Example request:

```bash
curl http://localhost:5000/api/courses
```

Example response:

```json
[
  {
    "id": 1,
    "name": "...",
    "description": "...",
    "target_date": "...",
    "status": "...",
    "created_at": "..."
  }
]
```

### GET /api/courses/:id

Get a specific course by `id`.

- Response: the course object if found

Example request:

```bash
curl http://localhost:5000/api/courses/1
```

Example response:

```json
{
  "id": 1,
  "name": "...",
  "description": "...",
  "target_date": "...",
  "status": "...",
  "created_at": "..."
}
```

### PUT /api/courses

Full update of a course.

- Required fields in body: `id`, `name`, `description`, `target_date`, `status`
- `target_date` must be `YYYY-MM-DD`
- `status` must be one of the allowed values
- Response: the updated course object

Example request:

```bash
curl -X PUT -H "Content-Type: application/json" \
  -d '{"id":1,"name":"Learn Node.js Basics","description":"Updated description","target_date":"2026-06-15","status":"In Progress"}' \
  http://localhost:5000/api/courses
```

### DELETE /api/courses

Delete a course by providing its `id` in the request body.

- Request body: `{ "id": <numeric_id> }`
- Response: the deleted course object

Example request:

```bash
curl -X DELETE -H "Content-Type: application/json" \
  -d '{"id":1}' \
  http://localhost:5000/api/courses
```

## Data Storage

- File: `data/courses.json`
- Purpose: lightweight JSON-file storage for learning purposes
- Behavior:
  - Created automatically if missing on startup
  - Stores an array of course objects

Each course object includes:

- `id`: numeric, auto-generated starting at `1`
- `name`: string, required
- `description`: string, required
- `target_date`: string in `YYYY-MM-DD`, required
- `status`: one of `Not Started`, `In Progress`, `Completed`, required
- `created_at`: ISO timestamp string (auto-generated)

## Error Handling and Validation

- Missing required fields returns HTTP `400` with a descriptive error
- Invalid or non-existent course `id` returns HTTP `404`
- Invalid `target_date` format or invalid date returns HTTP `400`
- Invalid `status` value returns HTTP `400`
- File read/write errors return HTTP `500` with a generic error message

## Troubleshooting

### Server won’t start or port is in use

- Ensure no other process is using port `5000`
- Check that Node.js is installed and the app is started from the project root

### Data file not created or writable

- The app should create `data/courses.json` automatically
- If not, check permissions on the project directory

### Corrupted data file

- If `courses.json` is corrupted, delete or rename `data/courses.json`
- Restart the server to recreate it as an empty array (`[]`)

### Validation errors

- Double-check required fields and their formats
- Ensure `target_date` is in `YYYY-MM-DD` (e.g., `2026-12-31`)
- Ensure `status` is one of `Not Started`, `In Progress`, or `Completed`

## Files and Structure

- `app.js` → REST API implementation (endpoints under `/api/courses`)
- `data/`
- `courses.json` → persistent storage (auto-created if missing)

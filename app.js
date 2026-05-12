// app.js
// Simple Node.js + Express REST API for CodeCraftHub
// Requirements satisfied:
// - CRUD endpoints under /api/courses
// - Data stored in data/courses.json (JSON file)
// - id auto-generated starting from 1
// - name and description required
// - target_date required (YYYY-MM-DD)
// - status required: one of "Not Started", "In Progress", "Completed"
// - created_at auto-generated timestamp
// - Auto-create data file if missing
// - Basic error handling and beginner-friendly comments

const express = require('express');
const fs = require('fs').promises;
const path = require('path');

// Create the Express app
const app = express();

// Middleware to parse JSON request bodies
app.use(express.json());

// Storage configuration
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'courses.json');
const ALLOWED_STATUSES = ['Not Started', 'In Progress', 'Completed'];

// Ensure the data directory and file exist. If not, create them
async function ensureDataFile() {
  try {
    // Check if the file exists by trying to read it
    await fs.access(DATA_FILE);
  } catch (err) {
    // If it doesn't exist, create directory and file with an empty array
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
    console.log('Created storage file at', DATA_FILE);
  }
}

// Read all courses from the JSON file
async function readCourses() {
  try {
    const content = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    // If file is missing for some reason, try to recreate it
    if (err.code === 'ENOENT') {
      await ensureDataFile();
      return [];
    }
    throw err; // rethrow other errors for upstream handling
  }
}

// Write the full courses array back to the JSON file
async function writeCourses(courses) {
  await fs.writeFile(DATA_FILE, JSON.stringify(courses, null, 2), 'utf8');
}

// Compute the next available numeric ID (incremental)
async function getNextId() {
  const courses = await readCourses();
  const maxId = courses.reduce((max, c) => (typeof c.id === 'number' && c.id > max ? c.id : max), 0);
  return maxId + 1;
}

// Validate that a date string is in YYYY-MM-DD format and represents a real date
function isValidDateYYYYMMDD(dateStr) {
  if (typeof dateStr !== 'string') return false;

  // Must match YYYY-MM-DD exactly
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) return false;

  const [year, month, day] = dateStr.split('-').map(Number);

  // Basic range checks
  if (month < 1 || month > 12) return false;
  if (day < 1) return false;

  // Days in each month
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return day <= daysInMonth[month - 1];
}

function isLeapYear(year) {
  // Leap year rules:
  // - divisible by 4
  // - but not by 100 unless also divisible by 400
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

// Route: GET /api/courses
// - If ?id= is provided, return a single course by id
// - Otherwise return all courses
app.get('/api/courses', async (req, res) => {
  try {
    const courses = await readCourses();

    // If an id query parameter is provided, return that specific course
    const { id } = req.query;
    if (id !== undefined) {
      const numericId = Number(id);
      if (Number.isNaN(numericId)) {
        return res.status(400).json({ error: 'Invalid course id' });
      }
      const course = courses.find(c => c.id === numericId);
      if (!course) {
        return res.status(404).json({ error: 'Course not found' });
      }
      return res.json(course);
    }

    // Otherwise, return all courses
    res.json(courses);
  } catch (e) {
    console.error('Error reading courses:', e);
    res.status(500).json({ error: 'Failed to read courses' });
  }
});
// Route: GET /api/courses/stats
// Returns statistics about courses:
// - total count
// - count by status
app.get('/api/courses/stats', async (req, res) => {
  try {
    const courses = await readCourses();

    const stats = {
      total: courses.length,
      by_status: {
        'Not Started': courses.filter(c => c.status === 'Not Started').length,
        'In Progress': courses.filter(c => c.status === 'In Progress').length,
        'Completed': courses.filter(c => c.status === 'Completed').length
      }
    };

    res.json(stats);
  } catch (e) {
    console.error('Error generating stats:', e);
    res.status(500).json({ error: 'Failed to generate stats' });
  }
});

// Route: GET /api/courses/:id
// Get a single course by id
app.get('/api/courses/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid course id' });
    }

    const courses = await readCourses();
    const course = courses.find(c => c.id === id);
    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json(course);
  } catch (e) {
    console.error('Error reading course:', e);
    res.status(500).json({ error: 'Failed to read course' });
  }
});

// Route: POST /api/courses
// - Create a new course with required fields
// - id is auto-generated, created_at is auto-generated
app.post('/api/courses', async (req, res) => {
  try {
    const { name, description, target_date, status } = req.body;

    // Validate required fields
    if (!name || !description || !target_date || !status) {
      return res.status(400).json({ error: 'name, description, target_date, and status are required' });
    }

    // Validate target_date format
    if (!isValidDateYYYYMMDD(target_date)) {
      return res.status(400).json({ error: 'target_date must be a valid date in YYYY-MM-DD format' });
    }

    // Validate status value
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${ALLOWED_STATUSES.join(', ')}` });
    }

    // Build new course object
    const newId = await getNextId();
    const newCourse = {
      id: newId,
      name,
      description,
      target_date,
      status,
      created_at: new Date().toISOString()
    };

    // Persist to storage
    const courses = await readCourses();
    courses.push(newCourse);
    await writeCourses(courses);

    res.status(201).json(newCourse);
  } catch (e) {
    console.error('Error creating course:', e);
    res.status(500).json({ error: 'Failed to create course' });
  }
});

// Route: PUT /api/courses
// - Full update of a course
// - Requires: id, name, description, target_date, status
app.put('/api/courses/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, description, target_date, status } = req.body;

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid course id' });
    }

    if (!name || !description || !target_date || !status) {
      return res.status(400).json({ error: 'name, description, target_date, and status are required' });
    }

    if (!isValidDateYYYYMMDD(target_date)) {
      return res.status(400).json({ error: 'target_date must be a valid date in YYYY-MM-DD format' });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${ALLOWED_STATUSES.join(', ')}` });
    }

    const courses = await readCourses();
    const idx = courses.findIndex(c => c.id === id);

    if (idx === -1) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const updatedCourse = {
      id,
      name,
      description,
      target_date,
      status,
      created_at: courses[idx].created_at
    };

    courses[idx] = updatedCourse;
    await writeCourses(courses);

    res.json(updatedCourse);
  } catch (e) {
    console.error('Error updating course:', e);
    res.status(500).json({ error: 'Failed to update course' });
  }
});
// Route: PUT /api/courses
// - Minor update of a course
// - Requires: id, name, description, target_date, or status
app.patch('/api/courses/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid course id' });
    }

    const updates = req.body;
    const courses = await readCourses();
    const idx = courses.findIndex(c => c.id === id);

    if (idx === -1) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const course = courses[idx];

    // Only update allowed fields
    if (updates.status && !ALLOWED_STATUSES.includes(updates.status)) {
      return res.status(400).json({ error: `status must be one of: ${ALLOWED_STATUSES.join(', ')}` });
    }

    const updatedCourse = {
      ...course,
      ...updates, // merge partial updates
    };

    courses[idx] = updatedCourse;
    await writeCourses(courses);

    res.json(updatedCourse);
  } catch (e) {
    console.error('Error patching course:', e);
    res.status(500).json({ error: 'Failed to update course' });
  }
});
// Route: DELETE /api/courses
// - Delete a course by id provided in the request body
app.delete('/api/courses/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: 'Invalid course id' });
    }

    const courses = await readCourses();
    const idx = courses.findIndex(c => c.id === id);

    if (idx === -1) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const [removed] = courses.splice(idx, 1);
    await writeCourses(courses);

    res.json(removed);
  } catch (e) {
    console.error('Error deleting course:', e);
    res.status(500).json({ error: 'Failed to delete course' });
  }
});


// Start the server on port 5000
const PORT = 5000;

// Ensure the data file exists, then start the server
ensureDataFile()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CodeCraftHub API listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize data storage:', err);
    process.exit(1);
  });
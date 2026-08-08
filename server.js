const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_production_key_2026';

// CORS Middleware Configuration for Production & Development
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// In-Memory Database (Replace with MongoDB Atlas URI in production)
let users = [];
let blogs = [
  {
    id: '1',
    userId: 'system',
    author: 'Ayush Vyas',
    title: 'Mastering Full Stack Web Development in 2026',
    category: 'Technology',
    content: 'Building production-grade applications requires seamless integration between frontend UI, Express backend APIs, and secure JWT authentication.',
    date: 'Aug 08, 2026'
  }
];

// JWT Authentication Guard Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: 'Access denied. Token missing.' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ message: 'Invalid or expired token.' });
    req.user = decoded;
    next();
  });
};

// --- AUTH ROUTES ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (users.some(u => u.email === email)) {
      return res.status(400).json({ message: 'Account already exists with this email.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = { id: Date.now().toString(), username, email, password: hashedPassword };
    users.push(newUser);

    res.status(201).json({ message: 'User registered successfully!' });
  } catch (err) {
    res.status(500).json({ message: 'Internal server error during registration.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email);
    if (!user) return res.status(400).json({ message: 'Invalid credentials.' });

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) return res.status(400).json({ message: 'Invalid credentials.' });

    const token = jwt.sign(
      { userId: user.id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Login successful!',
      token,
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ message: 'Internal server error during login.' });
  }
});

// --- BLOG ROUTES ---
app.get('/api/blogs', (req, res) => {
  const { search, category } = req.query;
  let results = [...blogs];

  if (category && category !== 'All') {
    results = results.filter(b => b.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    const q = search.toLowerCase();
    results = results.filter(b => b.title.toLowerCase().includes(q) || b.content.toLowerCase().includes(q));
  }

  res.status(200).json(results);
});

app.get('/api/blogs/user/my-blogs', authenticateToken, (req, res) => {
  const userBlogs = blogs.filter(b => b.userId === req.user.userId);
  res.status(200).json(userBlogs);
});

app.post('/api/blogs', authenticateToken, (req, res) => {
  const { title, category, content } = req.body;
  if (!title || !content) return res.status(400).json({ message: 'Title and content required.' });

  const newBlog = {
    id: Date.now().toString(),
    userId: req.user.userId,
    author: req.user.username,
    title,
    category: category || 'General',
    content,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  };

  blogs.unshift(newBlog);
  res.status(201).json({ message: 'Blog created successfully!', blog: newBlog });
});

app.delete('/api/blogs/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const index = blogs.findIndex(b => b.id === id);

  if (index === -1) return res.status(404).json({ message: 'Blog not found.' });
  if (blogs[index].userId !== req.user.userId) {
    return res.status(403).json({ message: 'Unauthorized action.' });
  }

  blogs.splice(index, 1);
  res.status(200).json({ message: 'Blog deleted successfully.' });
});

app.listen(PORT, () => console.log(`Production server running on port ${PORT}`));
module.exports = app;

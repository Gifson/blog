// server.js

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const cors = require("cors")
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const app = express();
app.use(cors())

const firebaseAdminOptions = {
  projectId: process.env.FIREBASE_PROJECT_ID || 'blog-app-d2b6e'
};
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  firebaseAdminOptions.credential = cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT));
}
initializeApp(firebaseAdminOptions);

// Middleware
app.use(bodyParser.json());

// MongoDB Connection
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('MONGODB_URI is required. Set it in blog-project-starter-backend/.env or your deployment environment.');
} else {
  mongoose.connect(mongoUri).then(() => {
    console.log('Connected to MongoDB Atlas');
  }).catch((err)=>{
    console.error('MongoDB connection failed', err.message);
  });
}


// Define Schema
const blogSchema = new mongoose.Schema({
  newTitle: String,
  newContent: String,
  date:String,
  likes:Number
});

const Blog = mongoose.model('Blog', blogSchema);

const ADMIN_UID = process.env.ADMIN_UID || "5Li4eEIlfgWt27OIQhBU7zfYtIz1";

const verifyAdmin = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Admin authentication required' });
  }

  try {
    const decodedToken = await getAuth().verifyIdToken(authorization.slice(7));
    if (decodedToken.uid !== ADMIN_UID) {
      return res.status(403).json({ message: 'Admin access required' });
    }
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid authentication token' });
  }
};

// Routes
app.get('/api/blogs', async (req, res) => {
  try {
    const blogs = await Blog.find({});
    console.log(blogs)
    res.send(blogs)
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


app.patch('/api/blogs/like/:id', async (req, res) => {
    try {
      const blog = await Blog.findById(req.params.id);
      if (!blog) {
        return res.status(404).json({ message: 'Blog not found' });
      }
  
      // Increment the likes of the blog post
      const updatedBlog = await Blog.findByIdAndUpdate(
        req.params.id,
        { $inc: { likes: 1 } },
        { new: true } // This option returns the modified document rather than the original
      );
  
      res.json(updatedBlog);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

app.put('/api/blogs/:id', verifyAdmin, async (req, res) => {
  try {
    const updatedBlog = await Blog.findByIdAndUpdate(
      req.params.id,
      {
        newTitle: req.body.newTitle,
        newContent: req.body.newContent
      },
      { new: true, runValidators: true }
    );
    if (!updatedBlog) {
      return res.status(404).json({ message: 'Blog not found' });
    }
    res.json(updatedBlog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/blogs/:id', verifyAdmin, async (req, res) => {
  try {
    const deletedBlog = await Blog.findByIdAndDelete(req.params.id);
    if (!deletedBlog) {
      return res.status(404).json({ message: 'Blog not found' });
    }
    res.json(deletedBlog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


app.post('/api/blogs', verifyAdmin, async (req, res) => {

  const blog = new Blog({
    newTitle: req.body.newTitle,
    newContent: req.body.newContent,
    date:req.body.date,
    likes:req.body.likes
  });

  try {
    const newBlog = await blog.save();
    res.status(201).json(newBlog);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

if (require.main === module) {
  app.listen(process.env.PORT || 5000, () => console.log(`Server running on port ${process.env.PORT || 5000}`));
}

module.exports = app;

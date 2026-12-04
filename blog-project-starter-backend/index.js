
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

// Middleware
app.use(bodyParser.json());

// MongoDB Connection
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('MONGODB_URI environment variable is required');
} else {
  mongoose.connect(mongoUri).then(()=>{
    console.log("Connection Successfull")
  }).catch((err)=>{
    console.error("MongoDB connection failed", err)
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

const ADMIN_UID = '5Li4eEIlfgWt27OIQhBU7zfYtIz1';
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : null;
const firebaseAdminAuth = serviceAccount
  ? getAuth(initializeApp({ credential: cert(serviceAccount) }, 'blog-admin'))
  : null;

const requireAdmin = async (req, res, next) => {
  if (!firebaseAdminAuth) {
    return res.status(503).json({ message: 'Admin deletion is not configured on the server' });
  }

  const authorization = req.get('Authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) {
    return res.status(401).json({ message: 'Authentication is required' });
  }

  let decodedToken;
  try {
    decodedToken = await firebaseAdminAuth.verifyIdToken(tokenMatch[1]);
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token' });
  }

  if (decodedToken.uid !== ADMIN_UID) {
    return res.status(403).json({ message: 'Only the admin can delete blog posts' });
  }

  return next();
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


app.post('/api/blogs', async (req, res) => {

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

app.delete('/api/blogs/:id', requireAdmin, async (req, res) => {
  try {
    const deletedBlog = await Blog.findByIdAndDelete(req.params.id);
    if (!deletedBlog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    return res.status(204).end();
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid blog ID' });
    }
    return res.status(500).json({ message: err.message });
  }
});

if (require.main === module) {
  app.listen(process.env.PORT || 5000, () => console.log(`Server running on port ${process.env.PORT || 5000}`));
}

module.exports = app;

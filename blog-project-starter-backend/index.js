
const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, ".env")
});

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const admin = require("firebase-admin");

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());

// =====================================
// FIREBASE ADMIN INITIALIZATION
// =====================================

let firebaseAdminAuth = null;

try {
  let serviceAccount = null;

  // Option 1: Complete service account JSON
  const rawServiceAccount =
    process.env.FIREBASE_SERVICE_ACCOUNT;

  if (rawServiceAccount) {
    try {
      serviceAccount = JSON.parse(
        rawServiceAccount.trim()
      );
    } catch (error) {
      throw new Error(
        "Invalid FIREBASE_SERVICE_ACCOUNT JSON: " +
        error.message
      );
    }
  }

  // Option 2: Separate environment variables
  if (!serviceAccount) {
    const clientEmail =
      process.env.FIREBASE_CLIENT_EMAIL ||
      process.env.client_email;

    const privateKey =
      process.env.FIREBASE_PRIVATE_KEY;

    if (clientEmail && privateKey) {
      serviceAccount = {
        type: "service_account",
        project_id: process.env.FIREBASE_PROJECT_ID,
        client_email: clientEmail,
        private_key: privateKey
      };
    }
  }

  // Validate service account
  if (!serviceAccount) {
    throw new Error(
      "Firebase service account credentials are missing"
    );
  }

  if (
    typeof serviceAccount.client_email !== "string" ||
    !serviceAccount.client_email.trim()
  ) {
    throw new Error(
      "Firebase client_email is missing or invalid"
    );
  }

  if (
    typeof serviceAccount.private_key !== "string" ||
    !serviceAccount.private_key.trim()
  ) {
    throw new Error(
      "Firebase private_key is missing or invalid"
    );
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    serviceAccount.project_id;

  if (!projectId) {
    throw new Error(
      "FIREBASE_PROJECT_ID is missing"
    );
  }

  // Restore newlines in private key
  const credentials = {
    ...serviceAccount,
    project_id: projectId,
    private_key: serviceAccount.private_key.replace(
      /\\n/g,
      "\n"
    )
  };

  // Reuse existing Firebase app
  let firebaseApp = admin.apps.find(
    item => item.name === "blog-admin"
  );

  if (!firebaseApp) {
    firebaseApp = admin.initializeApp(
      {
        credential: admin.credential.cert(credentials),
        projectId: projectId
      },
      "blog-admin"
    );
  }

  // Initialize Firebase Authentication
  firebaseAdminAuth = admin.auth(firebaseApp);

  console.log(
    "Firebase Admin initialized successfully"
  );

  console.log(
    "Firebase project:",
    projectId
  );

} catch (error) {
  firebaseAdminAuth = null;

  console.error(
    "Firebase initialization failed:",
    error.message
  );
}

// =====================================
// MONGODB CONNECTION
// =====================================

let mongoConnectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing");
  }

  if (!mongoConnectionPromise) {
    mongoConnectionPromise = mongoose.connect(
      process.env.MONGODB_URI.trim(),
      {
        serverSelectionTimeoutMS: 15000
      }
    ).catch(error => {
      mongoConnectionPromise = null;
      throw error;
    });
  }

  await mongoConnectionPromise;

  console.log("MongoDB connected successfully");
};

// Connect MongoDB before API requests
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();

  } catch (error) {
    console.error(
      "MongoDB connection failed:",
      error.message
    );

    res.status(503).json({
      message: "Database connection unavailable"
    });
  }
});

// =====================================
// BLOG SCHEMA
// =====================================

const blogSchema = new mongoose.Schema({
  newTitle: {
    type: String,
    required: true,
    trim: true
  },

  newContent: {
    type: String,
    required: true
  },

  date: {
    type: String
  },

  likes: {
    type: Number,
    default: 0
  }
});

const Blog =
  mongoose.models.Blog ||
  mongoose.model("Blog", blogSchema);

// =====================================
// ADMIN CONFIGURATION
// =====================================

const ADMIN_UID = process.env.ADMIN_UID;

if (!ADMIN_UID) {
  console.error("ADMIN_UID environment variable is missing");
}

// =====================================
// ADMIN AUTHENTICATION MIDDLEWARE
// =====================================

const requireAdmin = async (req, res, next) => {
  if (!firebaseAdminAuth) {
    return res.status(503).json({
      message:
        "Firebase Admin is not configured on the server"
    });
  }

  if (!ADMIN_UID) {
    return res.status(503).json({
      message: "Admin configuration is missing"
    });
  }

  const authorization =
    req.get("Authorization") || "";

  const tokenMatch =
    authorization.match(/^Bearer\s+(.+)$/i);

  if (!tokenMatch) {
    return res.status(401).json({
      message: "Authentication token required"
    });
  }

  try {
    const decodedToken =
      await firebaseAdminAuth.verifyIdToken(
        tokenMatch[1]
      );

    if (decodedToken.uid !== ADMIN_UID) {
      return res.status(403).json({
        message: "Only the admin can perform this action"
      });
    }

    next();

  } catch (error) {
    console.error(
      "Firebase authentication error:",
      error.message
    );

    return res.status(401).json({
      message:
        "Invalid or expired authentication token"
    });
  }
};

// =====================================
// GET ALL BLOGS - PUBLIC
// =====================================

app.get("/api/blogs", async (req, res) => {
  try {
    const blogs = await Blog.find({})
      .sort({ _id: -1 });

    res.status(200).json(blogs);

  } catch (error) {
    console.error(
      "Fetch blogs error:",
      error.message
    );

    res.status(500).json({
      message: "Unable to fetch blogs"
    });
  }
});

// =====================================
// LIKE BLOG - PUBLIC
// =====================================

app.patch(
  "/api/blogs/like/:id",
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          message: "Invalid blog ID"
        });
      }

      const updatedBlog =
        await Blog.findByIdAndUpdate(
          req.params.id,
          {
            $inc: { likes: 1 }
          },
          {
            new: true,
            runValidators: true
          }
        );

      if (!updatedBlog) {
        return res.status(404).json({
          message: "Blog not found"
        });
      }

      res.status(200).json(updatedBlog);

    } catch (error) {
      console.error(
        "Like blog error:",
        error.message
      );

      res.status(500).json({
        message: "Unable to like blog"
      });
    }
  }
);

// =====================================
// ADD BLOG - ADMIN ONLY
// =====================================

app.post(
  "/api/blogs",
  requireAdmin,
  async (req, res) => {
    try {
      const {
        newTitle,
        newContent,
        date
      } = req.body;

      if (
        typeof newTitle !== "string" ||
        !newTitle.trim() ||
        typeof newContent !== "string" ||
        !newContent.trim()
      ) {
        return res.status(400).json({
          message:
            "Blog title and content are required"
        });
      }

      const newBlog = await Blog.create({
        newTitle: newTitle.trim(),

        newContent: newContent.trim(),

        date: date || new Date().toLocaleDateString(
          "en-US",
          {
            year: "numeric",
            month: "long",
            day: "numeric"
          }
        ),

        likes: 0
      });

      res.status(201).json(newBlog);

    } catch (error) {
      console.error(
        "Add blog error:",
        error.message
      );

      res.status(500).json({
        message: "Unable to create blog"
      });
    }
  }
);

// =====================================
// DELETE BLOG - ADMIN ONLY
// =====================================

app.delete(
  "/api/blogs/:id",
  requireAdmin,
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({
          message: "Invalid blog ID"
        });
      }

      const deletedBlog =
        await Blog.findByIdAndDelete(
          req.params.id
        );

      if (!deletedBlog) {
        return res.status(404).json({
          message: "Blog not found"
        });
      }

      res.status(200).json({
        message: "Blog deleted successfully",
        id: deletedBlog._id
      });

    } catch (error) {
      console.error(
        "Delete blog error:",
        error.message
      );

      res.status(500).json({
        message: "Unable to delete blog"
      });
    }
  }
);

// =====================================
// SERVER START
// =====================================

if (require.main === module) {
  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(
      `Server running on port ${PORT}`
    );
  });
}

module.exports = app;

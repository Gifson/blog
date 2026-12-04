
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Footer from './common/Footer';
import auth from '../config/firebase';

function Blogs() {

    // =====================================
    // STATES
    // =====================================

    const [blogs, setBlogs] = useState([]);
    const [admin, setAdmin] = useState(false);

    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');

    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingBlogId, setDeletingBlogId] = useState(null);
    const [error, setError] = useState('');

    const adminUid = '5Li4eEIlfgWt27OIQhBU7zfYtIz1';

    // =====================================
    // FETCH BLOGS
    // =====================================

    const fetchBlogs = async () => {

        try {

            setError('');

            const response = await axios.get('/api/blogs');

            setBlogs(response.data);

        } catch (error) {

            console.error(
                'Error fetching blogs:',
                error.response?.data || error.message
            );

            setError(
                error.response?.data?.message ||
                'Unable to load blogs. Please try again.'
            );

        } finally {

            setLoading(false);

        }
    };

    // =====================================
    // AUTHENTICATION
    // =====================================

    useEffect(() => {

        window.scrollTo(0, 0);

        const unsubscribe = auth.onAuthStateChanged((user) => {

            setAdmin(
                !!user && user.uid === adminUid
            );

        });

        fetchBlogs();

        return () => {
            unsubscribe();
        };

    }, []);

    // =====================================
    // ADD NEW BLOG - ADMIN ONLY
    // =====================================

    const handleNewBlogSubmit = async (event) => {

        event.preventDefault();

        if (isSubmitting) return;

        const user = auth.currentUser;

        if (!user || user.uid !== adminUid) {

            setAdmin(false);

            window.alert(
                'Please sign in using the admin account.'
            );

            return;
        }

        if (!newTitle.trim() || !newContent.trim()) {

            window.alert(
                'Please enter both blog title and content.'
            );

            return;
        }

        setIsSubmitting(true);

        try {

            // Get Firebase authentication token
            const idToken = await user.getIdToken();

            const today = new Date();

            const date = today.toLocaleDateString(
                'en-US',
                {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                }
            );

            // Send authenticated request to backend
            const response = await axios.post(
                '/api/blogs',
                {
                    newTitle: newTitle.trim(),
                    newContent: newContent.trim(),
                    date: date,
                    likes: 0
                },
                {
                    headers: {
                        Authorization: `Bearer ${idToken}`
                    }
                }
            );

            // Update blogs immediately
            setBlogs((currentBlogs) => [
                response.data,
                ...currentBlogs
            ]);

            setNewTitle('');
            setNewContent('');

            window.alert('Blog added successfully!');

        } catch (error) {

            console.error(
                'Error adding blog:',
                error.response?.data || error.message
            );

            window.alert(
                error.response?.data?.message ||
                'Unable to add blog. Please try again.'
            );

        } finally {

            setIsSubmitting(false);

        }
    };

    // =====================================
    // LIKE BLOG - PUBLIC
    // =====================================

    const handleLike = async (blogId) => {

        try {

            const response = await axios.patch(
                `/api/blogs/like/${blogId}`
            );

            // Update only the selected blog
            setBlogs((currentBlogs) =>
                currentBlogs.map((blog) =>
                    blog._id === blogId
                        ? response.data
                        : blog
                )
            );

        } catch (error) {

            console.error(
                'Error liking blog:',
                error.response?.data || error.message
            );

            window.alert(
                'Unable to like this blog. Please try again.'
            );

        }
    };

    // =====================================
    // DELETE BLOG - ADMIN ONLY
    // =====================================

    const handleDelete = async (blog) => {

        if (
            !window.confirm(
                `Delete "${blog.newTitle}"? This cannot be undone.`
            )
        ) {
            return;
        }

        const user = auth.currentUser;

        if (!user || user.uid !== adminUid) {

            setAdmin(false);

            window.alert(
                'Please sign in as the admin to delete blogs.'
            );

            return;
        }

        setDeletingBlogId(blog._id);

        try {

            // Get Firebase authentication token
            const idToken = await user.getIdToken();

            // Send authenticated DELETE request
            await axios.delete(
                `/api/blogs/${blog._id}`,
                {
                    headers: {
                        Authorization: `Bearer ${idToken}`
                    }
                }
            );

            // Remove deleted blog immediately
            setBlogs((currentBlogs) =>
                currentBlogs.filter(
                    (currentBlog) =>
                        currentBlog._id !== blog._id
                )
            );

            window.alert('Blog deleted successfully!');

        } catch (error) {

            console.error(
                'Error deleting blog:',
                error.response?.data || error.message
            );

            window.alert(
                error.response?.data?.message ||
                'Unable to delete blog. Please try again.'
            );

        } finally {

            setDeletingBlogId(null);

        }
    };

    // =====================================
    // UI
    // =====================================

    return (

        <div className="blog-section py-14">

            <h2 className="text-center text-5xl font-bold mb-14">
                Latest{' '}
                <span className="text-orange-400">
                    Blogs
                </span>{' '}
                📚
            </h2>

            {/* ADMIN BLOG CREATION FORM */}

            {admin && (

                <div
                    className="blog-creation-form mb-8"
                    style={{
                        width: '80%',
                        margin: 'auto'
                    }}
                >

                    <form
                        onSubmit={handleNewBlogSubmit}
                        className="flex flex-col gap-4"
                    >

                        <input
                            type="text"
                            placeholder="Blog Title"
                            value={newTitle}
                            onChange={(e) =>
                                setNewTitle(e.target.value)
                            }
                            className="p-2 border rounded"
                            required
                        />

                        <textarea
                            placeholder="Blog Content"
                            value={newContent}
                            onChange={(e) =>
                                setNewContent(e.target.value)
                            }
                            className="p-2 border rounded"
                            rows="4"
                            required
                        />

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-orange-400 text-white p-2 rounded hover:bg-orange-600 disabled:opacity-50"
                        >

                            {isSubmitting
                                ? 'Adding Blog...'
                                : 'Add Blog'
                            }

                        </button>

                    </form>

                </div>

            )}

            {/* LOADING */}

            {loading && (

                <p className="text-center text-gray-500">
                    Loading blogs...
                </p>

            )}

            {/* ERROR */}

            {!loading && error && (

                <div className="text-center text-red-500 mb-6">

                    <p>{error}</p>

                    <button
                        onClick={fetchBlogs}
                        className="mt-3 text-orange-500 underline"
                    >
                        Try Again
                    </button>

                </div>

            )}

            {/* BLOG POSTS */}

            {!loading && !error && (

                <div className="blogs-container grid grid-cols-1 md:grid-cols-2 gap-6 container mx-auto px-4">

                    {blogs.map((blog) => (

                        <div
                            key={blog._id}
                            className="blog-post mb-8 p-6 bg-white shadow-lg rounded-lg"
                        >

                            <h3 className="blog-title font-semibold text-2xl text-gray-800 mb-3">

                                {blog.newTitle}

                            </h3>

                            <p className="blog-date text-gray-400 text-sm mb-4">

                                {blog.date}

                            </p>

                            <p className="blog-content text-gray-600 mb-4">

                                {blog.newContent}

                            </p>

                            {/* LIKE */}

                            <button
                                type="button"
                                className="text-blue-500 hover:text-blue-700"
                                onClick={() =>
                                    handleLike(blog._id)
                                }
                            >
                                Like
                            </button>

                            <span className="ml-2">
                                {blog.likes || 0} Likes
                            </span>

                            {/* DELETE - ADMIN ONLY */}

                            {admin && (

                                <button
                                    type="button"
                                    className="ml-4 text-red-600 hover:text-red-800 disabled:opacity-50"
                                    onClick={() =>
                                        handleDelete(blog)
                                    }
                                    disabled={
                                        deletingBlogId === blog._id
                                    }
                                >

                                    {deletingBlogId === blog._id
                                        ? 'Deleting...'
                                        : 'Delete'
                                    }

                                </button>

                            )}

                        </div>

                    ))}

                    {/* EMPTY STATE */}

                    {blogs.length === 0 && (

                        <p className="col-span-full text-center text-gray-500">

                            No blogs available yet.

                        </p>

                    )}

                </div>

            )}

            <Footer />

        </div>

    );

}

export default Blogs;

import React, { useEffect } from 'react'
import { useState } from 'react';
import axios from "axios"
import Footer from './common/Footer';
import auth from '../config/firebase';
function Blogs() {

    const [blogs, setBlogs] = useState([]);
    const [admin, setAdmin] = useState(false);
    const [editingBlogId, setEditingBlogId] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [createError, setCreateError] = useState('');
    const [creatingBlog, setCreatingBlog] = useState(false);

    useEffect(() => {
        window.scrollTo(0, 0);
        auth.onAuthStateChanged(function (user) {
            if (user) {
                setAdmin(user.uid === "5Li4eEIlfgWt27OIQhBU7zfYtIz1");
            } else {
                setAdmin(false);
            }
        });
        axios.get("/api/blogs").then((res) => {
            console.log(res.data)
            setBlogs(res.data)
        }).catch(() => {
            console.log("Error fetching data")
        })
    }, [])



    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');


    const handleLike = async (blog_id) => {
        try {
            const response = await axios.patch(`/api/blogs/like/${blog_id}`);
            // After successfully updating the likes count in the backend, fetch the updated list of blogs
            if (response.status === 200) {
                axios.get("/api/blogs").then((res) => {
                    console.log(res.data)
                    setBlogs(res.data)
                }).catch(() => {
                    console.log("Error fetching data")
                })
            }
        } catch (error) {
            console.error('Error liking the blog post:', error);
        }
    };

    const getAdminHeaders = async () => {
        if (!auth.currentUser) {
            throw new Error('Admin login required');
        }
        const token = await auth.currentUser.getIdToken();
        return { Authorization: `Bearer ${token}` };
    };

    const startEditing = (blog) => {
        setEditingBlogId(blog._id);
        setEditTitle(blog.newTitle);
        setEditContent(blog.newContent);
    };

    const cancelEditing = () => {
        setEditingBlogId(null);
        setEditTitle('');
        setEditContent('');
    };

    const handleEdit = async (event, blogId) => {
        event.preventDefault();
        try {
            const headers = await getAdminHeaders();
            const response = await axios.put(
                `/api/blogs/${blogId}`,
                { newTitle: editTitle, newContent: editContent },
                { headers }
            );
            if (response.status === 200) {
                setBlogs((currentBlogs) => currentBlogs.map((blog) =>
                    blog._id === blogId ? response.data : blog
                ));
                cancelEditing();
            }
        } catch (error) {
            console.error('Error editing the blog post:', error);
        }
    };

    const handleDelete = async (blogId) => {
        if (!window.confirm('Are you sure you want to delete this blog?')) {
            return;
        }
        try {
            const headers = await getAdminHeaders();
            const response = await axios.delete(`/api/blogs/${blogId}`, { headers });
            if (response.status === 200) {
                setBlogs((currentBlogs) => currentBlogs.filter((blog) => blog._id !== blogId));
            }
        } catch (error) {
            console.error('Error deleting the blog post:', error);
        }
    };

    const handleNewBlogSubmit = async (event) => {
        event.preventDefault();
        setCreateError('');
        setCreatingBlog(true);
        const today = new Date();
        const date = today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        try {
            const headers = await getAdminHeaders();
            const response = await axios.post(
                "/api/blogs",
                { newTitle, date, newContent, likes: 0 },
                { headers }
            );
            setBlogs((currentBlogs) => [response.data, ...currentBlogs]);
            setNewTitle('');
            setNewContent('');
        } catch (error) {
            console.error("Error creating blog:", error);
            setCreateError(
                error.response?.data?.message || error.message || "Unable to add blog. Please try again."
            );
        } finally {
            setCreatingBlog(false);
        }
    };

    return (
        <div className="blog-section py-14">
            <h2 className="text-center text-5xl font-bold mb-14">Latest  <span className='text-orange-400'>Blogs</span> 📚</h2>

            {/* Blog creation form */}
            {admin &&
            <div className="blog-creation-form mb-8" style={{ width: "80%", margin: "auto" }}>
                <form onSubmit={handleNewBlogSubmit} className="flex flex-col gap-4">
                    <input
                        type="text"
                        placeholder="Blog Title"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        className="p-2 border rounded"
                        required
                    />
                    <textarea
                        placeholder="Blog Content"
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                        className="p-2 border rounded"
                        rows="4"
                        required
                    />
                    {createError && <p role="alert" className="text-red-600">{createError}</p>}
                    <button type="submit" disabled={creatingBlog} className="bg-orange-400 text-white p-2 rounded hover:bg-orange-600 disabled:opacity-50">
                        {creatingBlog ? 'Adding...' : 'Add Blog'}
                    </button>
                </form>
            </div>}

            <div className="blogs-container grid grid-cols-1 md:grid-cols-2 gap-6 container mx-auto px-4">
                {blogs.map((blog) => (
                    <div key={blog._id} className="blog-post mb-8 p-6 bg-white shadow-lg rounded-lg">
                        {editingBlogId === blog._id ? (
                            <form onSubmit={(event) => handleEdit(event, blog._id)} className="flex flex-col gap-3">
                                <input
                                    type="text"
                                    value={editTitle}
                                    onChange={(event) => setEditTitle(event.target.value)}
                                    className="p-2 border rounded"
                                    required
                                />
                                <textarea
                                    value={editContent}
                                    onChange={(event) => setEditContent(event.target.value)}
                                    className="p-2 border rounded"
                                    rows="4"
                                    required
                                />
                                <div className="flex gap-2">
                                    <button type="submit" className="bg-green-500 text-white px-3 py-1 rounded hover:bg-green-600">
                                        Save
                                    </button>
                                    <button type="button" onClick={cancelEditing} className="bg-gray-500 text-white px-3 py-1 rounded hover:bg-gray-600">
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <>
                                <h3 className="blog-title font-semibold text-2xl text-gray-800 mb-3">{blog.newTitle}</h3>
                                <p className="blog-date text-gray-400 text-sm mb-4">{blog.date}</p>
                                <p className="blog-content text-gray-600 mb-4">{blog.newContent}</p>
                            </>
                        )}
                        <span className="text-blue-500 cursor-pointer" onClick={() => handleLike(blog._id)}>Like</span>
                        <span className="ml-2">{blog.likes} Likes</span>
                        {admin && editingBlogId !== blog._id &&
                            <button
                                type="button"
                                onClick={() => startEditing(blog)}
                                className="ml-4 bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600"
                            >
                                Edit
                            </button>
                        }
                        {admin &&
                            <button
                                type="button"
                                onClick={() => handleDelete(blog._id)}
                                className="ml-2 bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                            >
                                Delete
                            </button>
                        }
                    </div>
                ))}
            </div>

            <Footer/>
        </div>
    );
}

export default Blogs
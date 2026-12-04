import React, { useEffect } from 'react'
import { useState } from 'react';
import axios from "axios"
import Footer from './common/Footer';
import auth from '../config/firebase';
function Blogs() {

    const [blogs, setBlogs] = useState([]);
    const [admin, setAdmin] = useState(false);
    const [deletingBlogId, setDeletingBlogId] = useState(null);
    const adminUid = "5Li4eEIlfgWt27OIQhBU7zfYtIz1";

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

    const handleDelete = async (blog) => {
        if (!window.confirm(`Delete "${blog.newTitle}"? This cannot be undone.`)) {
            return;
        }

        const user = auth.currentUser;
        if (!user || user.uid !== adminUid) {
            setAdmin(false);
            window.alert('Please sign in as the admin to delete blog posts.');
            return;
        }

        setDeletingBlogId(blog._id);
        try {
            const idToken = await user.getIdToken();
            await axios.delete(`/api/blogs/${blog._id}`, {
                headers: { Authorization: `Bearer ${idToken}` }
            });
            setBlogs((currentBlogs) => currentBlogs.filter((currentBlog) => currentBlog._id !== blog._id));
        } catch (error) {
            console.error('Error deleting the blog post:', error);
            window.alert(error.response?.data?.message || 'Unable to delete the blog post. Please try again.');
        } finally {
            setDeletingBlogId(null);
        }
    };

    const handleNewBlogSubmit = (event) => {
        event.preventDefault(); // Prevent form from refreshing the page
        const today = new Date();
        const date = today.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });


        const likes = 0
        axios.post("/api/blogs", { newTitle, date, newContent, likes }).then((res) => {
            console.log(res.data)

            axios.get("/api/blogs").then((res) => {
                console.log(res.data)
                setBlogs(res.data)
            }).catch(() => {
                console.log("Error fetching data")
            })

        });




        setNewTitle('');
        setNewContent('');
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
                    <button type="submit" className="bg-orange-400 text-white p-2 rounded hover:bg-orange-600">
                        Add Blog
                    </button>
                </form>
            </div>}

            <div className="blogs-container grid grid-cols-1 md:grid-cols-2 gap-6 container mx-auto px-4">
                {blogs.map((blog) => (
                    <div key={blog._id} className="blog-post mb-8 p-6 bg-white shadow-lg rounded-lg">
                        <h3 className="blog-title font-semibold text-2xl text-gray-800 mb-3">{blog.newTitle}</h3>
                        <p className="blog-date text-gray-400 text-sm mb-4">{blog.date}</p>
                        <p className="blog-content text-gray-600 mb-4">{blog.newContent}</p>
                        <span className="text-blue-500 cursor-pointer" onClick={() => handleLike(blog._id)}>Like</span>
                        <span className="ml-2">{blog.likes} Likes</span>
                        {admin && (
                            <button
                                type="button"
                                className="ml-4 text-red-600 hover:text-red-800 disabled:opacity-50"
                                onClick={() => handleDelete(blog)}
                                disabled={deletingBlogId === blog._id}
                            >
                                {deletingBlogId === blog._id ? 'Deleting...' : 'Delete'}
                            </button>
                        )}
                    </div>
                ))}
            </div>

            <Footer/>
        </div>
    );
}

export default Blogs
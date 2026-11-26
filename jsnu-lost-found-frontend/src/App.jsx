
import React, { useEffect, useState } from 'react';
import XiaoYue from './components/XiaoYue';

const API = 'http://localhost:8080/api';

const categories = [
    { id: 1, name: 'Electronics' },
    { id: 2, name: 'Wallets & Money' },
    { id: 3, name: 'Documents' },
    { id: 4, name: 'Bags' },
    { id: 5, name: 'Keys' },
    { id: 6, name: 'Clothing' },
    { id: 7, name: 'Accessories' },
    { id: 8, name: 'Books & Study Materials' },
    { id: 9, name: 'Other' }
];

function App() {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('jsnuUser')) || null;
        } catch {
            return null;
        }
    });

    const [token, setToken] = useState(
        () => localStorage.getItem('jsnuToken') || ''
    );

    const [page, setPage] = useState('home');
    const [posts, setPosts] = useState([]);
    const [selectedPost, setSelectedPost] = useState(null);
    const [search, setSearch] = useState('');
    const [type, setType] = useState('ALL');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [accountMenuOpen, setAccountMenuOpen] = useState(false);
    const [adminPosts, setAdminPosts] = useState([]);
    const [adminUsers, setAdminUsers] = useState([]);
    const [adminReports, setAdminReports] = useState([]);
    const [adminLoading, setAdminLoading] = useState(false);

    const [authForm, setAuthForm] = useState({
        studentId: '',
        password: '',
        fullName: '',
        email: ''
    });

    const [postForm, setPostForm] = useState({
        categoryId: '1',
        postType: 'LOST',
        title: '',
        description: '',
        location: '',
        eventDate: '',
        contactMethod: 'WECHAT',
        contactInformation: ''
    });

    const headers = () => ({
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    });

    const getError = async (response) => {
        let data = null;
        try {
            const raw = await response.text();
            data = raw ? JSON.parse(raw) : null;
        } catch {
            data = null;
        }

        const serverMessage = data?.message || data?.detail || data?.title;
        if (serverMessage && !['Unauthorized', 'Conflict', 'Forbidden'].includes(serverMessage)) {
            return serverMessage;
        }

        if (response.status === 401) {
            return 'Incorrect student ID or password. Please try again.';
        }
        if (response.status === 409) {
            return 'This Student ID or email is already registered. Please log in or use different details.';
        }
        if (response.status === 403) {
            return 'You do not have permission to do this. Please log in again and try once more.';
        }

        return serverMessage || data?.error || `Request failed (${response.status})`;
    };

    const loadPosts = async () => {
        setLoading(true);
        setMessage('');

        try {
            const params = new URLSearchParams({
                status: 'ACTIVE',
                page: '0',
                size: '50'
            });

            if (type !== 'ALL') params.set('type', type);
            if (search.trim()) params.set('search', search.trim());

            const response = await fetch(`${API}/posts?${params}`);

            if (!response.ok) {
                throw new Error(await getError(response));
            }

            const data = await response.json();
            setPosts(data.content || []);
        } catch (error) {
            setMessage(error.message || 'Unable to load posts.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadPosts();
    }, [type, search]);

    const changePage = (nextPage) => {
        setMessage('');
        setPage(nextPage);
        window.scrollTo(0, 0);
    };

    const updateAuthField = (e) => {
        setAuthForm({
            ...authForm,
            [e.target.name]: e.target.value
        });
    };

    const handlePostInputChange = (e) => {
        const { name, value } = e.target;
        setPostForm(current => ({ ...current, [name]: value }));
    };

    const authenticate = async (e) => {
        e.preventDefault();
        setMessage('');

        const isRegister = page === 'register';

        const body = isRegister
            ? authForm
            : {
                studentId: authForm.studentId,
                password: authForm.password
            };

        try {
            const response = await fetch(
                `${API}/auth/${isRegister ? 'register' : 'login'}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                }
            );

            if (!response.ok) {
                const errorMessage = !isRegister && [401, 403].includes(response.status)
                    ? 'Incorrect student ID or password. Please try again.'
                    : await getError(response);
                throw new Error(errorMessage);
            }
            const data = await response.json();

            localStorage.setItem('jsnuToken', data.token);
            localStorage.setItem('jsnuUser', JSON.stringify(data));

            setToken(data.token);
            setUser(data);
            setAuthForm({
                studentId: '',
                password: '',
                fullName: '',
                email: ''
            });
            setPage('home');
            setMessage(
                isRegister
                    ? 'Account created successfully!'
                    : 'Welcome back!'
            );
            await loadPosts();
        } catch (error) {
            setMessage(error.message);
        }
    };

    const logout = () => {
        localStorage.removeItem('jsnuToken');
        localStorage.removeItem('jsnuUser');
        setToken('');
        setUser(null);
        setMessage('You have logged out.');
        changePage('home');
    };

    const openCreatePost = () => {
        if (!token) {
            setMessage('Please log in before reporting an item.');
            changePage('login');
            return;
        }

        setEditingId(null);
        setPostForm({
            categoryId: '1',
            postType: 'LOST',
            title: '',
            description: '',
            location: '',
            eventDate: '',
            contactMethod: 'WECHAT',
            contactInformation: ''
        });
        changePage('create');
    };

    const openEditPost = (post) => {
        setEditingId(post.postId);
        setPostForm({
            categoryId: String(post.categoryId),
            postType: post.postType,
            title: post.title,
            description: post.description,
            location: post.location || '',
            eventDate: post.eventDate || '',
            contactMethod: post.contactMethod || 'WECHAT',
            contactInformation: post.contactInformation || ''
        });
        setSelectedPost(null);
        changePage('create');
    };

    const submitPost = async (e) => {
        e.preventDefault();
        setMessage('');

        if (!token) {
            setMessage('Please log in first.');
            changePage('login');
            return;
        }

        const body = {
            ...postForm,
            categoryId: Number(postForm.categoryId),
            eventDate: postForm.eventDate || null,
            contactMethod: postForm.contactMethod || null,
            contactInformation: postForm.contactInformation.trim() || null
        };

        try {
            const response = await fetch(
                `${API}/posts${editingId ? `/${editingId}` : ''}`,
                {
                    method: editingId ? 'PUT' : 'POST',
                    headers: headers(),
                    body: JSON.stringify(body)
                }
            );

            if (!response.ok) {
                throw new Error(await getError(response));
            }

            setMessage(
                editingId
                    ? 'Post updated successfully!'
                    : 'Your item has been reported successfully!'
            );

            setEditingId(null);
            await loadPosts();
            changePage('home');
        } catch (error) {
            setMessage(error.message);
        }
    };

    const viewPost = async (post) => {
        setMessage('');

        try {
            const response = await fetch(`${API}/posts/${post.postId}`);

            if (!response.ok) {
                throw new Error(await getError(response));
            }

            setSelectedPost(await response.json());
            changePage('details');
        } catch (error) {
            setMessage(error.message);
        }
    };

    const resolvePost = async (postId) => {
        if (!window.confirm('Mark this item as resolved?')) return;

        try {
            const response = await fetch(
                `${API}/posts/${postId}/resolve`,
                {
                    method: 'PATCH',
                    headers: headers()
                }
            );

            if (!response.ok) {
                throw new Error(await getError(response));
            }

            setMessage('Post marked as resolved.');
            setSelectedPost(null);
            await loadPosts();
            changePage('home');
        } catch (error) {
            setMessage(error.message);
        }
    };

    const deletePost = async (postId) => {
        if (!window.confirm('Are you sure you want to delete this post?')) {
            return;
        }

        try {
            const response = await fetch(`${API}/posts/${postId}`, {
                method: 'DELETE',
                headers: headers()
            });

            if (!response.ok) {
                throw new Error(await getError(response));
            }

            setMessage('Post archived successfully.');
            setSelectedPost(null);
            await loadPosts();
            changePage('home');
        } catch (error) {
            setMessage(error.message);
        }
    };

    const loadAdminDashboard = async () => {
        if (!user || user.role !== 'ADMIN') return;
        setAdminLoading(true);
        try {
            const [postResponse, userResponse, reportResponse] = await Promise.all([
                fetch(`${API}/admin/posts`, { headers: headers() }),
                fetch(`${API}/admin/users`, { headers: headers() }),
                fetch(`${API}/admin/reports`, { headers: headers() })
            ]);
            for (const response of [postResponse, userResponse, reportResponse]) {
                if (!response.ok) throw new Error(await getError(response));
            }
            setAdminPosts(await postResponse.json());
            setAdminUsers(await userResponse.json());
            setAdminReports(await reportResponse.json());
        } catch (error) {
            setMessage(error.message || 'Unable to load administrator dashboard.');
        } finally {
            setAdminLoading(false);
        }
    };

    const openAdminDashboard = async () => {
        if (!user || user.role !== 'ADMIN') {
            setMessage('Administrator access is required.');
            return;
        }
        changePage('admin');
        await loadAdminDashboard();
    };

    const adminArchivePost = async (postId) => {
        if (!window.confirm('Archive this post? It will no longer appear publicly.')) return;
        try {
            const response = await fetch(`${API}/admin/posts/${postId}`, { method: 'DELETE', headers: headers() });
            if (!response.ok) throw new Error(await getError(response));
            setMessage('Post archived by administrator.');
            await loadAdminDashboard();
            await loadPosts();
        } catch (error) { setMessage(error.message); }
    };

    const adminUpdateUser = async (userId, endpoint, value) => {
        try {
            const response = await fetch(`${API}/admin/users/${userId}/${endpoint}`, {
                method: 'PATCH', headers: headers(), body: JSON.stringify({ [endpoint === 'role' ? 'role' : 'status']: value })
            });
            if (!response.ok) throw new Error(await getError(response));
            setMessage(endpoint === 'role' ? 'User role updated. Ask that user to log out and back in.' : 'User account status updated.');
            await loadAdminDashboard();
        } catch (error) { setMessage(error.message); }
    };

    const reviewAdminReport = async (reportId, status) => {
        try {
            const response = await fetch(`${API}/admin/reports/${reportId}`, {
                method: 'PATCH', headers: headers(), body: JSON.stringify({ status })
            });
            if (!response.ok) throw new Error(await getError(response));
            setMessage('Report review updated.');
            await loadAdminDashboard();
        } catch (error) { setMessage(error.message); }
    };

    const submitPostReport = async (postId) => {
        if (!token) { setMessage('Please log in to report a post.'); changePage('login'); return; }
        const reason = window.prompt('Why are you reporting this post? (e.g. inappropriate, spam, misleading)');
        if (!reason || !reason.trim()) return;
        const details = window.prompt('Additional details (optional):') || '';
        try {
            const response = await fetch(`${API}/posts/${postId}/reports`, {
                method: 'POST', headers: headers(), body: JSON.stringify({ reason: reason.trim(), details: details.trim() || null })
            });
            if (!response.ok) throw new Error(await getError(response));
            setMessage('Thank you. Your report has been submitted for administrator review.');
        } catch (error) { setMessage(error.message); }
    };

    const myPosts = posts.filter(
        post => user && post.userId === user.userId
    );

    const visiblePosts = page === 'myPosts' ? myPosts : posts;

    const ownsPost = (post) =>
        user && post && user.userId === post.userId;

    const PostCard = ({ post }) => (
        <article className="post-card">
            <span className={`post-type ${post.postType.toLowerCase()}`}>
                {post.postType}
            </span>

            <h3>{post.title}</h3>
            <p className="post-description">{post.description}</p>

            <div className="post-details">
                <p><strong>Category:</strong> {post.categoryName}</p>
                <p><strong>Location:</strong> {post.location || 'Not specified'}</p>
                <p><strong>Date:</strong> {post.eventDate || 'Not specified'}</p>
                <p><strong>Posted by:</strong> {post.posterName}</p>
            </div>

            <button className="primary-button" onClick={() => viewPost(post)}>
                View Details
            </button>
        </article>
    );

    return (
        <div>
            <header className="navbar">
                <h2 onClick={() => changePage('home')} className="brand">
                    JSNU <span>Lost & Found</span>
                </h2>

                <nav>
                    <button onClick={() => changePage('home')}>Home</button>
                    {user && <button onClick={() => changePage('myPosts')}>My Posts</button>}
                    {!user && <button onClick={() => changePage('login')}>Login</button>}
                    {!user && <button className="register" onClick={() => changePage('register')}>Register</button>}
                    <button className="register" onClick={openCreatePost}>+ Report Item</button>
                    {user?.role === 'ADMIN' && <button onClick={openAdminDashboard}>Admin Dashboard</button>}
                    {user && <div className="account-menu">
                        <button className="welcome account-trigger" onClick={() => setAccountMenuOpen(open => !open)} aria-expanded={accountMenuOpen}>
                            Hi, {user.fullName || user.studentId} <span aria-hidden="true">▾</span>
                        </button>
                        {accountMenuOpen && <div className="account-dropdown">
                            <button onClick={() => { setAccountMenuOpen(false); logout(); }}>Log out</button>
                        </div>}
                    </div>}
                </nav>
            </header>

            {message && (
                <div className="message">
                    {message}
                    <button onClick={() => setMessage('')}>×</button>
                </div>
            )}

            {page === 'home' && (
                <>
                    <section className="hero">
                        <p>JIANGSU NORMAL UNIVERSITY</p>
                        <h1>
                            Lost something?
                            <br />
                            <span>Let's find it.</span>
                        </h1>
                        <p className="subtitle">
                            Helping our campus community reconnect with
                            their lost belongings.
                        </p>

                        <div className="hero-buttons">
                            <button onClick={() =>
                                document.getElementById('posts').scrollIntoView({
                                    behavior: 'smooth'
                                })
                            }>
                                Explore Posts
                            </button>

                            <button className="outline" onClick={openCreatePost}>
                                Report an Item
                            </button>
                        </div>
                    </section>

                    <main className="content" id="posts">
                        <h2>Campus Lost & Found</h2>
                        <p>Browse recently reported items on campus.</p>

                        <div className="filters">
                            <input
                                placeholder="Search for an item..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />

                            <select
                                value={type}
                                onChange={e => setType(e.target.value)}
                            >
                                <option value="ALL">All Posts</option>
                                <option value="LOST">Lost Items</option>
                                <option value="FOUND">Found Items</option>
                            </select>
                        </div>

                        {loading && <p>Loading posts...</p>}

                        {!loading && visiblePosts.length === 0 && (
                            <div className="empty">
                                <h3>No posts found</h3>
                                <p>Be the first to report a lost or found item!</p>
                                <button
                                    className="primary-button"
                                    onClick={openCreatePost}
                                >
                                    Report an Item
                                </button>
                            </div>
                        )}

                        <div className="posts-grid">
                            {visiblePosts.map(post => (
                                <PostCard key={post.postId} post={post} />
                            ))}
                        </div>
                    </main>
                </>
            )}

            {page === 'myPosts' && (
                <main className="form-page">
                    <h1>My Posts</h1>
                    <p>Manage the items you have reported.</p>

                    {myPosts.length === 0 ? (
                        <div className="empty">
                            <h3>You haven't reported any items yet.</h3>
                            <button
                                className="primary-button"
                                onClick={openCreatePost}
                            >
                                Report an Item
                            </button>
                        </div>
                    ) : (
                        <div className="posts-grid">
                            {myPosts.map(post => (
                                <PostCard key={post.postId} post={post} />
                            ))}
                        </div>
                    )}
                </main>
            )}

            {(page === 'login' || page === 'register') && (
                <main className="form-page">
                    <form className="app-form" onSubmit={authenticate}>
                        <h1>
                            {page === 'login' ? 'Welcome Back' : 'Create Account'}
                        </h1>

                        <p>
                            {page === 'login'
                                ? 'Log in to your JSNU account.'
                                : 'Join the JSNU Lost & Found community.'}
                        </p>

                        {page === 'register' && (
                            <>
                                <label>Full Name</label>
                                <input
                                    name="fullName"
                                    value={authForm.fullName}
                                    onChange={updateAuthField}
                                    required
                                    placeholder="Your full name"
                                />

                                <label>Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={authForm.email}
                                    onChange={updateAuthField}
                                    placeholder="Your email address"
                                />
                            </>
                        )}

                        <label>Student ID</label>
                        <input
                            name="studentId"
                            value={authForm.studentId}
                            onChange={updateAuthField}
                            required
                            placeholder="Enter your student ID"
                        />

                        <label>Password</label>
                        <input
                            type="password"
                            name="password"
                            value={authForm.password}
                            onChange={updateAuthField}
                            required
                            minLength="8"
                            placeholder="At least 8 characters"
                        />

                        <button className="primary-button" type="submit">
                            {page === 'login' ? 'Login' : 'Register'}
                        </button>

                        <p className="form-switch">
                            {page === 'login'
                                ? "Don't have an account?"
                                : 'Already have an account?'}
                            <button
                                type="button"
                                onClick={() =>
                                    changePage(page === 'login' ? 'register' : 'login')
                                }
                            >
                                {page === 'login' ? ' Register' : ' Login'}
                            </button>
                        </p>
                    </form>
                </main>
            )}

            {page === 'create' && (
                <main className="form-page">
                    <form className="app-form" onSubmit={submitPost}>
                        <h1>{editingId ? 'Edit Post' : 'Report an Item'}</h1>
                        <p>Provide details about the lost or found item.</p>

                        <label>Post Type</label>
                        <select
                            value={postForm.postType}
                            onChange={e => setPostForm({
                                ...postForm,
                                postType: e.target.value
                            })}
                        >
                            <option value="LOST">Lost Item</option>
                            <option value="FOUND">Found Item</option>
                        </select>

                        <label>Category</label>
                        <select
                            value={postForm.categoryId}
                            onChange={e => setPostForm({
                                ...postForm,
                                categoryId: e.target.value
                            })}
                        >
                            {categories.map(category => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>

                        <label>Item Title</label>
                        <input
                            value={postForm.title}
                            onChange={e => setPostForm({
                                ...postForm,
                                title: e.target.value
                            })}
                            maxLength="150"
                            required
                            placeholder="Example: Black wallet"
                        />

                        <label>Description</label>
                        <textarea
                            value={postForm.description}
                            onChange={e => setPostForm({
                                ...postForm,
                                description: e.target.value
                            })}
                            maxLength="10000"
                            required
                            placeholder="Describe the item..."
                        />

                        <label>Location</label>
                        <input
                            name="location"
                            value={postForm.location}
                            onChange={handlePostInputChange}
                            required={postForm.postType === "FOUND"}
                            placeholder={
                                postForm.postType === "FOUND"
                                    ? "Where did you find this item?"
                                    : "Optional: where did you lose this item?"
                            }
                        />

                        <label>Date</label>
                        <input
                            type="date"
                            value={postForm.eventDate}
                            onChange={e => setPostForm({
                                ...postForm,
                                eventDate: e.target.value
                            })}
                        />

                        <h3>Contact Information</h3>
                        <p>Choose how other students can contact you about this item.</p>

                        <label>Contact Method</label>
                        <select
                            value={postForm.contactMethod}
                            onChange={e => setPostForm({
                                ...postForm,
                                contactMethod: e.target.value
                            })}
                        >
                            <option value="WECHAT">WeChat</option>
                            <option value="PHONE">Phone</option>
                            <option value="EMAIL">Email</option>
                            <option value="OTHER">Other</option>
                        </select>

                        <label>Contact Information</label>
                        <input
                            value={postForm.contactInformation}
                            onChange={e => setPostForm({
                                ...postForm,
                                contactInformation: e.target.value
                            })}
                            maxLength="255"
                            placeholder="Enter your WeChat ID, phone number, or email"
                        />

                        <button className="primary-button" type="submit">
                            {editingId ? 'Save Changes' : 'Submit Report'}
                        </button>

                        <button
                            type="button"
                            className="secondary-button"
                            onClick={() => changePage('home')}
                        >
                            Cancel
                        </button>
                    </form>
                </main>
            )}

            {page === 'details' && selectedPost && (
                <main className="form-page">
                    <article className="detail-card">
                        <span className={`post-type ${selectedPost.postType.toLowerCase()}`}>
                            {selectedPost.postType}
                        </span>

                        <h1>{selectedPost.title}</h1>
                        <p>{selectedPost.description}</p>

                        <hr />

                        <p><strong>Category:</strong> {selectedPost.categoryName}</p>
                        <p><strong>Location:</strong> {selectedPost.location || 'Not specified'}</p>
                        <p><strong>Event date:</strong> {selectedPost.eventDate || 'Not specified'}</p>
                        <p><strong>Posted by:</strong> {selectedPost.posterName}</p>
                        <p><strong>Status:</strong> {selectedPost.status}</p>

                        <hr />
                        <h3>Contact Information</h3>
                        <p><strong>Contact method:</strong> {selectedPost.contactMethod || 'Not provided'}</p>
                        <p><strong>Contact details:</strong> {selectedPost.contactInformation || 'Not provided'}</p>

                        {!ownsPost(selectedPost) && selectedPost.status === 'ACTIVE' && (
                            <button className="secondary-button" onClick={() => submitPostReport(selectedPost.postId)}>Report this post</button>
                        )}

                        {ownsPost(selectedPost) && selectedPost.status === 'ACTIVE' && (
                            <div className="detail-actions">
                                <button
                                    className="primary-button"
                                    onClick={() => openEditPost(selectedPost)}
                                >
                                    Edit Post
                                </button>

                                <button
                                    className="primary-button"
                                    onClick={() => resolvePost(selectedPost.postId)}
                                >
                                    Mark Resolved
                                </button>

                                <button
                                    className="danger-button"
                                    onClick={() => deletePost(selectedPost.postId)}
                                >
                                    Delete Post
                                </button>
                            </div>
                        )}

                        <button
                            className="secondary-button"
                            onClick={() => changePage('home')}
                        >
                            Back to Posts
                        </button>
                    </article>
                </main>
            )}

            {page === 'admin' && user?.role === 'ADMIN' && (
                <main className="content admin-dashboard">
                    <p className="eyebrow">ADMINISTRATION</p>
                    <h1>Administrator Dashboard</h1>
                    <p>Manage campus posts, student accounts, and community reports.</p>
                    {adminLoading && <p>Loading administrator data...</p>}
                    <div className="admin-stats">
                        <div className="admin-stat"><strong>{adminPosts.length}</strong><span>All posts</span></div>
                        <div className="admin-stat"><strong>{adminUsers.length}</strong><span>Student accounts</span></div>
                        <div className="admin-stat"><strong>{adminReports.filter(r => r.status === 'PENDING').length}</strong><span>Pending reports</span></div>
                    </div>

                    <section className="admin-section">
                        <h2>All Posts</h2>
                        {adminPosts.length === 0 ? <p>No posts found.</p> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Item</th><th>Type</th><th>Owner</th><th>Status</th><th>Action</th></tr></thead><tbody>
                        {adminPosts.map(post => <tr key={post.postId}><td><strong>{post.title}</strong><small>{post.categoryName} · #{post.postId}</small></td><td>{post.postType}</td><td>{post.posterName}</td><td><span className={`admin-status ${post.status.toLowerCase()}`}>{post.status}</span></td><td>{post.status !== 'ARCHIVED' ? <button className="danger-button compact" onClick={() => adminArchivePost(post.postId)}>Archive</button> : '—'}</td></tr>)}
                        </tbody></table></div>}
                    </section>

                    <section className="admin-section">
                        <h2>Manage User Accounts</h2>
                        {adminUsers.length === 0 ? <p>No user accounts found.</p> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Student</th><th>Student ID</th><th>Role</th><th>Account</th><th>Actions</th></tr></thead><tbody>
                        {adminUsers.map(account => <tr key={account.userId}><td>{account.fullName}<small>{account.email || 'No email'}</small></td><td>{account.studentId}</td><td>{account.role}</td><td>{account.accountStatus}</td><td className="admin-actions">
                            <button className="secondary-button compact" onClick={() => adminUpdateUser(account.userId, 'status', account.accountStatus === 'ACTIVE' ? 'DISABLED' : 'ACTIVE')}>{account.accountStatus === 'ACTIVE' ? 'Disable' : 'Enable'}</button>
                            <button className="secondary-button compact" onClick={() => adminUpdateUser(account.userId, 'role', account.role === 'ADMIN' ? 'STUDENT' : 'ADMIN')}>{account.role === 'ADMIN' ? 'Make Student' : 'Make Admin'}</button>
                        </td></tr>)}
                        </tbody></table></div>}
                    </section>

                    <section className="admin-section">
                        <h2>Review Reported Items</h2>
                        {adminReports.length === 0 ? <p>No reports have been submitted.</p> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reported Post</th><th>Reported by</th><th>Reason</th><th>Status</th><th>Review</th></tr></thead><tbody>
                        {adminReports.map(report => <tr key={report.reportId}><td>{report.postTitle}<small>Post #{report.postId} · {report.postStatus}</small></td><td>{report.reporterName}<small>{report.reporterStudentId}</small></td><td>{report.reason}<small>{report.details}</small></td><td>{report.status}</td><td className="admin-actions">{report.status === 'PENDING' ? <><button className="secondary-button compact" onClick={() => reviewAdminReport(report.reportId, 'REVIEWED')}>Mark reviewed</button><button className="secondary-button compact" onClick={() => reviewAdminReport(report.reportId, 'DISMISSED')}>Dismiss</button><button className="danger-button compact" onClick={() => adminArchivePost(report.postId)}>Archive post</button></> : 'Completed'}</td></tr>)}
                        </tbody></table></div>}
                    </section>
                </main>
            )}

            <footer id="about">
                <h3>JSNU Lost & Found Forum</h3>
                <p>
                    Jiangsu Normal University · Helping belongings
                    find their way home.
                </p>
            </footer>
            <XiaoYue key={user?.userId || 'guest'} />
        </div>
    );
}

export default App;


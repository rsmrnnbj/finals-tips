const API_BASE_URL = 'http://127.0.0.1:8000'; 

function checkAuth() {
    const userId = localStorage.getItem('nexus_user_id');
    if (!userId && (window.location.pathname.includes('feed.html') || window.location.pathname.includes('profile.html'))) {
        window.location.replace("login.html");
    }
}

async function handleSignup(event) {
    if (event) event.preventDefault();
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value; 
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (password !== confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    try {
        const response = await axios.post(`${API_BASE_URL}/Users/`, {
            username: username,
            password: password,
            full_name: email 
        });
        if (response.status === 201) {
            alert("Account Created! Redirecting to login...");
            window.location.href = 'login.html';
        }
    } catch (error) {
        alert("Error creating account.");
    }
}

async function handleLogin(event) {
    if (event) event.preventDefault();
    const usernameInput = document.getElementById('username').value;
    const passwordInput = document.getElementById('password').value;

    try {
        const response = await axios.post(`${API_BASE_URL}/Users/login`, {
            username: usernameInput,
            password: passwordInput
        });
        
        if (response.data !== false) {
            localStorage.setItem('nexus_user_id', response.data); 
            window.location.href = "feed.html"; 
        } else {
            alert("Invalid username or password.");
        }
    } catch (error) {
        alert("Server error. Make sure FastAPI is running.");
    }
}

async function handlePostSubmit(event) {
    if (event) event.preventDefault();
    
    const postInput = document.getElementById('postInput');
    const postButton = document.getElementById('postBtn');
    const userId = localStorage.getItem('nexus_user_id');

    if (!postInput.value.trim()) return;

    postButton.disabled = true;
    postButton.innerText = "Posting...";

    try {
        await axios.post(`${API_BASE_URL}/Posts/`, {
            content: postInput.value,
            user_id: parseInt(userId)
        });
        
        postInput.value = ''; 
        loadPosts(); 
    } catch (error) {
        console.error("Error creating post:", error);
    } finally {
        postButton.disabled = false;
        postButton.innerText = "Post to Nexus";
    }
}

function timeAgo(dateString) {
    if (!dateString) return "Just now";
    const now = new Date();
    const postDate = new Date(dateString + (dateString.includes('Z') ? '' : 'Z')); 
    const seconds = Math.floor((now - postDate) / 1000);

    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return postDate.toLocaleDateString();
}

async function loadPosts() {
    try {
        const response = await axios.get(`${API_BASE_URL}/Posts/`);
        const dynamicContainer = document.getElementById('dynamicPosts');
        const currentUserId = localStorage.getItem('nexus_user_id');
        if (!dynamicContainer) return;

        dynamicContainer.innerHTML = '';
        const posts = response.data.reverse();

        for (const post of posts) {
            let displayUsername = "Quantum User";
            try {
                const userRes = await axios.get(`${API_BASE_URL}/Users/${post.user_id}`);
                displayUsername = userRes.data.username || userRes.data.full_name || `User #${post.user_id}`;
            } catch (err) {
                console.error("Could not fetch user for post:", post.id);
            }

            const timeText = timeAgo(post.created_at);

            const deleteBtnHTML = post.user_id == currentUserId 
                ? `<button onclick="handleDelete(${post.id})" style="background: none; border: none; color: #ff4d4d; cursor: pointer; transition: 0.3s;">
                    <i class="fas fa-trash-alt"></i> Delete
                   </button>` 
                : '';

            const postHTML = `
                <div class="post-card" style="border-left: 3px solid #00b3ff; margin-bottom: 20px; background: rgba(0,0,0,0.6); padding: 20px; border-radius: 10px;">
                    <div class="post-header" style="display: flex; align-items: center; margin-bottom: 10px;">
                        <img src="../assets/img/profile.jpg" class="avatar" alt="Profile" style="width: 40px; height: 40px; border-radius: 50%; margin-right: 10px;">
                        <div>
                            <div class="username" style="color: #fff; font-weight: bold;">${displayUsername}</div>
                            <div class="timestamp" style="font-size: 0.8rem; color: #666;">${timeText}</div>
                        </div>
                    </div>
                    <div class="post-content" style="color: #e5e5e5; margin-bottom: 15px;">${post.content}</div>
                    <div class="post-actions" style="display: flex; gap: 20px;">
                        <button style="background: none; border: none; color: #00b3ff; cursor: pointer;"><i class="far fa-heart"></i> 0</button>
                        <button style="background: none; border: none; color: #00b3ff; cursor: pointer;"><i class="far fa-comment"></i> 0</button>
                        ${deleteBtnHTML}
                    </div>
                </div>
            `;
            dynamicContainer.insertAdjacentHTML('beforeend', postHTML);
        }
    } catch (error) {
        console.error("Error loading posts:", error);
    }
}

async function loadProfileData() {
    const userId = localStorage.getItem('nexus_user_id');
    const container = document.getElementById('userPostsContainer');
    if (!userId || !container) return;

    try {
        const userRes = await axios.get(`${API_BASE_URL}/Users/${userId}`);
        document.getElementById('profileName').innerText = userRes.data.username;
        document.getElementById('profileHandle').innerText = `@${userRes.data.username.toLowerCase()}`;

        const postsRes = await axios.get(`${API_BASE_URL}/Posts/`);
        const userPosts = postsRes.data.filter(p => p.user_id == userId).reverse();
        document.getElementById('postCount').innerText = userPosts.length;

        container.innerHTML = userPosts.map(post => `
            <div class="post-card" style="border-left: 3px solid #8c00ff; margin-bottom: 20px; background: rgba(0,0,0,0.6); padding: 20px; border-radius: 10px;">
                <div class="post-header" style="display: flex; align-items: center; margin-bottom: 10px;">
                    <img src="../assets/img/profile.jpg" alt="User Profile" class="avatar" style="width: 40px; height: 40px; border-radius: 50%; margin-right: 10px;">
                    <div>
                        <div class="username" style="color: #fff; font-weight: bold;">${userRes.data.username}</div>
                        <div class="timestamp" style="font-size: 0.8rem; color: #666;">${timeAgo(post.created_at)}</div>
                    </div>
                </div>
                <div class="post-content" style="color: #e5e5e5; margin-bottom: 15px;">${post.content}</div>
                <div class="post-actions" style="display: flex; gap: 20px;">
                    <button style="background: none; border: none; color: #00b3ff; cursor: pointer;"><i class="far fa-heart"></i> 0</button>
                    <button onclick="handleDelete(${post.id})" style="background: none; border: none; color: #ff4d4d; cursor: pointer;">
                        <i class="fas fa-trash-alt"></i> Delete
                    </button>
                </div>
            </div>
        `).join('') || '<p style="color: #666; text-align: center;">No posts yet.</p>';

    } catch (error) {
        console.error("Error loading profile:", error);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    const loginForm = document.getElementById('loginForm');
    if (loginForm) loginForm.addEventListener('submit', handleLogin);

    const signupForm = document.getElementById('signupForm');
    if (signupForm) signupForm.addEventListener('submit', handleSignup);

    const postBtn = document.getElementById('postBtn');
    if (postBtn) postBtn.addEventListener('click', handlePostSubmit);

    if (window.location.pathname.includes('feed.html')) {
        loadPosts();
    }
    if (window.location.pathname.includes('profile.html')) {
        loadProfileData();
    }
});

async function handleDelete(postId) {
    if (!confirm("Delete this post permanently?")) return;

    try {
        await axios.delete(`${API_BASE_URL}/Posts/${postId}`);
        if (window.location.pathname.includes('profile.html')) {
            loadProfileData();
        } else {
            loadPosts();
        }
    } catch (error) {
        console.error("Delete failed:", error);
        alert("Could not delete post. Check if backend is running.");
    }
}
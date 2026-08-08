const API_BASE_URL = 'http://localhost:5000/api';

// Utility: Token operations
function getToken() {
  return localStorage.getItem('jwtToken');
}

function getUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

// 1. Check Protected Route Access
function checkProtectedPage() {
  const token = getToken();
  const currentPath = window.location.pathname;

  if ((currentPath.includes('dashboard.html') || currentPath.includes('create-blog.html')) && !token) {
    alert('Access Denied. Please login to access this page.');
    window.location.href = 'login.html';
  }
}

// 2. User Registration
const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });

    const data = await res.json();
    alert(data.message);
    if (res.ok) window.location.href = 'login.html';
  });
}

// 3. User Login & Token Storage
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('jwtToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      alert('Login Successful!');
      window.location.href = 'dashboard.html';
    } else {
      alert(data.message);
    }
  });
}

// 4. Render Logged-in User's Dashboard Blogs
async function renderDashboardBlogs() {
  const dashboardTable = document.getElementById('dashboard-blog-list');
  const userProfileCard = document.getElementById('user-profile-info');

  if (!dashboardTable) return;

  const user = getUser();
  if (userProfileCard && user) {
    userProfileCard.innerHTML = `<h3>Welcome, ${user.username} 👋</h3><p style="color: #64748b;">${user.email}</p>`;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/blogs/user/my-blogs`, {
      headers: { 'Authorization': `Bearer ${getToken()}` }
    });

    if (res.status === 401 || res.status === 403) {
      logoutUser();
      return;
    }

    const myBlogs = await res.json();
    if (myBlogs.length === 0) {
      dashboardTable.innerHTML = '<tr><td colspan="3" style="text-align: center;">You have not published any blogs yet.</td></tr>';
    } else {
      dashboardTable.innerHTML = myBlogs.map(blog => `
        <tr>
          <td><strong>${blog.title}</strong></td>
          <td>${blog.date}</td>
          <td>
            <button class="btn btn-danger" onclick="deleteUserBlog('${blog.id}')">Delete</button>
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    console.error('Error loading dashboard:', err);
  }
}

// 5. Delete Logged-in User's Blog
async function deleteUserBlog(id) {
  if (!confirm('Are you sure you want to delete this blog?')) return;

  const res = await fetch(`${API_BASE_URL}/blogs/${id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${getToken()}` }
  });

  const data = await res.json();
  alert(data.message);
  if (res.ok) renderDashboardBlogs();
}

// 6. User Logout
function logoutUser() {
  localStorage.removeItem('jwtToken');
  localStorage.removeItem('user');
  alert('Logged out successfully.');
  window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', () => {
  checkProtectedPage();
  renderDashboardBlogs();
});

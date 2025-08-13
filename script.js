// script.js

document.addEventListener('DOMContentLoaded', () => {
    const postFeed = document.getElementById('post-feed');
    const createPostBtn = document.getElementById('createPostBtn');
    const modal = document.getElementById('createPostModal');
    const closeModalBtn = document.querySelector('.close-btn');
    const submitPostBtn = document.getElementById('submitPostBtn');
    const postContent = document.getElementById('postContent');

    const API_URL = 'http://localhost:3000/api';
    // For demonstration, we'll hardcode the current user. In a real app, this would come from a login system.
    const CURRENT_USER_ID = 1; // Represents user 'Alice'

    // --- Modal Logic ---
    createPostBtn.addEventListener('click', () => {
        modal.style.display = 'flex';
    });

    closeModalBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    window.addEventListener('click', (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    });

    // --- API Functions ---

    // Fetch and render all posts
    const fetchPosts = async () => {
        try {
            const response = await fetch(`${API_URL}/posts`);
            const posts = await response.json();
            renderPosts(posts);
        } catch (error) {
            console.error('Error fetching posts:', error);
        }
    };

    // Render posts to the DOM
    const renderPosts = (posts) => {
        postFeed.innerHTML = ''; // Clear existing posts
        posts.forEach(post => {
            const postElement = document.createElement('div');
            postElement.className = 'post-card';
            postElement.dataset.postId = post.id;

            // Handle comments, which are concatenated with '|||'
            let commentsHtml = '';
            if (post.comments_text && post.comments_authors) {
                const commentsText = post.comments_text.split('|||');
                const commentsAuthors = post.comments_authors.split('|||');
                commentsHtml = commentsText.map((text, index) => `
                    <div class="comment">
                        <strong>${commentsAuthors[index]}</strong>
                        <span>${text}</span>
                    </div>
                `).join('');
            }

            postElement.innerHTML = `
                <div class="post-header">
                    <div class="profile-icon">${post.author.charAt(0).toUpperCase()}</div>
                    <div class="post-author">${post.author}</div>
                    ${post.author_id !== CURRENT_USER_ID ? `<button class="follow-btn" data-user-id="${post.author_id}">Follow</button>` : ''}
                </div>
                <div class="post-content">${post.content}</div>
                <div class="post-actions">
                    <button class="like-btn">Like</button>
                    <span class="likes-count">${post.likes_count} Likes</span>
                </div>
                <div class="comments-section">
                    ${commentsHtml}
                    <div class="comment-input-container">
                        <input type="text" class="comment-input" placeholder="Write a comment...">
                    </div>
                </div>
            `;
            postFeed.appendChild(postElement);
        });
    };

    // Handle post submission
    submitPostBtn.addEventListener('click', async () => {
        const content = postContent.value.trim();
        if (!content) return;

        try {
            await fetch(`${API_URL}/posts`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: CURRENT_USER_ID, content: content })
            });
            postContent.value = '';
            modal.style.display = 'none';
            fetchPosts(); // Refresh feed
        } catch (error) {
            console.error('Error creating post:', error);
        }
    });

    // --- Event Delegation for Dynamic Content (Likes, Comments, Follows) ---
    postFeed.addEventListener('click', async (event) => {
        const target = event.target;
        const postCard = target.closest('.post-card');
        if (!postCard) return;
        const postId = postCard.dataset.postId;

        // Like button
        if (target.classList.contains('like-btn')) {
            try {
                const response = await fetch(`${API_URL}/posts/${postId}/like`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: CURRENT_USER_ID })
                });
                const { likes_count } = await response.json();
                postCard.querySelector('.likes-count').textContent = `${likes_count} Likes`;
                target.classList.toggle('liked'); // Visual feedback
            } catch (error) {
                console.error('Error liking post:', error);
            }
        }

        // Follow button
        if (target.classList.contains('follow-btn')) {
            const userIdToFollow = target.dataset.userId;
            try {
                await fetch(`${API_URL}/users/${userIdToFollow}/follow`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ currentUserId: CURRENT_USER_ID })
                });
                target.textContent = target.textContent === 'Follow' ? 'Following' : 'Follow';
            } catch (error) {
                console.error('Error following user:', error);
            }
        }
    });

    // Handle comment submission via Enter key
    // --- Event Delegation for Dynamic Content (Likes, Comments, Follows) ---
postFeed.addEventListener('click', async (event) => {
    const target = event.target;
    const postCard = target.closest('.post-card');
    if (!postCard) return;
    const postId = postCard.dataset.postId;

    // Like button logic (already exists)
    if (target.classList.contains('like-btn')) {
        try {
            const response = await fetch(`${API_URL}/posts/${postId}/like`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: CURRENT_USER_ID })
            });
            const { likes_count } = await response.json();
            postCard.querySelector('.likes-count').textContent = `${likes_count} Likes`;
            target.classList.toggle('liked'); // Visual feedback
        } catch (error) {
            console.error('Error liking post:', error);
        }
    }

    // --- ADD THIS NEW BLOCK FOR THE FOLLOW BUTTON ---
    if (target.classList.contains('follow-btn')) {
        const userIdToFollow = target.dataset.userId;
        try {
            await fetch(`${API_URL}/users/${userIdToFollow}/follow`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentUserId: CURRENT_USER_ID })
            });
            // Toggle the button text for immediate feedback
            target.textContent = target.textContent === 'Follow' ? 'Following' : 'Follow';
        } catch (error) {
            console.error('Error following user:', error);
        }
    }
    // --- END OF NEW BLOCK ---
});

    // Initial load
    fetchPosts();
});

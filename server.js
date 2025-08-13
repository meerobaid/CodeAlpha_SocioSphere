// server.js (with debugging)

// 1. Import Dependencies
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const path = require('path');

// 2. Initialize Express App
const app = express();
const PORT = process.env.PORT || 3000;

// 3. Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// 4. Database Connection Pool
//    !!! IMPORTANT: Replace with your actual MySQL credentials !!!
const dbPool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'obaidashraf', // <-- CHANGE THIS
    database: 'social_media_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Check DB connection on startup
dbPool.getConnection()
    .then(conn => {
        console.log('✅ Successfully connected to the MySQL database.');
        conn.release();
    })
    .catch(err => {
        console.error('❌ Error connecting to MySQL:', err.stack);
    });

// 5. API Routes (with logging)
try {
    console.log("Registering route 1: POST /api/users/:userId/follow");
    app.post('/api/users/:userId/follow', async (req, res) => {
        const { currentUserId } = req.body;
        const followingId = req.params.userId;
        try {
            const [rows] = await dbPool.execute('SELECT * FROM followers WHERE follower_id = ? AND following_id = ?', [currentUserId, followingId]);
            if (rows.length > 0) {
                await dbPool.execute('DELETE FROM followers WHERE follower_id = ? AND following_id = ?', [currentUserId, followingId]);
                res.status(200).json({ message: 'User unfollowed.' });
            } else {
                await dbPool.execute('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)', [currentUserId, followingId]);
                res.status(200).json({ message: 'User followed.' });
            }
        } catch (error) { res.status(500).json({ message: error.message }); }
    });

    console.log("Registering route 2: GET /api/posts");
    app.get('/api/posts', async (req, res) => {
        try {
            const query = `
                SELECT
                    p.id, p.content, p.created_at, u.username AS author, u.id AS author_id,
                    (SELECT COUNT(*) FROM likes WHERE post_id = p.id) AS likes_count,
                    (SELECT GROUP_CONCAT(c.content ORDER BY c.created_at SEPARATOR '|||') FROM comments c WHERE c.post_id = p.id) AS comments_text,
                    (SELECT GROUP_CONCAT(cu.username ORDER BY c.created_at SEPARATOR '|||') FROM comments c JOIN users cu ON c.user_id = cu.id WHERE c.post_id = p.id) AS comments_authors
                FROM posts p JOIN users u ON p.user_id = u.id
                ORDER BY p.created_at DESC;
            `;
            const [posts] = await dbPool.execute(query);
            res.json(posts);
        } catch (error) { res.status(500).json({ message: error.message }); }
    });

    console.log("Registering route 3: POST /api/posts");
    app.post('/api/posts', async (req, res) => {
        const { userId, content } = req.body;
        try {
            const [result] = await dbPool.execute('INSERT INTO posts (user_id, content) VALUES (?, ?)', [userId, content]);
            res.status(201).json({ id: result.insertId, message: 'Post created.' });
        } catch (error) { res.status(500).json({ message: error.message }); }
    });

    console.log("Registering route 4: POST /api/posts/:postId/like");
    // --- Like & Comment Routes ---

// CORRECTED Like Route
app.post('/api/posts/:postId/like', async (req, res) => {
    const { userId } = req.body;
    const postId = req.params.postId;
    try {
        const [rows] = await dbPool.execute('SELECT * FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
        if (rows.length > 0) {
            // Unlike
            await dbPool.execute('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
        } else {
            // Like
            await dbPool.execute('INSERT INTO likes (user_id, post_id) VALUES (?, ?)', [userId, postId]);
        }
        // This query is now more robust and will always work
        const [countResult] = await dbPool.execute('SELECT COUNT(*) as likes_count FROM likes WHERE post_id = ?', [postId]);
        const likes_count = countResult[0].likes_count;

        res.status(200).json({ likes_count: likes_count });
    } catch (error) {
        console.error('Like/Unlike Error:', error); // Added logging for better debugging
        res.status(500).json({ message: 'An error occurred while liking/unliking the post.' });
    }
});

// CORRECTED Comment Route
app.post('/api/posts/:postId/comments', async (req, res) => {
    const { userId, content } = req.body;
    const postId = req.params.postId;
    try {
        const [result] = await dbPool.execute('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)', [postId, userId, content]);
        // We now fetch the comment we just created to send it back
        const [[newComment]] = await dbPool.execute(
            'SELECT c.content, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?',
            [result.insertId]
        );
        res.status(201).json(newComment);
    } catch (error) {
        console.error('Add Comment Error:', error); // Added logging
        res.status(500).json({ message: 'An error occurred while adding the comment.' });
    }
});

    console.log("Registering route 6: GET *");
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, 'index.html'));
    });

    console.log("All routes registered successfully.");

} catch (e) {
    console.error("CRITICAL ERROR DURING ROUTE REGISTRATION:", e);
}

// 6. Start Server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
});

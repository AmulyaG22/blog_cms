const mongoose = require('mongoose');
require('dotenv').config();

async function listPosts() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/sustainable_blog_cms', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Get the Post model
    const Post = require('./backend/models/Post');

    // Find all posts
    const posts = await Post.find({}, 'title slug').lean();
    
    if (posts.length === 0) {
      console.log('No posts found in the database.');
    } else {
      console.log('Posts in the database:');
      posts.forEach((post, index) => {
        console.log(`${index + 1}. Title: ${post.title}`);
        console.log(`   Slug: ${post.slug}`);
        console.log(`   URL: http://localhost:3000/post/${post.slug}`);
        console.log('---');
      });
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    // Close the connection
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
    process.exit(0);
  }
}

listPosts();

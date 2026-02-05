require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { CATEGORIES, SDG_GOALS } = require('./constants');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sustainable_blog_cms';

async function connectDB() {
  await mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
}

async function clearDB() {
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    Comment.deleteMany({}),
  ]);
}

async function seed() {
  try {
    console.log('Connecting to MongoDB...');
    await connectDB();
    console.log('Connected. Clearing existing data...');
    await clearDB();

    // Create users
    const passwordHash = await bcrypt.hash('Password123', 12);
    const [alice, bob] = await User.insertMany([
      {
        username: 'alice',
        email: 'alice@example.com',
        password: passwordHash,
        firstName: 'Alice',
        lastName: 'Green',
        bio: 'Environmental educator and sustainability advocate.',
        role: 'admin'
      },
      {
        username: 'bob',
        email: 'bob@example.com',
        password: passwordHash,
        firstName: 'Bob',
        lastName: 'Health',
        bio: 'Community health worker focused on SDG goals.',
        role: 'user'
      }
    ]);

    // Create posts
    const posts = await Post.insertMany([
      {
        title: 'Quality Education: Empowering Communities through Open Learning',
        content: 'Access to quality education is the foundation for sustainable development. In this post, we explore community-driven approaches to open learning, including local knowledge hubs, digital resources, and peer mentorship models that foster lifelong learning and equitable access...'.repeat(5),
        author: alice._id,
        categories: ['Education', 'Community'],
        tags: ['education', 'open-learning', 'community'],
        sdgGoals: ['Quality Education'],
        status: 'published',
        isHighlighted: true
      },
      {
        title: 'Climate Action at Home: Practical Steps for Everyday Impact',
        content: 'Climate action starts at home. Small, consistent steps such as reducing waste, conserving energy, and supporting sustainable products can make a large collective difference. This guide outlines practical actions and tools...'.repeat(5),
        author: alice._id,
        categories: ['Environment', 'Sustainability'],
        tags: ['climate', 'energy', 'waste-reduction'],
        sdgGoals: ['Climate Action'],
        status: 'published',
        isHighlighted: true
      },
      {
        title: 'Community Health: Bridging Gaps with Preventive Care',
        content: 'Preventive healthcare reduces the burden on communities by addressing health issues early. We discuss outreach strategies, affordable screenings, and partnerships with local organizations to improve outcomes...'.repeat(5),
        author: bob._id,
        categories: ['Health', 'Community'],
        tags: ['health', 'preventive-care', 'community'],
        sdgGoals: ['Good Health and Well-being'],
        status: 'published',
        isHighlighted: false
      }
    ]);

    // Create comments
    await Comment.insertMany([
      {
        content: 'Fantastic insights! Open learning changed our local school.',
        author: bob._id,
        post: posts[0]._id
      },
      {
        content: 'We started a neighborhood composting program—thanks for the tips!',
        author: alice._id,
        post: posts[1]._id
      },
      {
        content: 'Preventive care saves lives. Great summary!',
        author: alice._id,
        post: posts[2]._id
      }
    ]);

    console.log('Seed data successfully inserted.');
    console.log('Users: alice@example.com / Password123, bob@example.com / Password123');
  } catch (err) {
    console.error('Seeding error:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

if (require.main === module) {
  seed();
}

module.exports = seed;

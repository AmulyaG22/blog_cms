const express = require('express');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const SDG = require('../models/SDG');
const AnalyticsEvent = require('../models/AnalyticsEvent');
const { authenticateToken, optionalAuth, requireModerator } = require('../middleware/auth');
const { validatePost, validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// @route   GET /api/posts
// @desc    Get all published posts with pagination and filtering
// @access  Public
router.get('/', validatePagination, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    // Build query
    let query = { status: 'published' };
    
    // Filter by category
    if (req.query.category) {
      query.categories = { $in: [req.query.category] };
    }
    
    // Filter by tag
    if (req.query.tag) {
      query.tags = { $in: [req.query.tag] };
    }
    
    // Filter by SDG goal
    if (req.query.sdg) {
      // Support both legacy names in sdgGoals and new slug array sdgs
      query.$or = [
        { sdgs: { $in: [req.query.sdg] } },
        { sdgGoals: { $in: [req.query.sdg] } }
      ];
    }
    
    // Search in title and content
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { content: { $regex: req.query.search, $options: 'i' } },
        { tags: { $in: [new RegExp(req.query.search, 'i')] } }
      ];
    }
    
    // Sort options
    let sort = { publishedAt: -1 }; // Default: newest first
    if (req.query.sort) {
      switch (req.query.sort) {
        case 'title':
          sort = { title: 1 };
          break;
        case '-title':
          sort = { title: -1 };
          break;
        case 'views':
          sort = { views: 1 };
          break;
        case '-views':
          sort = { views: -1 };
          break;
        case 'createdAt':
          sort = { createdAt: 1 };
          break;
        case '-createdAt':
          sort = { createdAt: -1 };
          break;
      }
    }
    
    const posts = await Post.find(query)
      .populate('author', 'username firstName lastName avatar')
      .select('-content') // Exclude full content for list view
      .sort(sort)
      .skip(skip)
      .limit(limit);
    
    const total = await Post.countDocuments(query);
    
    res.json({
      success: true,
      data: {
        posts,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalPosts: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching posts'
    });
  }
});

// @route   GET /api/posts/featured
// @desc    Get featured/highlighted posts
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const posts = await Post.find({ 
      status: 'published', 
      isHighlighted: true 
    })
      .populate('author', 'username firstName lastName avatar')
      .select('-content')
      .sort({ publishedAt: -1 })
      .limit(5);
    
    res.json({
      success: true,
      data: { posts }
    });
  } catch (error) {
    console.error('Get featured posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching featured posts'
    });
  }
});

// @route   GET /api/posts/categories
// @desc    Get all available categories with post counts
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const categories = await Post.aggregate([
      { $match: { status: 'published' } },
      { $unwind: '$categories' },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    res.json({
      success: true,
      data: { categories }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching categories'
    });
  }
});

// @route   GET /api/posts/tags
// @desc    Get all available tags with post counts
// @access  Public
router.get('/tags', async (req, res) => {
  try {
    const tags = await Post.aggregate([
      { $match: { status: 'published' } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 50 }
    ]);
    
    res.json({
      success: true,
      data: { tags }
    });
  } catch (error) {
    console.error('Get tags error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching tags'
    });
  }
});

// @route   GET /api/posts/:id
// @desc    Get single post by ID
// @access  Public
router.get('/:id', validateObjectId('id'), optionalAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username firstName lastName avatar bio')
      .populate({
        path: 'comments',
        populate: {
          path: 'author',
          select: 'username firstName lastName avatar'
        }
      });
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    
    // Only allow viewing published posts or own drafts
    if (post.status !== 'published' && 
        (!req.user || post.author._id.toString() !== req.user._id.toString())) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    
    // Increment view count and log analytics (only for published posts)
    if (post.status === 'published') {
      post.views += 1;
      await post.save();
      const sdgSlugs = (post.sdgs && post.sdgs.length)
        ? post.sdgs
        : (post.sdgGoals || []).map(name => name
            .toLowerCase()
            .replace(/[^\w ]+/g, '')
            .replace(/ +/g, '-'));
      await AnalyticsEvent.create({ type: 'view', postId: post._id, userId: req.user?._id, sdgs: sdgSlugs });
    }
    
    res.json({
      success: true,
      data: { post }
    });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching post'
    });
  }
});

// @route   GET /api/posts/slug/:slug
// @desc    Get single post by slug
// @access  Public
router.get('/slug/:slug', optionalAuth, async (req, res) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug })
      .populate('author', 'username firstName lastName avatar bio');
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    
    // Only allow viewing published posts or own drafts
    if (post.status !== 'published' && 
        (!req.user || post.author._id.toString() !== req.user._id.toString())) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    
    // Increment view count (only for published posts)
    if (post.status === 'published') {
      post.views += 1;
      await post.save();
    }
    
    res.json({
      success: true,
      data: { post }
    });
  } catch (error) {
    console.error('Get post by slug error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching post'
    });
  }
});

// @route   POST /api/posts
// @desc    Create new post
// @access  Private
router.post('/', authenticateToken, validatePost, async (req, res) => {
  try {
    const postData = {
      ...req.body,
      author: req.user._id
    };

    // Map coverUrl to existing featuredImage for backward compatibility
    if (postData.coverUrl && !postData.featuredImage) {
      postData.featuredImage = postData.coverUrl;
    }

    // Validate SDG slugs if provided
    if (postData.sdgs && Array.isArray(postData.sdgs)) {
      const slugs = [...new Set(postData.sdgs.map(s => String(s).toLowerCase()))];
      const found = await SDG.find({ slug: { $in: slugs } }).select('slug');
      const foundSlugs = new Set(found.map(s => s.slug));
      const missing = slugs.filter(s => !foundSlugs.has(s));
      if (missing.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid SDG slugs provided',
          errors: missing.map(s => ({ param: 'sdgs', msg: `Unknown SDG: ${s}` }))
        });
      }
      postData.sdgs = slugs;
    } else if (!postData.sdgs && Array.isArray(postData.sdgGoals) && postData.sdgGoals.length) {
      // Derive slugs from legacy sdgGoals names
      const slugs = [...new Set(postData.sdgGoals.map(name => String(name)
        .toLowerCase()
        .replace(/[^\w ]+/g, '')
        .replace(/ +/g, '-')))]
      const found = await SDG.find({ slug: { $in: slugs } }).select('slug');
      const foundSlugs = new Set(found.map(s => s.slug));
      postData.sdgs = slugs.filter(s => foundSlugs.has(s));
    }
    
    // If no featured image provided, try to extract first inline image from content
    if (!postData.featuredImage && typeof postData.content === 'string') {
      const m = postData.content.match(/<img[^>]*\ssrc=["']([^"']+)["'][^>]*>/i);
      if (m && m[1]) {
        postData.featuredImage = m[1];
      }
    }
    console.log('Creating post with featuredImage:', postData.featuredImage, 'sdgs:', postData.sdgs);
    const post = new Post(postData);
    await post.save();
    console.log('Saved post id:', post._id.toString(), 'featuredImage:', post.featuredImage);
    
    const populatedPost = await Post.findById(post._id)
      .populate('author', 'username firstName lastName avatar');
    
    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      data: { post: populatedPost }
    });
  } catch (error) {
    console.error('Create post error:', error);
    // Handle duplicate slug/title (unique index) errors
    if (error && (error.code === 11000 || error.name === 'MongoServerError')) {
      const field = error.keyPattern ? Object.keys(error.keyPattern)[0] : 'slug';
      return res.status(400).json({
        success: false,
        message: `Duplicate ${field}. Try a different title.`,
        errors: [{ param: field, msg: 'Duplicate value' }]
      });
    }
    // Handle Mongoose validation errors
    if (error && error.name === 'ValidationError') {
      const errors = Object.values(error.errors || {}).map(e => ({ param: e.path, msg: e.message }));
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while creating post'
    });
  }
});

// @route   PUT /api/posts/:id
// @desc    Update post
// @access  Private (Author or Admin)
router.put('/:id', authenticateToken, validateObjectId('id'), validatePost, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    
    // Check if user is author or admin
    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this post'
      });
    }
    
    // Update post
    const updates = { ...req.body };

    // Map coverUrl to featuredImage
    if (updates.coverUrl && !updates.featuredImage) {
      updates.featuredImage = updates.coverUrl;
    }

    // Validate SDG slugs if provided
    if (updates.sdgs && Array.isArray(updates.sdgs)) {
      const slugs = [...new Set(updates.sdgs.map(s => String(s).toLowerCase()))];
      const found = await SDG.find({ slug: { $in: slugs } }).select('slug');
      const foundSlugs = new Set(found.map(s => s.slug));
      const missing = slugs.filter(s => !foundSlugs.has(s));
      if (missing.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid SDG slugs provided',
          errors: missing.map(s => ({ param: 'sdgs', msg: `Unknown SDG: ${s}` }))
        });
      }
      updates.sdgs = slugs;
    } else if (!updates.sdgs && Array.isArray(updates.sdgGoals) && updates.sdgGoals.length) {
      // Derive slugs from legacy sdgGoals names
      const slugs = [...new Set(updates.sdgGoals.map(name => String(name)
        .toLowerCase()
        .replace(/[^\w ]+/g, '')
        .replace(/ +/g, '-')))]
      const found = await SDG.find({ slug: { $in: slugs } }).select('slug');
      const foundSlugs = new Set(found.map(s => s.slug));
      updates.sdgs = slugs.filter(s => foundSlugs.has(s));
    }

    Object.assign(post, updates);
    await post.save();
    
    const updatedPost = await Post.findById(post._id)
      .populate('author', 'username firstName lastName avatar');
    
    res.json({
      success: true,
      message: 'Post updated successfully',
      data: { post: updatedPost }
    });
  } catch (error) {
    console.error('Update post error:', error);
    if (error && (error.code === 11000 || error.name === 'MongoServerError')) {
      const field = error.keyPattern ? Object.keys(error.keyPattern)[0] : 'slug';
      return res.status(400).json({
        success: false,
        message: `Duplicate ${field}. Try a different title.`,
        errors: [{ param: field, msg: 'Duplicate value' }]
      });
    }
    if (error && error.name === 'ValidationError') {
      const errors = Object.values(error.errors || {}).map(e => ({ param: e.path, msg: e.message }));
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }
    res.status(500).json({
      success: false,
      message: 'Server error while updating post'
    });
  }
});

// @route   DELETE /api/posts/:id
// @desc    Delete post
// @access  Private (Author or Admin)
router.delete('/:id', authenticateToken, validateObjectId('id'), async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    
    // Check if user is author or admin
    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this post'
      });
    }
    
    // Delete associated comments
    await Comment.deleteMany({ post: post._id });
    
    // Delete post
    await Post.findByIdAndDelete(req.params.id);
    
    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting post'
    });
  }
});

// @route   POST /api/posts/:id/like
// @desc    Like/unlike a post
// @access  Private
router.post('/:id/like', authenticateToken, validateObjectId('id'), async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    
    const existingLike = post.likes.find(
      like => like.user.toString() === req.user._id.toString()
    );
    
    if (existingLike) {
      // Unlike
      post.likes = post.likes.filter(
        like => like.user.toString() !== req.user._id.toString()
      );
    } else {
      // Like
      post.likes.push({ user: req.user._id });
    }
    
    await post.save();
    
    res.json({
      success: true,
      message: existingLike ? 'Post unliked' : 'Post liked',
      data: { 
        liked: !existingLike,
        likeCount: post.likes.length 
      }
    });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while liking post'
    });
  }
});

// @route   GET /api/posts/user/:userId
// @desc    Get posts by user
// @access  Public
router.get('/user/:userId', validateObjectId('userId'), validatePagination, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const posts = await Post.find({ 
      author: req.params.userId,
      status: 'published'
    })
      .populate('author', 'username firstName lastName avatar')
      .select('-content')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit);
    
    const total = await Post.countDocuments({ 
      author: req.params.userId,
      status: 'published'
    });
    
    res.json({
      success: true,
      data: {
        posts,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalPosts: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching user posts'
    });
  }
});

module.exports = router;

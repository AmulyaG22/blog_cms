const express = require('express');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { authenticateToken } = require('../middleware/auth');
const { validateComment, validateObjectId, validatePagination } = require('../middleware/validation');

const router = express.Router();

// @route   GET /api/comments/post/:postId
// @desc    Get comments for a post (paginated, newest first)
// @access  Public
router.get('/post/:postId', validateObjectId('postId'), validatePagination, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const comments = await Comment.find({ post: req.params.postId, status: 'active' })
      .populate('author', 'username firstName lastName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Comment.countDocuments({ post: req.params.postId, status: 'active' });

    res.json({
      success: true,
      data: {
        comments,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalComments: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching comments' });
  }
});

// @route   POST /api/comments/:postId
// @desc    Create a new comment for a post
// @access  Private
router.post('/:postId', authenticateToken, validateObjectId('postId'), validateComment, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const { content, parentComment } = req.body;

    const comment = new Comment({
      content,
      author: req.user._id,
      post: post._id,
      parentComment: parentComment || null
    });

    await comment.save();

    // If it's a reply, update parent comment
    if (parentComment) {
      await Comment.findByIdAndUpdate(parentComment, { $push: { replies: comment._id } });
    }

    const populated = await Comment.findById(comment._id)
      .populate('author', 'username firstName lastName avatar');

    res.status(201).json({ success: true, message: 'Comment added', data: { comment: populated } });
  } catch (error) {
    console.error('Create comment error:', error);
    res.status(500).json({ success: false, message: 'Server error while creating comment' });
  }
});

// @route   PUT /api/comments/:id
// @desc    Update a comment (author or admin)
// @access  Private
router.put('/:id', authenticateToken, validateObjectId('id'), validateComment, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this comment' });
    }

    comment.content = req.body.content;
    await comment.save();

    const populated = await Comment.findById(comment._id)
      .populate('author', 'username firstName lastName avatar');

    res.json({ success: true, message: 'Comment updated', data: { comment: populated } });
  } catch (error) {
    console.error('Update comment error:', error);
    res.status(500).json({ success: false, message: 'Server error while updating comment' });
  }
});

// @route   DELETE /api/comments/:id
// @desc    Delete a comment (author or admin)
// @access  Private
router.delete('/:id', authenticateToken, validateObjectId('id'), async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this comment' });
    }

    // Remove reference from parent comment if applicable
    if (comment.parentComment) {
      await Comment.findByIdAndUpdate(comment.parentComment, { $pull: { replies: comment._id } });
    }

    // Optionally delete replies or set status hidden; here we'll soft delete via status
    comment.status = 'hidden';
    await comment.save();

    res.json({ success: true, message: 'Comment deleted' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ success: false, message: 'Server error while deleting comment' });
  }
});

// @route   POST /api/comments/:id/like
// @desc    Like/unlike a comment
// @access  Private
router.post('/:id/like', authenticateToken, validateObjectId('id'), async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    const existingLike = comment.likes.find(like => like.user.toString() === req.user._id.toString());
    if (existingLike) {
      comment.likes = comment.likes.filter(like => like.user.toString() !== req.user._id.toString());
    } else {
      comment.likes.push({ user: req.user._id });
    }

    await comment.save();

    res.json({ success: true, message: existingLike ? 'Comment unliked' : 'Comment liked', data: { likeCount: comment.likes.length, liked: !existingLike } });
  } catch (error) {
    console.error('Like comment error:', error);
    res.status(500).json({ success: false, message: 'Server error while liking comment' });
  }
});

module.exports = router;

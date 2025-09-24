const mongoose = require('mongoose');

const analyticsEventSchema = new mongoose.Schema({
  type: { type: String, enum: ['view', 'like', 'bookmark'], required: true },
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sdgs: [{ type: String, lowercase: true, trim: true }], // sdg slugs
  createdAt: { type: Date, default: Date.now },
}, { timestamps: false });

analyticsEventSchema.index({ type: 1, createdAt: -1 });
analyticsEventSchema.index({ sdgs: 1, createdAt: -1 });
analyticsEventSchema.index({ postId: 1, createdAt: -1 });

module.exports = mongoose.model('AnalyticsEvent', analyticsEventSchema);

const mongoose = require('mongoose');

const sdgSchema = new mongoose.Schema({
  id: {
    type: Number,
    required: true,
    unique: true,
    min: 1,
    max: 17,
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  iconUrl: {
    type: String,
    default: '',
  },
}, { timestamps: true });

sdgSchema.index({ id: 1 }, { unique: true });
sdgSchema.index({ slug: 1 }, { unique: true });

module.exports = mongoose.model('SDG', sdgSchema);

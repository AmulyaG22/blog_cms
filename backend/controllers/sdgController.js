const SDG = require('../models/SDG');
const Post = require('../models/Post');

// GET /api/sdgs
async function listSdgs(req, res) {
  try {
    const sdgs = await SDG.find().sort({ id: 1 });
    res.json({ success: true, data: { sdgs } });
  } catch (err) {
    console.error('List SDGs error:', err);
    res.status(500).json({ success: false, message: 'Server error while fetching SDGs' });
  }
}

// GET /api/sdgs/:slug
async function getSdg(req, res) {
  try {
    const { slug } = req.params;
    const sdg = await SDG.findOne({ slug });
    if (!sdg) {
      return res.status(404).json({ success: false, message: 'SDG not found' });
    }

    // Fetch posts tagged with this SDG (published only)
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      Post.find({ status: 'published', sdgs: { $in: [slug] } })
        .populate('author', 'username firstName lastName avatar')
        .select('-content')
        .sort({ publishedAt: -1 })
        .skip(skip)
        .limit(limit),
      Post.countDocuments({ status: 'published', sdgs: { $in: [slug] } })
    ]);

    res.json({
      success: true,
      data: {
        sdg,
        posts,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalPosts: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1,
        },
      },
    });
  } catch (err) {
    console.error('Get SDG error:', err);
    res.status(500).json({ success: false, message: 'Server error while fetching SDG' });
  }
}

// POST /api/sdgs/seed (admin only)
async function seedSdgs(req, res) {
  try {
    const canonical = [
      { id: 1, slug: 'no-poverty', title: 'No Poverty' },
      { id: 2, slug: 'zero-hunger', title: 'Zero Hunger' },
      { id: 3, slug: 'good-health-and-well-being', title: 'Good Health and Well-being' },
      { id: 4, slug: 'quality-education', title: 'Quality Education' },
      { id: 5, slug: 'gender-equality', title: 'Gender Equality' },
      { id: 6, slug: 'clean-water-and-sanitation', title: 'Clean Water and Sanitation' },
      { id: 7, slug: 'affordable-and-clean-energy', title: 'Affordable and Clean Energy' },
      { id: 8, slug: 'decent-work-and-economic-growth', title: 'Decent Work and Economic Growth' },
      { id: 9, slug: 'industry-innovation-and-infrastructure', title: 'Industry Innovation and Infrastructure' },
      { id: 10, slug: 'reduced-inequalities', title: 'Reduced Inequalities' },
      { id: 11, slug: 'sustainable-cities-and-communities', title: 'Sustainable Cities and Communities' },
      { id: 12, slug: 'responsible-consumption-and-production', title: 'Responsible Consumption and Production' },
      { id: 13, slug: 'climate-action', title: 'Climate Action' },
      { id: 14, slug: 'life-below-water', title: 'Life Below Water' },
      { id: 15, slug: 'life-on-land', title: 'Life on Land' },
      { id: 16, slug: 'peace-justice-and-strong-institutions', title: 'Peace Justice and Strong Institutions' },
      { id: 17, slug: 'partnerships-for-the-goals', title: 'Partnerships for the Goals' },
    ].map((s) => ({ ...s, description: '', iconUrl: '' }));

    for (const sdg of canonical) {
      await SDG.updateOne({ id: sdg.id }, { $set: sdg }, { upsert: true });
    }

    const sdgs = await SDG.find().sort({ id: 1 });
    res.status(201).json({ success: true, message: 'SDGs seeded', data: { sdgs } });
  } catch (err) {
    console.error('Seed SDGs error:', err);
    res.status(500).json({ success: false, message: 'Server error while seeding SDGs' });
  }
}

module.exports = { listSdgs, getSdg, seedSdgs };

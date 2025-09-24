const AnalyticsEvent = require('../models/AnalyticsEvent');
const Post = require('../models/Post');

// GET /api/analytics/sdg-overview?days=30
async function sdgOverview(req, res) {
  try {
    const days = Math.max(1, Math.min(365, parseInt(req.query.days) || 30));
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Aggregate events per SDG slug
    const eventsAgg = await AnalyticsEvent.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $unwind: '$sdgs' },
      { $group: { _id: { sdg: '$sdgs', type: '$type' }, count: { $sum: 1 } } },
      { $group: {
          _id: '$_id.sdg',
          counts: { $push: { k: '$_id.type', v: '$count' } },
        }
      },
      { $project: {
          sdg: '$_id',
          _id: 0,
          metrics: { $arrayToObject: '$counts' }
        }
      },
    ]);

    // Posts count per SDG
    const postsAgg = await Post.aggregate([
      { $match: { status: 'published' } },
      { $unwind: '$sdgs' },
      { $group: { _id: '$sdgs', postsCount: { $sum: 1 } } },
      { $project: { sdg: '$_id', postsCount: 1, _id: 0 } },
    ]);

    const bySdg = new Map();
    for (const e of eventsAgg) {
      bySdg.set(e.sdg, { sdg: e.sdg, views: 0, likes: 0, bookmarks: 0, postsCount: 0, ...e.metrics });
    }
    for (const p of postsAgg) {
      const cur = bySdg.get(p.sdg) || { sdg: p.sdg, views: 0, likes: 0, bookmarks: 0, postsCount: 0 };
      cur.postsCount = p.postsCount;
      bySdg.set(p.sdg, cur);
    }

    const data = Array.from(bySdg.values()).map(d => ({
      sdg: d.sdg,
      views: d.view || d.views || 0,
      likes: d.like || d.likes || 0,
      bookmarks: d.bookmark || d.bookmarks || 0,
      postsCount: d.postsCount || 0,
    }));

    res.json({ success: true, data: { since, days, perSdg: data } });
  } catch (err) {
    console.error('sdgOverview error:', err);
    res.status(500).json({ success: false, message: 'Server error while aggregating analytics' });
  }
}

module.exports = { sdgOverview };

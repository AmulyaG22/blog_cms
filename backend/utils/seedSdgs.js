require('dotenv').config();
const mongoose = require('mongoose');
const SDG = require('../models/SDG');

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

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/sustainable_blog_cms';
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    for (const sdg of canonical) {
      await SDG.updateOne({ id: sdg.id }, { $set: sdg }, { upsert: true });
    }
    console.log('Seeded canonical SDGs (17).');
  } catch (err) {
    console.error('Failed seeding SDGs:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) run();

module.exports = run;

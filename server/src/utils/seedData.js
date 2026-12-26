const Competitor = require('../models/Competitor');
const Advertisement = require('../models/Advertisement');
const Project = require('../models/Project');
const analysisClient = require('../services/analysisClient');
const { logActivity } = require('./activityLogger');

const SAMPLE_COMPETITORS = [
  {
    name: 'NovaCloud',
    industry: 'Cloud SaaS',
    website: 'https://example.com/novacloud',
    description: 'Automated cloud cost optimization and FinOps observability platform for engineering teams.',
    positioningStatement: 'Enterprise-grade cloud savings with SOC 2 security and zero downtime.',
    primaryPlatforms: ['LinkedIn', 'Google Search', 'YouTube'],
    brandColor: '#2563EB',
    tags: ['B2B', 'SaaS', 'FinOps'],
  },
  {
    name: 'LuminaFit',
    industry: 'Wearables & Fitness',
    website: 'https://example.com/luminafit',
    description: 'Smart fitness trackers and AI-guided sleep & recovery coaching for active lifestyles.',
    positioningStatement: 'Affordable flagship wellness hardware built for everyday athletes.',
    primaryPlatforms: ['Instagram', 'YouTube', 'Meta (Facebook)'],
    brandColor: '#7C3AED',
    tags: ['D2C', 'Hardware', 'Wellness'],
  },
  {
    name: 'PulsePay',
    industry: 'Fintech',
    website: 'https://example.com/pulsepay',
    description: 'Instant global payouts and zero-hidden-fee business banking for startups and freelancers.',
    positioningStatement: 'Modern transparent alternative to slow legacy business banks.',
    primaryPlatforms: ['Google Search', 'LinkedIn', 'Meta (Facebook)'],
    brandColor: '#0EA5E9',
    tags: ['Fintech', 'SMB', 'Payments'],
  },
  {
    name: 'EcoStride',
    industry: 'Sustainable Apparel',
    website: 'https://example.com/ecostride',
    description: 'Carbon-neutral sneakers and commuter gear crafted from recycled ocean plastic.',
    positioningStatement: 'Purpose-driven comfort and durability without environmental compromise.',
    primaryPlatforms: ['Instagram', 'YouTube', 'TikTok'],
    brandColor: '#10B981',
    tags: ['Sustainability', 'Footwear', 'D2C'],
  },
];

const SAMPLE_PROJECTS = [
  {
    name: 'Q4 SaaS & Fintech Messaging Audit',
    description: 'Comparative study of B2B value propositions, CTA urgency, and trust cues across LinkedIn and Google Search.',
    industry: 'B2B Tech & Fintech',
    status: 'active',
    targetBrands: ['NovaCloud', 'PulsePay'],
  },
  {
    name: 'Consumer Brand Creative Format Study',
    description: 'Evaluating video vs. carousel vs. static ad performance positioning in wellness and sustainable retail.',
    industry: 'Consumer D2C',
    status: 'active',
    targetBrands: ['LuminaFit', 'EcoStride'],
  },
];

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

const SAMPLE_ADS = [
  {
    brandName: 'NovaCloud',
    platform: 'LinkedIn',
    headline: 'Cut Cloud Bills by 40% in Minutes',
    adCopy: 'Trusted by over 12,000 engineering teams worldwide. Automate idle server shutdowns with SOC 2 compliant security and zero downtime. Start your 14-day free trial today.',
    cta: 'Start Free Trial',
    destinationUrl: 'https://example.com/novacloud/trial',
    creativeFormat: 'Static Image',
    publicationDate: daysAgo(4),
  },
  {
    brandName: 'NovaCloud',
    platform: 'Google Search',
    headline: 'Stop Overpaying for Idle Cloud Clusters',
    adCopy: 'Why pay twice as much for unused compute? Compare NovaCloud against legacy FinOps tools and save money immediately with automated rightsizing.',
    cta: 'Compare Plans',
    destinationUrl: 'https://example.com/novacloud/compare',
    creativeFormat: 'Text / Search',
    publicationDate: daysAgo(14),
  },
  {
    brandName: 'NovaCloud',
    platform: 'YouTube',
    headline: 'Download the 2026 Cloud Cost Playbook',
    adCopy: 'Free step by step guide showing how enterprise DevOps leaders streamline Kubernetes expenses and boost efficiency.',
    cta: 'Download Guide',
    destinationUrl: 'https://example.com/novacloud/playbook',
    creativeFormat: 'Video',
    publicationDate: daysAgo(32),
  },
  {
    brandName: 'NovaCloud',
    platform: 'LinkedIn',
    headline: 'New AI Anomaly Alerts for AWS & GCP',
    adCopy: 'Introducing smarter spend forecasting built for modern engineering teams. Detect billing spikes before month end.',
    cta: 'Request Demo',
    destinationUrl: 'https://example.com/novacloud/demo',
    creativeFormat: 'Carousel',
    publicationDate: daysAgo(58),
  },
  {
    brandName: 'LuminaFit',
    platform: 'Instagram',
    headline: 'Flash Sale: 30% Off Smart Trackers',
    adCopy: 'Upgrade your daily workouts with 7-day battery life and sleep coaching. Limited time weekend offer with free express shipping. Use code FIT30 at checkout.',
    cta: 'Shop Now',
    destinationUrl: 'https://example.com/luminafit/sale',
    creativeFormat: 'Carousel',
    publicationDate: daysAgo(2),
  },
  {
    brandName: 'LuminaFit',
    platform: 'Meta (Facebook)',
    headline: 'Only 24 Hours Left for Holiday Bundle',
    adCopy: 'Hurry, last chance ends tonight! Bundle tracker plus spare bands and save $75 before holiday stock sells out.',
    cta: 'Claim Offer',
    destinationUrl: 'https://example.com/luminafit/bundle',
    creativeFormat: 'Static Image',
    publicationDate: daysAgo(19),
  },
  {
    brandName: 'LuminaFit',
    platform: 'YouTube',
    headline: 'Meet Lumina Pulse 4: Smarter Recovery',
    adCopy: 'Just launched next generation heart rate sensors engineered for runners and fitness seekers. Watch the full feature demo now.',
    cta: 'Learn More',
    destinationUrl: 'https://example.com/luminafit/pulse4',
    creativeFormat: 'Video',
    publicationDate: daysAgo(38),
  },
  {
    brandName: 'LuminaFit',
    platform: 'Instagram',
    headline: 'Rated 4.9 Stars by 80,000+ Runners',
    adCopy: 'Join happy athletes who improved sleep quality and workout consistency with LuminaFit verified coaching insights.',
    cta: 'Get Yours',
    destinationUrl: 'https://example.com/luminafit/reviews',
    creativeFormat: 'Story / Reel',
    publicationDate: daysAgo(67),
  },
  {
    brandName: 'PulsePay',
    platform: 'Google Search',
    headline: 'Zero Hidden Fees for Small Businesses',
    adCopy: 'Tired of slow legacy banks eating your margins? Switch to instant payouts and transparent pricing built for startups and freelancers.',
    cta: 'Compare Plans',
    destinationUrl: 'https://example.com/pulsepay/compare',
    creativeFormat: 'Text / Search',
    publicationDate: daysAgo(6),
  },
  {
    brandName: 'PulsePay',
    platform: 'LinkedIn',
    headline: 'Automate Global Contractor Payouts',
    adCopy: 'Trusted by 35,000 growing startups worldwide. Send multi-currency payments in seconds with bank-grade encryption and SOC 2 compliance.',
    cta: 'Get Started',
    destinationUrl: 'https://example.com/pulsepay/payouts',
    creativeFormat: 'Static Image',
    publicationDate: daysAgo(24),
  },
  {
    brandName: 'PulsePay',
    platform: 'Meta (Facebook)',
    headline: 'Claim $100 Cashback on Business Cards',
    adCopy: 'Exclusive member offer for founders and remote teams. Open your account in minutes with no annual fees and earn 2% cashback rewards.',
    cta: 'Sign Up Free',
    destinationUrl: 'https://example.com/pulsepay/card',
    creativeFormat: 'Static Image',
    publicationDate: daysAgo(45),
  },
  {
    brandName: 'PulsePay',
    platform: 'LinkedIn',
    headline: '5 Mistakes Hurting Startup Cashflow',
    adCopy: 'Read our practical financial planning guide for SMEs and learn how to automate monthly expense reporting effortlessly.',
    cta: 'Read Guide',
    destinationUrl: 'https://example.com/pulsepay/guide',
    creativeFormat: 'Carousel',
    publicationDate: daysAgo(72),
  },
  {
    brandName: 'EcoStride',
    platform: 'YouTube',
    headline: 'Sneakers Crafted From Ocean Plastic',
    adCopy: 'Our mission is simple: comfortable everyday footwear that protects the planet. Watch how artisans turn recycled bottles into durable runners.',
    cta: 'Learn More',
    destinationUrl: 'https://example.com/ecostride/story',
    creativeFormat: 'Video',
    publicationDate: daysAgo(8),
  },
  {
    brandName: 'EcoStride',
    platform: 'Instagram',
    headline: 'New Arrival: Lightweight Commuter Knit',
    adCopy: 'Inspired by nature and designed for daily city travel. Sustainable breathable sneakers with free carbon-neutral delivery.',
    cta: 'Shop Now',
    destinationUrl: 'https://example.com/ecostride/knit',
    creativeFormat: 'Carousel',
    publicationDate: daysAgo(29),
  },
  {
    brandName: 'EcoStride',
    platform: 'TikTok',
    headline: 'Spring Refresh: 20% Off Recycled Tees',
    adCopy: 'Update your wardrobe with soft organic layers and eco-friendly essentials. Buy one get one 20% off during our spring event.',
    cta: 'Shop Now',
    destinationUrl: 'https://example.com/ecostride/spring',
    creativeFormat: 'Story / Reel',
    publicationDate: daysAgo(51),
  },
  {
    brandName: 'EcoStride',
    platform: 'Meta (Facebook)',
    headline: 'Every Pair Removes 12 Plastic Bottles',
    adCopy: 'More than shoes—it is a movement for ethical craftsmanship and cleaner oceans. Backed by verified sustainability audits.',
    cta: 'Explore Collection',
    destinationUrl: 'https://example.com/ecostride/impact',
    creativeFormat: 'Static Image',
    publicationDate: daysAgo(78),
  },
];

async function seedForUser(ownerId) {
  let competitorsCreated = 0;
  const competitorMap = new Map();

  for (const compData of SAMPLE_COMPETITORS) {
    let comp = await Competitor.findOne({ owner: ownerId, name: compData.name });
    if (!comp) {
      comp = await Competitor.create({ ...compData, owner: ownerId });
      competitorsCreated += 1;
    }
    competitorMap.set(comp.name, comp._id);
  }

  let projectsCreated = 0;
  for (const projData of SAMPLE_PROJECTS) {
    const exists = await Project.findOne({ owner: ownerId, name: projData.name });
    if (!exists) {
      await Project.create({ ...projData, owner: ownerId });
      projectsCreated += 1;
    }
  }

  let adsCreated = 0;
  const createdAds = [];
  for (const adData of SAMPLE_ADS) {
    const exists = await Advertisement.findOne({
      owner: ownerId,
      brandName: adData.brandName,
      headline: adData.headline,
    });
    if (!exists) {
      const ad = await Advertisement.create({
        ...adData,
        owner: ownerId,
        competitor: competitorMap.get(adData.brandName) || null,
        sourceType: 'sample_seed',
        category: 'Uncategorized',
      });
      createdAds.push(ad);
      adsCreated += 1;
    }
  }

  let analyzedCount = 0;
  if (createdAds.length > 0) {
    try {
      const batch = await analysisClient.analyzeBatch(
        createdAds.map((a) => ({
          id: String(a._id),
          brandName: a.brandName,
          platform: a.platform,
          headline: a.headline,
          adCopy: a.adCopy,
          cta: a.cta,
          creativeFormat: a.creativeFormat,
          imageUrl: a.imageUrl,
        }))
      );
      for (const item of batch.results || []) {
        await Advertisement.findByIdAndUpdate(item.id, {
          $set: {
            isAnalyzed: true,
            category: item.analysis.messageCategory,
            analysis: { ...item.analysis, analyzedAt: new Date() },
          },
        });
        analyzedCount += 1;
      }
    } catch {
      // Python engine optional during seed
    }
  }

  await logActivity({
    owner: ownerId,
    actionType: 'ad_imported',
    title: 'Loaded sample research dataset',
    description: `${adsCreated} sample ads, ${competitorsCreated} competitors, ${analyzedCount} NLP-analyzed.`,
    metadata: { adsCreated, competitorsCreated, analyzedCount },
  });

  return { competitorsCreated, projectsCreated, adsCreated, analyzedCount };
}

module.exports = { seedForUser, SAMPLE_COMPETITORS, SAMPLE_ADS };

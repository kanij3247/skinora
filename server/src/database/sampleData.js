import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import path from 'path';
import { connectDB, closeDB } from './databaseConnection.js';

// Always load .env from server/ directory regardless of where the script is invoked from
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
import Product from './models/Product.js';
import Order from './models/Order.js';
import User from './models/User.js';
import ContactMessage from './models/ContactMessage.js';

export const SEED_PRODUCTS = [
  {
    name: 'COSRX Low pH Good Morning Gel Cleanser',
    slug: 'cosrx-low-ph-good-morning-gel-cleanser',
    brand: 'COSRX',
    category: 'Cleanser',
    routineStep: 'Cleanse',
    featuredGroup: 'essentials',
    shortSummary: 'Gentle pH-balanced daily gel cleanser with botanical BHA.',
    description:
      'Formulated to match your skin barrier’s natural acidity (pH 5.0–6.0), this clear gel sweeps away overnight sebum and light impurities without leaving skin tight or stripped.',
    images: ['/images/prod-cleanser-gel.jpg', '/images/story-textures.jpg'],
    variants: [
      { label: '50ml', price: 520, stock: 34, sku: 'SKN-CSX-50' },
      { label: '150ml', price: 960, stock: 28, sku: 'SKN-CSX-150' }
    ],
    skinTypes: ['Oily', 'Combination', 'Sensitive', 'Normal'],
    concerns: ['Acne & Blemishes', 'Hydration'],
    keyActives: 'Betaine Salicylate (0.5% BHA), Tea Tree Leaf Oil, Allantoin',
    benefits: 'Refines pore congestion while respecting the acid mantle for comfortable daily cleansing.',
    howToUse: 'Massage 1–2 pumps onto damp skin morning and night for 30 seconds, then rinse with lukewarm water.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 1
  },
  {
    name: 'Anua Heartleaf Quercetinol Pore Deep Cleansing Foam',
    slug: 'anua-heartleaf-quercetinol-pore-cleansing-foam',
    brand: 'Anua',
    category: 'Cleanser',
    routineStep: 'Cleanse',
    featuredGroup: 'essentials',
    shortSummary: 'Calming heartleaf micro-foam that clears excess oil and sunscreen.',
    description:
      'Whipped with finely milled Houttuynia Cordata powder and soothing quercetinol, this rich cushiony foam decongests pores while calming visible redness.',
    images: ['/images/prod-cleanser-gel.jpg'],
    variants: [
      { label: '150ml', price: 1180, stock: 24, sku: 'SKN-ANU-150' }
    ],
    skinTypes: ['Oily', 'Combination', 'Sensitive'],
    concerns: ['Acne & Blemishes', 'Soothing'],
    keyActives: 'Heartleaf Extract (33.4%), Quercetinol, Triple Hyaluronic Acid',
    benefits: 'Deeply lifts daily grime and SPF residue while keeping redness-prone skin calm.',
    howToUse: 'Lather a pea-sized amount with water and gently massage across T-zone and cheeks before rinsing.',
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
    sortOrder: 2
  },
  {
    name: 'SKIN1004 Madagascar Centella Ampoule Foam',
    slug: 'skin1004-centella-ampoule-foam',
    brand: 'SKIN1004',
    category: 'Cleanser',
    routineStep: 'Cleanse',
    featuredGroup: 'essentials',
    shortSummary: 'Ultra-gentle centella cream-to-foam wash for reactive skin.',
    description:
      'Enriched with pure Madagascar Centella Asiatica and coconut-derived surfactants to cushion sensitive skin during daily cleansing.',
    images: ['/images/prod-cleanser-gel.jpg'],
    variants: [
      { label: '125ml', price: 1050, stock: 19, sku: 'SKN-1004-CF' }
    ],
    skinTypes: ['Sensitive', 'Dry', 'Normal', 'Combination'],
    concerns: ['Soothing', 'Barrier Repair'],
    keyActives: 'Madagascar Centella Asiatica (33%), Sodium Cocoyl Isethionate',
    benefits: 'Maintains moisture balance after rinsing with zero squeaky tightness.',
    howToUse: 'Work into a soft foam with lukewarm water, massage gently, and rinse thoroughly.',
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
    sortOrder: 3
  },
  {
    name: 'Beauty of Joseon Green Plum Refreshing Cleanser',
    slug: 'beauty-of-joseon-green-plum-cleanser',
    brand: 'Beauty of Joseon',
    category: 'Cleanser',
    routineStep: 'Cleanse',
    featuredGroup: 'essentials',
    shortSummary: 'Hydrating low-pH plum & mung bean gel wash.',
    description:
      'A weightless botanical gel combining 24% plum water with mung bean seed extract for fresh, comfortable skin prep.',
    images: ['/images/prod-cleanser-gel.jpg'],
    variants: [
      { label: '100ml', price: 980, stock: 22, sku: 'SKN-BOJ-GP' }
    ],
    skinTypes: ['Dry', 'Normal', 'Sensitive', 'Combination'],
    concerns: ['Hydration', 'Soothing'],
    keyActives: 'Prunus Mume Fruit Water (24%), Mung Bean Seed Extract (3%)',
    benefits: 'Softens dry patches while removing everyday dust and excess sebum.',
    howToUse: 'Apply to wet face morning and evening, massage gently, and rinse clean.',
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
    sortOrder: 4
  },
  {
    name: 'Anua Heartleaf 77% Soothing Toner',
    slug: 'anua-heartleaf-77-soothing-toner',
    brand: 'Anua',
    category: 'Toner',
    routineStep: 'Cleanse',
    featuredGroup: 'essentials',
    shortSummary: 'Cult-favorite calming essence toner with 77% heartleaf.',
    description:
      'A featherlight, alcohol-free soothing toner designed to cool flushed skin, rebalance pH after cleansing, and layer effortlessly under serums.',
    images: ['/images/prod-cleanser-gel.jpg', '/images/story-textures.jpg'],
    variants: [
      { label: '150ml', price: 1290, stock: 26, sku: 'SKN-ANU-T150' },
      { label: '250ml', price: 1790, stock: 18, sku: 'SKN-ANU-T250' }
    ],
    skinTypes: ['Sensitive', 'Oily', 'Combination', 'Acne-Prone', 'Normal'].slice(0, 4),
    concerns: ['Soothing', 'Acne & Blemishes', 'Hydration'],
    keyActives: '77% Houttuynia Cordata Extract, Panthenol, Centella Asiatica',
    benefits: 'Visibly calms irritation and preps thirsty skin for better active absorption.',
    howToUse: 'Pat 2–3 layers directly into clean skin with palms morning and night.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 5
  },
  {
    name: 'celimax Dual Barrier Creamy Toner',
    slug: 'celimax-dual-barrier-creamy-toner',
    brand: 'celimax',
    category: 'Toner',
    routineStep: 'Cleanse',
    featuredGroup: 'essentials',
    shortSummary: 'Milky ceramide toner that floods dehydrated skin with comfort.',
    description:
      'Formulated with five skin-identical ceramides and Aquatide peptides, this silky milky toner restores suppleness immediately after cleansing.',
    images: ['/images/story-textures.jpg'],
    variants: [
      { label: '150ml', price: 1450, stock: 20, sku: 'SKN-CLX-T150' }
    ],
    skinTypes: ['Dry', 'Sensitive', 'Normal'],
    concerns: ['Barrier Repair', 'Hydration'],
    keyActives: '5-Ceramide Complex, Aquatide Peptide, Panthenol',
    benefits: 'Strengthens compromised moisture barriers and softens tight, flaky skin.',
    howToUse: 'Shake lightly, pour a coin-sized amount into palms, and press gently onto face and neck.',
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: false,
    sortOrder: 6
  },
  {
    name: 'Anua Niacinamide 10% + TXA 4% Serum',
    slug: 'anua-niacinamide-10-txa-4-serum',
    brand: 'Anua',
    category: 'Serum',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: 'Targeted brightening ampoule for post-blemish marks and uneven tone.',
    description:
      'Pairs 10% niacinamide with 4% tranexamic acid and 2% alpha arbutin to fade stubborn dark spots without heaviness or stickiness.',
    images: ['/images/prod-serum-vitc.jpg'],
    variants: [
      { label: '30ml', price: 1580, stock: 30, sku: 'SKN-ANU-TXA' }
    ],
    skinTypes: ['Oily', 'Combination', 'Normal', 'Dry'],
    concerns: ['Brightening', 'Acne & Blemishes'],
    keyActives: 'Niacinamide (10%), Tranexamic Acid (4%), Arbutin (2%), Hyaluronic Acid',
    benefits: 'Visibly improves post-acne hyperpigmentation, dullness, and enlarged pore appearance.',
    howToUse: 'Apply 2–3 drops onto clean, toned skin morning and evening before moisturizer.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 7
  },
  {
    name: 'Beauty of Joseon Glow Serum: Propolis + Niacinamide',
    slug: 'beauty-of-joseon-glow-serum',
    brand: 'Beauty of Joseon',
    category: 'Serum',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: 'Honey-textured radiance serum for calm, dewy clarity.',
    description:
      'Combines 60% propolis extract with 2% niacinamide to soothe troubled complexions while imparting a lit-from-within finish.',
    images: ['/images/prod-serum-vitc.jpg'],
    variants: [
      { label: '30ml', price: 1190, stock: 28, sku: 'SKN-BOJ-GLOW' }
    ],
    skinTypes: ['Combination', 'Oily', 'Sensitive', 'Dry'],
    concerns: ['Brightening', 'Soothing', 'Acne & Blemishes'],
    keyActives: 'Propolis Extract (60%), Niacinamide (2%), BHA (0.5%)',
    benefits: 'Balances oil-water harmony while brightening dull, stressed skin.',
    howToUse: 'Smooth 2–3 drops over face and tap lightly until absorbed.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 8
  },
  {
    name: 'TIAM Vita B3 Source 10% Niacinamide',
    slug: 'tiam-vita-b3-source-serum',
    brand: 'TIAM',
    category: 'Serum',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: 'Lightweight tone-correcting serum with 10% Vitamin B3 & 2% Arbutin.',
    description:
      'A crisp, fast-absorbing watery serum built for humid climates to help balance excess sebum and clarify uneven skin tone.',
    images: ['/images/prod-serum-vitc.jpg'],
    variants: [
      { label: '40ml', price: 1150, stock: 22, sku: 'SKN-TIM-B3' }
    ],
    skinTypes: ['Oily', 'Combination', 'Normal'],
    concerns: ['Brightening', 'Acne & Blemishes'],
    keyActives: 'Niacinamide (10%), Alpha Arbutin (2%), Allantoin',
    benefits: 'Minimizes blotchy tone and supports clearer, smoother skin texture.',
    howToUse: 'Apply 3 drops evenly after toner, AM and PM; follow with SPF in the morning.',
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
    sortOrder: 9
  },
  {
    name: 'AXIS-Y Dark Spot Correcting Glow Serum',
    slug: 'axis-y-dark-spot-correcting-glow-serum',
    brand: 'AXIS-Y',
    category: 'Serum',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: 'Plant-derived squalane & 5% niacinamide gel-serum for luminous tone.',
    description:
      'Enriched with sea buckthorn, rice bran, and squalane to brighten dark spots gently while locking in breathable hydration.',
    images: ['/images/prod-serum-vitc.jpg'],
    variants: [
      { label: '50ml', price: 1290, stock: 25, sku: 'SKN-AXY-DS' }
    ],
    skinTypes: ['Sensitive', 'Combination', 'Dry', 'Normal'],
    concerns: ['Brightening', 'Hydration'],
    keyActives: 'Niacinamide (5%), Plant Squalane, Sea Buckthorn, Rice Bran',
    benefits: 'Softly fades sun spots and post-blemish marks without irritating sensitive barriers.',
    howToUse: 'Apply a thin layer over the entire face or dab directly on targeted spots.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 10
  },
  {
    name: 'SKIN1004 Madagascar Centella Ampoule',
    slug: 'skin1004-madagascar-centella-ampoule',
    brand: 'SKIN1004',
    category: 'Serum',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: '100% pure Centella Asiatica extract for instant barrier calm.',
    description:
      'Single-ingredient soothing ampoule that cools redness, comforts sensitized skin, and replenishes daily hydration without clogging pores.',
    images: ['/images/prod-serum-vitc.jpg', '/images/story-textures.jpg'],
    variants: [
      { label: '55ml', price: 1120, stock: 31, sku: 'SKN-1004-55' },
      { label: '100ml', price: 1620, stock: 18, sku: 'SKN-1004-100' }
    ],
    skinTypes: ['Sensitive', 'Oily', 'Dry', 'Combination', 'Normal'],
    concerns: ['Soothing', 'Barrier Repair', 'Hydration'],
    keyActives: '100% Madagascar Centella Asiatica Extract',
    benefits: 'Calms over-exfoliated or heat-stressed skin rapidly while keeping texture weightless.',
    howToUse: 'Dispense half a dropper onto clean skin after toner and press gently until absorbed.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 11
  },
  {
    name: 'Medicube TXA Niacinamide 15% Capsule Serum',
    slug: 'medicube-txa-niacinamide-capsule-serum',
    brand: 'Medicube',
    category: 'Serum',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: 'High-potency clarity & glass-skin resurfacing serum.',
    description:
      'Concentrated tranexamic acid and niacinamide formula paired with soothing glutathione capsules to refine uneven texture and boost radiance.',
    images: ['/images/prod-serum-vitc.jpg'],
    variants: [
      { label: '30ml', price: 1890, stock: 16, sku: 'SKN-MDC-TXA' }
    ],
    skinTypes: ['Normal', 'Combination', 'Oily'],
    concerns: ['Brightening', 'Anti-Aging'],
    keyActives: 'Tranexamic Acid (5%), Niacinamide (10%), Glutathione, Panthenol',
    benefits: 'Targets persistent dullness and uneven pigmentation for refined clarity.',
    howToUse: 'Use 2–3 drops at night on clean skin, followed by a ceramide moisturizer.',
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: true,
    sortOrder: 12
  },
  {
    name: 'Skinora Clinical Peptide & Bakuchiol Renewal Serum',
    slug: 'skinora-peptide-bakuchiol-renewal-serum',
    brand: 'Skinora Lab',
    category: 'Serum',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: 'Gentle plant-retinol alternative with multi-peptides for firm smoothness.',
    description:
      'Formulated for nightly skin renewal without peeling or retinoid sensitivity—combining 1% bakuchiol with copper tripeptides and squalane.',
    images: ['/images/prod-serum-vitc.jpg'],
    variants: [
      { label: '30ml', price: 1750, stock: 20, sku: 'SKN-LAB-BAK' }
    ],
    skinTypes: ['Dry', 'Normal', 'Sensitive', 'Combination'],
    concerns: ['Anti-Aging', 'Barrier Repair'],
    keyActives: 'Bakuchiol (1%), Copper Tripeptide-1, Acetyl Hexapeptide-8, Squalane',
    benefits: 'Visibly softens fine lines and improves bounce while keeping the barrier calm.',
    howToUse: 'Apply 2–3 drops every evening after cleansing and toning.',
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: false,
    sortOrder: 13
  },
  {
    name: 'Dr.Althea 345 Relief Cream',
    slug: 'dr-althea-345-relief-cream',
    brand: 'Dr.Althea',
    category: 'Moisturizer',
    routineStep: 'Moisturize',
    featuredGroup: 'essentials',
    shortSummary: 'Multi-layered soothing ointment-cream for post-blemish recovery.',
    description:
      'A silky, non-greasy barrier recovery cream combining niacinamide, panthenol, centella, and beta-glucan to calm redness and lock in moisture.',
    images: ['/images/prod-moisturizer-ceramide.jpg', '/images/story-textures.jpg'],
    variants: [
      { label: '50ml', price: 1540, stock: 27, sku: 'SKN-DRA-345' }
    ],
    skinTypes: ['Sensitive', 'Combination', 'Oily', 'Normal'],
    concerns: ['Barrier Repair', 'Soothing', 'Acne & Blemishes'],
    keyActives: 'Niacinamide, Panthenol (10,000ppm), Centella, Opuntia Ficus-Indica',
    benefits: 'Soothes stressed skin and restores smooth hydration without heavy occlusion.',
    howToUse: 'Smooth a pea-sized amount over serum morning and night as your final moisturizing step.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 14
  },
  {
    name: 'COSRX Advanced Snail 92 All in One Cream',
    slug: 'cosrx-advanced-snail-92-cream',
    brand: 'COSRX',
    category: 'Moisturizer',
    routineStep: 'Moisturize',
    featuredGroup: 'essentials',
    shortSummary: 'Richly hydrating bounce gel-cream with 92% snail mucin.',
    description:
      'Nourishes dry, depleted skin barriers with plumping hydration and a bouncy cushiony finish that absorbs cleanly.',
    images: ['/images/prod-moisturizer-ceramide.jpg'],
    variants: [
      { label: '50ml', price: 890, stock: 29, sku: 'SKN-CSX-S50' },
      { label: '100ml', price: 1480, stock: 22, sku: 'SKN-CSX-S100' }
    ],
    skinTypes: ['Dry', 'Normal', 'Combination', 'Sensitive'],
    concerns: ['Hydration', 'Barrier Repair', 'Anti-Aging'],
    keyActives: 'Snail Secretion Filtrate (92%), Hyaluronic Acid, Panthenol, Betaine',
    benefits: 'Deeply plumps fine dehydration lines and leaves skin soft and resilient.',
    howToUse: 'Gently tap a small amount across cheeks and forehead after serums.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 15
  },
  {
    name: 'celimax Dual Barrier Skin Wearable Cream',
    slug: 'celimax-dual-barrier-cream',
    brand: 'celimax',
    category: 'Moisturizer',
    routineStep: 'Moisturize',
    featuredGroup: 'essentials',
    shortSummary: 'Deep ceramide cushion cream built for dry, tight skin barriers.',
    description:
      'Mimics healthy skin lipids using a 5-ceramide ratio plus phytosphingosine to seal in moisture for 24-hour comfort.',
    images: ['/images/prod-moisturizer-ceramide.jpg'],
    variants: [
      { label: '50ml', price: 1590, stock: 17, sku: 'SKN-CLX-DBC' }
    ],
    skinTypes: ['Dry', 'Sensitive', 'Normal'],
    concerns: ['Barrier Repair', 'Hydration'],
    keyActives: 'Ceramides NP/NS/AP/AS/EOP, Phytosphingosine, Aquatide',
    benefits: 'Rebuilds flaky, compromised barriers and shields against dry indoor air.',
    howToUse: 'Apply generously over damp skin or serum morning and evening.',
    isBestSeller: false,
    isNewArrival: false,
    isFeatured: false,
    sortOrder: 16
  },
  {
    name: 'Beauty of Joseon Relief Sun: Rice + Probiotics SPF50+',
    slug: 'beauty-of-joseon-relief-sun-spf50',
    brand: 'Beauty of Joseon',
    category: 'Sunscreen',
    routineStep: 'Protect',
    featuredGroup: 'essentials',
    shortSummary: 'Weightless, zero-white-cast moisturizing daily SPF50+ PA++++.',
    description:
      'Feels like a breathable hydrating cream rather than heavy sunblock. Enriched with 30% rice extract and grain probiotics for calm, dewy UV defense.',
    images: ['/images/prod-sunscreen-fluid.jpg'],
    variants: [
      { label: '50ml', price: 1180, stock: 42, sku: 'SKN-BOJ-SPF' }
    ],
    skinTypes: ['Dry', 'Normal', 'Combination', 'Sensitive'],
    concerns: ['Sun Protection', 'Hydration', 'Brightening'],
    keyActives: 'Rice Extract (30%), Grain Ferment Complex, Niacinamide, Broad-Spectrum UV Filters',
    benefits: 'Delivers high UVA/UVB protection with zero chalkiness, pilling, or eye sting.',
    howToUse: 'Apply two finger-lengths evenly across face and neck 15 minutes before sun exposure.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 17
  },
  {
    name: 'SKIN1004 Hyalu-Cica Water-Fit Sun Serum SPF50+',
    slug: 'skin1004-hyalu-cica-sun-serum-spf50',
    brand: 'SKIN1004',
    category: 'Sunscreen',
    routineStep: 'Protect',
    featuredGroup: 'essentials',
    shortSummary: 'Serum-light cooling SPF50+ ideal for humid weather and oily skin.',
    description:
      'A featherlight essence sunscreen powered by hyaluronic acid and Madagascar centella that sets to a natural satin finish.',
    images: ['/images/prod-sunscreen-fluid.jpg'],
    variants: [
      { label: '50ml', price: 1240, stock: 33, sku: 'SKN-1004-SPF' }
    ],
    skinTypes: ['Oily', 'Combination', 'Sensitive', 'Normal'],
    concerns: ['Sun Protection', 'Soothing', 'Hydration'],
    keyActives: 'Hyalu-Cica Complex, Centella Asiatica, 7 Sprout Extracts',
    benefits: 'Absorbs instantly without greasiness or white cast even on deeper skin tones.',
    howToUse: 'Use as the final morning step before makeup or outdoor activity; reapply every 2–3 hours in direct sun.',
    isBestSeller: true,
    isNewArrival: false,
    isFeatured: true,
    sortOrder: 18
  },
  {
    name: 'Beauty of Joseon Revive Eye Serum: Ginseng + Retinal',
    slug: 'beauty-of-joseon-revive-eye-serum',
    brand: 'Beauty of Joseon',
    category: 'Eye Care',
    routineStep: 'Treat',
    featuredGroup: 'treatments',
    shortSummary: 'Liposomal retinal & 10% ginseng root eye serum for fine lines.',
    description:
      'Combines stabilized retinal liposomes with nourishing ginseng root extract to smooth under-eye crepiness and brighten tired contours.',
    images: ['/images/prod-serum-vitc.jpg'],
    variants: [
      { label: '30ml', price: 1220, stock: 21, sku: 'SKN-BOJ-EYE' }
    ],
    skinTypes: ['Dry', 'Normal', 'Combination', 'Sensitive'],
    concerns: ['Anti-Aging', 'Brightening'],
    keyActives: 'Ginseng Root Extract (10%), Retinal Liposome (2%), Niacinamide',
    benefits: 'Visibly firms delicate under-eye skin without dryness or stinging.',
    howToUse: 'Tap a rice-grain amount gently around the orbital bone at night.',
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: false,
    sortOrder: 19
  },
  {
    name: 'Arencia Fresh Green Rice Mochi Clay Cleanser & Mask',
    slug: 'arencia-fresh-green-rice-mochi-mask',
    brand: 'Arencia',
    category: 'Exfoliant & Mask',
    routineStep: 'Cleanse',
    featuredGroup: 'treatments',
    shortSummary: '2-in-1 whipped rice mochi wash-off mask and gentle polish.',
    description:
      'Hand-kneaded botanical paste with green tea, rice powder, and mugwort that gently lifts dull surface cells and excess oil without harsh grit.',
    images: ['/images/prod-moisturizer-ceramide.jpg'],
    variants: [
      { label: '120g', price: 1690, stock: 14, sku: 'SKN-ARC-GRN' }
    ],
    skinTypes: ['Oily', 'Combination', 'Normal'],
    concerns: ['Acne & Blemishes', 'Brightening'],
    keyActives: 'Fermented Rice Powder, Green Tea Leaf, Kaolin Clay, Mugwort',
    benefits: 'Leaves pores visibly refined and skin velvety smooth after a 3-minute mask.',
    howToUse: 'Use 2–3 times weekly as a 3-minute wash-off mask or massage gently with warm water to rinse.',
    isBestSeller: false,
    isNewArrival: true,
    isFeatured: false,
    sortOrder: 20
  }
];

export async function ensureSeeded({ force = false } = {}) {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@skinora.com').toLowerCase().trim();
  const adminPass = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || 'Skinora Admin';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin && !adminPass) {
    console.warn(
      '[Seed] No admin account exists and ADMIN_PASSWORD is not set in server/.env — skipping admin creation.'
    );
  } else if (!admin) {
    const passwordHash = await bcrypt.hash(adminPass, 10);
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin'
    });
    console.log(`[Seed] Created admin user: ${adminEmail}`);
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0 || force) {
    if (force) {
      await Product.deleteMany({});
    }
    const insertedProducts = await Product.insertMany(SEED_PRODUCTS);
    console.log(`[Seed] Inserted ${insertedProducts.length} skincare products.`);

    const orderCount = await Order.countDocuments();
    if (orderCount === 0) {
      const p1 = insertedProducts[0];
      const p2 = insertedProducts[6];
      const p3 = insertedProducts[16];
      await Order.insertMany([
        {
          orderNumber: 'SKN-10001',
          customerName: 'Nusrat Jahan',
          phone: '01712345678',
          area: 'inside_dhaka',
          address: 'House 14, Road 6, Dhanmondi, Dhaka 1205',
          note: 'Please call before delivery.',
          items: [
            {
              product: p1._id,
              name: p1.name,
              slug: p1.slug,
              image: p1.images[0],
              variantLabel: p1.variants[1].label,
              price: p1.variants[1].price,
              quantity: 1
            },
            {
              product: p3._id,
              name: p3.name,
              slug: p3.slug,
              image: p3.images[0],
              variantLabel: p3.variants[0].label,
              price: p3.variants[0].price,
              quantity: 1
            }
          ],
          subtotal: 2140,
          deliveryFee: 70,
          total: 2210,
          paymentMethod: 'Cash on Delivery',
          status: 'Delivered'
        },
        {
          orderNumber: 'SKN-10002',
          customerName: 'Farhana Rahman',
          phone: '01819876543',
          area: 'outside_dhaka',
          address: '192 Nasirabad Housing Society, Chattogram',
          note: '',
          items: [
            {
              product: p2._id,
              name: p2.name,
              slug: p2.slug,
              image: p2.images[0],
              variantLabel: p2.variants[0].label,
              price: p2.variants[0].price,
              quantity: 1
            }
          ],
          subtotal: 1580,
          deliveryFee: 120,
          total: 1700,
          paymentMethod: 'Cash on Delivery',
          status: 'Confirmed'
        },
        {
          orderNumber: 'SKN-10003',
          customerName: 'Tasnim Akter',
          phone: '01911223344',
          area: 'inside_dhaka',
          address: 'Flat 4B, Block C, Banani, Dhaka 1213',
          note: 'Evening delivery preferred.',
          items: [
            {
              product: p2._id,
              name: p2.name,
              slug: p2.slug,
              image: p2.images[0],
              variantLabel: p2.variants[0].label,
              price: p2.variants[0].price,
              quantity: 2
            }
          ],
          subtotal: 3160,
          deliveryFee: 70,
          total: 3230,
          paymentMethod: 'Cash on Delivery',
          status: 'Pending'
        }
      ]);
      console.log('[Seed] Inserted sample orders.');
    }

    const msgCount = await ContactMessage.countDocuments();
    if (msgCount === 0) {
      await ContactMessage.create({
        name: 'Samira Karim',
        phone: '01755443322',
        email: 'samira@example.com',
        subject: 'Sensitive skin routine help',
        message: 'Could you suggest a gentle morning cleanser and fragrance-free sunscreen for combination sensitive skin?',
        status: 'New'
      });
    }
  }
}

const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMainModule) {
  connectDB()
    .then(() => ensureSeeded({ force: true }))
    .then(() => {
      console.log('[Seed] Done.');
      return closeDB();
    })
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}

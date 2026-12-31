import Order from '../database/models/Order.js';
import { askGemini, isChatEnabled } from './aiChatService.js';

/**
 * "AI Report" in the admin dashboard: a weekly or monthly sales report.
 *
 * What happens with one report (makeSalesReport):
 *   1. the orders of the last 7 or 30 days, and of the same number of days before, are read from MongoDB
 *   2. OUR code calculates every number: revenue, sold orders, best products, sales per day …
 *   3. only these totals are sent to Google Gemini, which writes the summary and the advice
 *   4. a sentence of the AI with an amount or percentage that is not in our numbers is left out
 *
 * Customer names, phone numbers and addresses are never read here, so they are never sent to the AI.
 * If the AI cannot answer, the admin still gets all the numbers. Nothing is saved.
 */
const PERIOD_DAYS = { weekly: 7, monthly: 30 };
export const isReportPeriod = (period) => Object.hasOwn(PERIOD_DAYS, period);

const DAY_MS = 24 * 60 * 60 * 1000;
const WAITING_DAYS = 3; // an order that is still "Pending" after so many days is waiting too long
const TOP_PRODUCTS = 5;

// Days are counted in Bangladesh time (UTC+6): '2026-12-31'
const dayOf = (date) => new Date(new Date(date).getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
const startOfDay = (day) => new Date(`${day}T00:00:00+06:00`);

/** Counts as a sale: not cancelled, and an online order only when it is paid. */
export const countsAsSale = (order) =>
  order.status !== 'Cancelled' && (order.paymentMethod !== 'Online Payment' || order.paymentStatus === 'Paid');

const sum = (list, value) => list.reduce((total, x) => total + (value(x) || 0), 0);

/** The main numbers of a list of orders. */
function totalsOf(orders) {
  const sales = orders.filter(countsAsSale);
  const revenue = sum(sales, (o) => o.total);
  const cancelled = orders.filter((o) => o.status === 'Cancelled').length;
  return {
    revenue,
    soldOrders: sales.length,
    averageOrder: sales.length ? Math.round(revenue / sales.length) : 0,
    itemsSold: sum(sales, (o) => sum(o.items, (i) => i.quantity)),
    placedOrders: orders.length,
    cancelledOrders: cancelled,
    onlinePaymentNotFinished: orders.length - sales.length - cancelled
  };
}

/** Change in percent, or null when there was nothing before (a percentage of 0 does not exist). */
const changePercent = (now, before) => (before ? Math.round(((now - before) / before) * 100) : null);

/** { Pending: 3, Delivered: 1 } */
const countBy = (list, key) =>
  list.reduce((counts, x) => ({ ...counts, [key(x)]: (counts[key(x)] || 0) + 1 }), {});

/** Step 1 and 2: read the orders and calculate every number of the report. */
async function calculateNumbers(period, lowStock) {
  const days = PERIOD_DAYS[period];
  const now = new Date();
  const start = new Date(startOfDay(dayOf(now)).getTime() - (days - 1) * DAY_MS);
  const previousStart = new Date(start.getTime() - days * DAY_MS);

  const [all, waitingOrders] = await Promise.all([
    Order.find({ createdAt: { $gte: previousStart, $lte: now } })
      .select('createdAt status paymentMethod paymentStatus area total items.name items.variantLabel items.price items.quantity')
      .lean(),
    Order.countDocuments({
      status: 'Pending',
      createdAt: { $lt: new Date(now.getTime() - WAITING_DAYS * DAY_MS) },
      $or: [{ paymentMethod: { $ne: 'Online Payment' } }, { paymentStatus: 'Paid' }]
    })
  ]);
  const orders = all.filter((o) => o.createdAt >= start);
  const sales = orders.filter(countsAsSale);
  const totals = totalsOf(orders);
  const previous = totalsOf(all.filter((o) => o.createdAt < start));

  const daily = Array.from({ length: days }, (_, i) => {
    const date = dayOf(start.getTime() + i * DAY_MS);
    const ofDay = sales.filter((o) => dayOf(o.createdAt) === date);
    return { date, revenue: sum(ofDay, (o) => o.total), orders: ofDay.length };
  });

  const products = {};
  for (const item of sales.flatMap((o) => o.items)) {
    const name = `${item.name} (${item.variantLabel})`;
    products[name] ??= { name, quantity: 0, amount: 0 };
    products[name].quantity += item.quantity;
    products[name].amount += item.price * item.quantity;
  }

  return {
    period,
    days,
    from: daily[0].date,
    to: daily.at(-1).date,
    totals,
    previous,
    change: Object.fromEntries(Object.keys(totals).map((k) => [k, changePercent(totals[k], previous[k])])),
    daily,
    topProducts: Object.values(products).sort((a, b) => b.amount - a.amount).slice(0, TOP_PRODUCTS),
    byStatus: countBy(orders, (o) => o.status),
    byPayment: countBy(sales, (o) => (o.paymentMethod === 'Online Payment' ? 'Online Payment' : 'Cash on Delivery')),
    byArea: countBy(sales, (o) => (o.area === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka')),
    toPrepare: sales.filter((o) => o.status === 'Pending').length,
    waiting: { days: WAITING_DAYS, orders: waitingOrders },
    lowStock: lowStock.map((s) => ({ name: `${s.name} (${s.variantLabel})`, stock: s.stock }))
  };
}

const LANGUAGES = { en: 'simple English', bn: 'simple Bangla, in Bangla letters (বাংলা অক্ষরে); only product and brand names stay in English' };
export const isReportLanguage = (language) => Object.hasOwn(LANGUAGES, language);

function instructions(language) {
  return `You are the sales analyst of Skinora, a small online skincare shop in Bangladesh. You get the numbers of one sales report as JSON and write the report text for the shop owner.

RULES
- Write in ${LANGUAGES[language]}. Short, clear sentences for someone who is not an accountant. Plain text without markdown.
- Use only numbers that are in the JSON, exactly as they are. Never calculate, estimate or invent a number, a percentage or a reason. Write money like ৳1,234.
- "change" is the change in percent compared with the same number of days before ("previous"); null means there was nothing to compare with.
- "totals.revenue" already leaves out cancelled orders and online orders that are not paid.
- If there are only a few orders, say that the changes can be accidental.
- "toPrepare" is the number of new orders of this period that can be packed now. An order with an unfinished online payment ("onlinePaymentNotFinished") must NOT be packed or sent: the customer has to pay first.
- "waiting.orders" is the number of orders that are still Pending after more than ${WAITING_DAYS} days, from any date. "lowStock" is the stock right now.
- Every suggestion must be a practical step that follows from these numbers. Do not name a discount percentage or a target amount.

WRITE
- headline: the most important point in one sentence.
- summary: 3 to 4 sentences about how the shop did.
- goingWell: up to 3 short points.
- needsAttention: up to 3 short points.
- suggestions: 2 to 4 short steps, the most useful first.`;
}

const list = { type: 'ARRAY', items: { type: 'STRING' } };
const REPORT_FORMAT = {
  type: 'OBJECT',
  properties: { headline: { type: 'STRING' }, summary: { type: 'STRING' }, goingWell: list, needsAttention: list, suggestions: list },
  required: ['headline', 'summary', 'goingWell', 'needsAttention', 'suggestions']
};

const toNumber = (text) => Number(text.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/,/g, ''));
const NUMBER = '[\\d০-৯][\\d০-৯,]*(?:\\.[\\d০-৯]+)?';
const AMOUNT = new RegExp(`৳\\s*(${NUMBER})|(${NUMBER})\\s*(?:%|percent|শতাংশ|টাকা|taka|BDT)`, 'gi');

/** Step 4: is every amount (৳) and percentage in this sentence one of our own numbers? */
export function hasOnlyOurAmounts(sentence, numbers) {
  const ours = new Set((JSON.stringify(numbers).match(/\d+(?:\.\d+)?/g) || []).map(Number));
  return [...sentence.matchAll(AMOUNT)].every((m) => ours.has(toNumber(m[1] || m[2])));
}

/** Step 3 and 4: the AI writes the text, and we check it. */
async function writeText(numbers, language) {
  const answer = await askGemini({
    system: instructions(language),
    messages: [{ role: 'user', text: JSON.stringify(numbers) }],
    format: REPORT_FORMAT,
    isUsable: (a) => Boolean(a?.headline && a?.summary),
    timeoutMs: 30000
  });
  const checked = (sentences) =>
    (Array.isArray(sentences) ? sentences : [])
      .map((s) => String(s).trim())
      .filter((s) => s && hasOnlyOurAmounts(s, numbers));
  return {
    headline: checked([answer.headline])[0] || '',
    summary: checked(String(answer.summary).split(/(?<=[.!?।])\s+/)).join(' '),
    goingWell: checked(answer.goingWell).slice(0, 3),
    needsAttention: checked(answer.needsAttention).slice(0, 3),
    suggestions: checked(answer.suggestions).slice(0, 4)
  };
}

/** The whole report: our numbers + the text of the AI (ai is null when there is none, aiMessage says why). */
export async function makeSalesReport({ period, language, lowStock }) {
  const numbers = await calculateNumbers(period, lowStock);
  const report = { ...numbers, language, createdAt: new Date(), ai: null, aiMessage: '' };
  if (!numbers.totals.placedOrders) {
    report.aiMessage = `There are no orders in the last ${numbers.days} days, so there is nothing to analyse yet.`;
  } else if (!isChatEnabled()) {
    report.aiMessage = 'The AI is switched off (no GEMINI_API_KEY in server/.env). The numbers are complete.';
  } else {
    try {
      report.ai = await writeText(numbers, language);
    } catch (err) {
      report.aiMessage = `${err.message} The numbers are complete.`;
    }
  }
  return report;
}

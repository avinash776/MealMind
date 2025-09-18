require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const _ = require('lodash');

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.use(cors());
app.use(morgan('dev'));
app.use(bodyParser.json({ limit: '1mb' }));

// DB setup
const dbFile = path.join(__dirname, '..', 'data', 'db.json');
const adapter = new JSONFile(dbFile);
const db = new Low(adapter, { users: [], recipes: [], feedback: [], mealplans: {}, favorites: {} });

async function initDb() {
  await db.read();
  db.data ||= { users: [], recipes: [], feedback: [], mealplans: {}, favorites: {} };
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// Auth (mock: username only)
app.post('/auth/login', async (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'username required' });
  await initDb();
  let user = db.data.users.find(u => u.username === username);
  if (!user) {
    user = { id: uuidv4(), username };
    db.data.users.push(user);
    await db.write();
  }
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user });
});

// Recipes
app.get('/recipes', async (req, res) => {
  await initDb();
  const { q, diet, cuisine, maxTime, difficulty } = req.query;
  let list = db.data.recipes;
  if (q) list = list.filter(r => r.title.toLowerCase().includes(q.toLowerCase()) || r.ingredients.some(i => i.name.toLowerCase().includes(q.toLowerCase())));
  if (diet) list = list.filter(r => r.diets?.includes(diet));
  if (cuisine) list = list.filter(r => r.cuisine === cuisine);
  if (maxTime) list = list.filter(r => r.totalTime <= Number(maxTime));
  if (difficulty) list = list.filter(r => r.difficulty === difficulty);
  res.json(list);
});

app.get('/recipes/:id', async (req, res) => {
  await initDb();
  const recipe = db.data.recipes.find(r => r.id === req.params.id);
  if (!recipe) return res.status(404).json({ error: 'Not found' });
  res.json(recipe);
});

// Favorites
app.get('/user/favorites', auth, async (req, res) => {
  await initDb();
  const favs = db.data.favorites[req.user.id] || [];
  res.json(favs);
});

app.post('/user/favorites', auth, async (req, res) => {
  await initDb();
  const { recipeId, note } = req.body;
  if (!recipeId) return res.status(400).json({ error: 'recipeId required' });
  const entry = { id: uuidv4(), recipeId, note: note || '', createdAt: Date.now() };
  db.data.favorites[req.user.id] ||= [];
  db.data.favorites[req.user.id].push(entry);
  await db.write();
  res.json(entry);
});

// Meal plan
app.get('/user/mealplan', auth, async (req, res) => {
  await initDb();
  const plan = db.data.mealplans[req.user.id] || {};
  res.json(plan);
});

app.post('/user/mealplan', auth, async (req, res) => {
  await initDb();
  const { weekStartISO, slots } = req.body; // slots: { '2025-09-15': { breakfast: recipeId, lunch: [ids], ... } }
  if (!weekStartISO || !slots) return res.status(400).json({ error: 'weekStartISO and slots required' });
  db.data.mealplans[req.user.id] ||= {};
  db.data.mealplans[req.user.id][weekStartISO] = slots;
  await db.write();
  res.json({ ok: true });
});

// Feedback
app.post('/feedback', async (req, res) => {
  await initDb();
  const { recipeId, rating, comment } = req.body;
  const item = { id: uuidv4(), recipeId, rating: Number(rating)||0, comment: comment||'', createdAt: Date.now() };
  db.data.feedback.push(item);
  await db.write();
  res.json(item);
});

app.get('/feedback/:recipeId', async (req, res) => {
  await initDb();
  const items = db.data.feedback.filter(f => f.recipeId === req.params.recipeId);
  res.json(items);
});

// Simple substitution API
const pantrySubs = {
  'egg': ['flax egg', 'chia egg', 'silken tofu'],
  'milk': ['oat milk', 'almond milk', 'soy milk'],
  'butter': ['olive oil', 'coconut oil', 'vegan butter'],
  'chicken': ['tofu', 'chickpeas', 'tempeh'],
  'beef': ['mushrooms', 'lentils', 'textured soy protein'],
  'wheat flour': ['oat flour', 'almond flour', 'gluten-free mix']
};

app.post('/ai/substitute', async (req, res) => {
  const { ingredient, diet } = req.body;
  const key = ingredient?.toLowerCase();
  let suggestions = pantrySubs[key] || [];
  if (diet === 'vegan') suggestions = suggestions.filter(s => !/butter|milk|egg|chicken|beef/i.test(s));
  res.json({ ingredient, suggestions });
});

// Grocery aggregation helper
app.post('/grocery/from-plan', auth, async (req, res) => {
  await initDb();
  const { weekStartISO } = req.body;
  const plan = db.data.mealplans[req.user.id]?.[weekStartISO] || {};
  const recipeMap = Object.fromEntries(db.data.recipes.map(r => [r.id, r]));
  const items = {};
  for (const day of Object.keys(plan)) {
    const meals = plan[day];
    for (const slot of Object.keys(meals)) {
      const ids = Array.isArray(meals[slot]) ? meals[slot] : [meals[slot]];
      for (const id of ids) {
        const r = recipeMap[id];
        if (!r) continue;
        for (const ing of r.ingredients) {
          const key = `${ing.name}|${ing.unit||''}`.toLowerCase();
          items[key] ||= { name: ing.name, qty: 0, unit: ing.unit||'', notes: new Set() };
          items[key].qty += ing.qty || 1;
          if (ing.note) items[key].notes.add(ing.note);
        }
      }
    }
  }
  const list = Object.values(items).map(i => ({ name: i.name, qty: Number(i.qty.toFixed(2)), unit: i.unit, notes: [...i.notes] }));
  res.json(list);
});

// AI helpers (Gemini)
const AXIOS = (()=>{ try { return require('axios'); } catch { return null; } })();
async function geminiComplete(prompt) {
  if (!GEMINI_API_KEY) return 'AI key not set. Provide GEMINI_API_KEY to enable AI responses.';
  if (!AXIOS) return 'AI client unavailable (axios not installed).';
  try {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    const { data } = await AXIOS.post(url, {
      contents: [{ parts: [{ text: prompt }]}]
    }, { headers: { 'Content-Type': 'application/json', 'X-goog-api-key': GEMINI_API_KEY } });
    const text = data?.candidates?.[0]?.content?.parts?.map(p=>p.text).join('\n') || '';
    return text || 'No response';
  } catch (e) {
    return `AI error: ${e?.response?.status||''} ${e?.response?.data?.error?.message||e.message}`;
  }
}

app.post('/ai/complete', async (req, res) => {
  const { prompt } = req.body || {};
  const text = await geminiComplete(String(prompt||'Say hello'));
  res.json({ text });
});

app.post('/ai/mealplan', async (req, res) => {
  await initDb();
  const { weekStartISO, diet, maxTime } = req.body || {};
  const recipes = db.data.recipes.filter(r => (!diet || r.diets?.includes(diet)) && (!maxTime || r.totalTime <= Number(maxTime)));
  // Simple baseline: cycle through recipes
  const start = new Date(weekStartISO || new Date());
  const days = [...Array(7)].map((_,i)=>{ const d=new Date(start); d.setDate(d.getDate()+i); return d.toISOString().slice(0,10); });
  const slots = ['breakfast','lunch','dinner','snack'];
  const plan = {};
  let idx = 0;
  for (const day of days) {
    plan[day] = {};
    for (const s of slots) {
      if (recipes.length===0) continue;
      const r = recipes[idx % recipes.length]; idx++;
      plan[day][s] = r.id;
    }
  }
  // Try AI to refine names (optional)
  if (GEMINI_API_KEY && AXIOS) {
    const prompt = `Given this list of recipe IDs and titles: ${recipes.map(r=>`${r.id}=${r.title}`).join(', ')}\nCreate a 7-day meal plan mapping day->slot->id in pure JSON with keys as YYYY-MM-DD (start=${days[0]}). Slots: breakfast,lunch,dinner,snack. Only use given IDs. JSON only.`;
    const text = await geminiComplete(prompt);
    try { const parsed = JSON.parse(text); if (parsed && typeof parsed==='object') Object.assign(plan, parsed); } catch {}
  }
  res.json({ weekStartISO: days[0], slots: plan });
});

app.post('/ai/recipe', async (req, res) => {
  await initDb();
  const { query } = req.body || {};
  if (!query) return res.status(400).json({ error: 'query required' });
  const schemaHint = `Return JSON with keys: id,title,image,cuisine,diets,difficulty,totalTime,servings,nutrition{cal,protein,carbs,fat},tags,ingredients[{name,qty,unit,note?}],steps[{text,minutes}],source. Use url-safe id like r-<slug>.`;
  const text = await geminiComplete(`Create a friendly, cookable recipe: ${query}. ${schemaHint} JSON only.`);
  try {
    const recipe = JSON.parse(text);
    if (!recipe?.id) recipe.id = 'r-' + (Date.now());
    if (!db.data.recipes.find(r=>r.id===recipe.id)) {
      db.data.recipes.push(recipe);
      await db.write();
    }
    res.json(recipe);
  } catch (e) {
    res.json({ text });
  }
});

// Start
initDb().then(async () => {
  // Seed if empty
  if (!db.data.recipes || db.data.recipes.length === 0) {
    const seed = require('../data/recipes.seed.json');
    db.data.recipes = seed;
    await db.write();
  }
  // Merge optional extra recipes file if present
  try {
    const morePath = path.join(__dirname, '..', 'data', 'recipes.more.json');
    const more = require(morePath);
    if (Array.isArray(more)) {
      const have = new Set(db.data.recipes.map(r=>r.id));
      const add = more.filter(r=>r && r.id && !have.has(r.id));
      if (add.length) { db.data.recipes.push(...add); await db.write(); }
    }
  } catch {}
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
});

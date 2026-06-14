const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const PORT = process.env.PORT || 4000;
const DATA_DIR = path.join(__dirname, 'data');
const FARMERS_FILE = path.join(DATA_DIR, 'farmers.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(FARMERS_FILE)) fs.writeFileSync(FARMERS_FILE, '[]');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '5mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Get all farmers
app.get('/api/farmers', (req, res) => {
  try {
    const data = JSON.parse(fs.readFileSync(FARMERS_FILE, 'utf8'));
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to read data' });
  }
});

// Add a farmer (idempotent by phone if provided)
app.post('/api/farmers', (req, res) => {
  try {
    const farmer = req.body;
    const data = JSON.parse(fs.readFileSync(FARMERS_FILE, 'utf8'));

    // simple duplicate prevention by phone
    if (farmer?.biodata?.phone) {
      const existing = data.find(f => f.biodata?.phone === farmer.biodata.phone);
      if (existing) {
        // update existing
        Object.assign(existing, farmer, { updatedAt: new Date().toISOString() });
        fs.writeFileSync(FARMERS_FILE, JSON.stringify(data, null, 2));
        return res.json({ id: existing.id || null, updated: true });
      }
    }

    // add new
    const id = farmer.id || `srv_${Date.now()}`;
    const newFarmer = { id, ...farmer, createdAt: new Date().toISOString() };
    data.push(newFarmer);
    fs.writeFileSync(FARMERS_FILE, JSON.stringify(data, null, 2));
    res.json({ id, created: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save farmer' });
  }
});

app.listen(PORT, () => {
  console.log(`GBACINKU backend running on http://localhost:${PORT}`);
});

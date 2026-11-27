require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./db/pool');
const { authenticate, allowRoles } = require('./middleware/auth');

const app = express();
app.use(helmet());
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5175',
  'https://store-rating-platform-frontend-815w.onrender.com',
  ...(process.env.CLIENT_ORIGIN || '').split(',').map(origin => origin.trim()).filter(Boolean)
];
app.use(cors({origin:[...new Set(allowedOrigins)]}));
app.use(express.json({limit:'1mb'}));

app.get('/api/health', async (req,res) => {
  await pool.query('SELECT 1');
  res.json({status:'ok'});
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', authenticate, allowRoles('SYSTEM_ADMIN'), require('./routes/admin'));
app.use('/api/stores', authenticate, allowRoles('NORMAL_USER'), require('./routes/stores'));
app.use('/api/owner', authenticate, allowRoles('STORE_OWNER'), require('./routes/owner'));

app.use((req,res) => res.status(404).json({message:'Route not found.'}));
app.use((err,req,res,next) => {
  console.error(err);
  res.status(err.status || 500).json({message:err.status ? err.message : 'Internal server error.'});
});
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`API listening on ${port}`));

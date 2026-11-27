const router = require('express').Router();
const { body } = require('express-validator');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const validate = require('../middleware/validate');

router.get('/dashboard', async (req,res,next) => {
  try {
    const [u,s,r] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS count FROM users'),
      pool.query('SELECT COUNT(*)::int AS count FROM stores'),
      pool.query('SELECT COUNT(*)::int AS count FROM ratings')
    ]);
    res.json({ users:u.rows[0].count, stores:s.rows[0].count, ratings:r.rows[0].count });
  } catch(e) { next(e); }
});

router.post('/users', [
  body('name').trim().isLength({min:20,max:60}),
  body('email').trim().isEmail(),
  body('address').optional({values:'falsy'}).trim().isLength({max:400}),
  body('password').isLength({min:8,max:16}).matches(/[A-Z]/).matches(/[^A-Za-z0-9]/),
  body('role').isIn(['NORMAL_USER','SYSTEM_ADMIN','STORE_OWNER']),
  body('storeName').if((value,{req})=>req.body.role==='STORE_OWNER').trim().isLength({min:1,max:120}),
  body('storeEmail').if((value,{req})=>req.body.role==='STORE_OWNER').trim().isEmail(),
  body('storeAddress').if((value,{req})=>req.body.role==='STORE_OWNER').trim().isLength({min:1,max:400})
], validate, async (req,res,next) => {
  const client = await pool.connect();
  try {
    const {name,email,address='',password,role,storeName,storeEmail,storeAddress} = req.body;
    await client.query('BEGIN');
    const hash = await bcrypt.hash(password,12);
    const result = await client.query(
      `INSERT INTO users(name,email,address,password_hash,role) VALUES($1,$2,$3,$4,$5)
       RETURNING id,name,email,address,role`,[name,email.toLowerCase(),address,hash,role]
    );
    if (role === 'STORE_OWNER') {
      if (!storeName || !storeEmail || !storeAddress) throw Object.assign(new Error('Store name, email and address are required for a store owner.'),{status:400});
      await client.query('INSERT INTO stores(name,email,address,owner_id) VALUES($1,$2,$3,$4)',
        [storeName,storeEmail.toLowerCase(),storeAddress,result.rows[0].id]);
    }
    await client.query('COMMIT');
    res.status(201).json({user:result.rows[0]});
  } catch(e) { await client.query('ROLLBACK'); if(e.code==='23505') return res.status(409).json({message:'Email already exists or owner already has a store.'}); next(e); }
  finally { client.release(); }
});

router.post('/stores', [
  body('name').trim().isLength({min:1,max:120}),
  body('email').trim().isEmail(),
  body('address').trim().isLength({max:400}),
  body('ownerId').optional({values:'falsy'}).isInt()
], validate, async (req,res,next) => {
  try {
    const {name,email,address,ownerId=null} = req.body;
    if (ownerId) {
      const owner = await pool.query("SELECT id FROM users WHERE id=$1 AND role='STORE_OWNER'",[ownerId]);
      if (!owner.rows[0]) return res.status(400).json({message:'Selected owner account is invalid.'});
    }
    const {rows} = await pool.query(
      'INSERT INTO stores(name,email,address,owner_id) VALUES($1,$2,$3,$4) RETURNING *',
      [name,email.toLowerCase(),address,ownerId]
    );
    res.status(201).json({store:rows[0]});
  } catch(e) { next(e); }
});

router.get('/stores', async (req,res,next) => {
  try {
    const {search='',sort='name',order='asc',address='',email=''} = req.query;
    const allowed = ['name','email','address'];
    const sortCol = allowed.includes(sort) ? sort : 'name';
    const direction = order.toLowerCase()==='desc' ? 'DESC' : 'ASC';
    const {rows} = await pool.query(
      `SELECT s.id,s.name,s.email,s.address,COALESCE(ROUND(AVG(r.rating)::numeric,2),0) AS rating
       FROM stores s LEFT JOIN ratings r ON r.store_id=s.id
       WHERE s.name ILIKE $1 AND s.address ILIKE $2 AND s.email ILIKE $3
       GROUP BY s.id ORDER BY ${sortCol} ${direction}`,
      [`%${search}%`,`%${address}%`,`%${email}%`]
    );
    res.json({stores:rows});
  } catch(e) { next(e); }
});

router.get('/users', async (req,res,next) => {
  try {
    const {name='',email='',address='',role='',sort='name',order='asc'} = req.query;
    const allowed = ['name','email','address','role'];
    const sortCol = allowed.includes(sort) ? sort : 'name';
    const direction = order.toLowerCase()==='desc' ? 'DESC' : 'ASC';
    const {rows} = await pool.query(
      `SELECT id,name,email,address,role FROM users
       WHERE name ILIKE $1 AND email ILIKE $2 AND address ILIKE $3 AND ($4='' OR role=$4)
       ORDER BY ${sortCol} ${direction}`,
      [`%${name}%`,`%${email}%`,`%${address}%`,role]
    );
    res.json({users:rows});
  } catch(e) { next(e); }
});

router.get('/users/:id', async (req,res,next) => {
  try {
    const {rows} = await pool.query(
      `SELECT u.id,u.name,u.email,u.address,u.role,
       CASE WHEN u.role='STORE_OWNER' THEN (
         SELECT COALESCE(ROUND(AVG(r.rating)::numeric,2),0)
         FROM stores s LEFT JOIN ratings r ON r.store_id=s.id WHERE s.owner_id=u.id
       ) ELSE NULL END AS store_rating
       FROM users u WHERE u.id=$1`,[req.params.id]
    );
    if(!rows[0]) return res.status(404).json({message:'User not found.'});
    res.json({user:rows[0]});
  } catch(e) { next(e); }
});
module.exports = router;

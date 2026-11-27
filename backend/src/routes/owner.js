const router = require('express').Router();
const pool = require('../db/pool');

router.get('/dashboard', async (req,res,next) => {
  try {
    const {rows:stores} = await pool.query('SELECT id,name,address FROM stores WHERE owner_id=$1',[req.user.id]);
    if(!stores.length) return res.json({store:null,average_rating:0,ratings:[]});
    const store = stores[0];
    const {rows:ratings} = await pool.query(
      `SELECT u.id AS user_id,u.name,u.email,r.rating,r.updated_at
       FROM ratings r JOIN users u ON u.id=r.user_id
       WHERE r.store_id=$1 ORDER BY r.updated_at DESC`,[store.id]
    );
    const avg = await pool.query('SELECT COALESCE(ROUND(AVG(rating)::numeric,2),0) AS average FROM ratings WHERE store_id=$1',[store.id]);
    res.json({store,average_rating:Number(avg.rows[0].average),ratings});
  } catch(e) { next(e); }
});
module.exports = router;

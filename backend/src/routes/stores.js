const router = require('express').Router();
const { body } = require('express-validator');
const pool = require('../db/pool');
const validate = require('../middleware/validate');

router.get('/', async (req,res,next) => {
  try {
    const {search='',sort='name',order='asc'} = req.query;
    const sortCol = ['name','address'].includes(sort) ? sort : 'name';
    const direction = order.toLowerCase()==='desc' ? 'DESC' : 'ASC';
    const {rows} = await pool.query(
      `SELECT s.id,s.name,s.address,COALESCE(ROUND(AVG(r.rating)::numeric,2),0) AS overall_rating,
       (SELECT rating FROM ratings WHERE store_id=s.id AND user_id=$1) AS user_rating
       FROM stores s LEFT JOIN ratings r ON r.store_id=s.id
       WHERE s.name ILIKE $2 OR s.address ILIKE $2
       GROUP BY s.id ORDER BY ${sortCol} ${direction}`,
      [req.user.id,`%${search}%`]
    );
    res.json({stores:rows});
  } catch(e) { next(e); }
});

router.post('/:storeId/ratings', [body('rating').isInt({min:1,max:5})], validate, async (req,res,next) => {
  try {
    const store = await pool.query('SELECT id FROM stores WHERE id=$1',[req.params.storeId]);
    if(!store.rows[0]) return res.status(404).json({message:'Store not found.'});
    const {rows} = await pool.query(
      `INSERT INTO ratings(user_id,store_id,rating) VALUES($1,$2,$3)
       ON CONFLICT(user_id,store_id) DO UPDATE SET rating=EXCLUDED.rating,updated_at=NOW()
       RETURNING *`,[req.user.id,req.params.storeId,req.body.rating]
    );
    res.json({rating:rows[0],message:'Rating saved.'});
  } catch(e) { next(e); }
});
module.exports = router;

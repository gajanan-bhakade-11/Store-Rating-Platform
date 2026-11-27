const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const pool = require('../db/pool');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');

const nameRule = body('name').trim().isLength({ min: 20, max: 60 }).withMessage('Name must be 20–60 characters.');
const addressRule = body('address').optional({ values: 'falsy' }).isLength({ max: 400 }).withMessage('Address must be at most 400 characters.');
const emailRule = body('email').trim().isEmail().withMessage('Enter a valid email address.');
const passwordRule = body('password').isLength({ min: 8, max: 16 }).withMessage('Password must be 8–16 characters.')
  .matches(/[A-Z]/).withMessage('Password must include an uppercase letter.')
  .matches(/[^A-Za-z0-9]/).withMessage('Password must include a special character.');

router.post('/signup', [nameRule,emailRule,addressRule,passwordRule], validate, async (req,res,next) => {
  try {
    const { name,email,address='',password } = req.body;
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query(
      `INSERT INTO users(name,email,address,password_hash,role) VALUES($1,$2,$3,$4,'NORMAL_USER')
       RETURNING id,name,email,address,role`, [name,email.toLowerCase(),address,hash]
    );
    res.status(201).json({ user: rows[0] });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ message: 'Email is already registered.' });
    next(e);
  }
});

router.post('/login', [emailRule, body('password').notEmpty()], validate, async (req,res,next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [req.body.email.toLowerCase()]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(req.body.password,user.password_hash)))
      return res.status(401).json({ message: 'Invalid email or password.' });
    const token = jwt.sign({ id:user.id, role:user.role }, process.env.JWT_SECRET, { expiresIn:process.env.JWT_EXPIRES_IN || '1d' });
    const { password_hash, ...safeUser } = user;
    res.json({ token, user:safeUser });
  } catch(e) { next(e); }
});

router.get('/me', authenticate, (req,res) => res.json({ user:req.user }));

router.patch('/password', authenticate, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({min:8,max:16}).matches(/[A-Z]/).matches(/[^A-Za-z0-9]/)
], validate, async (req,res,next) => {
  try {
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id=$1',[req.user.id]);
    if (!(await bcrypt.compare(req.body.currentPassword,rows[0].password_hash)))
      return res.status(400).json({ message:'Current password is incorrect.' });
    const hash = await bcrypt.hash(req.body.newPassword,12);
    await pool.query('UPDATE users SET password_hash=$1 WHERE id=$2',[hash,req.user.id]);
    res.json({ message:'Password updated successfully.' });
  } catch(e) { next(e); }
});
module.exports = router;

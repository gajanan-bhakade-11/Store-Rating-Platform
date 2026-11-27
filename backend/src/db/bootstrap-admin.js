require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./pool');

const email = (process.env.INITIAL_ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.INITIAL_ADMIN_PASSWORD || '';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/;

(async () => {
  let client;
  let inTransaction = false;
  try {
    if (!email && !password) {
      console.log('Initial admin bootstrap skipped; credentials are not configured.');
      return;
    }
    if (!email || !password) {
      throw new Error('Set both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD.');
    }
    if (!emailPattern.test(email)) {
      throw new Error('INITIAL_ADMIN_EMAIL must be a valid email address.');
    }
    if (!passwordPattern.test(password)) {
      throw new Error('INITIAL_ADMIN_PASSWORD must be 8–16 characters and include an uppercase letter and special character.');
    }

    client = await pool.connect();
    await client.query('BEGIN');
    inTransaction = true;
    await client.query('SELECT pg_advisory_xact_lock(190875, 1)');

    const admin = await client.query("SELECT id FROM users WHERE role='SYSTEM_ADMIN' LIMIT 1");
    if (admin.rows[0]) {
      await client.query('COMMIT');
      inTransaction = false;
      console.log('An administrator already exists; bootstrap skipped.');
      return;
    }

    const existingUser = await client.query(
      'SELECT id,password_hash FROM users WHERE email=$1',
      [email]
    );
    if (existingUser.rows[0]) {
      const matchesPassword = await bcrypt.compare(password, existingUser.rows[0].password_hash);
      if (!matchesPassword) {
        throw new Error('INITIAL_ADMIN_EMAIL already exists; INITIAL_ADMIN_PASSWORD must match that account password.');
      }
      await client.query("UPDATE users SET role='SYSTEM_ADMIN' WHERE id=$1", [existingUser.rows[0].id]);
      await client.query('COMMIT');
      inTransaction = false;
      console.log('Existing account promoted to administrator.');
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await client.query(
      `INSERT INTO users(name,email,address,password_hash,role)
       VALUES($1,$2,$3,$4,'SYSTEM_ADMIN')`,
      ['Initial System Administrator', email, 'Administrator account', passwordHash]
    );
    await client.query('COMMIT');
    inTransaction = false;
    console.log('Initial administrator created.');
  } catch (error) {
    if (client && inTransaction) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Admin bootstrap rollback failed:', rollbackError);
      }
    }
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
})();

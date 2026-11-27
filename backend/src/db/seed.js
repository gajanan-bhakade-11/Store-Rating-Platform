require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./pool');

async function upsertUser(name, email, address, password, role) {
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    `INSERT INTO users(name,email,address,password_hash,role)
     VALUES($1,$2,$3,$4,$5)
     ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,address=EXCLUDED.address,
       password_hash=EXCLUDED.password_hash,role=EXCLUDED.role
     RETURNING id`,
    [name,email,address,hash,role]
  );
  return rows[0].id;
}
(async () => {
  try {
    const adminId = await upsertUser('System Administrator Account', 'admin@example.com', 'Admin Office', 'Admin@123', 'SYSTEM_ADMIN');
    await upsertUser('Regular Demo User Account', 'user@example.com', 'Demo User Address', 'User@123', 'NORMAL_USER');
    const ownerId = await upsertUser('Demo Store Owner Account', 'owner@example.com', 'Demo Store Address', 'Owner@123', 'STORE_OWNER');
    await pool.query(
      `INSERT INTO stores(name,email,address,owner_id)
       VALUES($1,$2,$3,$4) ON CONFLICT(owner_id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,address=EXCLUDED.address`,
      ['Demo Grocery Store','store@example.com','Main Road, Pune',ownerId]
    );
    console.log('Seed complete. Admin:', adminId);
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { await pool.end(); }
})();

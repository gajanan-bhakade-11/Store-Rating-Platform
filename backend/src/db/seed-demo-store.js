require('dotenv').config();
const pool = require('./pool');

(async () => {
  try {
    await pool.query(
      `INSERT INTO stores(name,email,address)
       SELECT $1,$2,$3
       WHERE NOT EXISTS (SELECT 1 FROM stores)`,
      ['Demo Grocery Store','store@example.com','Main Road, Pune']
    );
    console.log('Demo store seed check complete.');
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();

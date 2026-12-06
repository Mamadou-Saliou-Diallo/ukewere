
const pool = require("../config/db");

async function checkPayments() {
  try {
    const result = await pool.query(`
      SELECT status, COUNT(*) AS total
      FROM payments
      GROUP BY status
      ORDER BY status
    `);

    console.table(result.rows);

  } catch (error) {
    console.error("Erreur :", error.message);

  } finally {
    await pool.end();
  }
}

checkPayments();

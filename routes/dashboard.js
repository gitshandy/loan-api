const express = require("express");
const router = express.Router();
const db = require("../config/db");
const auth = require("../middleware/auth");

/**
 * ============================
 * DASHBOARD SUMMARY
 * ============================
 */
router.get("/summary", auth, (req, res) => {
  const userId = req.user.id;

  const summaryQuery = `
    SELECT
      COUNT(*) AS total_loans,
      SUM(CASE WHEN status = 'AKTIF' THEN 1 ELSE 0 END) AS active_loans,
      SUM(CASE WHEN status = 'LUNAS' THEN 1 ELSE 0 END) AS paid_loans,
      COALESCE(SUM(total_amount), 0) AS total_amount,
      COALESCE(SUM(total_amount - remaining_amount), 0) AS total_paid,
      COALESCE(SUM(remaining_amount), 0) AS total_remaining
    FROM loans
    WHERE user_id = ?
  `;

  db.query(summaryQuery, [userId], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json(result[0]);
  });
});

module.exports = router;

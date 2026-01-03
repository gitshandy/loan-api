const express = require("express");
const router = express.Router();
const db = require("../config/db");
const auth = require("../middleware/auth");

router.post("/", auth, (req, res) => {
  const { total_amount, tenor_month } = req.body;
  const monthly = total_amount / tenor_month;

  const data = {
    ...req.body,
    monthly_amount: monthly,
    remaining_amount: total_amount,
    status: "AKTIF",
  };

  db.query("INSERT INTO loans SET ?", data, () =>
    res.json({ msg: "Loan created" })
  );
});

router.get("/", auth, (req, res) => {
  const userId = req.user.id;

  let { page = 1, limit = 10, status, search, sort = "newest" } = req.query;

  page = parseInt(page);
  limit = parseInt(limit);
  const offset = (page - 1) * limit;

  let where = "WHERE user_id = ?";
  const params = [userId];

  if (status) {
    where += " AND status = ?";
    params.push(status);
  }

  if (search) {
    where += " AND partner_name LIKE ?";
    params.push(`%${search}%`);
  }

  const orderBy =
    sort === "oldest"
      ? "ORDER BY created_date ASC"
      : "ORDER BY created_date DESC";

  // 🔢 Query data
  const dataQuery = `
    SELECT *
    FROM loans
    ${where}
    ${orderBy}
    LIMIT ? OFFSET ?
  `;

  // 🔢 Query total count
  const countQuery = `
    SELECT COUNT(*) AS total
    FROM loans
    ${where}
  `;

  db.query(countQuery, params, (err, countResult) => {
    if (err) return res.status(500).json(err);

    const totalData = countResult[0].total;
    const totalPage = Math.ceil(totalData / limit);

    db.query(dataQuery, [...params, limit, offset], (err, dataResult) => {
      if (err) return res.status(500).json(err);

      res.json({
        data: dataResult,
        meta: {
          page,
          limit,
          total_data: totalData,
          total_page: totalPage,
        },
      });
    });
  });
});

router.get("/user/:user_id", auth, (req, res) => {
  const { user_id } = req.params;

  db.query(
    "SELECT * FROM loans WHERE user_id = ? ORDER BY created_date DESC",
    [user_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});

router.get("/:loan_id", auth, (req, res) => {
  const { loan_id } = req.params;

  db.query("SELECT * FROM loans WHERE id = ?", [loan_id], (err, result) => {
    if (err) return res.status(500).json(err);
    if (result.length === 0) {
      return res.status(404).json({ msg: "Loan not found" });
    }
    res.json(result[0]);
  });
});

module.exports = router;

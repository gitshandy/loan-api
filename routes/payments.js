const express = require("express");
const router = express.Router();
const db = require("../config/db");
const auth = require("../middleware/auth");
const upload = require("../middleware/upload");

/**
 * POST payment (cicilan / pelunasan)
 */
router.post("/", auth, upload.single("proof"), (req, res) => {
  const { loan_id, amount, payment_date, note } = req.body;
  const proofFile = req.file ? req.file.path : null;

  if (!loan_id || !amount) {
    return res.status(400).json({ msg: "loan_id and amount required" });
  }

  db.getConnection((err, conn) => {
    if (err) return res.status(500).json(err);

    conn.beginTransaction(() => {
      conn.query(
        "SELECT remaining_amount, status FROM loans WHERE id = ? AND user_id = ? FOR UPDATE",
        [loan_id, req.user.id],
        (err, loans) => {
          if (loans.length === 0) return rollback({ msg: "Loan not found" });

          const loan = loans[0];

          if (loan.status === "LUNAS")
            return rollback({ msg: "Loan already paid off" });

          if (amount > loan.remaining_amount)
            return rollback({ msg: "Overpayment" });

          conn.query(
            `INSERT INTO payments 
               (loan_id, amount, payment_date, note, proof_file)
               VALUES (?, ?, ?, ?, ?)`,
            [
              loan_id,
              amount,
              payment_date || new Date(),
              note || null,
              proofFile,
            ],
            () => {
              const newRemaining = loan.remaining_amount - amount;
              const status = newRemaining === 0 ? "LUNAS" : "AKTIF";

              conn.query(
                "UPDATE loans SET remaining_amount = ?, status = ? WHERE id = ?",
                [newRemaining, status, loan_id],
                () => {
                  conn.commit(() => {
                    conn.release();
                    res.json({
                      msg: "Payment success",
                      proof_file: proofFile,
                    });
                  });
                }
              );
            }
          );
        }
      );

      function rollback(err) {
        conn.rollback(() => {
          conn.release();
          res.status(400).json(err);
        });
      }
    });
  });
});

router.get("/:loan_id", auth, (req, res) => {
  const { loan_id } = req.params;

  db.query(
    `SELECT 
       id,
       loan_id,
       amount,
       payment_date,
       note,
       created_date
     FROM payments
     WHERE loan_id = ?
     ORDER BY payment_date ASC`,
    [loan_id],
    (err, result) => {
      if (err) return res.status(500).json(err);
      res.json(result);
    }
  );
});

router.get("/detail/:payment_id", auth, (req, res) => {
  const { payment_id } = req.params;

  const query = `
    SELECT 
      p.id,
      p.loan_id,
      p.amount,
      p.payment_date,
      p.note,
      p.proof_file
    FROM payments p
    JOIN loans l ON p.loan_id = l.id
    WHERE p.id = ? AND l.user_id = ?
  `;

  db.query(query, [payment_id, req.user.id], (err, result) => {
    if (err) return res.status(500).json(err);

    if (result.length === 0) {
      return res.status(404).json({ msg: "Payment not found" });
    }

    res.json(result[0]);
  });
});
module.exports = router;

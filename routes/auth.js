const express = require("express");
const router = express.Router();
const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const auth = require("../middleware/auth");

router.post("/register", auth, (req, res) => {
  const bcrypt = require("bcryptjs");
  const hashed = bcrypt.hashSync(req.body.password, 10);

  //   console.log(req);
  db.query(
    "INSERT INTO users (name, email, password) VALUES (?,?,?)",
    [req.body.name, req.body.email, hashed],
    () => res.json({ msg: "User registered" })
  );
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ msg: "Email & password required" });
  }

  db.query(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, users) => {
      if (err) return res.status(500).json(err);
      if (users.length === 0) {
        return res.status(401).json({ msg: "Invalid credentials" });
      }

      const user = users[0];
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        return res.status(401).json({ msg: "Invalid credentials" });
      }

      // 🔐 Generate Token
      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES }
      );

      res.json({
        msg: "Login success",
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    }
  );
});

module.exports = router;

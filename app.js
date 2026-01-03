const express = require("express");
const cors = require("cors");

const app = express();

const db = require("./config/db");

db.getConnection((err, conn) => {
  if (err) {
    console.error("DB connection failed:", err);
  } else {
    console.log("DB connected");
    conn.release();
  }
});

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/loans", require("./routes/loans"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/uploads", express.static("uploads"));

const PORT = process.env.APP_PORT || 3200;
app.listen(PORT, () => {
  console.log(`API running on port ${PORT}`);
});

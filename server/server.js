const express = require("express");

const app = express();
app.use(express.json());

app.get("/api/hello", (req, res) => {
  res.json({ message: "Hello from Express!" });
});

app.listen(3000, () => {
  console.log("API listening at http://localhost:3000");
});

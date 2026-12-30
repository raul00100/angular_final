import express from "express";
import cors from "cors";
import auth from "./routes/auth.js";

const app = express();

app.use(cors({ origin: "http://localhost:4200" }));
app.use(express.json());
app.use("/api/auth", auth);

app.listen(3000, () => {
  console.log("API listening at http://localhost:3000");
});

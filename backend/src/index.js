import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import clientRoutes from "./routes/client.routes.js";
import meetingRoutes from "./routes/meeting.routes.js";
import salesRoutes from "./routes/sales.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import reportRoutes from "./routes/report.routes.js";
import companyRoutes from "./routes/company.routes.js";
import documentRoutes from "./routes/document.routes.js";
import invoiceRoutes from "./routes/invoice.routes.js";
import quoteRoutes from "./routes/quote.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/documents", documentRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/quotes", quoteRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Something went wrong." });
});

app.use((req, res) => res.status(404).json({ error: "Route not found." }));

app.listen(PORT, () => {
  console.log(`CRM backend running on http://localhost:${PORT}`);
});

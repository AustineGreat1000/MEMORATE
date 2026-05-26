import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Support parsing JSON bodies
  app.use(express.json());

  // API endpoint: Fetch all current local leads
  app.get("/api/leads", (req, res) => {
    try {
      const fileCwd = process.cwd();
      const filePath = path.join(fileCwd, "leads.json");
      if (fs.existsSync(filePath)) {
        const fileContent = fs.readFileSync(filePath, "utf-8");
        return res.json(JSON.parse(fileContent));
      }
      return res.json([]);
    } catch (err) {
      console.error("Error reading leads file database:", err);
      return res.status(500).json({ error: "Could not retrieve local leads database" });
    }
  });

  // API endpoint: Capture a new lead and forward to Airtable if configured
  app.post("/api/leads", async (req, res) => {
    const { id, name, email, phone, company, source, timestamp } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: "Name and email are required parameters." });
    }

    const newLead = {
      id: typeof id === "string" && id.length > 0
        ? id
        : "lead_" + Math.random().toString(36).substring(2, 11),
      name,
      email,
      phone: phone || "",
      company: company || "",
      source: source || "Website lead form",
      timestamp: typeof timestamp === "string" ? timestamp : new Date().toISOString()
    };

    let savedLocally = false;
    let savedToAirtable = false;
    let airtableError = null;

    // 1. Persist the lead locally on the server filesystem in workspace root
    try {
      const fileCwd = process.cwd();
      const filePath = path.join(fileCwd, "leads.json");
      let allLeads = [];
      if (fs.existsSync(filePath)) {
        try {
          const content = fs.readFileSync(filePath, "utf-8");
          allLeads = JSON.parse(content);
          if (!Array.isArray(allLeads)) {
            allLeads = [];
          }
        } catch {
          allLeads = [];
        }
      }
      allLeads.push(newLead);
      fs.writeFileSync(filePath, JSON.stringify(allLeads, null, 2), "utf-8");
      savedLocally = true;
    } catch (err) {
      console.error("Error writing lead to local project database:", err);
    }

    // 2. Synchronize to external Airtable Base in real-time
    const pat = process.env.AIRTABLE_PAT;
    const baseId = process.env.AIRTABLE_BASE_ID;
    const tableId = process.env.AIRTABLE_TABLE || "Leads";

    if (pat && baseId) {
      try {
        const airtableUrl = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableId)}`;
        const response = await fetch(airtableUrl, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${pat}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            records: [
              {
                fields: {
                  "Name": newLead.name,
                  "Email": newLead.email,
                  "Phone": newLead.phone,
                  "Company": newLead.company,
                  "Source": newLead.source,
                  "Timestamp": newLead.timestamp
                }
              }
            ]
          })
        });

        if (response.ok) {
          savedToAirtable = true;
        } else {
          const errorData = await response.json().catch(() => ({}));
          console.error("Airtable API response error details:", errorData);
          airtableError = errorData.error?.message || `HTTP ${response.status} Error: ${response.statusText}`;
        }
      } catch (err) {
        console.error("Connection to Airtable API timed out or failed:", err);
        airtableError = err instanceof Error ? err.message : "Network error / Connection failure";
      }
    }

    return res.json({
      success: true,
      data: newLead,
      savedLocally,
      savedToAirtable,
      airtableStatus: pat && baseId ? (savedToAirtable ? "synced" : "failed") : "not_configured",
      airtableError
    });
  });

  // Attach Vite as middleware for hot module/asset resolution or SPA routing
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();

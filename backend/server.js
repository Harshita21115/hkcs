const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const {
  generateHkcsScore,
  explainScore,
  generateRecommendations,
} = require("./hkcs");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(bodyParser.json());

// Simple in-memory "users" and "applications" for demo.
// Replace with MongoDB + Mongoose models in production.
const users = [
  { id: 1, username: "admin", password: "admin123", role: "admin" },
  { id: 2, username: "farmer", password: "farmer123", role: "farmer" },
];

const applications = []; // { id, farmerName, input, result, createdAt }

// ---------- AUTH ----------
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(
    (u) => u.username === username && u.password === password
  );
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  // For demo we return a fake token and role; use real JWT in production.
  res.json({
    token: "fake-jwt-token",
    role: user.role,
    username: user.username,
  });
});

// Helpers: map new field names to HKCS engine inputs
function normalizeFarmerInput(body) {
  // New schema with Aadhaar_ID etc.
  if (body.Aadhaar_ID || body.Cultivated_Land_Area_acres) {
    // Map categorical Market_Risk into numeric index on 0–5 scale
    const marketRiskMap = {
      High: 4.5,
      Medium: 3,
      Low: 1.5,
    };
    const market_risk_index =
      marketRiskMap[body.Market_Risk] !== undefined
        ? marketRiskMap[body.Market_Risk]
        : 3;

    return {
      // For display in admin list; scoring engine ignores Aadhaar directly
      name: body.Aadhaar_ID,
      land_area_acres: Number(body.Cultivated_Land_Area_acres),
      repayment_history: body.Previous_Repayment_History,
      crop_type: body.Crop_Type,
      irrigation_source: body.Irrigation_Source,
      cultivation_cost: Number(body.Scale_of_Finance_INR),
      // We follow user's choice to ignore original yield_index and rely on income;
      // set yield_index to a neutral mid-band so it doesn't dominate the score.
      yield_index: 1200,
      market_risk_index,
      // Keep raw fields as well for admin / future ML models
      _raw: body,
    };
  }

  // Fallback to existing schema (backwards compatible)
  return body;
}

// ---------- HKCS LOAN CHECKER ----------
app.post("/api/hkcs/score", (req, res) => {
  try {
    const farmerInput = normalizeFarmerInput(req.body);
    const result = generateHkcsScore(farmerInput);
    const explanations = explainScore(result.parameterScores);
    const recommendations = generateRecommendations(
      farmerInput,
      result.finalScore
    );

    // Optional: save as an "application"
    applications.push({
      id: applications.length + 1,
      farmerName:
        (farmerInput._raw && farmerInput._raw.Aadhaar_ID) ||
        farmerInput.name ||
        "Unknown Farmer",
      input: farmerInput,
      result,
      explanations,
      recommendations,
      createdAt: new Date().toISOString(),
    });

    res.json({
      ...result,
      explanations,
      recommendations,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ---------- ADMIN DASHBOARD ----------
app.get("/api/admin/applications", (req, res) => {
  // In real app, protect with auth + role check
  res.json(applications);
});

app.get("/", (_req, res) => {
  res.send("HKCS Backend is running");
});

app.listen(PORT, () => {
  console.log(`HKCS backend running on http://localhost:${PORT}`);
});


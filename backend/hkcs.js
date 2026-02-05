// Hindustani Kisaan Credit Score (HKCS)
// Rule-based scoring engine ported from Python version

function validateFarmerInput(f) {
  const required = [
    "land_area_acres",
    "repayment_history",
    "crop_type",
    "irrigation_source",
    "cultivation_cost",
    "yield_index",
    "market_risk_index",
  ];

  for (const r of required) {
    if (!(r in f)) {
      throw new Error(`Missing field: ${r}`);
    }
  }

  if (f.land_area_acres <= 0) {
    throw new Error("Land area must be positive");
  }

  if (f.cultivation_cost <= 0) {
    throw new Error("Cultivation cost must be positive");
  }

  if (f.yield_index <= 0) {
    throw new Error("Yield index must be positive");
  }

  if (!(0 <= f.market_risk_index && f.market_risk_index <= 5)) {
    throw new Error("Market risk index must be between 0 and 5");
  }
}

// ----------------- SCORING FUNCTIONS -----------------

function scoreLandArea(area) {
  if (area < 1) return 8;
  if (area < 3) return 14;
  if (area < 6) return 18;
  return 22;
}

function scoreRepayment(history) {
  const mapping = {
    "On-Time": 18,
    Delayed: 10,
    Defaulted: 2,
  };
  return mapping[history] ?? 5;
}

function scoreCropType(crop) {
  const cashCrops = ["Cotton", "Sugarcane", "Grapes", "Coffee", "Arecanut"];
  const foodCrops = ["Rice", "Wheat", "Maize", "Jowar", "Bajra"];

  if (cashCrops.includes(crop)) return 14;
  if (foodCrops.includes(crop)) return 10;
  return 8;
}

function scoreIrrigation(irrigation) {
  const mapping = {
    Canal: 12,
    Tubewell: 11,
    Borewell: 10,
    "Open Well": 8,
    River: 6,
    Pond: 5,
    Rainfall: 2,
  };
  return mapping[irrigation] ?? 5;
}

function scoreCultivationCost(cost) {
  if (cost < 50000) return 6;
  if (cost < 120000) return 8;
  return 10;
}

function scoreYield(yieldIndex) {
  if (yieldIndex < 700) return 3;
  if (yieldIndex < 1200) return 5;
  if (yieldIndex < 1600) return 6;
  return 8;
}

function scoreMarketRisk(risk) {
  if (risk > 4) return 2;
  if (risk > 3) return 4;
  if (risk > 2) return 5;
  if (risk > 1) return 6;
  return 7;
}

// ----------------- MAIN HKCS SCORE ENGINE -----------------

function generateHkcsScore(farmerInput) {
  validateFarmerInput(farmerInput);

  const scores = {};

  scores["Land Area"] = scoreLandArea(farmerInput.land_area_acres);
  scores["Repayment History"] = scoreRepayment(farmerInput.repayment_history);
  scores["Crop Type"] = scoreCropType(farmerInput.crop_type);
  scores["Irrigation"] = scoreIrrigation(farmerInput.irrigation_source);
  scores["Cultivation Cost"] = scoreCultivationCost(farmerInput.cultivation_cost);
  scores["Yield"] = scoreYield(farmerInput.yield_index);
  scores["Market Risk"] = scoreMarketRisk(farmerInput.market_risk_index);

  const finalScore = Object.values(scores).reduce((a, b) => a + b, 0);

  let grade;
  if (finalScore >= 80) grade = "A - Excellent";
  else if (finalScore >= 65) grade = "B - Good";
  else if (finalScore >= 50) grade = "C - Moderate";
  else grade = "D - High Risk";

  return {
    parameterScores: scores,
    finalScore,
    riskGrade: grade,
  };
}

// ----------------- EXPLANATION ENGINE -----------------

function explainScore(scores) {
  const explanations = [];

  if (scores["Land Area"] < 14) {
    explanations.push("Small land holding reduces credit capacity.");
  }

  if (scores["Repayment History"] < 12) {
    explanations.push("Past repayment issues are negatively affecting your HKCS.");
  }

  if (scores["Irrigation"] < 8) {
    explanations.push("Unreliable irrigation source increases production risk.");
  }

  if (scores["Yield"] < 5) {
    explanations.push("Low yield performance indicates weaker income potential.");
  }

  if (scores["Market Risk"] < 5) {
    explanations.push("High market price volatility lowers credit stability.");
  }

  if (scores["Cultivation Cost"] < 8) {
    explanations.push("Cultivation scale is low compared to standard finance norms.");
  }

  return explanations;
}

// ----------------- RECOMMENDATION ENGINE -----------------

function generateRecommendations(farmerInput, finalScore) {
  const recs = [];

  if (farmerInput.irrigation_source === "Rainfall") {
    recs.push("Consider improving irrigation facilities like borewell or canal access.");
  }

  if (farmerInput.repayment_history !== "On-Time") {
    recs.push("Improve repayment discipline to boost creditworthiness.");
  }

  if (farmerInput.land_area_acres < 2) {
    recs.push("Increasing cultivated area can improve loan eligibility.");
  }

  if (farmerInput.market_risk_index > 3) {
    recs.push("Diversify crops to reduce exposure to market volatility.");
  }

  if (finalScore < 50) {
    recs.push("Overall credit profile is weak – focus on irrigation and repayment first.");
  } else if (finalScore < 70) {
    recs.push("Moderate profile – small improvements can raise your HKCS.");
  } else {
    recs.push("Strong credit profile – maintain current practices.");
  }

  return recs;
}

module.exports = {
  generateHkcsScore,
  explainScore,
  generateRecommendations,
}


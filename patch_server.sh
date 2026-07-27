sed -i 's/    seedDemoResearcher();/    if (process.env.SEED_DEMO_DATA === "true") seedDemoResearcher();/g' server.ts
sed -i 's/    seedCanonicalStudy();/    if (process.env.SEED_DEMO_DATA === "true") seedCanonicalStudy();/g' server.ts
sed -i 's/    seedIndiaITStudy();/    if (process.env.SEED_DEMO_DATA === "true") seedIndiaITStudy();/g' server.ts
sed -i 's/    repairAndBackfillCanonicalData();/    if (process.env.SEED_DEMO_DATA === "true") repairAndBackfillCanonicalData();/g' server.ts

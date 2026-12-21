/**
 * Lines of code per project: non-blank lines in tracked source files
 * (notebooks count their code cells). Excludes dependencies, lockfiles,
 * minified bundles, type declarations, files over 600 KB, and generated
 * output in public/ or static/ folders. PreFlight is a fork, so it counts
 * only the net lines added by the owner's own commits. ClaimSignal includes
 * its JevGate repo. Team projects count the whole repository.
 * Merchant counted from merchant-dev/Merchant on 2026-12-10.
 * Other projects counted 2026-12-09.
 */
export type ProjectLoc = { loc: number; languages: Record<string, number> };

export const locCountedOn = "2026-12-09";

export const projectLoc: Record<string, ProjectLoc> = {
  "merchant": { loc: 717240, languages: {"Python": 209064, "TypeScript": 156667, "JavaScript": 128624, "Swift": 90149, "SQL": 82636, "HTML": 36449, "Shell": 7415, "CSS": 4410, "PowerShell": 1826} },
  "persona-pundit": { loc: 29597, languages: {"TypeScript": 26126, "JavaScript": 2253, "CSS": 1202, "HTML": 16} },
  "mattergraph": { loc: 28477, languages: {"TypeScript": 26664, "JavaScript": 859, "Python": 579, "CSS": 375} },
  "lex-orchestrator": { loc: 25020, languages: {"TypeScript": 24707, "CSS": 154, "Python": 138, "JavaScript": 21} },
  "language-lineage": { loc: 25011, languages: {"TypeScript": 21002, "CSS": 3724, "HTML": 186, "JavaScript": 99} },
  "raichu": { loc: 23284, languages: {"TypeScript": 17114, "Swift": 4675, "CSS": 937, "Python": 316, "JavaScript": 173, "Shell": 69} },
  "nerdplexity": { loc: 22569, languages: {"TypeScript": 20115, "CSS": 1082, "JavaScript": 913, "SQL": 187, "Python": 171, "Shell": 83, "HTML": 18} },
  "preflight": { loc: 19918, languages: {"Vue": 8948, "Python": 8189, "JavaScript": 2777, "HTML": 4} },
  "jobsboard": { loc: 19100, languages: {"Python": 13409, "JavaScript": 2723, "TypeScript": 1859, "CSS": 483, "HTML": 407, "SQL": 219} },
  "ai-job-application-agent": { loc: 13082, languages: {"Python": 6910, "JavaScript": 3228, "CSS": 1539, "HTML": 1307, "Shell": 98} },
  "claimsignal": { loc: 10118, languages: {"TypeScript": 4289, "Python": 3418, "JavaScript": 1753, "CSS": 484, "HTML": 174} },
  "claudos": { loc: 9912, languages: {"JavaScript": 7919, "CSS": 1891, "HTML": 102} },
  "funny-news": { loc: 9295, languages: {"TypeScript": 8900, "CSS": 172, "JavaScript": 120, "SQL": 103} },
  "kemlang": { loc: 8509, languages: {"TypeScript": 4830, "Python": 2873, "HTML": 392, "Shell": 147, "CSS": 141, "JavaScript": 126} },
  "ai-resume-customizer": { loc: 6004, languages: {"JavaScript": 4340, "CSS": 1394, "HTML": 270} },
  "airnet": { loc: 5889, languages: {"JavaScript": 3126, "CSS": 2227, "Python": 488, "HTML": 24, "TypeScript": 24} },
  "house-price-ml-pipeline": { loc: 5686, languages: {"Python": 5686} },
  "tallycart": { loc: 5222, languages: {"Swift": 4821, "SQL": 401} },
  "ai-study-buddy": { loc: 4777, languages: {"TypeScript": 4620, "CSS": 117, "JavaScript": 31, "Shell": 9} },
  "ruthie-realty": { loc: 4776, languages: {"CSS": 2284, "PHP": 1906, "JavaScript": 535, "Shell": 51} },
  "lattice": { loc: 4276, languages: {"TypeScript": 4237, "SQL": 39} },
  "linkedin-connections": { loc: 3581, languages: {"Python": 2297, "TypeScript": 1189, "Shell": 51, "CSS": 22, "JavaScript": 22} },
  "rtx-tracker": { loc: 3549, languages: {"JavaScript": 1205, "Python": 1149, "CSS": 865, "HTML": 330} },
  "ai-system-design-generator": { loc: 2832, languages: {"CSS": 1110, "TypeScript": 878, "JavaScript": 735, "HTML": 109} },
  "ai-slop-detector": { loc: 2446, languages: {"Python": 2446} },
  "one-router": { loc: 2260, languages: {"TypeScript": 2260} },
  "linkedin-assistant": { loc: 2236, languages: {"TypeScript": 2169, "CSS": 56, "JavaScript": 11} },
  "voice4-core": { loc: 999, languages: {"Python": 999} },
  "deliberation-engine": { loc: 916, languages: {"Python": 916} },
  "location-based-file-sharing": { loc: 837, languages: {"JavaScript": 500, "CSS": 213, "HTML": 124} },
  "regional-impact-of-patents": { loc: 746, languages: {"Python": 745, "Shell": 1} },
  "rag-search-engine": { loc: 707, languages: {"Python": 707} },
  "agentic-system-patterns": { loc: 696, languages: {"Python": 696} },
  "get-to-know-me-bot": { loc: 676, languages: {"Python": 676} },
  "mirofish-api-server": { loc: 640, languages: {"Python": 640} },
  "superstore-dashboard": { loc: 421, languages: {"R": 421} },
  "deepseek-r1-rag": { loc: 146, languages: {"Python": 146} },
  "jd-keyword-extractor": { loc: 113, languages: {"Python": 74, "HTML": 30, "Shell": 9} },
  "care-coordination": { loc: 71, languages: {"Python": 71} },
  "game-analytics": { loc: 53, languages: {"Python": 53} },
};

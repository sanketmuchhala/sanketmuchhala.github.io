import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const profileSource = await readFile(path.join(root, "src/data/profile.ts"), "utf8");
const packageJson = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const pick = (key) => {
  const match = profileSource.match(new RegExp(`\\b${key}:\\s*"([^"]+)"`));
  if (!match) throw new Error(`Could not read ${key} from src/data/profile.ts`);
  return match[1];
};
const name = pick("name");
const role = pick("role");
const email = pick("email");
const site = "https://sanketmuchhala.com";
const endpoints = ["/llms.txt", "/llms-full.txt", "/profile.json", "/projects.md", "/resume.md", "/feed.xml", "/api/frontier-models.json"];
const wellKnown = path.join(root, "public/.well-known");
await mkdir(wellKnown, { recursive: true });
await writeFile(path.join(wellKnown, "agent-card.json"), `${JSON.stringify({
  name,
  description: `${role} portfolio with machine-readable projects, experience, and skills.`,
  url: site,
  provider: { organization: name, url: site },
  version: "1.0.0",
  capabilities: { streaming: false, pushNotifications: false, stateTransitionHistory: false },
  documentationUrl: `${site}/llms.txt`,
  endpoints: endpoints.map((endpoint) => `${site}${endpoint}`),
  contact: email,
}, null, 2)}\n`);

const expires = new Date();
expires.setUTCFullYear(expires.getUTCFullYear() + 2);
await writeFile(path.join(wellKnown, "security.txt"), [
  `Contact: mailto:${email}`,
  `Canonical: ${site}/.well-known/security.txt`,
  "Preferred-Languages: en",
  `Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, "Z")}`,
  "",
].join("\n"));
await writeFile(path.join(root, "public/humans.txt"), [
  `/* ${name} — ${role} */`,
  `/* Site: ${site} */`,
  `/* Built with Next.js ${packageJson.dependencies.next}, TypeScript, and Tailwind CSS. */`,
  `/* Contact: ${email} */`,
  "",
].join("\n"));

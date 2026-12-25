// Builds the OpenAI plugin: takes the skills and the icon from the Claude
// plugin repo (the one place where the skills are edited), checks the result
// against OpenAI's submission limits, and writes the folder and the ZIP.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const CLAUDE_REPO = resolve(ROOT, process.env.CLAUDE_PLUGIN_REPO ?? '../tai-claude-plugin');
const CLAUDE_PLUGIN = join(CLAUDE_REPO, 'plugins/treedis-tai');
const OUT = join(ROOT, 'build/treedis-tai');
const ZIP = join(ROOT, 'build/tai-openai-plugin.zip');
const PUBLIC_MCP_URL = 'https://treedis.com/mcp';
// Limits for a public submission: developers.openai.com/plugins/deploy/submission
const TEXT_LIMITS = { displayName: 30, shortDescription: 30, longDescription: 4000, developerName: 80 };
const URL_FIELDS = ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL'];
const MAX_PROMPTS = 3;
const MAX_PROMPT_LENGTH = 128;
const POSITIVE_CASES = 5;
const NEGATIVE_CASES = 3;

rmSync(join(ROOT, 'build'), { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'plugin'), OUT, { recursive: true });
cpSync(join(ROOT, 'LICENSE'), join(OUT, 'LICENSE'));
cpSync(join(CLAUDE_PLUGIN, 'skills'), join(OUT, 'skills'), { recursive: true });
cpSync(join(CLAUDE_PLUGIN, '.claude-plugin/icon.png'), join(OUT, 'assets/icon.png'));

const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const manifest = json(join(OUT, 'plugin.json'));
const { interface: listing, onboardingSkill, review } = manifest.extensions['com.openai'];
const server = json(join(OUT, 'mcp.json')).mcpServers.treedis;
const tools = new Set(json(join(CLAUDE_REPO, 'mcp-tools.json')));
const problems = [];
const need = (ok, message) => ok || problems.push(message);

for (const [field, max] of Object.entries(TEXT_LIMITS))
  need(listing[field]?.length > 0 && listing[field].length <= max, `${field}: 1 to ${max} characters`);
for (const field of URL_FIELDS)
  need(listing[field]?.startsWith('https://'), `${field}: must be an https URL`);
need(listing.defaultPrompt.length <= MAX_PROMPTS, `defaultPrompt: at most ${MAX_PROMPTS}`);
for (const prompt of listing.defaultPrompt)
  need(prompt.length <= MAX_PROMPT_LENGTH, `defaultPrompt too long: ${prompt}`);
for (const path of [listing.logo, listing.composerIcon, onboardingSkill])
  need(existsSync(join(OUT, path)), `missing file: ${path}`);
need(server.url === PUBLIC_MCP_URL, `mcp.json: the url must be ${PUBLIC_MCP_URL}`);

const { positive, negative } = review.test_cases;
need(positive.length === POSITIVE_CASES, `need ${POSITIVE_CASES} positive test cases`);
need(negative.length === NEGATIVE_CASES, `need ${NEGATIVE_CASES} negative test cases`);
for (const { description, tools_triggered } of positive)
  for (const tool of tools_triggered.split(', '))
    need(tools.has(tool), `test case "${description}": ${tool} is not an MCP tool`);

const skills = readdirSync(join(OUT, 'skills'));
for (const skill of skills)
  need(
    !/claude/i.test(readFileSync(join(OUT, 'skills', skill, 'SKILL.md'), 'utf8')),
    `${skill}: names Claude, so it does not fit ChatGPT`,
  );

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
execFileSync('zip', ['-qrX', ZIP, '.'], { cwd: OUT });
console.log(`ok: ${skills.length} skills, ${ZIP}`);

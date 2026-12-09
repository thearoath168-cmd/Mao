// Chat with the agent in the terminal (no Telegram needed):
//   node --env-file-if-exists=.env src/cli.js
process.env.TZ = process.env.BOT_TZ || "Asia/Phnom_Penh";
const readline = await import("node:readline/promises");
const fs = await import("node:fs");
const path = await import("node:path");
const { runAgent } = await import("./agent.js");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const history = [];
console.log("🔮 Khmer Fortune Teller AI — type a question (Ctrl+C to quit)\n");
for (;;) {
  const q = (await rl.question("> ")).trim();
  if (!q) continue;
  const snapshot = history.length;
  try {
    const files = [];
    const reply = await runAgent(history, q, { userId: "cli", files, onTool: (n) => console.log(`  · ${n}`) });
    console.log("\n" + reply + "\n");
    for (const f of files) {
      const dir = path.resolve(process.env.DATA_DIR || "data", "files");
      fs.mkdirSync(dir, { recursive: true });
      const out = path.join(dir, f.filename);
      fs.writeFileSync(out, f.html);
      console.log(`📄 Saved ${out}\n`);
    }
  } catch (err) {
    history.splice(snapshot);
    console.error("Error:", err.message);
  }
}

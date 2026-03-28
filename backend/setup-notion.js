// Run this ONCE to set up your Notion databases correctly
// node setup-notion.js

import dotenv from "dotenv";
dotenv.config();

const NOTION_TOKEN = process.env.NOTION_TOKEN;
const NOTION_CONTEXTS_DB = process.env.NOTION_CONTEXTS_DB;
const NOTION_MESSAGES_DB = process.env.NOTION_MESSAGES_DB;

const headers = {
  "Authorization": `Bearer ${NOTION_TOKEN}`,
  "Content-Type": "application/json",
  "Notion-Version": "2022-06-28",
};

async function notion(endpoint, method = "GET", body = null) {
  const res = await fetch(`https://api.notion.com/v1${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (data.object === "error") throw new Error(data.message);
  return data;
}

async function setup() {
  console.log("Setting up Notion databases for PickUp...\n");

  // ── Setup Contexts database ──
  console.log("1. Configuring Contexts database...");
  await notion(`/databases/${NOTION_CONTEXTS_DB}`, "PATCH", {
    properties: {
      "Name": { title: {} },
      "Context ID": { rich_text: {} },
      "Last Active": { date: {} },
      "Next Step": { rich_text: {} },
      "Status": {
        select: {
          options: [
            { name: "Active", color: "green" },
            { name: "Archived", color: "gray" },
          ],
        },
      },
    },
  });
  console.log("✓ Contexts database ready\n");

  // ── Setup Messages database ──
  console.log("2. Configuring Messages database...");
  await notion(`/databases/${NOTION_MESSAGES_DB}`, "PATCH", {
    properties: {
      "Name": { title: {} },
      "Email": { email: {} },
      "Reason": {
        select: {
          options: [
            { name: "Feedback", color: "blue" },
            { name: "Bug report", color: "red" },
            { name: "Suggestion", color: "yellow" },
            { name: "Just saying hi", color: "green" },
            { name: "General", color: "gray" },
          ],
        },
      },
      "Date": { date: {} },
    },
  });
  console.log("✓ Messages database ready\n");

  // ── Verify connection ──
  console.log("3. Verifying Notion connection...");
  const me = await notion("/users/me");
  console.log(`✓ Connected as: ${me.name || me.bot?.owner?.user?.name || "Notion Bot"}\n`);

  console.log("✅ Setup complete! PickUp is now connected to Notion.");
  console.log("   Restart your server with: node server.js");
}

setup().catch(err => {
  console.error("❌ Setup failed:", err.message);
  console.error("\nMake sure your .env has:");
  console.error("  NOTION_TOKEN=secret_...");
  console.error("  NOTION_CONTEXTS_DB=...");
  console.error("  NOTION_MESSAGES_DB=...");
});
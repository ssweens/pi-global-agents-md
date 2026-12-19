import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, sep } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const DEFAULT_FILE = join(homedir(), ".agents", "AGENTS.md");
const DISABLED = process.argv.includes("--no-context-files") || process.argv.includes("-nc");
const SUBSESSION_MARKER = `${sep}subsessions${sep}`;

type InstallOptions = {
  filePath?: string;
  disabled?: boolean;
};

function canonical(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
}

export function registerGlobalAgentsMd(
  pi: ExtensionAPI,
  { filePath = DEFAULT_FILE, disabled = DISABLED }: InstallOptions = {},
): void {
  pi.on("before_agent_start", (event, ctx) => {
    if (disabled) return;
    if (ctx.sessionManager.getSessionFile()?.includes(SUBSESSION_MARKER)) return;

    let content: string;
    try {
      content = readFileSync(filePath, "utf8");
    } catch {
      return;
    }
    if (!content.trim()) return;

    const options = event.systemPromptOptions;
    const files = options.contextFiles ?? [];
    const target = canonical(filePath);
    if (files.some((file) => canonical(file.path) === target || file.content === content)) return;

    options.contextFiles = [{ path: filePath, content }, ...files];
  });
}

export default function globalAgentsMd(pi: ExtensionAPI): void {
  registerGlobalAgentsMd(pi);
}

import { tool } from "@opencode-ai/plugin"

export default tool({
  description:
    "Fetch logs from a deployed Modal app. Shows recent stdout/stderr output from the app's containers. Useful for debugging deployment failures, runtime errors, and monitoring app behavior.",
  args: {
    app_name: tool.schema
      .string()
      .describe("Name of the Modal app to fetch logs for"),
    num_lines: tool.schema
      .number()
      .optional()
      .describe("Number of recent log lines to fetch (default: 100)"),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"

    const cmdArgs = ["modal", "app", "logs", args.app_name, "--env", env]

    const proc = Bun.spawn(cmdArgs, {
      cwd: context.directory,
      stdout: "pipe",
      stderr: "pipe",
    })

    // Set a timeout to avoid hanging on streaming logs
    const timeout = setTimeout(() => {
      proc.kill()
    }, 15000)

    const stdout = await new Response(proc.stdout).text()
    const stderr = await new Response(proc.stderr).text()
    const exitCode = await proc.exited

    clearTimeout(timeout)

    const lines = stdout.trim().split("\n")
    const numLines = args.num_lines || 100
    const truncated = lines.slice(-numLines).join("\n")

    if (!stdout.trim() && stderr.trim()) {
      return `Error fetching logs: ${stderr.trim()}`
    }

    if (!stdout.trim()) {
      return `No logs found for app '${args.app_name}'.`
    }

    return `Logs for '${args.app_name}' (last ${Math.min(lines.length, numLines)} lines):\n${truncated}`
  },
})

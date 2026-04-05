import { tool } from "@opencode-ai/plugin"

export const list = tool({
  description:
    "List all deployed Modal apps. Shows app name, ID, state, and running container count. Use this to get an overview of what's currently deployed.",
  args: {
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"
    const proc = Bun.spawn(["modal", "app", "list", "--env", env, "--json"], {
      cwd: context.directory,
      stdout: "pipe",
      stderr: "pipe",
    })
    const stdout = await new Response(proc.stdout).text()
    const stderr = await new Response(proc.stderr).text()
    const exitCode = await proc.exited

    if (exitCode !== 0) {
      return `Error listing apps: ${stderr.trim() || stdout.trim()}`
    }

    if (!stdout.trim()) {
      return "No deployed apps found."
    }

    return stdout.trim()
  },
})

export const stop = tool({
  description:
    "Stop a running Modal app by name. This terminates all containers for the app.",
  args: {
    app_name: tool.schema.string().describe("Name of the Modal app to stop"),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"
    const proc = Bun.spawn(
      ["modal", "app", "stop", args.app_name, "--env", env],
      {
        cwd: context.directory,
        stdout: "pipe",
        stderr: "pipe",
      },
    )
    const stdout = await new Response(proc.stdout).text()
    const stderr = await new Response(proc.stderr).text()
    const exitCode = await proc.exited

    if (exitCode !== 0) {
      return `Error stopping app '${args.app_name}': ${stderr.trim() || stdout.trim()}`
    }

    return `App '${args.app_name}' stopped successfully.`
  },
})

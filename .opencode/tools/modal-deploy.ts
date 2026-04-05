import { tool } from "@opencode-ai/plugin"

export default tool({
  description:
    "Deploy a Modal app from a Python file. Runs `modal deploy <file>` which creates a persistent deployment. The file should contain a Modal App with functions decorated with @app.function().",
  args: {
    file: tool.schema
      .string()
      .describe("Path to the Python file containing the Modal app"),
    app_name: tool.schema
      .string()
      .optional()
      .describe("Override the app name for deployment"),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const cmdArgs = ["modal", "deploy", args.file]
    if (args.app_name) {
      cmdArgs.push("--name", args.app_name)
    }
    if (args.environment) {
      cmdArgs.push("--env", args.environment)
    }

    const proc = Bun.spawn(cmdArgs, {
      cwd: context.directory,
      stdout: "pipe",
      stderr: "pipe",
    })
    const stdout = await new Response(proc.stdout).text()
    const stderr = await new Response(proc.stderr).text()
    const exitCode = await proc.exited

    if (exitCode !== 0) {
      return `Deployment failed:\n${stderr.trim()}\n${stdout.trim()}`
    }

    return `Deployment successful:\n${stdout.trim()}`
  },
})

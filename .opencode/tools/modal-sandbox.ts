import { tool } from "@opencode-ai/plugin"

export const create = tool({
  description:
    "Create a new Modal sandbox (interactive container). Sandboxes provide isolated execution environments with optional GPU access. Returns the sandbox ID for subsequent commands.",
  args: {
    image: tool.schema
      .string()
      .optional()
      .describe(
        "Base image (e.g., 'python:3.11-slim', 'debian_slim'). Defaults to Modal's base image.",
      ),
    gpu: tool.schema
      .string()
      .optional()
      .describe(
        "GPU type to attach (e.g., 'T4', 'A100', 'H100', 'H100:2' for 2x). Omit for CPU-only.",
      ),
    timeout: tool.schema
      .number()
      .optional()
      .describe("Max lifetime in seconds (default: 300, max: 86400)"),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const cmdArgs = ["modal", "sandbox", "create"]

    if (args.image) {
      cmdArgs.push("--image", args.image)
    }
    if (args.gpu) {
      cmdArgs.push("--gpu", args.gpu)
    }
    if (args.timeout) {
      cmdArgs.push("--timeout", String(args.timeout))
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
      return `Failed to create sandbox: ${stderr.trim() || stdout.trim()}`
    }

    return `Sandbox created:\n${stdout.trim()}`
  },
})

export const list = tool({
  description:
    "List all active Modal sandboxes. Shows sandbox ID, status, and creation time.",
  args: {
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"
    const proc = Bun.spawn(
      ["modal", "sandbox", "list", "--env", env, "--json"],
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
      return `Error listing sandboxes: ${stderr.trim() || stdout.trim()}`
    }

    if (!stdout.trim()) {
      return "No active sandboxes found."
    }

    return stdout.trim()
  },
})

export const exec = tool({
  description:
    "Execute a command inside a running Modal sandbox. Use this to run scripts, install packages, or inspect the sandbox environment.",
  args: {
    sandbox_id: tool.schema
      .string()
      .describe("The sandbox ID (from sandbox create or list)"),
    command: tool.schema
      .string()
      .describe("Shell command to execute inside the sandbox"),
  },
  async execute(args, context) {
    const proc = Bun.spawn(
      ["modal", "sandbox", "exec", args.sandbox_id, "bash", "-c", args.command],
      {
        cwd: context.directory,
        stdout: "pipe",
        stderr: "pipe",
      },
    )

    const timeout = setTimeout(() => {
      proc.kill()
    }, 30000)

    const stdout = await new Response(proc.stdout).text()
    const stderr = await new Response(proc.stderr).text()
    const exitCode = await proc.exited

    clearTimeout(timeout)

    if (exitCode !== 0) {
      return `Command failed (exit ${exitCode}):\nstdout: ${stdout.trim()}\nstderr: ${stderr.trim()}`
    }

    return stdout.trim() || "(no output)"
  },
})

export const terminate = tool({
  description: "Terminate a running Modal sandbox by ID.",
  args: {
    sandbox_id: tool.schema
      .string()
      .describe("The sandbox ID to terminate"),
  },
  async execute(args, context) {
    const proc = Bun.spawn(
      ["modal", "sandbox", "terminate", args.sandbox_id],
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
      return `Failed to terminate sandbox: ${stderr.trim() || stdout.trim()}`
    }

    return `Sandbox '${args.sandbox_id}' terminated.`
  },
})

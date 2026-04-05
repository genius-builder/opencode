import { tool } from "@opencode-ai/plugin"

export const list = tool({
  description:
    "List all Modal volumes. Volumes provide persistent, shared file storage across Modal functions and sandboxes.",
  args: {
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"
    const proc = Bun.spawn(
      ["modal", "volume", "list", "--env", env, "--json"],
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
      return `Error listing volumes: ${stderr.trim() || stdout.trim()}`
    }

    if (!stdout.trim()) {
      return "No volumes found."
    }

    return stdout.trim()
  },
})

export const ls = tool({
  description:
    "List files and directories inside a Modal volume. Use this to inspect what data is stored in a volume.",
  args: {
    volume_name: tool.schema.string().describe("Name of the Modal volume"),
    path: tool.schema
      .string()
      .optional()
      .describe("Path inside the volume to list (default: '/')"),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"
    const volumePath = `${args.volume_name}:${args.path || "/"}`
    const proc = Bun.spawn(["modal", "volume", "ls", volumePath, "--env", env], {
      cwd: context.directory,
      stdout: "pipe",
      stderr: "pipe",
    })
    const stdout = await new Response(proc.stdout).text()
    const stderr = await new Response(proc.stderr).text()
    const exitCode = await proc.exited

    if (exitCode !== 0) {
      return `Error listing volume contents: ${stderr.trim() || stdout.trim()}`
    }

    if (!stdout.trim()) {
      return `Volume '${args.volume_name}' at '${args.path || "/"}' is empty.`
    }

    return stdout.trim()
  },
})

export const create = tool({
  description: "Create a new Modal volume for persistent storage.",
  args: {
    volume_name: tool.schema
      .string()
      .describe("Name for the new volume"),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"
    const proc = Bun.spawn(
      ["modal", "volume", "create", args.volume_name, "--env", env],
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
      return `Failed to create volume: ${stderr.trim() || stdout.trim()}`
    }

    return `Volume '${args.volume_name}' created successfully.\n${stdout.trim()}`
  },
})

export const rm = tool({
  description:
    "Delete a file or directory from a Modal volume.",
  args: {
    volume_name: tool.schema.string().describe("Name of the Modal volume"),
    path: tool.schema
      .string()
      .describe("Path inside the volume to delete"),
    recursive: tool.schema
      .boolean()
      .optional()
      .describe("Delete directories recursively (default: false)"),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const env = args.environment || "main"
    const volumePath = `${args.volume_name}:${args.path}`
    const cmdArgs = ["modal", "volume", "rm", volumePath, "--env", env]
    if (args.recursive) {
      cmdArgs.push("-r")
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
      return `Failed to delete: ${stderr.trim() || stdout.trim()}`
    }

    return `Deleted '${args.path}' from volume '${args.volume_name}'.`
  },
})

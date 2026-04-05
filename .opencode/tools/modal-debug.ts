import { tool } from "@opencode-ai/plugin"

export default tool({
  description:
    "Run a Modal app locally for debugging. Executes `modal run <file>` which runs the app ephemerally and shows all output including errors, tracebacks, and print statements in real-time. This is the primary debugging tool - use it to test before deploying.",
  args: {
    file: tool.schema
      .string()
      .describe("Path to the Python file containing the Modal app"),
    function_name: tool.schema
      .string()
      .optional()
      .describe(
        "Specific function to run (default: runs the @app.local_entrypoint)",
      ),
    args: tool.schema
      .string()
      .optional()
      .describe(
        "Arguments to pass to the function (space-separated)",
      ),
    environment: tool.schema
      .string()
      .optional()
      .describe("Modal environment name (default: 'main')"),
  },
  async execute(args, context) {
    const cmdArgs = ["modal", "run"]

    if (args.environment) {
      cmdArgs.push("--env", args.environment)
    }

    if (args.function_name) {
      cmdArgs.push(`${args.file}::${args.function_name}`)
    } else {
      cmdArgs.push(args.file)
    }

    if (args.args) {
      cmdArgs.push(...args.args.split(" "))
    }

    const proc = Bun.spawn(cmdArgs, {
      cwd: context.directory,
      stdout: "pipe",
      stderr: "pipe",
    })

    // Timeout after 60s to avoid hanging
    const timeout = setTimeout(() => {
      proc.kill()
    }, 60000)

    const stdout = await new Response(proc.stdout).text()
    const stderr = await new Response(proc.stderr).text()
    const exitCode = await proc.exited

    clearTimeout(timeout)

    const output = [stdout.trim(), stderr.trim()].filter(Boolean).join("\n\n")

    if (exitCode !== 0) {
      return `Run failed (exit code ${exitCode}):\n${output}`
    }

    return `Run completed successfully:\n${output}`
  },
})

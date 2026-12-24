// What `claude mcp add` accepts, and a bare TOML key: any other sign would need
// quoting in the Codex table header, where a wrong one breaks the whole file.
export const MCP_SERVER_NAME = /^[\w-]+$/

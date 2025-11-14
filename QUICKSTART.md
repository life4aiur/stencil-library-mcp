# Stencil Component Library MCP Server - Quick Start

## What This Is

This MCP server template gives Claude AI direct access to your Stencil component library documentation. Claude can help you understand your components, generate code examples, and build UIs with your component library.

## How It Works

1. **src/index.ts** - The main server with 11 tools organized into categories:

   **Core Tools:**

   - `list-components` - Lists all your components
   - `get-component-details` - Shows detailed docs for a specific component (props, events, slots)
   - `generate-component-recipe` - Generates code examples based on what you want to build

   **Discovery Tools:**

   - `search-components` - Search for components by keyword
   - `find-components-with-prop` - Find components with a specific property
   - `find-components-with-event` - Find components that emit a specific event

   **Analysis Tools:**

   - `compare-components` - Compare two components side-by-side
   - `get-component-dependencies` - Show component dependencies and dependents
   - `get-all-props` - List all unique properties across the library
   - `get-all-events` - List all unique events across the library

   **Documentation Tools:**

   - `generate-component-docs-markdown` - Export component docs as markdown

2. **component-docs/docs.json** - Your Stencil-generated component documentation

3. **Claude Desktop Integration** - The server runs in the background and Claude can call these tools

## Setup Steps

1. **Update Claude Desktop Config**:

   - Windows: Open `%AppData%\Claude\claude_desktop_config.json`
   - Mac: Open `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Add this configuration (customize the name and path):

   ```json
   {
     "mcpServers": {
       "my-component-library": {
         "command": "node",
         "args": ["/absolute/path/to/stencil-library-mcp/build/index.js"]
       }
     }
   }
   ```

   **Note**: The key name (`my-component-library` in this example) is what Claude Desktop will display when asking to use tools. You can name it whatever you want - it doesn't need to match the server's internal name. For example, if your library is called "Acme UI", you might use:

   ```json
   {
     "mcpServers": {
       "acme-ui": {
         "command": "node",
         "args": ["/absolute/path/to/stencil-library-mcp/build/index.js"]
       }
     }
   }
   ```

2. **Restart Claude Desktop**:

   - Completely quit and restart Claude Desktop
   - Look for the hammer 🔨 icon indicating MCP tools are loaded

3. **Test It Out**:
   Ask Claude:

   **Basic Queries:**

   - "What components does my component library have?"
   - "Show me details about [component-name]"
   - "Give me a recipe for a login form using my components"
   - "How do I use [specific property] on [component]?"

   **Discovery Queries:**

   - "Search for button components"
   - "Which components have a 'value' property?"
   - "What components emit a 'change' event?"

   **Analysis Queries:**

   - "Compare [component-1] and [component-2]"
   - "Show me all properties used across the library"
   - "What are the dependencies for [component-name]?"

   **Documentation Queries:**

   - "Generate markdown docs for [component-name]"

## Updating Your Component Docs

When you update your Stencil components:

1. Run your Stencil build (which generates docs.json)
2. Copy the new docs.json to `component-docs/docs.json`
3. Run `npm run build` in this directory
4. Restart Claude Desktop

## Troubleshooting

If Claude can't see your components:

1. Check that `component-docs/docs.json` exists and has valid content
2. Verify the path in `claude_desktop_config.json` is correct (use absolute path)
3. Look at Claude Desktop logs for errors:
   - Windows: `%AppData%\Claude\logs\mcp*.log`
   - Mac: `~/Library/Logs/Claude/mcp*.log`
4. Make sure you restarted Claude Desktop after making changes
5. Check that the build succeeded: `npm run build`

## Extending the Server

You can add more tools by following the pattern in `src/index.ts`:

```typescript
server.tool(
  "tool-name",
  "Description of what this tool does",
  {
    parameter: z.string().describe("Parameter description"),
  },
  async ({ parameter }) => {
    // Your tool logic here
    return {
      content: [
        {
          type: "text",
          text: "Response text",
        },
      ],
    };
  }
);
```

The server already includes 11 tools covering most common use cases:

- **Core tools** for listing, detailing, and generating examples
- **Discovery tools** for searching and finding components
- **Analysis tools** for comparing and understanding relationships
- **Documentation tools** for exporting formatted docs

Ideas for additional custom tools:

- Style token documentation (colors, spacing, typography)
- Icon library integration
- Design pattern templates
- Accessibility checker
- Usage analytics across your codebase

# Stencil Component Library MCP Server - Quick Start

## What This Is

This MCP server template gives Claude AI direct access to your Stencil component library documentation. Claude can help you understand your components, generate code examples, and build UIs with your component library.

## How It Works

1. **src/index.ts** - The main server with 3 tools:

   - `list-components` - Lists all your components
   - `get-component-details` - Shows detailed docs for a specific component (props, events, slots)
   - `generate-component-recipe` - Generates code examples based on what you want to build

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
         "args": [
           "/absolute/path/to/stencil-component-library-mcp/build/index.js"
         ]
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
         "args": [
           "/absolute/path/to/stencil-component-library-mcp/build/index.js"
         ]
       }
     }
   }
   ```

2. **Restart Claude Desktop**:

   - Completely quit and restart Claude Desktop
   - Look for the hammer 🔨 icon indicating MCP tools are loaded

3. **Test It Out**:
   Ask Claude:
   - "What components does my component library have?"
   - "Show me details about [component-name]"
   - "Give me a recipe for a login form using my components"
   - "How do I use [specific property] on [component]?"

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

Ideas for additional tools:

- Search components by property
- Find components that emit specific events
- Generate entire page layouts
- Component dependency analysis
- Style token documentation

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFile } from "fs/promises";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import type { JsonDocs, JsonDocsComponent } from "../component-docs/docs.js";

// Get the directory name in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Create server instance
const server = new McpServer({
  name: "stencil-component-library",
  version: "1.0.0",
  capabilities: {
    resources: {},
    tools: {},
  },
});

// Load component documentation
let componentDocs: JsonDocs | null = null;

async function loadComponentDocs(): Promise<JsonDocs | null> {
  if (componentDocs) return componentDocs;

  try {
    // Use __dirname to get the directory of the compiled script
    // The build is in build/, and component-docs is at the root level
    const docsPath = join(__dirname, "..", "component-docs", "docs.json");
    const content = await readFile(docsPath, "utf-8");
    const parsedDocs = JSON.parse(content) as JsonDocs;
    componentDocs = parsedDocs;
    console.error(
      `Successfully loaded ${parsedDocs.components.length} components from ${docsPath}`
    );
    return componentDocs;
  } catch (error) {
    console.error("Error loading component docs:", error);
    console.error(
      "Attempted path:",
      join(__dirname, "..", "component-docs", "docs.json")
    );
    return null;
  }
}

// Format component information
function formatComponent(component: JsonDocsComponent): string {
  const parts = [
    `**${component.tag}**`,
    component.docs || component.readme || "No description available",
    "",
  ];

  if (component.props && component.props.length > 0) {
    parts.push("Properties:");
    component.props.forEach((prop) => {
      parts.push(`  - \`${prop.name}\` (${prop.type}): ${prop.docs}`);
      if (prop.default) parts.push(`    Default: ${prop.default}`);
    });
    parts.push("");
  }

  if (component.events && component.events.length > 0) {
    parts.push("Events:");
    component.events.forEach((event) => {
      parts.push(`  - \`${event.event}\`: ${event.docs}`);
    });
    parts.push("");
  }

  if (component.slots && component.slots.length > 0) {
    parts.push("Slots:");
    component.slots.forEach((slot) => {
      parts.push(`  - \`${slot.name}\`: ${slot.docs}`);
    });
    parts.push("");
  }

  return parts.join("\n");
}

// Register component library tools
server.tool(
  "list-components",
  "List all components available in the component library",
  {},
  async () => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const componentList = docs.components
      .map(
        (c) =>
          `- **${c.tag}**: ${
            c.docs || c.readme.split("\n")[0] || "No description"
          }`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: `# Component Library\n\n${componentList}\n\nTotal components: ${docs.components.length}`,
        },
      ],
    };
  }
);

server.tool(
  "get-component-details",
  "Get detailed information about a specific component",
  {
    tag: z.string().describe("The component tag name (e.g., dy-button)"),
  },
  async ({ tag }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const component = docs.components.find((c) => c.tag === tag);

    if (!component) {
      const availableTags = docs.components.map((c) => c.tag).join(", ");
      return {
        content: [
          {
            type: "text",
            text: `Component "${tag}" not found. Available components: ${availableTags}`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: formatComponent(component),
        },
      ],
    };
  }
);

server.tool(
  "generate-component-recipe",
  "Generate usage examples and recipes using component library components",
  {
    description: z
      .string()
      .describe(
        "Description of what you want to build (e.g., 'a login form', 'a card with a button')"
      ),
  },
  async ({ description }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    // Create a summary of available components for context
    const componentSummary = docs.components
      .map((c) => {
        const propList = c.props
          .map((p) => `${p.attr || p.name}`)
          .slice(0, 3)
          .join(", ");
        return `- ${c.tag}: ${
          c.docs || c.readme.split("\n")[0] || "Component"
        }${propList ? ` (props: ${propList})` : ""}`;
      })
      .join("\n");

    const recipe = `# Recipe: ${description}\n\n## Available Components:\n${componentSummary}\n\n## Suggested Implementation:\n\nBased on the components available in your component library, here's how you might build ${description}:\n\n\`\`\`html\n${generateExampleUsage(
      docs.components,
      description
    )}\n\`\`\`\n\n## Notes:\n- Customize properties based on your needs\n- Refer to individual component documentation for all available props and events\n- Use get-component-details tool to see full documentation for any component`;

    return {
      content: [
        {
          type: "text",
          text: recipe,
        },
      ],
    };
  }
);

// Tool 4: Search components by keyword
server.tool(
  "search-components",
  "Search for components by keyword in their name, description, props, or events",
  {
    query: z
      .string()
      .describe("Search query (e.g., 'button', 'form', 'input')"),
  },
  async ({ query }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const searchLower = query.toLowerCase();
    const matches = docs.components.filter((c) => {
      // Search in tag name
      if (c.tag.toLowerCase().includes(searchLower)) return true;

      // Search in description/docs
      if (c.docs?.toLowerCase().includes(searchLower)) return true;
      if (c.readme?.toLowerCase().includes(searchLower)) return true;

      // Search in prop names and descriptions
      if (
        c.props.some(
          (p) =>
            p.name.toLowerCase().includes(searchLower) ||
            p.docs?.toLowerCase().includes(searchLower)
        )
      )
        return true;

      // Search in event names
      if (
        c.events.some(
          (e) =>
            e.event.toLowerCase().includes(searchLower) ||
            e.docs?.toLowerCase().includes(searchLower)
        )
      )
        return true;

      return false;
    });

    if (matches.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No components found matching "${query}". Try a different search term.`,
          },
        ],
      };
    }

    const results = matches
      .map(
        (c) =>
          `- **${c.tag}**: ${
            c.docs || c.readme.split("\n")[0] || "No description"
          }`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: `# Search Results for "${query}"\n\nFound ${matches.length} component(s):\n\n${results}`,
        },
      ],
    };
  }
);

// Tool 5: Find components with a specific property
server.tool(
  "find-components-with-prop",
  "Find all components that have a specific property",
  {
    propName: z
      .string()
      .describe("Property name to search for (e.g., 'disabled', 'value')"),
  },
  async ({ propName }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const matches = docs.components.filter((c) =>
      c.props.some((p) => p.name.toLowerCase() === propName.toLowerCase())
    );

    if (matches.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No components found with property "${propName}".`,
          },
        ],
      };
    }

    const results = matches
      .map((c) => {
        const prop = c.props.find(
          (p) => p.name.toLowerCase() === propName.toLowerCase()
        );
        return `- **${c.tag}**: \`${prop?.name}\` (${prop?.type}) - ${
          prop?.docs || "No description"
        }`;
      })
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: `# Components with "${propName}" Property\n\nFound ${matches.length} component(s):\n\n${results}`,
        },
      ],
    };
  }
);

// Tool 6: Find components with a specific event
server.tool(
  "find-components-with-event",
  "Find all components that emit a specific event",
  {
    eventName: z
      .string()
      .describe("Event name to search for (e.g., 'click', 'change')"),
  },
  async ({ eventName }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const matches = docs.components.filter((c) =>
      c.events.some((e) =>
        e.event.toLowerCase().includes(eventName.toLowerCase())
      )
    );

    if (matches.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No components found that emit "${eventName}" event.`,
          },
        ],
      };
    }

    const results = matches
      .map((c) => {
        const events = c.events
          .filter((e) =>
            e.event.toLowerCase().includes(eventName.toLowerCase())
          )
          .map((e) => `\`${e.event}\` - ${e.docs || "No description"}`)
          .join(", ");
        return `- **${c.tag}**: ${events}`;
      })
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: `# Components with "${eventName}" Event\n\nFound ${matches.length} component(s):\n\n${results}`,
        },
      ],
    };
  }
);

// Tool 7: Compare two components
server.tool(
  "compare-components",
  "Compare two components side-by-side",
  {
    component1: z.string().describe("First component tag name"),
    component2: z.string().describe("Second component tag name"),
  },
  async ({ component1, component2 }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const comp1 = docs.components.find((c) => c.tag === component1);
    const comp2 = docs.components.find((c) => c.tag === component2);

    if (!comp1 || !comp2) {
      const missing = !comp1 ? component1 : component2;
      return {
        content: [
          {
            type: "text",
            text: `Component "${missing}" not found.`,
          },
        ],
      };
    }

    const comparison = `# Component Comparison\n\n## ${comp1.tag} vs ${
      comp2.tag
    }\n\n### Descriptions\n- **${comp1.tag}**: ${
      comp1.docs || comp1.readme.split("\n")[0] || "No description"
    }\n- **${comp2.tag}**: ${
      comp2.docs || comp2.readme.split("\n")[0] || "No description"
    }\n\n### Properties\n- **${comp1.tag}**: ${comp1.props.length} props\n- **${
      comp2.tag
    }**: ${comp2.props.length} props\n\n### Events\n- **${comp1.tag}**: ${
      comp1.events.length
    } events\n- **${comp2.tag}**: ${
      comp2.events.length
    } events\n\n### Slots\n- **${comp1.tag}**: ${
      comp1.slots.length
    } slots\n- **${comp2.tag}**: ${
      comp2.slots.length
    } slots\n\n### Detailed Comparison\n\n#### ${comp1.tag} Props:\n${
      comp1.props.map((p) => `- \`${p.name}\` (${p.type})`).join("\n") || "None"
    }\n\n#### ${comp2.tag} Props:\n${
      comp2.props.map((p) => `- \`${p.name}\` (${p.type})`).join("\n") || "None"
    }`;

    return {
      content: [
        {
          type: "text",
          text: comparison,
        },
      ],
    };
  }
);

// Tool 8: Get component dependencies
server.tool(
  "get-component-dependencies",
  "Show dependencies and dependents for a component",
  {
    tag: z.string().describe("Component tag name"),
  },
  async ({ tag }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const component = docs.components.find((c) => c.tag === tag);

    if (!component) {
      return {
        content: [
          {
            type: "text",
            text: `Component "${tag}" not found.`,
          },
        ],
      };
    }

    const dependencies = component.dependencies || [];
    const dependents = component.dependents || [];

    const depInfo = `# Dependencies for ${tag}\n\n## Components this uses:\n${
      dependencies.length > 0
        ? dependencies.map((d) => `- ${d}`).join("\n")
        : "None"
    }\n\n## Components that use this:\n${
      dependents.length > 0
        ? dependents.map((d) => `- ${d}`).join("\n")
        : "None"
    }`;

    return {
      content: [
        {
          type: "text",
          text: depInfo,
        },
      ],
    };
  }
);

// Tool 9: Get all unique props across library
server.tool(
  "get-all-props",
  "List all unique property names across the entire component library",
  {},
  async () => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const allProps = new Map<string, { type: Set<string>; count: number }>();

    docs.components.forEach((c) => {
      c.props.forEach((p) => {
        if (!allProps.has(p.name)) {
          allProps.set(p.name, { type: new Set(), count: 0 });
        }
        const prop = allProps.get(p.name)!;
        prop.type.add(p.type);
        prop.count++;
      });
    });

    const sortedProps = Array.from(allProps.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .map(
        ([name, info]) =>
          `- \`${name}\`: Used in ${
            info.count
          } component(s), types: ${Array.from(info.type).join(", ")}`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: `# All Properties in Library\n\nTotal unique properties: ${allProps.size}\n\n${sortedProps}`,
        },
      ],
    };
  }
);

// Tool 10: Get all unique events across library
server.tool(
  "get-all-events",
  "List all unique event names across the entire component library",
  {},
  async () => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const allEvents = new Map<string, number>();

    docs.components.forEach((c) => {
      c.events.forEach((e) => {
        allEvents.set(e.event, (allEvents.get(e.event) || 0) + 1);
      });
    });

    const sortedEvents = Array.from(allEvents.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => `- \`${name}\`: Used in ${count} component(s)`)
      .join("\n");

    return {
      content: [
        {
          type: "text",
          text: `# All Events in Library\n\nTotal unique events: ${
            allEvents.size
          }\n\n${sortedEvents || "No events found"}`,
        },
      ],
    };
  }
);

// Tool 11: Generate component docs as markdown
server.tool(
  "generate-component-docs-markdown",
  "Export component documentation as formatted markdown",
  {
    tag: z.string().describe("Component tag name"),
  },
  async ({ tag }) => {
    const docs = await loadComponentDocs();

    if (!docs) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to load component documentation",
          },
        ],
      };
    }

    const component = docs.components.find((c) => c.tag === tag);

    if (!component) {
      return {
        content: [
          {
            type: "text",
            text: `Component "${tag}" not found.`,
          },
        ],
      };
    }

    const markdown = formatComponent(component);

    return {
      content: [
        {
          type: "text",
          text: `# Documentation Export\n\n${markdown}\n\n---\n\nYou can copy this markdown for your documentation site.`,
        },
      ],
    };
  }
);

// Helper to generate example usage
function generateExampleUsage(
  components: JsonDocsComponent[],
  description: string
): string {
  // Generate example based on available components
  const examples: string[] = [];

  // Add a comment about the recipe
  examples.push(`<!-- Recipe for: ${description} -->`);
  examples.push("");

  // Show examples of each component
  components.forEach((component) => {
    const requiredProps = component.props
      .filter((p) => p.required || !p.optional)
      .slice(0, 2);

    const propExamples = requiredProps
      .map(
        (p) =>
          `${p.attr || p.name}="${
            p.default ? p.default.replace(/'/g, "") : "value"
          }"`
      )
      .join(" ");

    if (component.slots && component.slots.length > 0) {
      examples.push(
        `<${component.tag} ${propExamples}>Content here</${component.tag}>`
      );
    } else {
      examples.push(`<${component.tag} ${propExamples}></${component.tag}>`);
    }
  });

  return examples.join("\n");
}

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Stencil Component Library MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});

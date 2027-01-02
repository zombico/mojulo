# Mojulo 3D Studio · launch metadata

These are the proposed GitHub settings for the 4.0 launch. Apply them when the public README, website and installation instructions describe the same release. Merging these files leaves the live settings unchanged.

## GitHub About

**Description**

> Mojulo 3D Studio — Create images, animate characters, design objects, explore simulations and build playable games with your AI agent. Free and open source.

**Website** [https://mojulo.ai](https://mojulo.ai)

**Topics**

```text
3d-modeling animation digital-art game-development character-design simulation scientific-visualization interior-design 3d-printing worldbuilding mcp mcp-server ai-agents claude-code codex blender godot gltf stl local-first
```

## Social preview

Use [studio-share.jpg](../images/studio/studio-share.jpg) for the repository link. This is the same 1200 × 630 image as the 4.0 homepage. Check the preview at thumbnail size before saving.

![Mojulo 3D Studio asks “What will you make?” beside a rider on an orange dragon.](../images/studio/studio-share.jpg)

## Which link to share

| If someone asks about… | Send them… |
| --- | --- |
| The studio | [What will you make?](https://mojulo.ai/) |
| A particular use | [Painting](https://mojulo.ai/claude-image-generation), [Play](https://mojulo.ai/games), [Design](https://mojulo.ai/design), [Science](https://mojulo.ai/science/), [Spaces](https://mojulo.ai/spaces), [Characters](https://mojulo.ai/characters) or [3D printing](https://mojulo.ai/print) |
| One example | The example page, such as [Mesa at dusk](https://mojulo.ai/examples/mesa) or [A shift at the harbour](https://mojulo.ai/examples/harbour). Each has its own title, image and description. |
| Getting started | [Setup and workspace checks](https://mojulo.ai/start) |

## Before updating the directories

Use **Mojulo 3D Studio** for display and keep the existing package, command and plugin identifiers. Check what a fresh install actually runs before advertising 4.0 features.

- Inspect the [npm metadata](../../control/package.json) and [package README](../../control/README.md).
- Compare the [Claude marketplace](../../.claude-plugin/marketplace.json), [Claude plugin](../../plugins/mojulo/.claude-plugin/plugin.json) and [generated CLI distribution](../../control/scripts/plugin-cli.mjs). The CLI distribution uses the same display name and project description.
- Review the [ChatGPT development manifest](../../plugins/mojulo-chatgpt/.codex-plugin/plugin.json) and its example requests. Directory publication is separate.
- Check the [MCP Registry](../../server.json) and [Glama](../../glama.json) pins with the release package. Run `node control/scripts/check-plugin-version.mjs` at the repository root and resolve any version differences before release.

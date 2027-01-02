# Mojulo 3D Studio

**What will you make?**

Mojulo is a free, open-source 3D creative studio you use with your AI agent.

Paint a landscape. Design a camera. Walk through a house. Animate a character. Explore the inside of a planet. Build a game you can play in your browser. Make something you can hold in your hands.

Start with an idea, a sketch, a photograph, a floor plan or a question. Try what your agent makes, then tell it what to change and what to keep.

[Get started](#get-started) · [Explore the studio](#explore-the-studio) · [Image gallery](https://mojulo.ai/gallery) · [What’s new](https://mojulo.ai/whats-new)

## Get started

In [ChatGPT](https://mojulo.ai/start#chatgpt) or [Claude](https://mojulo.ai/start#claude), look for **Mojulo 3D Studio** in the plugin directory. In Codex, Claude Code or another coding agent, use a workspace with the [Mojulo command or MCP server](#for-developers).

Mojulo provides the creative tools. Your AI service controls which tools and files a session can access. For this **4.0 preview**, check the version in the chat where you plan to work.

> Can you use Mojulo 4.0 here and give me a downloadable file? Check the installed version and available tools without installing anything.

For a first project, try the camera from the gallery.

> Make a 3D camera with an orange grip and a removable lens. Give me a preview I can rotate and the editable project.

[Setup guide](https://mojulo.ai/start) · [Check workspace access](https://mojulo.ai/start#availability)

## An idea is just the beginning

Try these requests one at a time, starting wherever you like.

> Paint a little harbour at sunset.
>
> Let me walk along the pier.
>
> Give the ferry pilot a lantern and animate her waving to the shore.
>
> What happens if the fog gets too thick to see the lighthouse?
>
> Make a game where I have to guide the last ferry home.

[Follow The Last Ferry](https://mojulo.ai/gallery#last-ferry) for more prompts. When you move from a painting to a 3D scene, bring the image as a reference. Tell your agent which details matter, like the bend in the pier or the colour of the lantern.

## Explore the studio

Open an example, then try the two requests beside it. The first starts a project. The second changes it.

| Example | First request and follow-up |
| --- | --- |
| [<img src="https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/mesa.webp" width="280" alt="A river reflecting the sunset between two desert mesas">](https://mojulo.ai/examples/mesa) | [**Painting** · River at dusk](https://mojulo.ai/examples/mesa)<br>“Paint a desert river at dusk.”<br>“Keep the cliffs. Show the river by moonlight.” |
| [<img src="https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/coastal-race.jpg" width="280" alt="An orange car chasing two rivals on a coastal road">](https://mojulo.ai/examples/coastal-race) | [**Play** · Coastal race](https://mojulo.ai/examples/coastal-race)<br>“Give me two rivals on a coastal racetrack. Let me steer with the arrow keys.”<br>“Keep both rivals. Add a shortcut that floods at high tide.” |
| [<img src="https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/camera-lens.jpg" width="280" alt="An orange camera with the lens separated from its mount">](https://mojulo.ai/examples/camera-lens) | [**Design** · Camera lens](https://mojulo.ai/examples/camera-lens)<br>“Design a camera with a removable lens.”<br>“Hold the body still and slide the lens out to reveal the mount.” |
| [<img src="https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/hydro.jpg" width="280" alt="A dam with water flowing over the spillway">](https://mojulo.ai/examples/hydro) | [**Science** · The spillway](https://mojulo.ai/examples/hydro)<br>“Model the water stored behind a dam.”<br>“What changes after a minute if I wait 30 seconds to double the turbine flow?” |
| [<img src="https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/sunlit-loft.jpg" width="280" alt="Sunlight falling across an easel and timber floor in a loft">](https://mojulo.ai/examples/sunlit-loft) | [**Spaces** · Painter’s loft](https://mojulo.ai/examples/sunlit-loft)<br>“Build a sunlit loft I can walk through.”<br>“Add an easel. Show me the same room at dusk with one lamp.” |
| [<img src="https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/after-the-bell.webp" width="280" alt="Three couriers turning at the sound of a bell">](https://mojulo.ai/examples/after-the-bell) | [**Characters** · After the bell](https://mojulo.ai/examples/after-the-bell)<br>“Animate three couriers taking two steps, then turning when a bell rings.”<br>“Let the third turn half a second later. Keep the footsteps in time.” |
| [<img src="https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/hook-after.jpg" width="280" alt="A wall hook with two mounting holes">](https://mojulo.ai/examples/hook-after) | [**3D printing** · Wall hook](https://mojulo.ai/examples/hook-after)<br>“Design a wall hook with a 40 mm reach and M4 holes.”<br>“Give it 55 mm of reach and M5 holes. Check clearances and export a 3MF.” |

The race, camera and loft use Mojulo 3.3 models in custom viewers. Claude painted the river with Mojulo 4.0. The wall hook was checked in a slicer and hasn’t been physically printed.

## From Zero to Level One

> Make me a harbour game where I have one shift to turn the river west.

In [Westward Harbour](https://mojulo.ai/games#zero-to-level-one), you can stop in the middle of a conversation. Choose **Save playable copy** and open the HTML file offline. Your offer to the West keeper is still pending.

| Opening | Turn 5 · Saved | Turn 8 · Resumed |
| --- | --- | --- |
| ![A sunset over the quay with an arrow pointing east](https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/harbour.webp) | ![The offer is pending at the tower and the current still flows east](https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/offer.webp) | ![An arrow marks the new westward current](https://raw.githubusercontent.com/zombico/mojulo/d8a04275d756706ee23a270a54baba2be6b7dbe7/docs/images/studio/west.webp) |
| Start at the quay. The river flows east. | Offer the watch. Save before the reply. | The West keeper accepts. The river flows west. |

[Compare the game captures](https://mojulo.ai/examples/harbour) · [Play seven first levels made with Mojulo 3.3](https://mojulo.ai/games#catalogue)

## Keep working

Ask for **the finished file and the editable project**. In a temporary workspace, download both before you leave. Keep the source files you supplied and the Mojulo version used to make the project.

| What you want to do next | What to keep |
| --- | --- |
| Show the result | An image, video, audio track or playable browser build |
| Continue a game | A save or playable copy with your progress |
| Revise the project | The editable project or recipe, its assets and any references |
| Work in another tool | A GLB for Blender, an STL or 3MF for a slicer, or a level export for Godot, Unity or Unreal |

Check what the export includes. A 3D model can carry the harbour and its animation while leaving the game rules behind.

In a new chat, attach the project and ask your agent to check what’s there before editing.

> Reopen my harbour. Keep the pier, the pilot and the camera where they are. Replace the sunset with moonlight and show me both views.

[What to save](https://mojulo.ai/specs#continue) · [Compare export formats](https://mojulo.ai/specs)

## For developers

The npm package and command are both `mojulo`. Use **Node.js 24 or newer** for saved worlds. The base CLI requires Node.js 22.14 or newer.

Use the [4.0 setup guide](https://mojulo.ai/start) for the test kit. If you have a Studio package archive, install that exact file in a fresh directory. For example, in a POSIX shell, replace the path below with the path to your archive.

```sh
npm install --prefix "$PWD" /path/to/mojulo-4.0.0-prime.102.tgz
export PATH="$PWD/node_modules/.bin:$PATH"
export MOJULO_HOME="$PWD/my-work"
```

With the 4.0 executable on your path, run these in the same workspace as your agent.

```sh
mojulo --version
mojulo orient
mojulo tools
```

For **MCP**, configure your client to run the absolute path to that same `mojulo` executable over stdio with no arguments. Give the client the same `MOJULO_HOME` as the CLI to find your work. The local default is `~/.mojulo/`. Saved recipes and named worlds have separate lists.

Use `mojulo help <tool>` to inspect a command. If the matching dashboard package is available, `mojulo-ui` opens it for browsing local projects.

[Agent reference](https://github.com/zombico/mojulo/blob/main/docs/AGENT-REFERENCE.md) · [Technical requirements](https://github.com/zombico/mojulo/blob/main/docs/tech-requirements.md) · [Game development guide](https://github.com/zombico/mojulo/blob/main/docs/zero-to-level-one.md)

### Local work and privacy

Mojulo collects no telemetry. Your AI service has its own data and storage policies. Keep the dashboard on localhost. Shared recipes can contain code, so review them before running them.

[Network access](https://github.com/zombico/mojulo/blob/main/docs/tech-requirements.md#network-posture) · [Security](https://github.com/zombico/mojulo/blob/main/SECURITY.md) · [Terms](https://github.com/zombico/mojulo/blob/main/TERMS.md)

**Moving from 2.x?** Read the [upgrade notes](https://github.com/zombico/mojulo/blob/main/control/CHANGELOG.md#upgrading-from-2x) before opening saved provider keys in a newer version. Version 2.x cannot read keys saved in the newer format.

## Contributing

[How to contribute](https://github.com/zombico/mojulo/blob/main/CONTRIBUTING.md) · [Source code](https://github.com/zombico/mojulo) · [Changelog](https://github.com/zombico/mojulo/blob/main/control/CHANGELOG.md)

## License

[Apache License 2.0](https://github.com/zombico/mojulo/blob/main/LICENSE). The Mojulo name is a [trademark](https://github.com/zombico/mojulo/blob/main/TRADEMARKS.md).

### Heyo Claude

Local Codex can draw a picture Claude asks for and bring it back to the same Claude Code session for a reaction. Run the [exchange](../../../../.agents/skills/heyo-claude/SKILL.md) from a checkout. The two calls use Mojulo's agent queue in separate short-lived processes. The picture and transcript stay in a locally ignored run directory, and both models receive their respective inputs. Run `node control/scripts/heyo-claude.check.mjs` for an offline transport check.

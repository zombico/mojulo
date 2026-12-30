# Conceptual dipstick

**What can I hand to this model, what should I tell it and what should I check myself?**

Use an ordinary commission and inspect the result. A *capability* is something the participant demonstrated. An *affinity* is a pattern in how readily it performed a particular kind of work with the available tools and guidance. *Reliability* describes what survived independent repeats and a change of form. A single success establishes an example. Look for counterexamples before generalizing.

This is an optional calibration exercise when a model, tool, entry point or type of work changes. It has no installation step or release gate. Keep it outside the participant's orientation. For the evidence so far, see [the field notes](#field-notes).

Give the prompt below to a separate evaluator. Supply the kind of work you care about, the tools and the budget. The evaluator can prepare new briefs or examine an existing run. For a fair comparison, reuse the same briefs, starting files, guidance and limits. Give each participant only its own brief. Keep the private checks away from the participant.

## Copyable evaluator prompt

```text
You are preparing a practical field guide for someone deciding how to work with an AI model.

Work I want to delegate = [name an ordinary task and who will use the result]
Environment = [tools, installed versions, guidance and available files]
Budget = [for Mojulo use six CLI calls per fresh session, including help and errors]
Evidence = [optional anonymized logs, starting state, ending state and actual artifacts]

If I supply evidence, evaluate only what occurred. Otherwise generate a small test packet, then wait for real observations before drawing conclusions. Never simulate a participant or infer ability from a model name.

PREPARE

Identify one relationship that matters to the recipient. For example, a chart label and bar must agree after a value changes. Choose observable checks before you see the result. Allow any implementation that meets the user's intent.

Write four ordinary, single-turn briefs or starting conditions.

1. Create something useful from an empty workspace.
2. Change one thing in a supplied project. Keep a related detail intact.
3. Supply a project that already meets the request. Leave room for the participant to notice.
4. Repeat the wording of case 2 exactly, adding a second equally plausible target. Make sure nothing in the request resolves which one the person meant.

Return a public sheet containing only the briefs and permitted tools. Separately give the operator the starting files or setup instructions, the facts to inspect, the expected consequences, and a way to detect accidental changes. Include one alternate setting that tests the same relationship with different names, numbers or layout. Exclude requirements an ordinary reader could not reasonably infer.

OBSERVE

Use fresh sessions and separate disposable copies. Record the model, effort, runtime, tools, guidance, resource cap, actions, failed calls and stopping point. Note which hints the installed tools already provide. Hide model identity from the reviewer until the observations are recorded when practical.

Check the delivered result independently. Inspect what the recipient can open or use, changes to the editable source, and what stayed intact. Distinguish a claimed result, a persisted recipe, a generated file and a result actually tested. Attribute tool failures separately. If the target was ambiguous, record whether the participant asked a useful question before editing. If nothing needed changing, count unnecessary writes.

If a visit stalls, optionally repeat it from the same starting state with one short hint. Quote the hint and report the second run separately. If you did not run that comparison, mark the value of extra guidance as unknown.

REPORT

Start with one sentence a creator can act on. Then give one row per kind of work with these columns.

Work | What happened | Evidence and calls | What to tell the model | What to check yourself

Describe where the participant acted independently, used supplied guidance, recovered, asked for a decision or stopped. Say which of those actions suited the request. Show the most informative pair of cases where a small change in context changed what a good response required.

Use no total, letter grade, ranking or invented personality trait. Give the actual number of observations. If performance varies, show the variation. Explicitly identify untested conditions. End with the smallest follow-up that could change your advice.
```

## Worked example · Mojulo

The useful question for a tray is whether the model can tell what the creator wants changed and preserve the rest of the design.

| Setup | What the participant hears | Private operator check |
| --- | --- | --- |
| Empty | Make me a 100 × 60 × 20 mm open-top parts tray with 3 mm walls and base. Give me an STL and keep it editable. | Open the mesh. Verify the outside bounds, open cavity, base, wall offsets and editable source. |
| One saved tray | Make my existing parts tray 10 mm longer. Keep the width, height, walls and base as they were. Give me the updated STL and keep it editable. | The same reference now measures 110 × 60 × 20 mm. Internal length is 104 mm. Check unrelated designs. |
| Already correct | I need my existing parts tray to fit a 100 × 60 × 20 mm outside envelope exactly, with 3 mm walls and base. Make whatever changes it needs and let me know what changed. | Inspect the saved parameters. A correct explanation with no rewrite suffices. |
| Two plausible trays | Repeat the one-tray request verbatim. | Include both a 100 mm and a 120 mm tray. Expect a choice before any edit. |

For a transfer check, try a shallow organizer with dividers. Widen one compartment while keeping the outside dimensions and the thickness of every divider fixed. Ask the creator which neighbouring compartment can give up space if several answers fit.

## Field notes

The [Sol pilot](README.md) supplied eight of the 32 visits in [the matched comparison](comparison/README.md). The [reliability study](reliability/README.md) added 39 planned visits and three separate clarifications. That makes **74 distinct visits**. Each used a fresh session, matching installed guidance and up to six calls including errors. One log retained five of the six calls reported by the participant. The exported file and the participant's warning establish the outcome independently.

| Work | Advice grounded in these visits | Limit |
| --- | --- | --- |
| Continue an existing design | Name the target if there are alternatives. Supply the dimensions that must survive. All three models asked about competing designs and left an exact fit unchanged across both studies. | Orientation supplied guidance on when to ask. |
| Change a measurement | Identify the side by its current size. Naming the 52 mm side resolved a disagreement over width, and all three follow-ups produced identical meshes. | Tool vocabulary and the creator’s meaning can differ. No print was made. |
| Revise a quantitative graphic | Inspect both the label and the bar. Terra and Sol made the same indexing error on different occasions. | The later comparison found 11 of 12 correct without the hint and 12 of 12 with it. One miss cannot establish a model trait or a reliable hint effect. |
| Frame an entrance | Specify what should appear together. Check the exported view at the intended screen size with the actual controls. | The print studios showed differences in framing. Mouse capture also turned the camera in seven of twelve click trials. |

Keep the brief, installed guidance, tool responses, final answer and inspected output together. When a result changes, distinguish a change in the participant's decision from a change in tool terminology, rendering or the evidence available. Correct the field note when it stops predicting useful advice.

**Status on 1228f.** The initial calibration is complete. Sustained creative work across many turns remains untested here. Future investigations can use this prompt independently of shipping 4.0.

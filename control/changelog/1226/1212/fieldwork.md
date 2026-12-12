### Hijack City field assignments

Choose a brief in the Field tab of the phone. Use C on foot to frame and photograph the subject. Return to the office and sign in at the desk to attach photographs, classify the work and submit the report. The game holds photographs locally for the current session.

Inspect an unfinished building from two angles, cover a transit stop or photograph a retail frontage. Arrow keys adjust aim, plus and minus zoom, A cycles the album and Delete removes the displayed photograph. Each accepted report pays once and remains readable at the workstation. An inspection approves one stage up to the existing construction cap. Temp shifts share that workstation. The Vince opening keeps its badge check.

The default roles opening binds briefs to the generated district. Customize the list with up to eight entries in `ui.phone.fieldwork`. Missing subjects are omitted. Each entry chooses a target from `Construction`, `Transit` or `Property`, an optional zero-based index into the available subjects of that type, and optional overrides for role, title, goal, one or two views and coin pay.

```js
{ roles: true, fieldwork: [
  { target: 'Construction', role: 'Site surveyor', title: 'Frame check', views: 2, pay: 120 },
  { target: 'Property', role: 'Location scout', title: 'Retail location', pay: 70 }
] }
```

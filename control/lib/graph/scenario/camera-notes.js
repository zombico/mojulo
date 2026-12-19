/**
 * THE CAMERA'S NOTES — what a camera style asks of the writing, said before a scene is written and not after: each line
 * is a rule of the coverage, of the screenplay or one of the director's notes (actor/coverage.js, camera-styles.js,
 * notes.js, screenplay.js). Read into a film scene's brief (doctor.js) and a game moment's (moment.js).
 *
 *   cameraNotes(style, { marks? }) → { style, shoots, writes: ['…'], faces? }
 *                                    `marks` the sentence on where a move may go, which is the caller's to say (a film
 *                                    scene's marks are its own; a game moment's are its stage's places); `faces` the
 *                                    words a line's face can be, where the style gives a face a shot
 *                                    (face-acting/emotions.js: any other word is a note)
 *
 * Pure.
 */
import { cameraStyleOf } from '../actor/camera-styles.js';
import { LONG_TAKE, STATIC, CLOSE_LINES } from '../actor/notes.js';
import { EMOTION_NAMES } from '../face-acting/emotions.js';

const FILM_MARKS = 'a cross, a turn or a look goes to a person or a named mark, and one to neither stops the scene playing: the scene\'s marks are /scenes/<n>/marks, { <name>: [x, y] } in metres';
const OPENS = {
  wide: 'it opens wide on everyone: the room is seen before the first line, so the first line need not place it',
  none: 'no establishing wide: it opens on the first speaker, so the first line places the scene',
};
const LINE = {
  over: 'a line is shot over the listener\'s shoulder: the listener is in frame, so give them something to hold or do',
  single: 'a line is a clean single on its speaker: the listener is off screen until they answer',
  two: 'the two are held in one frame and a line is no cut: let an exchange run, short lines back and forth',
};
const TURN = {
  close: 'a line with a face of its own (NAME (emotion): …) takes the close-up: give the block\'s turn that line, and no other line a face',
  push: 'a line with a face of its own (NAME (emotion): …) takes a push in: give the block\'s turn that line, and no other line a face',
  same: 'no shot is saved for the turn: carry it in the words or in a move, not in a face',
};
const MOVE = {
  wide: 'a cross goes back to the wide: move someone where the scene changes, so the cut marks it',
  follow: 'a cross is followed in a single: a move belongs to whoever makes it, so give it to the one who turns the scene',
  hold: 'a cross is no cut: movement reads small here, so keep it to what the block needs',
};

/** What a camera style asks of the writing (see the header) */
export function cameraNotes(style, { marks = null } = {}) {
  const C = cameraStyleOf(style) ?? cameraStyleOf('classical'), quiet = new Set(C.quiet);
  const writes = [OPENS[C.establish], LINE[C.dialogue], TURN[C.turn], MOVE[C.cross], 'shots change as lines begin: a new speaker is a cut'];
  if (!quiet.has('long-take')) writes.push(`a shot held over ${LONG_TAKE} s is advised against: break a long speech with the listener's answer, which is a cut`);
  if (C.react) writes.push(`a line over ${C.react} s is cut to its listener: write what they do while they hear it`);
  if (!quiet.has('no-close')) writes.push(`a scene of over ${CLOSE_LINES} lines where no line at all has a face of its own is advised against`);
  writes.push(`a scene over ${STATIC} s where no one moves is advised against: a cross or a turn at the block's turn`);
  writes.push('slow motion and a freeze slow the picture, never a line: put them on a move, a look or a silence');
  writes.push('what is neither a line nor a cross, a turn, a look or a wait is a note: kept, never played, and it takes no time. A stretch with no words needs those four to be seen');
  writes.push(marks ?? FILM_MARKS);
  return { style: C.id, shoots: C.says, writes, ...(C.turn === 'same' ? {} : { faces: [...EMOTION_NAMES] }) };
}

/**
 * A press that cannot be taken back asks for a second press instead of opening a dialog. Ingram's rule for GM tools (the GM
 * Book, 2026-10-25): one-way actions arm on the first press and act on the second, never a modal. The first press turns the
 * button into its own question for a few seconds ("Press again to wipe the wall"); a second press in that time does it;
 * otherwise the button goes back to what it was. Works on anything shaped like a button (dataset, classList, textContent).
 */

export const ARMED_MS = 3500;

/** Is this button waiting for its second press? A component redrawing its buttons leaves an armed one alone. */
export const isArmed = (button) => button?.dataset?.armed === "1";

/**
 * Arm the button, or, if it is armed, act. Returns `act()`'s result on the second press and null on the first. `timers` lets a
 * test hold the clock.
 */
export function armOrAct(button, question, act, { timers = globalThis } = {}) {
  if (isArmed(button)) {
    timers.clearTimeout(button._stagecraftDisarm);
    disarmButton(button);
    return act();
  }
  button.dataset.label = button.textContent;
  button.dataset.armed = "1";
  button.classList.add("arming");
  button.textContent = question;
  button._stagecraftDisarm = timers.setTimeout(() => disarmButton(button), ARMED_MS);
  return null;
}

/** Put an armed button back as it was. */
export function disarmButton(button) {
  if (!isArmed(button)) return;
  delete button.dataset.armed;
  button.classList.remove("arming");
  if (button.dataset.label !== undefined) button.textContent = button.dataset.label;
}

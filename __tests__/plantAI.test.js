// L12 + C1: Willow trims the conversation before sending it, and sends it to
// the askWillow Cloud Function (never to Gemini directly).
import { askPlantAI } from '../static/plantAI';
import { mockCallables } from '../test-utils/mockCallables';

let calls;
beforeEach(() => {
  calls = mockCallables({ askWillow: () => ({ reply: 'ok' }) });
});

const sentTurns = () => calls[0].data.turns;

it('goes through the askWillow function', async () => {
  await expect(askPlantAI([{ role: 'user', text: 'hi' }], [{ name: 'Fern' }])).resolves.toBe('ok');
  expect(calls[0].name).toBe('askWillow');
  expect(calls[0].data.plantNames).toEqual(['Fern']);
});

it('does not send local error bubbles to the model', async () => {
  await askPlantAI([
    { role: 'user', text: 'Why are my leaves yellow?' },
    { role: 'model', isError: true, text: "Sorry — I couldn't reach Willow just now." },
    { role: 'user', text: 'Hello again?' },
  ]);
  expect(sentTurns().map(t => t.text).join(' ')).not.toMatch(/couldn't reach Willow/);
});

it('keeps user/model turns alternating after dropping an error bubble', async () => {
  await askPlantAI([
    { role: 'user', text: 'a' },
    { role: 'model', isError: true, text: 'error' },
    { role: 'user', text: 'b' },
  ]);
  const roles = sentTurns().map(t => t.role);
  roles.slice(1).forEach((r, i) => expect(r).not.toBe(roles[i]));
});

it('sends at most the last 10 turns of a long conversation', async () => {
  const turns = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? 'model' : 'user', text: `t${i}` }));
  await askPlantAI(turns);
  const texts = sentTurns().map(t => t.text);
  expect(texts).toContain('t29');
  expect(texts).not.toContain('t10');
  expect(texts.length).toBeLessThanOrEqual(10);
});

it('passes on the server error code (e.g. daily limit)', async () => {
  mockCallables({
    askWillow: () => {
      throw Object.assign(new Error("You've asked Willow a lot today."), { code: 'functions/resource-exhausted' });
    },
  });
  await expect(askPlantAI([{ role: 'user', text: 'hi' }])).rejects.toMatchObject({ code: 'resource-exhausted' });
});

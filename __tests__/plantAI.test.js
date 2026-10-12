// L12: Willow doesn't send its own local error bubbles back to the model,
// and the history sent each turn is capped.
const mockGenerate = jest.fn(async () => ({ response: { text: () => 'ok' } }));
jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn(() => ({ getGenerativeModel: () => ({ generateContent: mockGenerate }) })),
}));

let askPlantAI;
beforeAll(() => {
  process.env.EXPO_PUBLIC_GEMINI_API_KEY = 'test-key';
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.isolateModules(() => {
    ({ askPlantAI } = require('../static/plantAI'));
  });
});
beforeEach(() => mockGenerate.mockClear());

const sentTexts = () => mockGenerate.mock.calls[0][0].contents.map(c => c.parts[0].text);
const sentRoles = () => mockGenerate.mock.calls[0][0].contents.map(c => c.role);

it('does not send local error bubbles to the model', async () => {
  await askPlantAI([
    { role: 'user', text: 'Why are my leaves yellow?' },
    { role: 'model', isError: true, text: "Sorry — I couldn't reach Willow just now." },
    { role: 'user', text: 'Hello again?' },
  ]);
  expect(sentTexts().join(' ')).not.toMatch(/couldn't reach Willow/);
});

it('keeps user/model turns alternating after dropping an error bubble', async () => {
  await askPlantAI([
    { role: 'user', text: 'a' },
    { role: 'model', isError: true, text: 'error' },
    { role: 'user', text: 'b' },
  ]);
  const roles = sentRoles();
  roles.slice(1).forEach((r, i) => expect(r).not.toBe(roles[i]));
});

it('sends at most the last 10 turns of a long conversation', async () => {
  const turns = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? 'model' : 'user', text: `t${i}` }));
  await askPlantAI(turns);
  const texts = sentTexts();
  expect(texts).toContain('t29');
  expect(texts).not.toContain('t10');
  // 2 context turns + at most 10 conversation turns.
  expect(texts.length).toBeLessThanOrEqual(12);
});

import { toPlantsState, mergePlantStates, samePlantsState, mergeSettings } from '../static/sync';

const p = (id, updatedAt, extra = {}) => ({ id, updatedAt, ...extra });
const state = (plants, deleted = {}) => ({ plants, deleted });

describe('toPlantsState', () => {
  it('upgrades the pre-sync plain array', () => {
    expect(toPlantsState([p('a', 1)])).toEqual(state([p('a', 1)]));
  });
  it('rejects junk', () => {
    expect(toPlantsState('nope')).toBeNull();
    expect(toPlantsState({ plants: 'nope' })).toBeNull();
  });
});

describe('mergePlantStates', () => {
  it('returns local unchanged when the cloud has nothing', () => {
    const local = state([p('a', 1)]);
    expect(mergePlantStates(local, null)).toBe(local);
  });

  it('keeps plants that only one side has', () => {
    const merged = mergePlantStates(state([p('a', 1)]), state([p('b', 1)]));
    expect(merged.plants.map(x => x.id)).toEqual(['a', 'b']);
  });

  it('takes the newer copy of a plant both sides have', () => {
    const merged = mergePlantStates(
      state([p('a', 5, { location: 'Kitchen' })]),
      state([p('a', 3, { location: 'Hall' })])
    );
    expect(merged.plants[0].location).toBe('Kitchen');
    const merged2 = mergePlantStates(
      state([p('a', 3, { location: 'Kitchen' })]),
      state([p('a', 5, { location: 'Hall' })])
    );
    expect(merged2.plants[0].location).toBe('Hall');
  });

  it('breaks ties in favour of the cloud so devices converge', () => {
    const merged = mergePlantStates(state([p('a', 0, { n: 'local' })]), state([p('a', 0, { n: 'cloud' })]));
    expect(merged.plants[0].n).toBe('cloud');
  });

  it('applies tombstones from either side', () => {
    expect(mergePlantStates(state([p('a', 1)]), state([], { a: 2 })).plants).toEqual([]);
    expect(mergePlantStates(state([], { a: 2 }), state([p('a', 1)])).plants).toEqual([]);
  });

  it('is order-independent (both devices end up identical)', () => {
    const a = state([p('x', 4), p('y', 1)], { z: 9 });
    const b = state([p('y', 2), p('z', 3), p('w', 1)]);
    expect(samePlantsState(mergePlantStates(a, b), mergePlantStates(b, a))).toBe(true);
  });
});

describe('samePlantsState', () => {
  it('ignores plant order and object key order', () => {
    expect(
      samePlantsState(state([{ id: 'a', x: 1, y: 2 }, { id: 'b' }]), state([{ id: 'b' }, { y: 2, x: 1, id: 'a' }]))
    ).toBe(true);
  });
  it('spots a changed field', () => {
    expect(samePlantsState(state([p('a', 1)]), state([p('a', 2)]))).toBe(false);
  });
});

describe('mergeSettings', () => {
  it('takes the newer settings object; ties go to the cloud', () => {
    expect(mergeSettings({ t: 'local', updatedAt: 2 }, { t: 'cloud', updatedAt: 1 }).t).toBe('local');
    expect(mergeSettings({ t: 'local', updatedAt: 1 }, { t: 'cloud', updatedAt: 2 }).t).toBe('cloud');
    expect(mergeSettings({ t: 'local' }, { t: 'cloud' }).t).toBe('cloud');
    expect(mergeSettings({ t: 'local' }, null).t).toBe('local');
  });
});

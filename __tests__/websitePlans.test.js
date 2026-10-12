// L7: the marketing site (website/assets/app.js, plain browser JS with no
// build step) keeps its own copy of the plan data. Fail if it drifts from
// the app's static/shop.js.
import fs from 'fs';
import path from 'path';
import { PLANS, PLAN_IDS } from '../static/shop';

function websitePlans() {
  const src = fs.readFileSync(path.join(__dirname, '../website/assets/app.js'), 'utf8');
  const plans = src.match(/var PLANS = (\{[\s\S]*?\n {2}\});/);
  const ids = src.match(/var PLAN_IDS = (\[[^\]]*\]);/);
  if (!plans || !ids) throw new Error('Could not find PLANS / PLAN_IDS in website/assets/app.js');
  // Object literals only; evaluating them runs no site code.
  return { PLANS: new Function(`return ${plans[1]}`)(), PLAN_IDS: new Function(`return ${ids[1]}`)() };
}

it('lists the same plans in the same order', () => {
  expect(websitePlans().PLAN_IDS).toEqual(PLAN_IDS);
});

it.each(PLAN_IDS)('has the same name, price, tagline and features for %s', id => {
  const site = websitePlans().PLANS[id];
  const app = PLANS[id];
  expect(site.name).toBe(app.name);
  expect(site.tier).toBe(app.tier);
  expect(site.tagline).toBe(app.tagline);
  expect(site.features).toEqual(app.features);
  // The site splits "£3.99 / mo" into price + period.
  expect([site.price, site.period].filter(Boolean).join(' ')).toBe(app.price);
});

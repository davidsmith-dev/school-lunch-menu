import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findEverydayFoods, splitSpecials } from '../../main/resources/static/specials.js';

const station = (name, ...foods) => ({ name, foods: foods.map((food) => ({ name: food })) });
const day = (...stations) => ({ status: 'MENU', stations });
const closed = { status: 'CLOSED', stations: [] };
const monday = day(station('Mains', 'Rocket Tacos', 'Moon Pizza'), station('Drinks', 'Space Water'));
const tuesday = day(station('Mains', 'Comet Curry', 'Moon Pizza'), station('Drinks', 'Space Water'));

test('puts foods that are not served every day first and keeps their station', () => {
  const { specials, everyday } = splitSpecials(monday.stations, findEverydayFoods([monday, tuesday]));

  assert.deepEqual(specials, [{ station: 'Mains', food: { name: 'Rocket Tacos' } }]);
  assert.deepEqual(everyday, [station('Mains', 'Moon Pizza'), station('Drinks', 'Space Water')]);
});

test('ignores closed days when deciding what is served every day', () => {
  assert.equal(findEverydayFoods([closed, monday, tuesday, closed]).size, 2);
});

test('has no specials when there is only one menu to look at', () => {
  const { specials, everyday } = splitSpecials(monday.stations, findEverydayFoods([monday, closed]));

  assert.deepEqual(specials, []);
  assert.deepEqual(everyday, monday.stations);
});

test('treats the same food at another station as a different food', () => {
  const moved = day(station('Grill', 'Moon Pizza'), station('Drinks', 'Space Water'));

  assert.equal(findEverydayFoods([monday, moved]).size, 1);
});

test('drops a station from the everyday list when all of its foods are specials', () => {
  const soup = day(station('Soup', 'Nebula Soup'), station('Drinks', 'Space Water'));
  const { everyday } = splitSpecials(soup.stations, findEverydayFoods([soup, monday]));

  assert.deepEqual(everyday.map((item) => item.name), ['Drinks']);
});

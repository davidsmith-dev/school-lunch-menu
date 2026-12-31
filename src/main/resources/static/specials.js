// Finds what makes a day's lunch different. Most of a school menu repeats every day, so the foods
// that change are the ones students want to see first. These functions never touch the page.

/**
 * Lists the foods served on every school day of a week. With fewer than two menus there is nothing to
 * compare, so the answer is null.
 */
export function findEverydayFoods(days) {
  const menus = days
    .filter((day) => day.status === 'MENU')
    .map((day) => new Set(day.stations.flatMap((station) =>
      station.foods.map((food) => keyFor(station, food)))));
  if (menus.length < 2) {
    return null;
  }
  return new Set([...menus[0]].filter((key) => menus.every((menu) => menu.has(key))));
}

/** Splits a day into its specials and the stations' everyday foods. Every food lands in one group. */
export function splitSpecials(stations, everydayFoods) {
  const specials = [];
  const everyday = [];
  for (const station of stations) {
    const isEveryday = (food) => everydayFoods === null || everydayFoods.has(keyFor(station, food));
    specials.push(...station.foods
      .filter((food) => !isEveryday(food))
      .map((food) => ({ station: station.name, food })));
    const foods = station.foods.filter(isEveryday);
    if (foods.length > 0) {
      everyday.push({ name: station.name, foods });
    }
  }
  return { specials, everyday };
}

/** The same food at two stations counts as two foods. */
function keyFor(station, food) {
  return JSON.stringify([station.name, food.name]);
}

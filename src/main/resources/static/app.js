// Draws the menu page. Menu text always goes in as plain text, never as HTML, so a food name that
// contains code cannot run on the page.
import { countFoods, filterStations } from './menu-filter.js';
import { findEverydayFoods, splitSpecials } from './specials.js';
import { iconFor } from './station-icons.js';

const RELOAD_AFTER_MS = 15 * 60 * 1000;
const FOODS_ON_A_WEEK_CARD = 5;

const page = {
  demoNote: document.getElementById('demo-note'),
  outdatedNote: document.getElementById('outdated-note'),
  showDay: document.getElementById('show-day'),
  showWeek: document.getElementById('show-week'),
  kicker: document.getElementById('kicker'),
  title: document.getElementById('menu-title'),
  days: document.getElementById('days'),
  previousWeek: document.getElementById('previous-week'),
  nextWeek: document.getElementById('next-week'),
  goToToday: document.getElementById('go-to-today'),
  lead: document.getElementById('lead'),
  filters: document.getElementById('filters'),
  search: document.getElementById('search'),
  allergenToggle: document.getElementById('allergen-toggle'),
  allergenPanel: document.getElementById('allergen-panel'),
  allergenChoices: document.getElementById('allergen-choices'),
  hiddenCount: document.getElementById('hidden-count'),
  resultCount: document.getElementById('result-count'),
  menu: document.getElementById('menu'),
  updated: document.getElementById('updated'),
};

const state = {
  view: 'day',
  thisWeek: null, // the week that contains today
  week: null, // the week on the page
  date: null, // the day on the page
  hiddenAllergens: new Set(),
  loadedAt: 0,
};

// ---------- Getting menus ----------

/** Asks our server for a week. Leaving out the date means this week. */
async function fetchMenu(date) {
  let response;
  try {
    response = await fetch(date ? `/api/menu?date=${encodeURIComponent(date)}` : '/api/menu');
  } catch {
    throw new Error('We could not reach the menu. Check your internet connection and try again.');
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(problem.detail ?? 'Something went wrong. Please try again in a few minutes.');
  }
  return response.json();
}

async function loadThisWeek() {
  try {
    state.thisWeek = await fetchMenu();
    state.week = state.thisWeek;
    state.date = state.thisWeek.today;
    state.loadedAt = Date.now();
    drawAllergenChoices();
    draw();
  } catch (error) {
    drawError(error, loadThisWeek);
  }
}

async function loadWeek(date) {
  try {
    const week = await fetchMenu(date);
    state.week = week;
    state.date = firstDayToShow(week);
    draw();
    page.title.focus(); // tells screen readers which week is showing now
  } catch (error) {
    drawError(error, () => loadWeek(date));
  }
}

/** Today if it is in this week, otherwise the first day with a menu, otherwise Monday. */
function firstDayToShow(week) {
  const days = schoolDays(week);
  const day = week.days.find(({ date }) => date === week.today)
    ?? days.find(({ status }) => status === 'MENU')
    ?? days[0];
  return day.date;
}

// ---------- Drawing the page ----------

function draw() {
  const { week, view } = state;
  const showingDay = view === 'day';

  page.showDay.setAttribute('aria-pressed', String(showingDay));
  page.showWeek.setAttribute('aria-pressed', String(!showingDay));
  page.previousWeek.disabled = !week.previousWeek;
  page.nextWeek.disabled = !week.nextWeek;
  page.goToToday.hidden = week === state.thisWeek && (state.date === week.today || !showingDay);
  page.demoNote.hidden = !week.demo;
  page.outdatedNote.hidden = !week.outdated;
  page.outdatedNote.textContent = week.outdated
    ? `We cannot get the newest menu right now. This is the last one we saved, from ${formatTime(week.updatedAt)}.`
    : '';
  page.updated.textContent = `Menu updated ${formatTime(week.updatedAt)}.`;
  page.days.hidden = !showingDay;

  if (showingDay) {
    drawDay(week);
  } else {
    drawWeek(week);
  }
}

function drawDay(week) {
  const day = week.days.find(({ date }) => date === state.date);
  const isToday = day.date === week.today;
  page.kicker.textContent = isToday ? 'Today’s lunch' : 'Lunch';
  page.title.textContent = formatDay(day.date);
  drawDayButtons(week);

  if (day.status !== 'MENU') {
    page.lead.replaceChildren(create('p', { className: 'lead-message' }, dayMessage(day, isToday)));
    page.lead.hidden = false;
    page.resultCount.textContent = '';
    page.menu.replaceChildren();
    return;
  }

  const everydayFoods = findEverydayFoods(week.days);
  const lead = drawLead(day, everydayFoods);
  const stations = applyFilters(day.stations);
  const { specials, everyday } = splitSpecials(stations, everydayFoods);
  // The main special is already at the top of the page. A search should still list it as a match.
  const listed = lead && !isSearching() ? specials.slice(1) : specials;

  drawResultCount(countFoods(stations), countFoods(day.stations));
  if (stations.length === 0) {
    page.menu.replaceChildren(create('p', { className: 'no-matches' }, 'No foods match your search and filters.'));
    return;
  }
  page.menu.replaceChildren(
    ...drawSection(isSearching() ? 'Specials' : 'More specials', listed.length > 0
      && create('ul', { className: 'specials' }, ...listed.map(drawSpecial))),
    ...drawSection(everydayFoods ? 'Served every day this week' : 'On the menu', everyday.length > 0
      && create('div', { className: 'stations' }, ...everyday.map(drawStation))));
}

/** Shows the day's main special in the top panel. Hidden allergens apply to it, but the search does not. */
function drawLead(day, everydayFoods) {
  const stations = filterStations(day.stations, '', state.hiddenAllergens);
  const [main] = splitSpecials(stations, everydayFoods).specials;
  page.lead.hidden = !main;
  page.lead.replaceChildren(...(main ? [
    drawStationTag(main.station),
    create('h3', { className: 'lead-name' }, main.food.name),
    ...drawFoodDetails(main.food),
  ] : []));
  return main;
}

function drawDayButtons(week) {
  const focusedDate = document.activeElement?.dataset.date; // drawing again must not lose the keyboard's place
  page.days.replaceChildren(...schoolDays(week).map((day) => {
    const weekday = formatDay(day.date, { month: undefined, day: undefined });
    const month = formatDay(day.date, { weekday: undefined, day: undefined });
    const button = create('button', { type: 'button', className: 'day-button' },
      // Sighted people see "Thu 31". Screen readers say "Thursday, December 31".
      create('span', { className: 'day-name' }, weekday.slice(0, 3),
        create('span', { className: 'visually-hidden' }, `${weekday.slice(3)}, ${month} `)),
      create('span', { className: 'day-number' }, String(Number(day.date.slice(8)))),
      create('span', { className: 'visually-hidden' }, ', '), // or "5" and "7 foods" become "57 foods"
      create('span', { className: 'day-note' }, dayNote(day, week)));
    button.dataset.date = day.date;
    button.setAttribute('aria-pressed', String(day.date === state.date));
    button.addEventListener('click', () => showDay(day.date));
    return button;
  }));
  page.days.querySelector(`[data-date="${focusedDate}"]`)?.focus();
}

function dayNote(day, week) {
  if (day.status === 'CLOSED') {
    return 'Closed';
  }
  if (day.status !== 'MENU') {
    return 'No menu';
  }
  if (isFiltering()) {
    return foodCount(countFoods(applyFilters(day.stations)));
  }
  return day.date === week.today ? 'Today' : '';
}

function drawWeek(week) {
  const days = schoolDays(week);
  const everydayFoods = findEverydayFoods(week.days);
  page.kicker.textContent = week === state.thisWeek ? 'This week’s lunches' : 'Lunches';
  page.title.textContent = `Week of ${formatDay(days[0].date, { weekday: undefined })}`;
  page.lead.hidden = true;

  const count = (list) => list.reduce((total, stations) => total + countFoods(stations), 0);
  drawResultCount(count(days.map((day) => applyFilters(day.stations))), count(days.map((day) => day.stations)));
  page.menu.replaceChildren(create('div', { className: 'week' },
    ...days.map((day) => drawWeekCard(day, everydayFoods, day.date === week.today))));
}

/** One day in the week view: its specials, or every match while a search or filter is on. */
function drawWeekCard(day, everydayFoods, isToday) {
  const heading = create('h3', {},
    create('span', { className: 'week-day' }, formatDay(day.date, { month: undefined, day: undefined })), ' ',
    create('span', { className: 'week-date' }, formatDay(day.date, { weekday: undefined })));
  const card = create('section', { className: isToday ? 'week-card is-today' : 'week-card' }, heading);
  if (isToday) {
    heading.append(' ', create('span', { className: 'badge' }, 'Today'));
  }
  if (day.status !== 'MENU') {
    card.classList.add('is-closed');
    card.append(create('p', { className: 'hint' }, dayMessage(day, isToday)));
    return card;
  }

  const stations = applyFilters(day.stations);
  const { specials } = splitSpecials(stations, everydayFoods);
  const foods = isSearching() || specials.length === 0
    ? stations.flatMap((station) => station.foods)
    : specials.map((special) => special.food);
  if (foods.length === 0) {
    card.append(create('p', { className: 'hint' }, 'No foods match.'));
    return card;
  }
  const names = foods.slice(0, FOODS_ON_A_WEEK_CARD).map((food) => create('li', {}, food.name));
  const button = create('button', { type: 'button' }, `See ${foodCount(countFoods(stations))}`,
    create('span', { className: 'visually-hidden' }, ` for ${formatDay(day.date)}`));
  button.addEventListener('click', () => {
    showDay(day.date);
    page.title.focus();
  });
  card.append(create('ul', {}, ...names), button);
  return card;
}

/** A heading with its content, or nothing at all when there is no content. */
function drawSection(title, content) {
  return content ? [create('h3', { className: 'section-title' }, title), content] : [];
}

function drawSpecial({ station, food }) {
  return create('li', { className: 'special' },
    drawStationTag(station),
    create('p', { className: 'food-name' }, food.name),
    ...drawFoodDetails(food));
}

function drawStation(station) {
  const { icon, tone } = iconFor(station.name);
  return create('section', { className: 'station' },
    create('div', { className: 'station-top' },
      create('span', { className: `station-icon tone-${tone}` }, drawIcon(icon)),
      create('h4', {}, station.name)),
    create('ul', {}, ...station.foods.map((food) => create('li', { className: 'food' },
      create('p', { className: 'food-name' }, food.name), ...drawFoodDetails(food)))));
}

function drawStationTag(name) {
  const { icon, tone } = iconFor(name);
  return create('p', { className: `station-tag tone-${tone}` }, drawIcon(icon), name);
}

function drawFoodDetails(food) {
  const parts = [];
  if (food.description) {
    parts.push(create('p', { className: 'food-description' }, food.description));
  }
  const labels = [...food.allergens, ...food.otherLabels];
  const facts = create('p', { className: 'food-facts' });
  if (labels.length > 0) {
    facts.append(create('span', { className: 'visually-hidden' }, 'Labels: '));
    labels.forEach((label, index) => facts.append(
      create('span', { className: 'visually-hidden' }, index > 0 ? ', ' : ''),
      create('span', { className: 'label' }, label)));
  } else {
    facts.append(create('span', {}, 'No allergen labels listed'));
  }
  if (food.calories !== null) {
    facts.append(create('span', { className: 'visually-hidden' }, '. '),
      create('span', { className: 'calories' }, `${food.calories} calories`));
  }
  return [...parts, facts];
}

function drawAllergenChoices() {
  if (page.allergenChoices.childElementCount > 0) {
    return; // keep the student's choices when the menu reloads
  }
  page.allergenChoices.append(...state.thisWeek.allergens.map((allergen) => {
    const checkbox = create('input', { type: 'checkbox', value: allergen });
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        state.hiddenAllergens.add(allergen);
      } else {
        state.hiddenAllergens.delete(allergen);
      }
      const count = state.hiddenAllergens.size;
      page.hiddenCount.hidden = count === 0;
      page.hiddenCount.replaceChildren(String(count),
        create('span', { className: 'visually-hidden' }, ' chosen'));
      draw();
    });
    return create('label', { className: 'choice' }, checkbox, allergen);
  }));
}

function drawResultCount(shown, total) {
  page.resultCount.textContent = isFiltering() ? `Showing ${shown} of ${foodCount(total)}.` : '';
}

function drawError(error, tryAgain) {
  const button = create('button', { type: 'button', className: 'main-button' }, 'Try again');
  button.addEventListener('click', tryAgain);
  page.kicker.textContent = 'Lunch';
  page.title.textContent = 'Menu unavailable';
  page.days.hidden = true;
  page.lead.hidden = true;
  page.resultCount.textContent = error.message;
  page.updated.textContent = '';
  page.menu.replaceChildren(button);
}

function drawIcon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', `#icon-${name}`);
  svg.append(use);
  return svg;
}

// ---------- Small helpers ----------

function applyFilters(stations) {
  return filterStations(stations, page.search.value, state.hiddenAllergens);
}

function isSearching() {
  return page.search.value.trim() !== '';
}

function isFiltering() {
  return isSearching() || state.hiddenAllergens.size > 0;
}

function schoolDays(week) {
  return week.days.filter((day) => day.status !== 'WEEKEND');
}

function dayMessage(day, isToday) {
  switch (day.status) {
    case 'WEEKEND':
      return `It is the weekend, so there is no school lunch${isToday ? ' today' : ''}.`;
    case 'CLOSED':
      return `No school lunch. The menu lists this day as closed${day.note ? `: ${day.note}` : ''}.`;
    default:
      return 'No menu has been posted for this day. Check back later or ask the cafeteria.';
  }
}

function foodCount(count) {
  return count === 1 ? '1 food' : `${count} foods`;
}

/** Noon keeps the date from slipping to the day before in some time zones. */
function formatDay(date, options = {}) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US',
    { weekday: 'long', month: 'long', day: 'numeric', ...options });
}

function formatTime(instant) {
  return new Date(instant).toLocaleString('en-US',
    { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** Builds an element. Text children become plain text, never HTML. */
function create(tag, properties, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

// ---------- Reacting to the student ----------

function showDay(date) {
  state.view = 'day';
  state.date = date;
  draw();
}

function switchView(view) {
  if (!state.week) {
    return; // nothing loaded yet
  }
  state.view = view;
  draw();
}

page.showDay.addEventListener('click', () => switchView('day'));
page.showWeek.addEventListener('click', () => switchView('week'));
page.previousWeek.addEventListener('click', () => loadWeek(state.week.previousWeek));
page.nextWeek.addEventListener('click', () => loadWeek(state.week.nextWeek));
page.goToToday.addEventListener('click', () => {
  state.week = state.thisWeek;
  showDay(state.thisWeek.today);
  page.title.focus();
});
page.search.addEventListener('input', () => state.week && draw());
page.filters.addEventListener('submit', (event) => event.preventDefault());
page.allergenToggle.addEventListener('click', () => {
  page.allergenPanel.hidden = !page.allergenPanel.hidden;
  page.allergenToggle.setAttribute('aria-expanded', String(!page.allergenPanel.hidden));
});

// A Chromebook may wake up on a new day with this page still open.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && Date.now() - state.loadedAt > RELOAD_AFTER_MS) {
    loadThisWeek();
  }
});

loadThisWeek();

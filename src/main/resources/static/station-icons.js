// Picks an icon and a color for each station. This is decoration only: the station's name is always
// shown next to it, so a wrong guess never hides information.

const ICONS = [
  { words: ['salad', 'green', 'garden', 'fruit'], icon: 'salad', tone: 'green' },
  { words: ['drink', 'milk', 'beverage', 'juice'], icon: 'drink', tone: 'blue' },
  { words: ['pizza', 'mato', 'pasta'], icon: 'pizza', tone: 'red' },
  { words: ['grill', 'burger'], icon: 'grill', tone: 'red' },
  { words: ['deli', 'sandwich', 'build', 'sub'], icon: 'sandwich', tone: 'violet' },
  { words: ['to go', 'on the go', 'grab'], icon: 'bag', tone: 'blue' },
  { words: ['side', 'extra', 'soup'], icon: 'bowl', tone: 'teal' },
];
const ANY_STATION = { icon: 'plate', tone: 'violet' };

export function iconFor(stationName) {
  const name = stationName.toLowerCase();
  const { icon, tone } = ICONS.find(({ words }) => words.some((word) => name.includes(word))) ?? ANY_STATION;
  return { icon, tone };
}

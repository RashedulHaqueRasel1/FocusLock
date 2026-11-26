const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2h 15m", "15m" or "0m". */
export function formatDuration(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes}m`;
  return minutes % 60 === 0 ? `${hours}h` : `${hours}h ${minutes % 60}m`;
}

/** "24:59", or "1:24:59" from one hour on. */
export function formatCountdown(ms: number) {
  const total = Math.ceil(ms / 1000);
  const hours = Math.floor(total / 3600);
  const rest = [Math.floor(total / 60) % 60, total % 60].map((part) => String(part).padStart(2, '0'));
  return hours > 0 ? `${hours}:${rest.join(':')}` : rest.join(':');
}

export function formatClockTime(date: Date) {
  const hour = date.getHours() % 12 || 12;
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${hour}:${minute} ${date.getHours() < 12 ? 'AM' : 'PM'}`;
}

function parseDay(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function weekday(key: string) {
  return WEEKDAYS[parseDay(key).getDay()];
}

export function dayAndMonth(key: string) {
  const date = parseDay(key);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function today() {
  const date = new Date();
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** Greeting for the time of day, with the hour each one starts at. */
const GREETINGS = [
  { from: 0, title: 'Burning the midnight oil', message: 'It is late. Finish up and get some rest.' },
  { from: 5, title: 'Good morning', message: 'Start with your most important task.' },
  { from: 12, title: 'Good afternoon', message: 'Keep the momentum going.' },
  { from: 16, title: 'Good evening', message: 'A focused hour now goes a long way.' },
  { from: 20, title: 'Good night', message: 'Wrap up the day with a clear mind.' },
];

export function greeting() {
  const hour = new Date().getHours();
  // The first entry starts at hour 0, so there is always a match.
  return GREETINGS.filter((item) => hour >= item.from).at(-1) ?? GREETINGS[0];
}

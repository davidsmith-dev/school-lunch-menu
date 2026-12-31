# McMahon Lunch Menu

[![Tests](https://github.com/davids-gif-crypto/school-lunch-menu/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/davids-gif-crypto/school-lunch-menu/actions/workflows/tests.yml)

A web app that shows today's school lunch to students at Brien McMahon High School in
Norwalk, CT. It is built with Java 21, Spring Boot, SQLite and plain HTML, CSS and JavaScript.

![Today's lunch on a laptop: the date, the days of the week, the main special and more specials, all made up](docs/images/today.png)

**Status:** the app works with real menus on my own computer and in demo mode with made-up ones. It
is not online.

## The problem

The district's menu site covers every school and meal, so finding today's lunch takes several
steps. A high school lunch also has more than 50 foods across several stations. This app opens
straight to today's lunch and lets students search it or hide foods by allergen label.

## Features

- Today's lunch first, plus a week view
- The day's specials at the top, with the foods served every day listed below them
- Search by food, description or station
- Hide foods by allergen label, with a reminder to check with cafeteria staff
- Clear messages for weekends, closed days and menus that are not posted yet
- If the menu source is down, shows the last saved menu and when it was saved
- Works on phones and Chromebooks, by keyboard and with dark mode
- No account or login needed
- Demo mode with made-up menus

<p>
  <img src="docs/images/phone.png" width="250" alt="Today's lunch on a phone">
  <img src="docs/images/week-filtered.png" width="560" alt="Week view with a card for each day, foods labeled milk or egg hidden, and a closed day">
</p>

## Try the demo

You need Java 21 or newer. The included `mvnw` script downloads Maven for you.

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

Open <http://localhost:8080>. Press Ctrl+C to stop. On Windows, use `mvnw.cmd`.

Or use Docker:

```bash
docker build -t lunch-menu .
docker run --rm -p 127.0.0.1:8080:8080 -e SPRING_PROFILES_ACTIVE=demo lunch-menu
```

All foods in demo mode are made up. It never contacts the real menu source.

## How it works

```mermaid
flowchart LR
    student["Student's browser"] --> security
    subgraph app["Spring Boot app"]
        security["Security<br/>read-only access, request limits"] --> web["Web layer<br/>MenuController"]
        web --> service["Business logic<br/>MenuService"]
        service --> store["Storage<br/>SqliteMenuStore"]
        service --> source{"MenuSource"}
        source -->|real app| client["API client<br/>NutrisliceClient"]
        source -->|demo mode| demo["DemoMenuSource"]
    end
    store --> db[("SQLite file")]
    client --> nutrislice["Nutrislice API"]
```

1. The browser asks the app for a week of menus.
2. `MenuService` looks for a saved copy. If it is less than two hours old, it is sent right away.
3. Otherwise the app downloads that week, checks it, saves it and sends it.
4. If the download fails, the app sends the last saved copy, marked as outdated. It then leaves
   Nutrislice alone for five minutes.

| Folder | Job |
|---|---|
| `nutrislice` | Talks to the menu API: timeouts, retries and data checks |
| `menu` | The rules: which week, how fresh, and what to do in an outage |
| `storage` | Saves menus in SQLite |
| `web` | Turns menus into JSON and errors into short messages |
| `security` | Read-only access, request limits and browser protections |
| `demo` | Made-up menus |

## Testing

```bash
./mvnw verify
node --test src/test/js/*.test.js
```

GitHub Actions runs both on every push, then builds the Docker image and checks that it serves the
demo. Tests use made-up menus and never contact Nutrislice. They cover:

- normal menus, missing fields, bad data, oversized answers, slow servers and outages
- 200 students opening the app at once, which must cause only one download
- requests that try to change something, which must be refused
- one address sending too many requests, which must not slow down anyone else

## Security and privacy

- **No accounts and no student data.** The app has no login and sets no cookies. It never asks for a
  name or an email. Search and allergy choices never leave the student's device.
- **Read-only.** The app only shows menus and refuses requests that try to change something.
- **Private by default.** It only accepts connections from its own computer unless told otherwise.
- **Outside data is not trusted.** Menus are checked for shape, size and dates, and shown as plain
  text so they cannot run code on the page.
- **Fair use.** Menus are reused for two hours, so more visitors do not mean more downloads. Each
  network address also has a request limit, set high because a whole school can share one address.
- **No secrets.** The app needs no passwords or API keys.

**One tradeoff to know about:** without a login, anyone who can reach the app can see the menu. An
earlier version allowed school Google accounts only. That needed approval from the district's IT
department, so I removed it.

### Allergen labels

A missing label does not mean a food is safe. The app says "No allergen labels listed" and never
calls a food allergen-free. The source has no dietary labels, such as vegetarian, so there is no
dietary filter.

## Running the real app

The menus belong to the school and its providers, so please get their permission first.

```bash
./mvnw spring-boot:run
```

Open <http://localhost:8080>. Saved menus go in a file called `menus.db`, which Git ignores.

Before putting it online, make sure that permission covers a page anyone can open, and use an HTTPS
address. Behind an HTTPS proxy, also set `SERVER_FORWARD_HEADERS_STRATEGY=native` so the request
limit sees each visitor's address instead of the proxy's.

## Lessons from this project

- Reading an API's real answers beats guessing. The address, the empty weekends and the blank
  holiday names all came from checking.
- Real data should shape the design. Most of the real menu repeats every day, so the page leads with
  what changes.
- Missing information needs its own message. "No label" and "no allergens" are very different.
- Outages are normal. Saving the last good answer turns an error page into a small notice.
- The easiest data to protect is data you never keep.

## Future improvements

- Put the app online with HTTPS once permission for a public page is confirmed
- Ask Nutrislice "has this changed?" before downloading a whole week again
- Notify students when a favorite food is on the menu, without storing who they are
- Add automated accessibility and browser tests

## AI assistance

I built this project with AI assistance. Claude Code wrote most of the code, tests and
documentation from my requirements, and I directed the work and made the project decisions.

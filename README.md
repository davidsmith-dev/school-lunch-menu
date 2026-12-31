# McMahon Lunch Menu

[![Tests](https://github.com/davids-gif-crypto/school-lunch-menu/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/davids-gif-crypto/school-lunch-menu/actions/workflows/tests.yml)

A web app that shows students at Brien McMahon High School what's for lunch today.

At my school, no one ever knew what was on the menu or how to find it. The district's site covers every school and every meal, so it takes several steps to get to one lunch. This app opens straight to it.

![Today's lunch on a laptop, with made-up foods](docs/images/today.png)

**Built with:** Java 21, Spring Boot, SQLite, and plain HTML, CSS and JavaScript

**Status:** it works on my computer with real menus, and anyone can try the demo below. It is not online yet.

## What it does

- Shows today's specials first, with a view of the whole week
- Lets you search for a food or hide foods by allergen label
- Still shows the last saved menu if the menu site goes down
- Works on phones and Chromebooks
- Needs no login and collects no student data

A missing allergen label does not mean a food is safe. Always check with cafeteria staff.

<p>
  <img src="docs/images/phone.png" width="250" alt="Today's lunch on a phone">
  <img src="docs/images/week-filtered.png" width="560" alt="Week view with some foods hidden by allergen">
</p>

## Try the demo

You only need [Java 21 or newer](https://adoptium.net). Download this repo, open a terminal in the folder, and run:

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

Then open http://localhost:8080. On Windows, use `mvnw.cmd` instead of `./mvnw`. All the foods in the demo are made up.

## How it works

The app downloads a week of menus, saves it, and reuses that copy for two hours. That way 200 students can open it at once and it only asks the menu site one time. There's an automated test for exactly that.

## How I made it

I came up with the idea, set the requirements and made the project decisions. Claude Code wrote most of the code, tests and documentation from my directions.

The design, security notes and setup for real menus are in [docs/DETAILS.md](docs/DETAILS.md).

# Rick & Morty Character Browser

A vanilla JavaScript app that lists characters from the free
[Rick and Morty API](https://rickandmortyapi.com/), with search, category
filtering, and a persistent favorites collection. No build step, no
dependencies, no API key.

## Features

### Core

- **Paginated list** of all characters from the API
- **Detail view** — click any character to see origin, location, episode count
- **Search by name** — debounced input filters in real time

### Extra Feature: Category Filter

- **Filter by status** — dropdown to show only Alive, Dead, or Unknown
- Combines with search (e.g., "Rick" + "Alive")

### Bonus: Favorites Collection

- **Add items** — click the ☆ star on any card or on the detail page
- **Remove items** — click the ★ again, or remove from the Favorites page
- **View full collection** — click "★ Favorites" in the header
- **Reveal item details** — click any favorite card to open its detail view
- **Persistent** — stored in `localStorage`, survives refreshes
- **Live count** — the header shows the current number of favorites

## Tech

- Plain HTML, CSS, JavaScript
- Native `fetch` and `localStorage`
- Hash-based routing (`#/character/:id`, `#/favorites`)
- No frameworks, no build tools

## Run Locally

Just open `index.html` in your browser.

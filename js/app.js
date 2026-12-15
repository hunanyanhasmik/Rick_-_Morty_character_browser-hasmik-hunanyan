// Config

const API_BASE = "https://rickandmortyapi.com/api";
const FAV_KEY = "rm_favorites";


// API layer

async function fetchCharacters(page = 1, name = "", status = "") {
  const params = new URLSearchParams({ page });
  if (name) params.append("name", name);
  if (status) params.append("status", status);
  const res = await fetch(`${API_BASE}/character/?${params}`);
  if (res.status === 404) return { info: { pages: 0 }, results: [] };
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

async function fetchCharacter(id) {
  const res = await fetch(`${API_BASE}/character/${id}`);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}


// State

const state = {
  page: 1,
  query: "",
  status: "", // "", "alive", "dead", "unknown"
  info: null,
};


// Favorites (localStorage)

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY)) || [];
  } catch {
    return [];
  }
}

function saveFavorites(favs) {
  localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  updateFavCount();
}

function isFavorite(id) {
  return getFavorites().some((f) => f.id === id);
}

function toggleFavorite(character) {
  let favs = getFavorites();
  const exists = favs.find((f) => f.id === character.id);
  if (exists) {
    favs = favs.filter((f) => f.id !== character.id);
  } else {
    favs.push({
      id: character.id,
      name: character.name,
      image: character.image,
      species: character.species,
      status: character.status,
    });
  }
  saveFavorites(favs);
  return !exists; // true if added
}

function updateFavCount() {
  const el = document.getElementById("fav-count");
  if (!el) return;
  const n = getFavorites().length;
  el.textContent = n > 0 ? `(${n})` : "";
}


// Router (hash-based)

function getRoute() {
  const hash = location.hash.replace(/^#/, "") || "/";
  if (hash === "/favorites") return { name: "favorites" };
  const detailMatch = hash.match(/^\/character\/(\d+)$/);
  if (detailMatch) return { name: "detail", id: detailMatch[1] };
  return { name: "list" };
}

function handleRoute() {
  const route = getRoute();
  updateActiveNav(route.name);
  if (route.name === "detail") renderDetail(route.id);
  else if (route.name === "favorites") renderFavorites();
  else renderList();
}

function updateActiveNav(routeName) {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    const target = el.dataset.nav;
    const isActive =
      (routeName === "list" && target === "list") ||
      (routeName === "favorites" && target === "favorites");
    el.classList.toggle("active", isActive);
  });
}

window.addEventListener("hashchange", handleRoute);
window.addEventListener("DOMContentLoaded", () => {
  updateFavCount();
  handleRoute();
});


// Helpers

const app = () => document.getElementById("app");

function setHTML(html) {
  app().innerHTML = html;
}

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function debounce(fn, ms = 300) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}


// LIST VIEW

async function renderList() {
  setHTML(`
    <section>
      <div class="filters">
        <input
          id="search"
          class="search"
          type="search"
          placeholder="Search characters..."
          value="${escapeHTML(state.query)}"
        />
        <select id="status-filter" class="filter-select">
          <option value="" ${state.status === "" ? "selected" : ""}>All Statuses</option>
          <option value="alive" ${state.status === "alive" ? "selected" : ""}>Alive</option>
          <option value="dead" ${state.status === "dead" ? "selected" : ""}>Dead</option>
          <option value="unknown" ${state.status === "unknown" ? "selected" : ""}>Unknown</option>
        </select>
      </div>
      <div id="list-area"><div class="spinner">Loading…</div></div>
    </section>
  `);

  document.getElementById("search").addEventListener(
    "input",
    debounce((e) => {
      state.query = e.target.value.trim();
      state.page = 1;
      loadList();
    }, 300)
  );

  document.getElementById("status-filter").addEventListener("change", (e) => {
    state.status = e.target.value;
    state.page = 1;
    loadList();
  });

  await loadList();
}

async function loadList() {
  const area = document.getElementById("list-area");
  if (!area) return;

  area.innerHTML = `<div class="spinner">Loading…</div>`;

  try {
    const data = await fetchCharacters(state.page, state.query, state.status);
    state.info = data.info;

    if (!data.results || data.results.length === 0) {
      area.innerHTML = `<p class="empty">No characters found.</p>`;
      return;
    }

    area.innerHTML = `
      <ul class="grid">
        ${data.results.map(renderCard).join("")}
      </ul>
      <div class="pagination">
        <button id="prev" ${state.info?.prev ? "" : "disabled"}>← Prev</button>
        <span>Page ${state.page} of ${state.info?.pages ?? 1}</span>
        <button id="next" ${state.info?.next ? "" : "disabled"}>Next →</button>
      </div>
    `;

    // Favorite toggle buttons
    area.querySelectorAll(".fav-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = Number(btn.dataset.id);
        const character = data.results.find((c) => c.id === id);
        if (!character) return;
        const added = toggleFavorite(character);
        btn.textContent = added ? "★" : "☆";
        btn.classList.toggle("faved", added);
        btn.title = added ? "Remove from favorites" : "Add to favorites";
      });
    });

    // Pagination
    document.getElementById("prev").onclick = () => {
      if (state.info?.prev) {
        state.page = Number(state.info.prev.match(/page=(\d+)/)[1]);
        loadList();
      }
    };
    document.getElementById("next").onclick = () => {
      if (state.info?.next) {
        state.page = Number(state.info.next.match(/page=(\d+)/)[1]);
        loadList();
      }
    };
  } catch (err) {
    area.innerHTML = `<p class="error">${escapeHTML(err.message)}</p>`;
  }
}

function renderCard(c) {
  const faved = isFavorite(c.id);
  return `
    <li class="card-wrap">
      <a class="card" href="#/character/${c.id}">
        <img src="${c.image}" alt="${escapeHTML(c.name)}" loading="lazy" />
        <h3>${escapeHTML(c.name)}</h3>
        <p>${escapeHTML(c.species)} · ${escapeHTML(c.status)}</p>
      </a>
      <button
        class="fav-btn ${faved ? "faved" : ""}"
        data-id="${c.id}"
        title="${faved ? "Remove from favorites" : "Add to favorites"}"
      >${faved ? "★" : "☆"}</button>
    </li>
  `;
}


// DETAIL VIEW

async function renderDetail(id) {
  setHTML(`
    <article class="detail">
      <a href="#/" class="back">← Back to list</a>
      <div id="detail-area"><div class="spinner">Loading…</div></div>
    </article>
  `);

  const area = document.getElementById("detail-area");
  try {
    const c = await fetchCharacter(id);
    const faved = isFavorite(c.id);
    area.innerHTML = `
      <div class="detail-body">
        <div>
          <img src="${c.image}" alt="${escapeHTML(c.name)}" />
          <button
            class="fav-btn ${faved ? "faved" : ""}"
            id="detail-fav"
            data-id="${c.id}"
            style="position: static; margin-top: 1rem; width: 100%; border-radius: 8px; height: auto; padding: 0.5rem; font-size: 1rem;"
          >${faved ? "★ In Favorites" : "☆ Add to Favorites"}</button>
        </div>
        <div>
          <h1>${escapeHTML(c.name)}</h1>
          <dl>
            <dt>Status</dt><dd>${escapeHTML(c.status)}</dd>
            <dt>Species</dt><dd>${escapeHTML(c.species)}</dd>
            <dt>Gender</dt><dd>${escapeHTML(c.gender)}</dd>
            <dt>Origin</dt><dd>${escapeHTML(c.origin.name)}</dd>
            <dt>Last location</dt><dd>${escapeHTML(c.location.name)}</dd>
            <dt>Episodes</dt><dd>${c.episode.length}</dd>
          </dl>
        </div>
      </div>
    `;

    document.getElementById("detail-fav").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const added = toggleFavorite(c);
      btn.classList.toggle("faved", added);
      btn.textContent = added ? "★ In Favorites" : "☆ Add to Favorites";
    });
  } catch (err) {
    area.innerHTML = `<p class="error">${escapeHTML(err.message)}</p>`;
  }
}


// FAVORITES VIEW

function renderFavorites() {
  const favs = getFavorites();

  setHTML(`
    <section>
      <h1>★ Favorites (${favs.length})</h1>
      <a href="#/" class="back-link">← Back to all characters</a>
      <div id="fav-area">
        ${favs.length === 0
      ? `<p class="empty">No favorites yet. Click the ☆ on any character to add one.</p>`
      : `<ul class="grid">
                ${favs
        .map(
          (f) => `
                  <li class="card-wrap">
                    <a class="card" href="#/character/${f.id}">
                      <img src="${f.image}" alt="${escapeHTML(f.name)}" loading="lazy" />
                      <h3>${escapeHTML(f.name)}</h3>
                      <p>${escapeHTML(f.species)} · ${escapeHTML(f.status)}</p>
                    </a>
                    <button class="fav-btn faved" data-remove-id="${f.id}" title="Remove from favorites">★</button>
                  </li>
                `
        )
        .join("")}
              </ul>`
    }
      </div>
    </section>
  `);

  document.querySelectorAll("[data-remove-id]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = Number(btn.dataset.removeId);
      saveFavorites(getFavorites().filter((f) => f.id !== id));
      renderFavorites();
    });
  });
}

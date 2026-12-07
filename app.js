const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const results = document.querySelector("#results");
const status = document.querySelector("#search-status");
const resultCount = document.querySelector("#result-count");
let activeSearch = 0;

function showStatus(message, kind) {
  status.className = kind ? `status status--${kind}` : "status";
  status.textContent = message;
}

function createCard(page, index) {
  const imageInfo = page.imageinfo && page.imageinfo[0];
  const imageUrl = imageInfo && (imageInfo.thumburl || imageInfo.url);

  if (!imageUrl) return null;

  const card = document.createElement("article");
  card.className = "card";
  card.style.animationDelay = `${Math.min(index * 45, 360)}ms`;

  const imageWrap = document.createElement("div");
  imageWrap.className = "card__image-wrap";

  const image = document.createElement("img");
  image.className = "card__image";
  image.src = imageUrl;
  image.alt = page.title.replace(/^File:/, "");
  image.loading = "lazy";
  image.decoding = "async";
  imageWrap.append(image);

  const title = document.createElement("p");
  title.className = "card__title";

  const link = document.createElement("a");
  link.className = "card__link";
  link.href = imageInfo.descriptionurl || page.canonicalurl || "https://commons.wikimedia.org/";
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = page.title.replace(/^File:/, "");
  title.append(link);

  card.append(imageWrap, title);
  return card;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (!query) {
    input.focus();
    return;
  }

  const searchId = ++activeSearch;
  results.replaceChildren();
  resultCount.textContent = "";
  results.setAttribute("aria-busy", "true");
  showStatus("Searching Commons…", "loading");

  const url = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=24&gsrsearch="
    + encodeURIComponent(query)
    + "&prop=imageinfo&iiprop=url&iiurlwidth=640&format=json&origin=*";

  try {
    const response = await fetch(url);
    if (searchId !== activeSearch) return;
    if (!response.ok) throw new Error(response.status);

    const data = await response.json();
    if (searchId !== activeSearch) return;
    const pages = Object.values(data.query?.pages || {});
    const cards = pages.map(createCard).filter(Boolean);

    results.setAttribute("aria-busy", "false");
    if (cards.length === 0) {
      showStatus(`No results for “${query}”. Try another search.`, "empty");
      return;
    }

    resultCount.textContent = `Showing ${cards.length} ${cards.length === 1 ? "result" : "results"} for “${query}”`;
    status.textContent = "";
    status.className = "status";
    results.append(...cards);
  } catch (error) {
    if (searchId !== activeSearch) return;
    results.setAttribute("aria-busy", "false");
    showStatus("Something went wrong. Please try again.", "error");
    console.error("Wikimedia Commons search failed:", error);
  }
});

/* Mozzarella and Mimi pop up in the empty parts of the page while a visitor stays,
   and then stay where they are until they are clicked. They never cover text or photos. */

/* ========== Settings: change these numbers ========== */

const FIRST_CAT = 10; // seconds before the first cat
const NEXT_CAT = 8; // seconds between cats
const MAX_CATS = 30; // the most cats on the whole page
const GAP = 16; // empty space kept around each cat, in pixels

/* ========== The cats ========== */

const names = ["Mozzarella", "Mimi"];
let turn = 0;

const box = document.createElement("div");
box.className = "cats";
box.setAttribute("aria-hidden", "true"); // decoration only, so screen readers skip it
document.body.append(box);

// Every place a cat must not cover: each line of text, each photo, and the other cats
function takenAreas(self) {
  const areas = [];

  const texts = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    if (!texts.currentNode.data.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(texts.currentNode);
    areas.push(...range.getClientRects());
  }

  for (const image of document.images) {
    if (image !== self) areas.push(image.getBoundingClientRect());
  }
  return areas;
}

function isFree(x, y, width, height, areas) {
  return areas.every(
    (area) =>
      x + width + GAP <= area.left || x - GAP >= area.right || y + height + GAP <= area.top || y - GAP >= area.bottom
  );
}

// Try random spots in the part of the page that is on screen now
function findSpot(cat) {
  const width = cat.offsetWidth;
  const height = cat.offsetHeight;
  const areas = takenAreas(cat);

  for (let i = 0; i < 300; i++) {
    const x = GAP + Math.random() * (document.documentElement.clientWidth - width - 2 * GAP);
    const y = GAP + Math.random() * (window.innerHeight - height - 2 * GAP);
    if (isFree(x, y, width, height, areas)) return { x: x + window.scrollX, y: y + window.scrollY };
  }
  return null; // no empty space here; try again later
}

function addCat() {
  const name = names[turn++ % names.length]; // take turns
  const cat = document.createElement("img");
  cat.alt = "";
  cat.draggable = false;
  cat.className = `cat cat-${name.toLowerCase()}`;
  if (Math.random() < 0.5) cat.classList.add("cat-flipped");

  cat.onload = () => {
    box.append(cat);
    const spot = findSpot(cat);
    if (!spot) return cat.remove();
    cat.style.left = `${spot.x}px`;
    cat.style.top = `${spot.y}px`;
  };
  // Click a cat to make it go away
  cat.onclick = () => {
    cat.classList.add("cat-leaving");
    setTimeout(() => cat.remove(), 200); // the same time as in css/style.css
  };

  cat.src = `images/${name}.svg`;
}

// Count only the seconds when the page is actually being looked at
let seconds = 0;
setInterval(() => {
  if (document.hidden || box.children.length >= MAX_CATS) return;

  seconds += 1;
  if (seconds >= FIRST_CAT && (seconds - FIRST_CAT) % NEXT_CAT === 0) addCat();
}, 1000);

// When the window size changes, the text moves: remove the cats that would now cover something
window.addEventListener("resize", () => {
  for (const cat of [...box.children]) {
    const { left, right, top, width, height } = cat.getBoundingClientRect();
    const outside = right > document.documentElement.clientWidth;
    if (outside || !isFree(left, top, width, height, takenAreas(cat))) cat.remove();
  }
});

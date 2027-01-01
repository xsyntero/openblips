(function () {
  const $ = (id) => document.getElementById(id);
  const shelves = $("shelves");
  const status = $("status");
  const closer = $("closer");
  const filters = [...document.querySelectorAll(".filters button")];

  let chosen = "All";
  let current = 0;

  const isPhoto = (path) => !/\.svg$/i.test(path);

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function setPicture(img, plant) {
    img.src = plant.picture;
    img.alt = plant.describe || plant.name;
    img.classList.toggle("photo", isPhoto(plant.picture));
  }

  const items = PLANTS.map((plant, index) => {
    const item = make("li");
    const button = make("button", "plant");
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");

    const spot = make("span", "spot");
    const img = make("img");
    setPicture(img, plant);
    img.alt = "";
    spot.append(img);

    const label = make("span", "label");
    label.append(make("span", "name", plant.name), make("span", "type", plant.type));

    button.append(spot, make("span", "board"), label);
    button.addEventListener("click", () => open(index));
    item.append(button);
    shelves.append(item);
    return item;
  });

  const visible = () =>
    PLANTS.map((_, i) => i).filter((i) => chosen === "All" || PLANTS[i].type === chosen);

  function choose(type) {
    chosen = type;
    const shown = visible();
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.type === type)));
    items.forEach((item, i) => {
      item.hidden = !shown.includes(i);
      item.classList.remove("enter");
    });
    void shelves.offsetWidth;
    shown.forEach((i) => items[i].classList.add("enter"));
    shelves.classList.toggle("few", shown.length < 3);
    status.classList.toggle("shown", shown.length === 0);
    status.textContent = shown.length === 0
      ? "No plants of this type yet."
      : "Showing " + shown.length + (shown.length === 1 ? " plant" : " plants");
  }

  filters.forEach((b) => b.addEventListener("click", () => choose(b.dataset.type)));

  function show(index) {
    current = index;
    const plant = PLANTS[index];
    const list = visible();
    setPicture($("c-picture"), plant);
    $("c-name").textContent = plant.name;
    $("c-type").textContent = plant.type;
    $("c-story").textContent = plant.story;
    $("c-place").textContent = plant.place;
    $("c-light").textContent = plant.light;
    $("c-water").textContent = plant.water;
    $("c-count").textContent = list.indexOf(index) + 1 + " of " + list.length;
    $("steps").hidden = list.length < 2;
    $("scroll").scrollTop = 0;
  }

  function open(index) {
    show(index);
    closer.showModal();
    $("scroll").scrollTop = 0;
    document.documentElement.classList.add("still");
  }

  function step(by) {
    const list = visible();
    show(list[(list.indexOf(current) + by + list.length) % list.length]);
  }

  $("prev").addEventListener("click", () => step(-1));
  $("next").addEventListener("click", () => step(1));
  $("close").addEventListener("click", () => closer.close());
  closer.addEventListener("click", (e) => { if (e.target === closer) closer.close(); });
  closer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  closer.addEventListener("close", () => {
    document.documentElement.classList.remove("still");
    items[current].querySelector("button").focus();
  });
})();

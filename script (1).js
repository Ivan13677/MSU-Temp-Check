var locations = [
  { name: "Library",           temp: 23.5, humidity: 55, aircond: "On",  crowd: "High",   hours: "8am - 10pm" },
  { name: "Cafeteria",         temp: 29.8, humidity: 72, aircond: "Off", crowd: "High",   hours: "7am - 8pm" },
  { name: "Academic Tower",    temp: 27.4, humidity: 65, aircond: "Off", crowd: "Low",    hours: "24 hours" },
  { name: "Science Tower",       temp: 28.1, humidity: 68, aircond: "Off", crowd: "Low",    hours: "9am - 9pm" },
  { name: "Management Tower",      temp: 22.8, humidity: 48, aircond: "On",  crowd: "Low",    hours: "9am - 5pm" },
  { name: "U Globe", temp: 31.5, humidity: 78, aircond: "Off", crowd: "Medium", hours: "Open all day" }
];


function getStatus(t) {
  if (t < 22) return { text: "Cool", cls: "cool" };
  if (t < 26) return { text: "Comfortable", cls: "comfortable" };
  if (t < 29) return { text: "Warm", cls: "warm" };
  return { text: "Hot", cls: "hot" };
}


function getTip(status) {
  if (status === "Cool")        return "Quite cool inside. Bring a light jacket.";
  if (status === "Comfortable") return "Comfortable place to study or relax.";
  if (status === "Warm")        return "A bit warm. Drink water and take breaks.";
  return "Very hot. Find a cooler place if you can and drink plenty of water.";
}

function setText(id, value) {
  document.getElementById(id).textContent = value;
}


function findLocation(text) {
  var search = text.trim().toLowerCase();
  for (var i = 0; i < locations.length; i++) {
    if (locations[i].name.toLowerCase() === search) return locations[i];
  }
  for (var j = 0; j < locations.length; j++) {
    if (search !== "" && locations[j].name.toLowerCase().indexOf(search) !== -1) return locations[j];
  }
  return null;
}

/* ---------- Feature 1: Temperature checker ---------- */
// Position of each box on the map (column, row), following the campus layout
var MAP_POS = {
  "Library": [2, 1],
  "Management Tower": [1, 2],
  "Academic Tower": [2, 2],
  "Science Tower": [3, 2],
  "U Globe": [2, 3],
  "Cafeteria": [3, 4]
};

// Photo behind each location box
var MAP_PHOTO = {
  "Library": "library.jpg",
  "Management Tower": "management.jpg",
  "Science Tower": "science.jpg",
  "Academic Tower": "academic.jpg",
  "Cafeteria": "cafeteria.jpg",
  "U Globe": "uglobe.jpg"
};

// Firebase key of each location under "sensors"
var SENSOR_KEY = {
  "Library": "library",
  "Management Tower": "management",
  "Academic Tower": "academic",
  "Science Tower": "science",
  "U Globe": "uglobe",
  "Cafeteria": "cafeteria"
};

// A live reading older than this is treated as "no recent data"
var STALE_AFTER_MS = 2 * 60 * 1000;   // 2 minutes

// Remember the sample values so we can go back to them when a live reading is old
locations.forEach(function (place) {
  place.sampleTemp = place.temp;
  place.sampleHumidity = place.humidity;
  place.liveTime = null;
});

// Use live values where a recent reading exists; otherwise use the sample values
function applySensorData() {
  var data = window.sensorData || {};
  locations.forEach(function (place) {
    var live = data[SENSOR_KEY[place.name]];
    var fresh = live &&
      typeof live.temperature === "number" &&
      typeof live.humidity === "number" &&
      typeof live.updated === "number" &&
      (Date.now() - live.updated) <= STALE_AFTER_MS;

    if (fresh) {
      place.temp = live.temperature;
      place.humidity = live.humidity;
      place.liveTime = live.updated;
    } else {
      place.temp = place.sampleTemp;
      place.humidity = place.sampleHumidity;
      place.liveTime = null;
    }
  });
}

function initChecker() {
  var input = document.getElementById("place");
  var message = document.getElementById("message");
  var stage = document.getElementById("stage");
  var finder = document.getElementById("finder");
  var map = document.getElementById("map");

  var boxes = {};
  var cards = document.querySelectorAll(".service-card");   // Support topics + Service hours

  function reduced() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function showCards(show) {
    for (var i = 0; i < cards.length; i++) cards[i].hidden = !show;
  }
  function fadeChildren(keyframes, ms) {
    for (var i = 0; i < stage.children.length; i++) {
      stage.children[i].animate(keyframes, { duration: ms, fill: "forwards" });
    }
  }
  function shrinkTo(rectFrom, rectTo) {
    return "translate(" + (rectTo.left - rectFrom.left) + "px," + (rectTo.top - rectFrom.top) + "px) scale(" +
      (rectTo.width / rectFrom.width) + "," + (rectTo.height / rectFrom.height) + ")";
  }

  function fillDetails(place) {
    var status = getStatus(place.temp);
    setText("name", place.name);
    var shownTime = place.liveTime ? new Date(place.liveTime) : new Date();   // live: time of the reading
    setText("updated", "Last updated: " + shownTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    setText("temp", place.temp.toFixed(1) + " °C");
    setText("humidity", place.humidity + " %");
    setText("aircond", place.aircond);
    setText("hours", place.hours);

    var tag = document.getElementById("status");
    tag.textContent = status.text;
    tag.className = "tag " + status.cls;

    var tip = document.getElementById("tip");
    tip.textContent = getTip(status.text);
    tip.className = "tip " + status.cls;
  }

  // Open: the location box expands into the detail view
  function showLocation(place) {
    var box = boxes[place.name];
    var from = box.getBoundingClientRect();
    var fromLeft = from.left + window.scrollX;
    var fromTop = from.top + window.scrollY;

    fillDetails(place);
    if (MAP_PHOTO[place.name]) {
      stage.style.backgroundImage = "linear-gradient(rgba(0,0,0,.55), rgba(0,0,0,.82)), url(" + MAP_PHOTO[place.name] + ")";
      stage.style.backgroundSize = "cover";
      stage.style.backgroundPosition = "center";
      stage.style.textShadow = "0 1px 4px rgba(0,0,0,.9)";
    } else {
      stage.style.backgroundImage = "";
      stage.style.textShadow = "";
    }
    message.textContent = "";
    finder.hidden = true;
    showCards(false);
    stage.hidden = false;
    window.scrollTo(0, 0);
    stage.dataset.place = place.name;
    if (reduced()) return;

    var to = stage.getBoundingClientRect();
    stage.animate([
      { transformOrigin: "top left", transform: shrinkTo(to, { left: fromLeft, top: fromTop, width: from.width, height: from.height }) },
      { transformOrigin: "top left", transform: "none" }
    ], { duration: 350, easing: "ease-out" });
    fadeChildren([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], 350);
  }

  // Close: the detail view shrinks back into its location box
  function backToMap() {
    var box = boxes[stage.dataset.place];
    input.value = "";
    message.textContent = "";
    if (reduced() || !box) {
      stage.hidden = true;
      finder.hidden = false;
      showCards(true);
      return;
    }
    var r = stage.getBoundingClientRect();
    stage.style.cssText += "position:fixed;margin:0;z-index:5;left:" + r.left + "px;top:" + r.top +
      "px;width:" + r.width + "px;height:" + r.height + "px;";
    finder.hidden = false;
    showCards(true);
    var to = box.getBoundingClientRect();
    fadeChildren([{ opacity: 1 }, { opacity: 0 }], 150);
    var anim = stage.animate([
      { transformOrigin: "top left", transform: "none" },
      { transformOrigin: "top left", transform: shrinkTo(r, to) }
    ], { duration: 300, easing: "ease-in", fill: "forwards" });
    anim.onfinish = function () {
      stage.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
      stage.hidden = true;
      stage.style.cssText = "";
    };
  }

  function checkPlace() {
    if (input.value.trim() === "") {
      message.textContent = "Please type a campus location.";
      return;
    }
    var place = findLocation(input.value);
    if (place === null) {
      message.textContent = "Location not found. Try: Library, Cafeteria, Academic Tower, Science Tower, Management Tower or U Globe.";
      return;
    }
    input.value = place.name;
    showLocation(place);
  }

  // Use live values that may already have arrived from Firebase
  applySensorData();

  // When live data arrives, update the values (and the detail view if it is open)
  function refreshLive() {
    applySensorData();
    if (!stage.hidden && stage.dataset.place) {
      var open = findLocation(stage.dataset.place);
      if (open) fillDetails(open);
    }
  }
  window.addEventListener("sensors-updated", refreshLive);
  setInterval(refreshLive, 15000);   // also re-check every 15 seconds, so an old reading is dropped

  var list = document.getElementById("places");
  locations.forEach(function (place) {
    var option = document.createElement("option");
    option.value = place.name;
    list.appendChild(option);

    var box = document.createElement("button");
    box.type = "button";
    box.className = "place-box";
    box.textContent = place.name;
    var pos = MAP_POS[place.name];
    if (pos) {
      box.style.gridColumn = pos[0];
      box.style.gridRow = pos[1];
    }
    if (MAP_PHOTO[place.name]) {
      box.classList.add("has-photo");
      box.style.setProperty("--photo", "url(" + MAP_PHOTO[place.name] + ")");
    }
    box.addEventListener("click", function () {
      input.value = place.name;
      showLocation(place);
    });
    boxes[place.name] = box;
    map.appendChild(box);
  });

  document.getElementById("search").addEventListener("click", checkPlace);
  document.getElementById("back").addEventListener("click", backToMap);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") checkPlace();
  });
}

/* ---------- Feature 2: Contact form check ---------- */

function initForm() {
  var form = document.getElementById("contact-form");
  var errorBox = document.getElementById("form-error");
  var confirmation = document.getElementById("confirmation");

  form.addEventListener("submit", function (e) {
    e.preventDefault();   

    var name = document.getElementById("student-name").value.trim();
    var email = document.getElementById("email").value.trim();
    var request = document.getElementById("request").value.trim();

    confirmation.hidden = true;

    // Check each required field
    if (name === "") {
      errorBox.textContent = "Please enter your name.";
      return;
    }
    if (email === "" || email.indexOf("@") === -1 || email.indexOf(".") === -1) {
      errorBox.textContent = "Please enter a valid email address.";
      return;
    }
    if (request.length < 10) {
      errorBox.textContent = "Please describe your request (at least 10 characters).";
      return;
    }

    // All fields are OK - save the request to Firebase, then show the confirmation message
    errorBox.textContent = "";
    var sendBtn = form.querySelector("button[type=submit]");
    sendBtn.disabled = true;

    var timeout = new Promise(function (_, reject) {
      setTimeout(function () { reject(new Error("timeout")); }, 10000);
    });
    var save = window.saveRequest
      ? window.saveRequest({ name: name, email: email, message: request })
      : Promise.reject(new Error("firebase not loaded"));

    Promise.race([save, timeout]).then(function () {
      confirmation.textContent = "Thank you, " + name + ". Your request has been received. We will reply to " + email + " during service hours.";
      confirmation.hidden = false;
      form.reset();
    }).catch(function () {
      errorBox.textContent = "Sorry, your request could not be sent. Please check your internet and try again.";
    }).then(function () {
      sendBtn.disabled = false;
    });
  });
}

/* ---------- Start the right feature for the current page ---------- */
if (document.getElementById("place")) { initChecker(); }
if (document.getElementById("contact-form")) { initForm(); }

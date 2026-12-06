// Firebase connection (loaded as a module from Firebase's CDN)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, push, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

var firebaseConfig = {
  apiKey: "AIzaSyADse937AqOZfWzE3AuYuZ-62t1R00Jvfw",
  authDomain: "temperature-msu.firebaseapp.com",
  databaseURL: "https://temperature-msu-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "temperature-msu",
  appId: "1:1057430682161:web:e542e0ee27a2b62845f310"
};

var app = initializeApp(firebaseConfig);
var db = getDatabase(app);

// Used by script.js when the contact form is submitted
window.saveRequest = function (data) {
  return push(ref(db, "requests"), {
    name: data.name,
    email: data.email,
    message: data.message,
    time: Date.now()
  });
};

// Listen to live sensor values and tell script.js when they change
onValue(ref(db, "sensors"), function (snapshot) {
  window.sensorData = snapshot.val() || {};
  window.dispatchEvent(new Event("sensors-updated"));
});

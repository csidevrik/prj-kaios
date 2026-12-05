'use strict';

// Clock
function updateTime() {
  var now = new Date();
  var h = String(now.getHours()).padStart(2, '0');
  var m = String(now.getMinutes()).padStart(2, '0');
  var s = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('time').textContent = h + ':' + m + ':' + s;
}
setInterval(updateTime, 1000);
updateTime();

// Typewriter effect for the response line
var message = '> HELLO, WORLD.';
var response = document.querySelector('.response');
var i = 0;

// Start after a short delay so it feels like the command ran
setTimeout(function () {
  var interval = setInterval(function () {
    if (i < message.length) {
      response.textContent += message[i];
      i++;
    } else {
      clearInterval(interval);
    }
  }, 60);
}, 800);

// Keyboard navigation — Back key closes, center key restarts typewriter
document.addEventListener('keydown', function (e) {
  // KaiOS key codes: Backspace = back, Enter = center
  if (e.key === 'Backspace') {
    if (typeof window.close === 'function') window.close();
  }
  if (e.key === 'Enter') {
    response.textContent = '';
    i = 0;
    setTimeout(function () {
      var interval = setInterval(function () {
        if (i < message.length) {
          response.textContent += message[i];
          i++;
        } else {
          clearInterval(interval);
        }
      }, 60);
    }, 400);
  }
});

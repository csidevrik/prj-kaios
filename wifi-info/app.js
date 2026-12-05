'use strict';

// ── Clock ────────────────────────────────────────────────────────────────────
function updateClock() {
  var now = new Date();
  var pad = function(n) { return String(n).padStart(2, '0'); };
  document.getElementById('clock').textContent =
    pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
}
setInterval(updateClock, 1000);
updateClock();

// ── Signal bar (static full since we can't read signal strength) ─────────────
function signalBar(pct) {
  var filled = Math.round((pct || 100) / 20);
  var bar = '';
  for (var i = 0; i < 5; i++) bar += i < filled ? '█' : '░';
  return bar;
}

// ── Render ───────────────────────────────────────────────────────────────────
function render(data) {
  var screen = document.querySelector('.screen');

  if (!data || data.state !== 'UP') {
    document.getElementById('status-icon').textContent = '◇';
    document.getElementById('status-icon').className = 'status-icon off';
    document.getElementById('ssid').textContent = 'DISCONNECTED';
    screen.classList.add('disconnected');
    return;
  }

  screen.classList.remove('disconnected');
  document.getElementById('status-icon').textContent = '◈';
  document.getElementById('status-icon').className = 'status-icon';
  document.getElementById('ssid').textContent = data.ssid || 'CONNECTED';
  document.getElementById('signal-bar').textContent = signalBar(100);

  document.getElementById('ip').textContent      = data.ip        || '—';
  document.getElementById('mask').textContent    = data.mask      || '—';
  document.getElementById('gateway').textContent = data.gateway   || '—';
  document.getElementById('gw-mac').textContent  = data.gateway_mac || '—';
  document.getElementById('mac').textContent     = data.mac       || '—';
  document.getElementById('ipv6').textContent    = data.ipv6      || '—';

  // Timestamp of last adb read
  var ts = data.timestamp ? data.timestamp.replace('T', ' ') : '—';
  document.getElementById('updated').textContent = 'UPD ' + ts.slice(11); // HH:MM:SS
}

// ── Load data.json ───────────────────────────────────────────────────────────
function loadData() {
  var xhr = new XMLHttpRequest();
  xhr.open('GET', 'data.json?t=' + Date.now(), true);
  xhr.onreadystatechange = function() {
    if (xhr.readyState === 4) {
      if (xhr.status === 200 || xhr.status === 0) {
        try {
          var data = JSON.parse(xhr.responseText);
          render(data);
        } catch(e) {
          document.getElementById('ssid').textContent = 'PARSE ERR';
        }
      } else {
        document.getElementById('ssid').textContent = 'NO DATA';
        document.querySelector('.screen').classList.add('disconnected');
      }
    }
  };
  xhr.send();
}

loadData();

// ── Keyboard ─────────────────────────────────────────────────────────────────
document.addEventListener('keydown', function(e) {
  if (e.key === 'Enter')     loadData();
  if (e.key === 'Backspace') { if (window.close) window.close(); }
});

document.addEventListener('DOMContentLoaded', () => {
  const keyInput = document.getElementById('key-input');
  const btnValidate = document.getElementById('btn-validate');
  const logBox = document.getElementById('log');
  const loginSection = document.getElementById('login-section');
  const statusSection = document.getElementById('status-section');
  const functionsSection = document.getElementById('functions-section');
  const keyStatusSpan = document.getElementById('key-status');
  const countdownSpan = document.getElementById('countdown');
  const funcCheckboxes = document.querySelectorAll('input[type="checkbox"][data-func]');
  const bubbleContainer = document.getElementById('bubble-container');
  const toast = document.createElement('div');
  toast.id = 'toast';
  document.body.appendChild(toast);
  
  // Tạo nút mở free fire
  const freeFireBtn = document.createElement('button');
  freeFireBtn.textContent = 'Mở Free Fire';
  freeFireBtn.id = 'btn-freefire';
  freeFireBtn.style.cssText = 'margin-top:10px; padding:8px 16px; cursor:pointer;';
  functionsSection.appendChild(freeFireBtn);

  let countdownInterval = null;
  let bubbleInterval = null;
  let blacklistKeys = JSON.parse(localStorage.getItem('blacklistKeys') || '[]');

  function log(message) {
    const now = new Date();
    const time = now.toLocaleTimeString();
    if (logBox) {
      logBox.textContent = `[${time}] ${message}\n` + logBox.textContent;
    }
    console.log(`[LOG ${time}]`, message);
  }

  function showToast(msg, duration = 2200) {
    toast.textContent = msg;
    toast.style.opacity = '1';
    toast.style.position = 'fixed';
    toast.style.top = '10px';
    toast.style.right = '10px';
    toast.style.backgroundColor = 'rgba(0,0,0,0.7)';
    toast.style.color = 'white';
    toast.style.padding = '10px 15px';
    toast.style.borderRadius = '5px';
    toast.style.zIndex = '9999';
    toast.style.transition = 'opacity 0.5s ease';
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
      toast.style.opacity = '0';
    }, duration);
  }

  function isBlacklisted(key) {
    if (!key) return false;
    return blacklistKeys.includes(key);
  }

  function addBlacklist(key) {
    if (!key) return;
    if (!blacklistKeys.includes(key)) {
      blacklistKeys.push(key);
      localStorage.setItem('blacklistKeys', JSON.stringify(blacklistKeys));
      log(`Added to blacklist: ${key}`);
    }
  }

  // Hỗ trợ định dạng key: NARU-<số>[m|D|M|Y]
  // m = phút (mặc định nếu không có)
  // D = ngày
  // M = tháng
  // Y = năm
  function validateKeyFormat(key) {
    if (!key || typeof key !== 'string') return false;
    if (!key.toUpperCase().startsWith('NARU-')) return false;
    const val = key.slice(5).trim().toUpperCase();
    return /^(\d+)([mDMY])?$/.test(val);
  }

  function getTimeFromKey(key) {
    const val = key.slice(5).trim().toUpperCase();
    const match = val.match(/^(\d+)([mDMY])?$/);
    if (!match) {
      const n = parseInt(val, 10);
      return isNaN(n) ? 0 : n * 60 * 1000; // mặc định phút
    }
    const num = parseInt(match[1], 10);
    const unit = match[2] || 'm';

    switch(unit) {
      case 'm': return num * 60 * 1000;              // phút sang ms
      case 'D': return num * 24 * 60 * 60 * 1000;   // ngày sang ms
      case 'M': return num * 30 * 24 * 60 * 60 * 1000; // tháng sang ms
      case 'Y': return num * 365 * 24 * 60 * 60 * 1000; // năm sang ms
      default: return 0;
    }
  }

  function saveKey(key, durationMs) {
    const now = Date.now();
    const expireAt = now + durationMs;
    localStorage.setItem('app_key', key);
    localStorage.setItem('app_expire', expireAt.toString());
    log(`Saved key ${key}, expires in ${durationMs} ms`);
  }

  function clearKeyStorage() {
    localStorage.removeItem('app_key');
    localStorage.removeItem('app_expire');
  }

  function clearKeyState() {
    clearKeyStorage();
    funcCheckboxes.forEach(chk => chk.checked = false);
    updateFuncCheckboxes(false);
  }

  function isKeyValid() {
    const key = localStorage.getItem('app_key');
    const expire = Number(localStorage.getItem('app_expire') || 0);
    if (!key || !expire) return false;
    return Date.now() < expire;
  }

  function updateFuncCheckboxes(enabled) {
    funcCheckboxes.forEach(chk => {
      chk.disabled = !enabled;
      if (!enabled) chk.checked = false;
    });
  }

  function saveFuncState(name, checked) {
    localStorage.setItem('func_' + name, checked ? '1' : '0');
  }

  function loadFuncState(name) {
    return localStorage.getItem('func_' + name) === '1';
  }

  function loadFuncCheckboxes() {
    funcCheckboxes.forEach(chk => {
      const funcName = chk.dataset.func;
      chk.checked = loadFuncState(funcName);
    });
  }

  function formatTime(ms) {
    if (ms <= 0) return "00:00:00";
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
      const expire = Number(localStorage.getItem('app_expire') || 0);
      const now = Date.now();
      const remain = expire - now;

      if (remain <= 0) {
        clearInterval(countdownInterval);
        log("🔴 Key đã hết hạn. Vui lòng nhập lại key mới.");
        keyStatusSpan.textContent = "OFFLINE";
        countdownSpan.textContent = "00:00:00";
        updateFuncCheckboxes(false);
        functionsSection.classList.add('hidden');
        statusSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
        clearKeyState();
        stopEffects();
        showToast('Key đã hết hạn', 3500);
        return;
      }

      countdownSpan.textContent = formatTime(remain);
    }, 1000);
  }

  // Hiệu ứng nhấp nháy cầu vồng cho body và các nút
  function addRainbowBlink() {
    document.body.classList.add('rainbow-bg');
    funcCheckboxes.forEach(chk => {
      chk.parentElement.classList.add('rainbow-blink');
    });
    btnValidate.classList.add('rainbow-blink');
    freeFireBtn.classList.add('rainbow-blink');
  }
  function removeRainbowBlink() {
    document.body.classList.remove('rainbow-bg');
    funcCheckboxes.forEach(chk => {
      chk.parentElement.classList.remove('rainbow-blink');
    });
    btnValidate.classList.remove('rainbow-blink');
    freeFireBtn.classList.remove('rainbow-blink');
  }

  // Bật hiệu ứng cầu vồng + bong bóng
  function startEffects() {
    addRainbowBlink();
    startBubbles();
  }

  // Tắt hiệu ứng
  function stopEffects() {
    removeRainbowBlink();
    stopBubbles();
  }

  // Bong bóng nền
  function createBubble() {
    const bubble = document.createElement('div');
    bubble.classList.add('bubble');
    const size = Math.random() * 20 + 10;
    bubble.style.width = size + 'px';
    bubble.style.height = size + 'px';
    bubble.style.left = Math.random() * 100 + '%';
    bubble.style.animationDuration = (Math.random() * 10 + 5) + 's';
    bubble.style.animationDelay = (Math.random() * 10) + 's';
    bubbleContainer.appendChild(bubble);
    setTimeout(() => { bubble.remove(); }, 16000);
  }

  let bubbleInterval = null;
  function startBubbles() {
    if (bubbleInterval) clearInterval(bubbleInterval);
    bubbleInterval = setInterval(createBubble, 700);
  }
  function stopBubbles() {
    if (bubbleInterval) clearInterval(bubbleInterval);
    bubbleContainer.innerHTML = '';
  }

  // Mở menu khi key hợp lệ
  function openAppWithKey(key) {
    log(`✅ Key hợp lệ: ${key}`);
    keyStatusSpan.textContent = "ONLINE";
    statusSection.classList.remove('hidden');
    functionsSection.classList.remove('hidden');
    loginSection.classList.add('hidden');
    updateFuncCheckboxes(true);
    loadFuncCheckboxes();
    startCountdown();
    startEffects();
    showToast('Đăng nhập thành công', 1500);
  }

  // Xử lý nhấn nút xác nhận key
  btnValidate.addEventListener('click', () => {
    const rawKey = (keyInput.value || '').trim().toUpperCase();
    if (!rawKey) {
      showToast('Vui lòng nhập key');
      log('⚠️ Vui lòng nhập key!');
      return;
    }
    if (!validateKeyFormat(rawKey)) {
      showToast('Key không hợp lệ (NARU-<số>[m|D|M|Y])');
      log('❌ Key không hợp lệ');
      return;
    }
    if (isBlacklisted(rawKey)) {
      showToast('Key đã bị khóa, liên hệ admin');
      log('❌ Key bị khóa: ' + rawKey);
      return;
    }
    const durationMs = getTimeFromKey(rawKey);
    if (durationMs <= 0) {
      showToast('Thời gian key không hợp lệ');
      log('❌ Thời gian key không hợp lệ');
      return;
    }
    saveKey(rawKey, durationMs);
    openAppWithKey(rawKey);
  });

  // Bật tắt chức năng lưu trạng thái + toast
  funcCheckboxes.forEach(chk => {
    chk.addEventListener('change', () => {
      const funcName = (chk.dataset.func || '').toUpperCase();
      saveFuncState(chk.dataset.func, chk.checked);
      showToast(`${chk.checked ? 'Bật' : 'Tắt'} chức năng ${funcName}`);
      log(`${chk.checked ? 'Bật' : 'Tắt'} chức năng ${funcName}`);
    });
  });

  // Lưu trạng thái chức năng
  function saveFuncState(name, checked) {
    localStorage.setItem('func_' + name, checked ? '1' : '0');
  }
  // Load trạng thái chức năng
  function loadFuncState(name) {
    return localStorage.getItem('func_' + name) === '1';
  }
  function loadFuncCheckboxes() {
    funcCheckboxes.forEach(chk => {
      chk.checked = loadFuncState(chk.dataset.func);
    });
  }

  // Nút đăng xuất
  const btnLogout = document.getElementById('btn-logout');
  if(btnLogout){
    btnLogout.addEventListener('click', () => {
      const currentKey = localStorage.getItem('app_key');
      if(currentKey){
        addBlacklist(currentKey);
      }
      clearKeyState();
      keyStatusSpan.textContent = "OFFLINE";
      countdownSpan.textContent = "00:00:00";
      functionsSection.classList.add('hidden');
      statusSection.classList.add('hidden');
      loginSection.classList.remove('hidden');
      stopEffects();
      log('🔴 Đã đăng xuất key, khóa key này.');
      showToast('Bạn đã đăng xuất, key bị khóa.', 3000);
    });
  }

  // Mở free fire:// khi bấm nút
  freeFireBtn.addEventListener('click', () => {
    try {
      window.location.href = 'free fire://';
      showToast('Đang mở Free Fire...');
    } catch(e) {
      showToast('Không mở được Free Fire', 3000);
      log('Lỗi mở Free Fire:', e);
    }
  });

  // Load trạng thái lúc đầu
  (function initialLoad() {
    if (isKeyValid()) {
      const key = localStorage.getItem('app_key');
      if (isBlacklisted(key)) {
        clearKeyState();
        showToast('Key hiện tại đã bị khóa', 3000);
        log('Key bị khóa, không thể đăng nhập.');
        stopEffects();
      } else {
        openAppWithKey(key);
      }
    } else {
      clearKeyState();
      keyStatusSpan.textContent = "OFFLINE";
      statusSection.classList.add('hidden');
      functionsSection.classList.add('hidden');
      loginSection.classList.remove('hidden');
      stopEffects();
    }
  })();
});
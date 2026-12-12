const matchTypeEl = document.getElementById('matchType');
const fromInput = document.getElementById('fromPattern');
const toInput = document.getElementById('toUrl');
const addBtn = document.getElementById('addRuleBtn');
const errorMsg = document.getElementById('errorMsg');
const ruleListEl = document.getElementById('ruleList');

matchTypeEl.addEventListener('change', () => {
  if (matchTypeEl.value === 'regex') {
    fromInput.placeholder = 'Regex (e.g., ^https://twitter\\.com/(.*)$)';
    toInput.placeholder = 'Target (e.g., https://xcancel.com/\\1)';
  } else {
    fromInput.placeholder = 'From URL (e.g., https://old.com/page)';
    toInput.placeholder = 'To URL (e.g., https://new.com/page)';
  }
});

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.style.display = msg ? 'block' : 'none';
}

async function loadRules() {
  const { rules = [] } = await chrome.storage.local.get('rules');
  ruleListEl.innerHTML = '';

  rules.forEach((rule, index) => {
    const item = document.createElement('div');
    item.className = 'rule-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = rule.enabled;
    checkbox.addEventListener('change', () => toggleRule(index));

    const details = document.createElement('div');
    details.className = 'rule-details';
    details.title = `${rule.from} → ${rule.to}`;
    details.innerHTML = `<span class="rule-type">${rule.type}</span><strong>${escapeHtml(rule.from)}</strong> → ${escapeHtml(rule.to)}`;

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', () => deleteRule(index));

    item.append(checkbox, details, delBtn);
    ruleListEl.appendChild(item);
  });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, m => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

addBtn.addEventListener('click', async () => {
  showError('');
  const type = matchTypeEl.value;
  const from = fromInput.value.trim();
  const to = toInput.value.trim();

  if (!from || !to) {
    return showError('Both "From" and "To" fields are required.');
  }

  // Validate regex against Chrome's native RE2 engine
  if (type === 'regex') {
    const check = await chrome.declarativeNetRequest.isRegexSupported({ regex: from });
    if (!check.isSupported) {
      return showError(`Invalid RE2 Regex: ${check.reason}`);
    }
  } else {
    try {
      new URL(from);
      new URL(to);
    } catch {
      return showError('Exact match requires valid full URLs (including https://).');
    }
  }

  const { rules = [] } = await chrome.storage.local.get('rules');
  rules.push({ type, from, to, enabled: true });
  await chrome.storage.local.set({ rules });

  fromInput.value = '';
  toInput.value = '';
  loadRules();
});

async function toggleRule(index) {
  const { rules = [] } = await chrome.storage.local.get('rules');
  rules[index].enabled = !rules[index].enabled;
  await chrome.storage.local.set({ rules });
  loadRules();
}

async function deleteRule(index) {
  const { rules = [] } = await chrome.storage.local.get('rules');
  rules.splice(index, 1);
  await chrome.storage.local.set({ rules });
  loadRules();
}

loadRules();

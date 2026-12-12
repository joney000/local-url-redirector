function checkSpaRedirect() {
  chrome.storage.local.get('rules', ({ rules = [] }) => {
    const currentUrl = window.location.href;

    for (const rule of rules) {
      if (!rule.enabled) continue;

      if (rule.type === 'exact' && currentUrl === rule.from) {
        if (currentUrl !== rule.to) window.location.replace(rule.to);
        return;
      }

      if (rule.type === 'regex') {
        try {
          const regex = new RegExp(rule.from);
          if (regex.test(currentUrl)) {
            // Convert RE2 \1 backreferences to JS $1
            const jsSubstitution = rule.to.replace(/\\(\d+)/g, '$$$1');
            const targetUrl = currentUrl.replace(regex, jsSubstitution);
            if (currentUrl !== targetUrl) {
              window.location.replace(targetUrl);
            }
            return;
          }
        } catch (e) {
          // Ignore patterns valid in RE2 but invalid in JS RegExp
        }
      }
    }
  });
}

// Run on initial load and whenever LinkedIn changes the URL via History API
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    checkSpaRedirect();
  }
}).observe(document, { subtree: true, childList: true });

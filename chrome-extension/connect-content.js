function checkForToken() {
  const token = document.documentElement.getAttribute("data-billablebit-token");
  if (token) {
    chrome.runtime.sendMessage({ type: "tokenReceived", token });
    return true;
  }
  return false;
}

if (!checkForToken()) {
  const observer = new MutationObserver(() => {
    if (checkForToken()) observer.disconnect();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-billablebit-token"] });
}

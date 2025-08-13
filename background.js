

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id) return;

  const targetUrl = "https://remotive.com/remote-jobs/software-dev/senior-react-native-developer-1383531";
  const onSite = tab.url?.startsWith("https://remotive.com/");

  if (!onSite) {
    await chrome.tabs.update(tab.id, { url: targetUrl });
    await new Promise(r => setTimeout(r, 2000)); // wait a moment for navigation
  }

  try {
    await chrome.tabs.sendMessage(tab.id, { type: "START_APPLY" });
  } catch {
    // If content.js isn't injected yet, execute it then retry
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });
    await chrome.tabs.sendMessage(tab.id, { type: "START_APPLY" });
  }
});

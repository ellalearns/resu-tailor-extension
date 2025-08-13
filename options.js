

(async () => {
  const input = document.getElementById("apiToken");
  const btn = document.getElementById("save");

  const saved = await chrome.storage.sync.get("apiToken");
  if (saved.apiToken) input.value = saved.apiToken;

  btn.addEventListener("click", async () => {
    await chrome.storage.sync.set({ apiToken: input.value.trim() });
    btn.textContent = "Saved!";
    setTimeout(() => (btn.textContent = "Save"), 1200);
  });
})();

// popup.js
const siteInput = document.getElementById("site");
const roleInput = document.getElementById("role");
const goBtn = document.getElementById("go");

const SITES = [
  {
    id: "indeed",
    matchers: ["indeed", "id", "ind"],
    buildUrl: (role) => `https://www.indeed.com/jobs?q=${encodeURIComponent(role)}&l=`
  },
  {
    id: "linkedin",
    matchers: ["linkedin", "li", "link"],
    buildUrl: (role) => `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(role)}`
  },
  {
    id: "remotive",
    matchers: ["remotive", "rem"],
    buildUrl: (role) => `https://remotive.com/?query=${encodeURIComponent(role)}`
  },
];

function resolveSite(nameRaw) {
  const name = (nameRaw || "").toLowerCase().trim();
  if (!name) return null;
  return (
    SITES.find(s => s.id === name) ||
    SITES.find(s => s.matchers.some(m => name.includes(m))) ||
    null
  );
}

goBtn.addEventListener("click", async () => {
  const siteName = siteInput.value;
  const role = roleInput.value.trim();
  const site = resolveSite(siteName);

  if (!site) {
    alert("Unknown site. Try: Indeed, LinkedIn, or Glassdoor.");
    return;
  }
  if (!role) {
    alert("Please enter a role to search for.");
    return;
  }

  const url = site.buildUrl(role);
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (active?.id) {
    await chrome.tabs.update(active.id, { url });
  } else {
    await chrome.tabs.create({ url });
  }
  window.close();
});
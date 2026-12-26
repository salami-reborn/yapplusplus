const OWNER = "salami-reborn";
const REPO = "yapplusplus";
const RELEASES_URL = `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=100`;
const platformSpecs = [
  { key: "windows", label: "WINDOWS", asset: "YapPlusPlus-windows-x64.exe", detail: "Windows · 64-bit" },
  { key: "mac-arm", label: "MACOS · APPLE SILICON", asset: "YapPlusPlus-macos-arm64.zip", detail: "macOS · Apple Silicon" },
  { key: "mac-intel", label: "MACOS · INTEL", asset: "YapPlusPlus-macos-x64.zip", detail: "macOS · Intel" },
  { key: "linux", label: "LINUX", asset: "YapPlusPlus-linux-x64.AppImage", detail: "Linux · 64-bit" },
];

function safeInlineMarkdown(value) {
  const escaped = value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  return escaped
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function releaseBody(markdown) {
  const lines = (markdown || "No release notes were provided.").split(/\r?\n/);
  const output = [];
  let listOpen = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^[-*] /.test(line)) {
      if (!listOpen) { output.push("<ul>"); listOpen = true; }
      output.push(`<li>${safeInlineMarkdown(line.slice(2))}</li>`);
    } else {
      if (listOpen) { output.push("</ul>"); listOpen = false; }
      if (line && !/^#{1,6} /.test(line) && !/^\*\*Full Changelog\*\*:/i.test(line)) {
        output.push(`<p>${safeInlineMarkdown(line.replace(/^\*\*(.+)\*\*$/, "$1"))}</p>`);
      }
    }
  }
  if (listOpen) output.push("</ul>");
  return output.join("");
}

function renderDownloads(release) {
  const container = document.querySelector("#platforms");
  const assets = new Map((release?.assets || []).map((asset) => [asset.name, asset.browser_download_url]));
  container.innerHTML = platformSpecs.map((platform) => {
    const url = assets.get(platform.asset);
    const action = url
      ? `<a class="button button-dark" href="${url}" aria-label="Download Yap++ for ${platform.detail}">Download <span aria-hidden="true">↓</span></a>`
      : `<a class="button button-dark" href="${release?.html_url || `https://github.com/${OWNER}/${REPO}/releases`}" aria-label="Find the Yap++ ${platform.detail} build on GitHub">View release <span aria-hidden="true">↗</span></a>`;
    return `<article class="platform"><span>${platform.label}</span><b>${platform.detail}</b>${action}</article>`;
  }).join("");
}

function renderReleases(releases) {
  const container = document.querySelector("#release-list");
  if (!releases.length) {
    container.innerHTML = '<p class="release-error">No published releases were found yet. <a href="https://github.com/salami-reborn/yapplusplus/releases">Check GitHub Releases ↗</a></p>';
    return;
  }
  container.innerHTML = releases.map((release, index) => {
    const date = new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" }).format(new Date(release.published_at || release.created_at));
    const title = release.name || release.tag_name;
    return `<article class="release-item"><div class="release-meta"><strong>${index === 0 ? "LATEST · " : ""}${release.tag_name}</strong>${date}${release.prerelease ? " · PRE-RELEASE" : ""}</div><div class="release-content"><h3>${title.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char])}</h3>${releaseBody(release.body)}</div><a class="release-link" href="${release.html_url}" target="_blank" rel="noreferrer">OPEN RELEASE ↗</a></article>`;
  }).join("");
}

async function loadReleases() {
  try {
    const releases = [];
    for (let page = 1; ; page += 1) {
      const response = await fetch(`${RELEASES_URL}&page=${page}`, { headers: { Accept: "application/vnd.github+json" } });
      if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
      const batch = await response.json();
      releases.push(...batch);
      if (batch.length < 100) break;
    }
    const published = releases.filter((release) => !release.draft);
    const latest = published.find((release) => !release.prerelease) || published[0];
    if (!latest) throw new Error("No published release found");
    document.querySelector("#hero-version").textContent = `LATEST RELEASE · ${latest.tag_name} · ${new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" }).format(new Date(latest.published_at))}`;
    document.querySelector("#download-version").textContent = `LATEST · ${latest.tag_name}`;
    renderDownloads(latest);
    renderReleases(published);
  } catch (error) {
    console.error("Could not load GitHub releases", error);
    document.querySelector("#hero-version").textContent = "OPEN SOURCE · RELEASES ON GITHUB";
    document.querySelector("#download-version").textContent = "GITHUB RELEASES";
    renderDownloads(null);
    document.querySelector("#release-list").innerHTML = '<p class="release-error">GitHub releases could not load right now. <a href="https://github.com/salami-reborn/yapplusplus/releases">Browse releases directly ↗</a></p>';
  }
}

loadReleases();

const OWNER = "salami-reborn";
const REPO = "yapplusplus";
const RELEASES_URL = `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=100`;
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
  const link = document.querySelector("#download-link");
  link.href = release?.html_url || `https://github.com/${OWNER}/${REPO}/releases/latest`;
  link.textContent = release ? `Download latest release · ${release.tag_name} ↓` : "Download latest release ↗";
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
    const safeTitle = title.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
    return `<details class="release-item"${index === 0 ? " open" : ""}><summary><span class="release-meta"><strong>${index === 0 ? "LATEST · " : ""}${release.tag_name}</strong>${date}${release.prerelease ? " · PRE-RELEASE" : ""}</span><span class="release-title">${safeTitle}</span></summary><div class="release-content">${releaseBody(release.body)}<a class="release-link" href="${release.html_url}" target="_blank" rel="noreferrer">View on GitHub ↗</a></div></details>`;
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
    document.querySelector("#hero-version").textContent = `Latest release: ${latest.tag_name} · ${new Intl.DateTimeFormat(undefined, { year: "numeric", month: "short", day: "numeric" }).format(new Date(latest.published_at))}`;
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

const boardSelect = document.querySelector("#boardSelect");
const languageSelect = document.querySelector("#languageSelect");
const limitSelect = document.querySelector("#limitSelect");
const keywordInput = document.querySelector("#keywordInput");
const refreshButton = document.querySelector("#refreshButton");
const exportButton = document.querySelector("#exportButton");
const statusBar = document.querySelector("#statusBar");
const repoList = document.querySelector("#repoList");
const repoTemplate = document.querySelector("#repoTemplate");
const totalCount = document.querySelector("#totalCount");
const weeklyStars = document.querySelector("#weeklyStars");
const topLanguage = document.querySelector("#topLanguage");
const updatedAt = document.querySelector("#updatedAt");

let currentRepos = [];
let currentBoardLabel = "";

const boardConfigs = {
  "new-week": {
    label: "近 7 天新项目飙升榜",
    dateMode: "created",
    days: 7,
    sort: "stars",
    order: "desc",
  },
  "active-week": {
    label: "近 7 天高星活跃榜",
    dateMode: "pushed",
    days: 7,
    sort: "stars",
    order: "desc",
  },
  "new-month": {
    label: "近 30 天新项目榜",
    dateMode: "created",
    days: 30,
    sort: "stars",
    order: "desc",
  },
  "most-starred": {
    label: "全站高星榜",
    dateMode: "",
    days: 0,
    sort: "stars",
    order: "desc",
  },
};

function formatNumber(value) {
  return new Intl.NumberFormat("zh-CN").format(value || 0);
}

function formatDate(date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function toIsoDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

function setStatus(message, isError = false) {
  statusBar.textContent = message;
  statusBar.classList.toggle("error", isError);
}

function getSearchQuery(config) {
  const parts = [];
  const keyword = keywordInput.value.trim();
  const language = languageSelect.value;

  if (keyword) {
    parts.push(keyword);
  }

  if (language) {
    parts.push(`language:${language}`);
  }

  if (config.dateMode && config.days > 0) {
    parts.push(`${config.dateMode}:>=${toIsoDate(config.days)}`);
  }

  return parts.join(" ") || "stars:>1";
}

async function fetchRepositories() {
  const config = boardConfigs[boardSelect.value];
  const limit = Number(limitSelect.value);
  const query = getSearchQuery(config);
  const params = new URLSearchParams({
    q: query,
    sort: config.sort,
    order: config.order,
    per_page: String(limit),
  });

  const response = await fetch(`https://api.github.com/search/repositories?${params.toString()}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error("GitHub API 频率限制已触发，稍后再试。");
    }
    throw new Error(`GitHub API 请求失败：${response.status}`);
  }

  const data = await response.json();
  return data.items || [];
}

function normalizeRepository(item, index) {
  return {
    rank: index + 1,
    name: item.full_name,
    url: item.html_url,
    description: item.description || "暂无描述。",
    language: item.language || "Unknown",
    stars: item.stargazers_count || 0,
    forks: item.forks_count || 0,
    createdAt: item.created_at,
    pushedAt: item.pushed_at,
  };
}

function renderSummary(repos) {
  const starSum = repos.reduce((sum, repo) => sum + repo.stars, 0);
  const languageCounts = repos.reduce((acc, repo) => {
    acc[repo.language] = (acc[repo.language] || 0) + 1;
    return acc;
  }, {});
  const mainLanguage = Object.entries(languageCounts)
    .sort((a, b) => b[1] - a[1])
    .at(0)?.[0] || "-";

  totalCount.textContent = formatNumber(repos.length);
  weeklyStars.textContent = formatNumber(starSum);
  topLanguage.textContent = mainLanguage;
  updatedAt.textContent = formatDate(new Date());
}

function renderRepositories(repos) {
  repoList.textContent = "";

  repos.forEach((repo) => {
    const node = repoTemplate.content.cloneNode(true);
    const card = node.querySelector(".repo-card");
    const rank = node.querySelector(".repo-rank");
    const name = node.querySelector(".repo-name");
    const language = node.querySelector(".repo-language");
    const description = node.querySelector(".repo-description");
    const weeklyStar = node.querySelector(".weekly-star");
    const totalStar = node.querySelector(".total-star");
    const forkCount = node.querySelector(".fork-count");

    rank.textContent = `#${repo.rank}`;
    name.href = repo.url;
    name.textContent = repo.name;
    language.textContent = repo.language;
    description.textContent = repo.description;
    weeklyStar.textContent = `Stars ${formatNumber(repo.stars)}`;
    totalStar.textContent = `Created ${repo.createdAt.slice(0, 10)}`;
    forkCount.textContent = `Forks ${formatNumber(repo.forks)}`;
    card.dataset.language = repo.language;

    repoList.appendChild(node);
  });
}

async function refreshDashboard() {
  refreshButton.disabled = true;
  currentBoardLabel = boardConfigs[boardSelect.value].label;
  setStatus(`正在获取：${currentBoardLabel} ...`);

  try {
    const items = await fetchRepositories();
    currentRepos = items.map(normalizeRepository);
    renderSummary(currentRepos);
    renderRepositories(currentRepos);
    setStatus(`已更新 ${currentRepos.length} 个项目。点击仓库名可打开 GitHub。`);
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    refreshButton.disabled = false;
  }
}

function exportMarkdown() {
  if (currentRepos.length === 0) {
    setStatus("当前没有可导出的数据，请先刷新榜单。", true);
    return;
  }

  const lines = [
    `# ${currentBoardLabel}`,
    "",
    `- Generated: ${formatDate(new Date())}`,
    `- Language: ${languageSelect.selectedOptions[0].textContent}`,
    `- Keyword: ${keywordInput.value.trim() || "none"}`,
    "",
  ];

  currentRepos.forEach((repo) => {
    lines.push(`## ${repo.rank}. [${repo.name}](${repo.url})`);
    lines.push("");
    lines.push(repo.description);
    lines.push("");
    lines.push(`- Language: ${repo.language}`);
    lines.push(`- Stars: ${formatNumber(repo.stars)}`);
    lines.push(`- Forks: ${formatNumber(repo.forks)}`);
    lines.push(`- Created: ${repo.createdAt.slice(0, 10)}`);
    lines.push(`- Last pushed: ${repo.pushedAt.slice(0, 10)}`);
    lines.push("");
  });

  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `github-radar-${new Date().toISOString().slice(0, 10)}.md`;
  link.click();
  URL.revokeObjectURL(url);
}

refreshButton.addEventListener("click", refreshDashboard);
exportButton.addEventListener("click", exportMarkdown);
boardSelect.addEventListener("change", refreshDashboard);
languageSelect.addEventListener("change", refreshDashboard);
limitSelect.addEventListener("change", refreshDashboard);
keywordInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    refreshDashboard();
  }
});

refreshDashboard();

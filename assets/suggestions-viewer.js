// Renders the static suggestion graph as a tree: home question → follow-ups → next questions.
(() => {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const LEVEL = { home: "首页", follow: "一级追问", next: "二级追问" };
  let graph = null;
  let lang = "zh";

  const levelOf = (id) => id.split("-")[0];
  function renderNode(node, byId, depth) {
    const options = (node.answer_options || [])
      .map((o) => `<li class="sg-option">回答选项：${esc(o.answer[lang])}</li>`)
      .join("");
    const children = (node.next || [])
      .map((id) => byId[id])
      .filter(Boolean)
      .map((child) => renderNode(child, byId, depth + 1))
      .join("");
    return `<li class="sg-node depth-${depth}"><div class="sg-card"><span class="sg-level">${LEVEL[levelOf(node.id)] || node.id}</span>
      <b>${esc(node.question[lang])}</b><code>${esc(node.knowledge_id)}</code></div>
      ${options || children ? `<ul>${options}${children}</ul>` : ""}</li>`;
  }

  function render() {
    const byId = Object.fromEntries(graph.nodes.map((n) => [n.id, n]));
    const homes = graph.nodes.filter((n) => levelOf(n.id) === "home");
    document.getElementById("sg-tree").innerHTML = `<ul class="sg-root">${homes.map((n) => renderNode(n, byId, 0)).join("")}</ul>`;
  }

  document.querySelectorAll(".lang-switch button").forEach((button) => {
    button.addEventListener("click", () => {
      lang = button.dataset.lang;
      document.querySelectorAll(".lang-switch button").forEach((b) => b.classList.toggle("is-active", b === button));
      if (graph) render();
    });
  });

  fetch("./assets/data/commerzbank/recommendation-graph.json")
    .then((r) => r.json())
    .then((data) => {
      graph = data;
      const count = (p) => data.nodes.filter((n) => levelOf(n.id) === p).length;
      const options = data.nodes.reduce((n, x) => n + (x.answer_options || []).length, 0);
      document.getElementById("sg-meta").innerHTML = [
        ["问题节点", data.nodes.length], ["首页", count("home")], ["一级追问", count("follow")],
        ["二级追问", count("next")], ["回答选项", options], ["对应 Agent", `${data.agent_name} v${data.agent_version}`],
      ].map(([k, v]) => `<div class="meta"><b>${k}</b><span>${esc(v)}</span></div>`).join("");
      render();
    })
    .catch(() => {
      document.getElementById("sg-tree").innerHTML = '<p class="note">数据加载失败，请直接打开 recommendation-graph.json。</p>';
    });
})();

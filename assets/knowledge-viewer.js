// Renders the Commerzbank knowledge pack (knowledge.json, faq.json) as readable tables.
(() => {
  const DATA = "./assets/data/commerzbank/";
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const set = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };
  const quotes = (evidence, sources) =>
    (evidence || [])
      .map(([key, text]) => `<li><a href="${esc(sources[key])}" target="_blank" rel="noopener">${esc(key)}</a> “${esc(text)}”</li>`)
      .join("");

  function renderProducts(kb) {
    return kb.products
      .map((p) => {
        const rows = Object.entries(p.attributes)
          .map(([k, v]) => `<tr><td><code>${esc(k)}</code></td><td>${esc(v)}</td></tr>`)
          .join("");
        return `<details class="kb-item"><summary><code>${esc(p.id)}</code><b>${esc(p.name)}</b><span>${esc(p.category)} · ${esc(p.price)}</span></summary>
          <p class="kb-summary">${esc(p.summary)}</p>
          <p class="kb-aliases">别名：${p.aliases.map(esc).join(" · ")}</p>
          <table class="compare"><tbody>${rows}</tbody></table>
          <ul class="kb-quotes">${quotes(p.evidence, kb.sources)}</ul></details>`;
      })
      .join("");
  }

  function renderTopics(kb) {
    return kb.topics
      .map((t) => `<details class="kb-item"><summary><code>${esc(t.id)}</code><b>${esc(t.title)}</b><span>${t.keywords.map(esc).join(", ")}</span></summary>
          <p class="kb-summary">${esc(t.answer)}</p><ul class="kb-quotes">${quotes(t.evidence, kb.sources)}</ul></details>`)
      .join("");
  }

  function renderFaq(faq) {
    return faq.entries
      .map((e) => `<details class="kb-item"><summary><code>${esc(e.page)}</code><b>${esc(e.question)}</b></summary>
          <p class="kb-summary">${esc(e.answer)}</p><p class="kb-aliases"><a href="${esc(e.source_url)}" target="_blank" rel="noopener">${esc(e.source_url)}</a></p></details>`)
      .join("");
  }

  Promise.all([fetch(DATA + "knowledge.json").then((r) => r.json()), fetch(DATA + "faq.json").then((r) => r.json())])
    .then(([kb, faq]) => {
      const quoteCount = [...kb.products, ...kb.topics].reduce((n, r) => n + (r.evidence || []).length, 0);
      set("kb-meta", [
        ["抓取日期", kb.retrieved_at], ["产品", kb.products.length], ["主题", kb.topics.length],
        ["FAQ", faq.entries.length], ["电话", kb.phones.length], ["原文引用", quoteCount],
        ["来源页面", Object.keys(kb.sources).length], ["语言", kb.language],
      ].map(([k, v]) => `<div class="meta"><b>${k}</b><span>${esc(v)}</span></div>`).join(""));
      set("kb-products", renderProducts(kb));
      set("kb-topics", renderTopics(kb));
      set("kb-faq", renderFaq(faq));
      set("kb-phones", `<table class="compare"><thead><tr><th>号码</th><th>用途</th><th>德语朗读</th><th>英语朗读</th></tr></thead><tbody>${kb.phones
        .map((p) => `<tr><td>${esc(p.number)}</td><td>${esc(p.purpose)}</td><td>${esc(p.phone_spoken_de)}</td><td>${esc(p.phone_spoken_en)}</td></tr>`).join("")}</tbody></table>`);
      const bySource = {};
      [...kb.products.map((r) => [r, r.name]), ...kb.topics.map((r) => [r, r.title])].forEach(([record, label]) =>
        (record.evidence || []).forEach(([key, text]) => (bySource[key] ||= []).push([label, text])));
      set("kb-quotes", Object.entries(bySource)
        .map(([key, rows]) => `<details class="kb-item"><summary><code>${esc(key)}</code><b>${rows.length} 条引用</b><span><a href="${esc(kb.sources[key])}" target="_blank" rel="noopener">${esc(kb.sources[key])}</a></span></summary>
          <table class="compare"><thead><tr><th style="width:30%">记录</th><th>官网原文</th></tr></thead><tbody>${rows
            .map(([label, text]) => `<tr><td>${esc(label)}</td><td>“${esc(text)}”</td></tr>`).join("")}</tbody></table></details>`)
        .join(""));
      set("kb-sources", `<table class="compare"><tbody>${Object.entries(kb.sources)
        .map(([k, u]) => `<tr><td><code>${esc(k)}</code></td><td><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a></td></tr>`).join("")}</tbody></table>
        <p class="note">${esc(kb.disclaimer)}</p>`);
      // The anchor target only gets its final position once the data is rendered.
      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ block: "start", behavior: "instant" });
    })
    .catch(() => set("kb-products", '<p class="note">数据加载失败，请直接打开 knowledge.json。</p>'));
})();

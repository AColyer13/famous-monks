(function () {
  "use strict";

  var data = window.MONKS_DATA;
  var main = document.getElementById("main");
  var searchInput = document.getElementById("search-input");
  var searchPanel = document.getElementById("search-panel");
  var header = document.querySelector(".site-header");
  var navToggle = document.querySelector(".nav-toggle");

  var state = {
    query: "",
    century: "all",
    era: "all",
    tradition: "all",
  };

  function clip(text, limit) {
    var value = String(text || "");
    if (value.length <= limit) return value;
    return value.slice(0, limit - 1).replace(/\s+\S*$/, "") + "…";
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pageBySlug(slug) {
    return data.pages[slug] || null;
  }

  function monkBySlug(slug) {
    for (var i = 0; i < data.monks.length; i += 1) {
      if (data.monks[i].slug === slug) return data.monks[i];
    }
    return null;
  }

  function parseHash() {
    var raw = (location.hash || "#/").replace(/^#/, "");
    if (!raw || raw === "/" || raw === "main") return { name: "home" };
    var parts = raw.replace(/^\//, "").split("/");
    return { name: parts[0] || "home", slug: parts[1] ? decodeURIComponent(parts[1]) : "" };
  }

  function setNav(name) {
    var links = document.querySelectorAll(".site-nav a");
    for (var i = 0; i < links.length; i += 1) {
      var current = links[i].getAttribute("data-nav") === name;
      if (current) links[i].setAttribute("aria-current", "page");
      else links[i].removeAttribute("aria-current");
    }
  }

  function badge(tone, label) {
    return '<span class="badge ' + escapeHtml(tone || "plain") + '">' + escapeHtml(label) + "</span>";
  }

  function statusBadge(page) {
    return badge(page.statusTone, page.badgeLabel || page.evidenceStatus || "Encyclopedia entry");
  }

  function unique(values) {
    var seen = {};
    var out = [];
    values.forEach(function (value) {
      if (value === null || value === undefined || value === "" || seen[value]) return;
      seen[value] = true;
      out.push(value);
    });
    return out;
  }

  function filteredMonks() {
    return data.monks.filter(function (monk) {
      if (state.century !== "all" && String(monk.century) !== String(state.century)) return false;
      if (state.era !== "all" && monk.era !== state.era) return false;
      if (state.tradition !== "all" && monk.tradition !== state.tradition) return false;
      if (state.query) {
        var hay = (
          monk.name +
          " " +
          monk.title +
          " " +
          monk.summary +
          " " +
          monk.lifespan +
          " " +
          monk.tradition +
          " " +
          monk.order +
          " " +
          monk.region +
          " " +
          monk.places +
          " " +
          monk.knownFor +
          " " +
          monk.era
        ).toLowerCase();
        if (hay.indexOf(state.query) === -1) return false;
      }
      return true;
    });
  }

  function centuryLabel(n) {
    var value = Number(n);
    var abs = Math.abs(value);
    return abs + centurySuffix(abs) + (value < 0 ? " c. BCE" : " century");
  }

  function renderHome() {
    setNav("home");
    var centuries = unique(data.monks.map(function (monk) { return monk.century; })).sort(function (a, b) {
      return a - b;
    });
    var eras = unique(data.monks.map(function (monk) { return monk.era; }));
    var traditions = data.traditions || unique(data.monks.map(function (monk) { return monk.tradition; }));
    var monks = filteredMonks();

    var centuryChips = ['<button class="chip" data-century="all" aria-pressed="' + (state.century === "all") + '">All centuries</button>']
      .concat(
        centuries.map(function (century) {
          return (
            '<button class="chip" data-century="' +
            century +
            '" aria-pressed="' +
            (String(state.century) === String(century)) +
            '">' +
            centuryLabel(century) +
            "</button>"
          );
        })
      )
      .join("");

    var eraOptions = ['<option value="all">All eras</option>']
      .concat(
        eras.map(function (era) {
          return (
            '<option value="' +
            escapeHtml(era) +
            '"' +
            (state.era === era ? " selected" : "") +
            ">" +
            escapeHtml(era) +
            "</option>"
          );
        })
      )
      .join("");

    var traditionOptions = ['<option value="all">All traditions</option>']
      .concat(
        traditions.map(function (tradition) {
          return (
            '<option value="' +
            escapeHtml(tradition) +
            '"' +
            (state.tradition === tradition ? " selected" : "") +
            ">" +
            escapeHtml(tradition) +
            "</option>"
          );
        })
      )
      .join("");

    main.innerHTML =
      '<section class="hero">' +
      "<div>" +
      '<p class="kicker">Chronological encyclopedia</p>' +
      "<h1>Famous Monks</h1>" +
      '<p class="lede">A reader for monastic lives across Christian, Buddhist, and related traditions: desert hermits, founders of rules, scholar-monks, mendicant friars, and teachers of Chan, Zen, and Tibetan practice. Legend is marked where the sources are later than the life.</p>' +
      "</div>" +
      '<div class="stat-grid">' +
      stat(data.stats.monks, "Monastic lives") +
      stat(data.stats.traditions, "Traditions") +
      stat(data.stats.syntheses, "Syntheses") +
      stat(data.stats.sources, "Source notes") +
      "</div>" +
      "</section>" +
      '<p class="note">The roster includes monks, nuns, friars, anchoresses, and Buddhist bhikkhus and lamas whose public names are widely known. Dates that rest on later tradition are printed with “c.” or a note on the profile.</p>' +
      '<div class="toolbar" id="filters">' +
      centuryChips +
      '<select id="era-filter" aria-label="Filter by era">' +
      eraOptions +
      "</select>" +
      '<select id="tradition-filter" aria-label="Filter by tradition or order">' +
      traditionOptions +
      "</select>" +
      "</div>" +
      '<p class="kicker">' +
      monks.length +
      " entries</p>" +
      '<div class="timeline">' +
      (monks.length
        ? monks.map(renderTimelineItem).join("")
        : '<p class="empty">No monastic life matches these filters.</p>') +
      "</div>";

    bindFilters();
  }

  function centurySuffix(n) {
    var mod100 = n % 100;
    var mod10 = n % 10;
    if (mod100 >= 11 && mod100 <= 13) return "th";
    if (mod10 === 1) return "st";
    if (mod10 === 2) return "nd";
    if (mod10 === 3) return "rd";
    return "th";
  }

  function stat(value, label) {
    return '<div class="stat"><b>' + escapeHtml(String(value)) + "</b><span>" + escapeHtml(label) + "</span></div>";
  }

  function renderTimelineItem(monk) {
    return (
      '<a class="timeline-item" href="#/monk/' +
      encodeURIComponent(monk.slug) +
      '">' +
      '<div class="year-col">' +
      escapeHtml(monk.lifespan) +
      "<br />" +
      escapeHtml(monk.centuryLabel) +
      "</div>" +
      "<div><h2>" +
      escapeHtml(monk.name) +
      "</h2><p>" +
      escapeHtml(clip(monk.summary, 210)) +
      '</p><span class="tradition-line">' +
      escapeHtml(monk.tradition) +
      (monk.region ? " · " + escapeHtml(monk.region) : "") +
      "</span></div>" +
      "<div>" +
      badge("tradition", monk.order || monk.tradition) +
      statusBadge(monk) +
      "</div>" +
      "</a>"
    );
  }

  function bindFilters() {
    var root = document.getElementById("filters");
    if (!root) return;
    root.addEventListener("click", function (event) {
      var century = event.target.getAttribute("data-century");
      if (century) {
        state.century = century;
        renderHome();
      }
    });
    var era = document.getElementById("era-filter");
    if (era) {
      era.addEventListener("change", function () {
        state.era = era.value;
        renderHome();
      });
    }
    var tradition = document.getElementById("tradition-filter");
    if (tradition) {
      tradition.addEventListener("change", function () {
        state.tradition = tradition.value;
        renderHome();
      });
    }
  }

  function relatedList(slugs, emptyLabel) {
    if (!slugs || !slugs.length) return "<p>" + escapeHtml(emptyLabel) + "</p>";
    return (
      "<ul>" +
      slugs
        .map(function (slug) {
          var page = pageBySlug(slug);
          var href = page && page.isMonk ? "#/monk/" + slug : "#/page/" + slug;
          var label = page ? page.name : slug;
          return '<li><a href="' + href + '">' + escapeHtml(label) + "</a></li>";
        })
        .join("") +
      "</ul>"
    );
  }

  function renderClaims(claims) {
    if (!claims || !claims.length) return "";
    return (
      "<h2>Key historical claims</h2>" +
      '<p class="note">Each claim names the kind of evidence behind it. Later legend is not treated as a contemporary record.</p>' +
      claims
        .map(function (claim) {
          return (
            '<article class="claim">' +
            "<h3>Claim " +
            escapeHtml(claim.id) +
            (claim.status ? " · " + escapeHtml(claim.status) : "") +
            "</h3>" +
            "<p>" +
            claim.claimHtml +
            "</p>" +
            (claim.locator ? "<p><strong>Locator.</strong> " + claim.locatorHtml + "</p>" : "") +
            (claim.sourceHtml
              ? "<p><strong>Source.</strong> " + claim.sourceHtml + "</p>"
              : claim.source
                ? "<p><strong>Source.</strong> " + escapeHtml(claim.source) + "</p>"
                : "") +
            (claim.note ? "<p><strong>Note.</strong> " + claim.noteHtml + "</p>" : "") +
            "</article>"
          );
        })
        .join("")
    );
  }

  function neighborMonks(slug) {
    var index = -1;
    for (var i = 0; i < data.monks.length; i += 1) {
      if (data.monks[i].slug === slug) index = i;
    }
    return {
      prev: index > 0 ? data.monks[index - 1] : null,
      next: index >= 0 && index < data.monks.length - 1 ? data.monks[index + 1] : null,
    };
  }

  function renderMonk(slug) {
    var page = pageBySlug(slug);
    var monk = monkBySlug(slug);
    if (!page || !monk) {
      renderMissing(slug);
      return;
    }
    setNav("home");
    var neighbors = neighborMonks(slug);
    document.title = monk.name + " · Famous Monks";
    main.innerHTML =
      '<article class="profile">' +
      '<aside class="facts">' +
      "<h2>Key facts</h2>" +
      "<dl>" +
      "<dt>Name</dt><dd>" +
      escapeHtml(monk.name) +
      "</dd>" +
      "<dt>Lifespan</dt><dd>" +
      escapeHtml(monk.lifespan) +
      "</dd>" +
      "<dt>Tradition / order</dt><dd>" +
      escapeHtml(monk.tradition) +
      (monk.order && monk.order !== monk.tradition ? " · " + escapeHtml(monk.order) : "") +
      "</dd>" +
      "<dt>Region</dt><dd>" +
      escapeHtml(monk.region) +
      "</dd>" +
      "<dt>Known for</dt><dd>" +
      escapeHtml(monk.knownFor) +
      "</dd>" +
      "<dt>Century</dt><dd>" +
      escapeHtml(monk.centuryLabel) +
      "</dd>" +
      "<dt>Era</dt><dd>" +
      escapeHtml(monk.era) +
      "</dd>" +
      "<dt>Evidence</dt><dd>" +
      statusBadge(page) +
      "</dd>" +
      "</dl>" +
      "<h2>Related monks</h2>" +
      relatedList(monk.relatedMonks, "No related monk is linked from this page.") +
      "<h2>Traditions</h2>" +
      relatedList(monk.relatedConcepts, "No tradition page is linked from this page.") +
      "<h2>Syntheses</h2>" +
      relatedList(monk.relatedSyntheses, "No synthesis is linked from this page.") +
      "<h2>Sources</h2>" +
      relatedList(monk.relatedSources, "No source page is linked from this page.") +
      "</aside>" +
      '<div class="reader">' +
      '<p class="kicker">Monastic profile</p>' +
      "<h1>" +
      escapeHtml(monk.name) +
      "</h1>" +
      '<p class="meta-line">' +
      escapeHtml(monk.lifespan) +
      " · " +
      escapeHtml(monk.tradition) +
      " · " +
      escapeHtml(monk.era) +
      "</p>" +
      '<div class="prose">' +
      page.html +
      "</div>" +
      renderClaims(page.claims) +
      '<div class="pager">' +
      (neighbors.prev
        ? '<a href="#/monk/' + neighbors.prev.slug + '">← ' + escapeHtml(neighbors.prev.name) + "</a>"
        : "<span></span>") +
      (neighbors.next
        ? '<a href="#/monk/' + neighbors.next.slug + '">' + escapeHtml(neighbors.next.name) + " →</a>"
        : "<span></span>") +
      "</div>" +
      "</div>" +
      "</article>";
  }

  function renderWikiPage(slug) {
    var page = pageBySlug(slug);
    if (!page) {
      renderMissing(slug);
      return;
    }
    if (page.isMonk) {
      location.hash = "#/monk/" + slug;
      return;
    }
    var navName =
      page.folder === "concepts"
        ? "traditions"
        : page.folder === "syntheses" || page.folder === "sources"
          ? page.folder
          : "about";
    setNav(navName);
    document.title = page.name + " · Famous Monks";
    main.innerHTML =
      '<article class="reader">' +
      '<p class="kicker">' +
      escapeHtml(page.kind) +
      "</p>" +
      "<h1>" +
      escapeHtml(page.title || page.name) +
      "</h1>" +
      "<p>" +
      statusBadge(page) +
      "</p>" +
      renderClaims(page.claims) +
      '<div class="prose">' +
      page.html +
      "</div>" +
      "</article>";
  }

  function renderCollection(kind) {
    var map = {
      traditions: {
        nav: "traditions",
        title: "Traditions and orders",
        lede: "Rules, schools, and monastic families that organize the lives in this encyclopedia.",
        items: data.concepts.map(function (item) {
          return { href: "#/page/" + item.slug, name: item.name, summary: item.summary };
        }),
      },
      syntheses: {
        nav: "syntheses",
        title: "Syntheses",
        lede: "Overview essays on origins, daily discipline, scholarship, and East–West parallels.",
        items: data.syntheses.map(function (item) {
          return { href: "#/page/" + item.slug, name: item.name, summary: item.summary };
        }),
      },
      sources: {
        nav: "sources",
        title: "Sources",
        lede: "Lives, rules, chronicles, and modern reference works cited by the wiki.",
        items: data.sources.map(function (item) {
          return { href: "#/page/" + item.slug, name: item.name, summary: item.summary };
        }),
      },
    };
    var view = map[kind];
    setNav(view.nav);
    document.title = view.title + " · Famous Monks";
    main.innerHTML =
      '<p class="kicker">Wiki section</p>' +
      '<h1 class="page-title">' +
      escapeHtml(view.title) +
      "</h1>" +
      '<p class="lede">' +
      escapeHtml(view.lede) +
      "</p>" +
      '<div class="card-list">' +
      view.items
        .map(function (item) {
          return (
            '<a class="card" href="' +
            item.href +
            '"><h2>' +
            escapeHtml(item.name) +
            "</h2><p>" +
            escapeHtml(item.summary) +
            "</p></a>"
          );
        })
        .join("") +
      "</div>";
  }

  function renderAbout() {
    setNav("about");
    document.title = "About · Famous Monks";
    main.innerHTML =
      '<article class="reader about-card">' +
      '<p class="kicker">About this reader</p>' +
      "<h1>How to read the encyclopedia</h1>" +
      "<p>This static site is generated from the research wiki in the repository. It gathers famous monastic lives from late antiquity to the present, across Christian and Buddhist traditions. Where a story comes from later hagiography, the profile says so.</p>" +
      "<h2>Coverage</h2>" +
      "<p>The wiki currently holds " +
      data.stats.monks +
      " monastic lives, " +
      data.stats.concepts +
      " tradition pages, " +
      data.stats.syntheses +
      " syntheses, and " +
      data.stats.sources +
      " source notes. Filters on the timeline sort by century, era, and tradition or order.</p>" +
      "<h2>Deep links</h2>" +
      "<p>Each profile has a hash route such as <code>#/monk/benedict-of-nursia</code>, which GitHub Pages can serve without rewrite rules.</p>" +
      '<p><a href="#/page/index">Open the wiki index</a> · <a href="#/syntheses">Browse the syntheses</a></p>' +
      "</article>";
  }

  function renderMissing(slug) {
    setNav("home");
    document.title = "Not found · Famous Monks";
    main.innerHTML =
      '<article class="reader"><h1>Page not found</h1><p>No wiki entry matches <code>' +
      escapeHtml(slug || "") +
      '</code>.</p><p><a href="#/">Return to the timeline</a></p></article>';
  }

  function renderSearchResults(query) {
    var q = query.trim().toLowerCase();
    if (!q) {
      searchPanel.hidden = true;
      searchPanel.innerHTML = "";
      return;
    }
    var hits = [];
    Object.keys(data.pages).forEach(function (slug) {
      var page = data.pages[slug];
      if (page.searchText.indexOf(q) !== -1 || page.name.toLowerCase().indexOf(q) !== -1) {
        hits.push(page);
      }
    });
    hits.sort(function (a, b) {
      if (a.isMonk !== b.isMonk) return a.isMonk ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    hits = hits.slice(0, 12);
    searchPanel.hidden = false;
    searchPanel.innerHTML =
      '<div class="panel-card">' +
      (hits.length
        ? hits
            .map(function (page) {
              var href = page.isMonk ? "#/monk/" + page.slug : "#/page/" + page.slug;
              return (
                '<a class="search-hit" href="' +
                href +
                '"><strong>' +
                escapeHtml(page.name) +
                "</strong><span>" +
                escapeHtml(page.summary || page.title) +
                "</span></a>"
              );
            })
            .join("")
        : '<p class="empty">No wiki page matches that search.</p>') +
      "</div>";
  }

  function render() {
    var route = parseHash();
    header.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    searchPanel.hidden = true;
    if (route.name === "home") {
      document.title = "Famous Monks";
      renderHome();
    } else if (route.name === "monk") {
      renderMonk(route.slug);
    } else if (route.name === "page") {
      renderWikiPage(route.slug);
    } else if (route.name === "traditions" || route.name === "syntheses" || route.name === "sources") {
      renderCollection(route.name);
    } else if (route.name === "about") {
      renderAbout();
    } else {
      renderMissing(route.name);
    }
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  if (!data || !data.pages) {
    main.innerHTML = "<p>The site data failed to load.</p>";
    return;
  }

  document.getElementById("skip-link").addEventListener("click", function (event) {
    event.preventDefault();
    main.focus();
  });

  navToggle.addEventListener("click", function () {
    var open = header.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });

  searchInput.addEventListener("input", function () {
    state.query = searchInput.value.trim().toLowerCase();
    renderSearchResults(searchInput.value);
    if (parseHash().name === "home") renderHome();
  });

  searchPanel.addEventListener("click", function () {
    searchPanel.hidden = true;
  });

  window.addEventListener("hashchange", render);
  render();
})();

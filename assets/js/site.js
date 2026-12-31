// The site's own behaviour, with no library: theme button, phone menu, publication panels and author lists,
// code copy buttons, back to top, the contents rail of a post, and the footer visit counter.
// Theme detection itself runs inline in <head>.
(function () {
  "use strict";
  var root = document.documentElement;
  var icon = function (name) {
    var t = document.getElementById("icon-" + name);
    return t ? t.innerHTML : "";
  };

  // What lies below the first screen waits to be laid out (_sass/site/_base.scss says what, and why). Its turn comes when the
  // type has arrived, so that it is set only once: a few milliseconds at a time, with room for a touch in between; at once
  // when a link on the page leads into it, or for the printer. "laidout" tells whoever has measured the page to do it again.
  if (root.hasAttribute("data-first")) {
    var waiting = [].slice.call(document.querySelectorAll(".home-section, .post-content #markdown-content > :nth-child(n + 10)"));
    var placed = [];
    var soon = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 200 }); } : function (f) { setTimeout(f, 20); };
    var layOut = function (all) {
      var from = performance.now();
      if (!root.hasAttribute("data-first")) return;
      while (waiting.length && (all === true || performance.now() - from < 8)) {
        var piece = waiting.shift();
        piece.style.contentVisibility = "visible";
        piece.getBoundingClientRect();
        placed.push(piece);
      }
      if (waiting.length) {
        soon(layOut);
        return;
      }
      root.removeAttribute("data-first");
      placed.forEach(function (e) {
        e.style.contentVisibility = "";
        if (!e.getAttribute("style")) e.removeAttribute("style");
      });
      document.dispatchEvent(new Event("laidout"));
    };
    var begun = false;
    var begin = function () {
      if (!begun) soon(layOut);
      begun = true;
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(begin);
    setTimeout(begin, 1200);
    window.addEventListener("beforeprint", function () { layOut(true); });
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest('a[href^="#"]')) layOut(true); }, true);
  }

  // Theme: system -> light -> dark -> system. data-theme is what the stylesheet reads; a "themechange" event
  // lets the Vega charts redraw in the new colours.
  var themeButton = document.getElementById("theme-toggle");
  var applyTheme = function () {
    root.setAttribute("data-theme-setting", window.determineThemeSetting());
    var theme = window.determineComputedTheme();
    if (root.getAttribute("data-theme") !== theme) {
      root.setAttribute("data-theme", theme);
      document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
    }
  };
  if (themeButton) {
    themeButton.addEventListener("click", function () {
      var next = { system: "light", light: "dark", dark: "system" }[window.determineThemeSetting()];
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      // When the colours really change, the new theme opens as a circle from the button (a view transition,
      // styled in _sass/site/_motion.scss); otherwise, and where the browser cannot, it simply switches.
      var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || still || window.determineComputedTheme() === root.getAttribute("data-theme")) {
        applyTheme();
        return;
      }
      var box = themeButton.getBoundingClientRect();
      var x = box.left + box.width / 2;
      var y = box.top + box.height / 2;
      root.style.setProperty("--vt-x", x + "px");
      root.style.setProperty("--vt-y", y + "px");
      root.style.setProperty("--vt-r", Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + "px");
      root.setAttribute("data-theme-switch", "");
      var done = function () {
        root.removeAttribute("data-theme-switch");
      };
      document.startViewTransition(applyTheme).finished.then(done, done);
    });
  }
  if (window.matchMedia) {
    var mq = matchMedia("(prefers-color-scheme: dark)");
    (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(applyTheme);
  }

  // The mark in the bar blinks now and then, and when the pointer comes to it. A timer does it, not an animation without
  // an end: that would wake the page at every frame of the screen, whether the eyes move or not, and it did: 7% of a
  // processor core, on every page, for as long as it was open. After a few blinks with nobody there it lets the page be.
  var mark = document.querySelector(".mark");
  if (mark && window.matchMedia && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var blinks = 0;
    var blink = function () {
      mark.classList.add("is-shut");
      setTimeout(function () {
        mark.classList.remove("is-shut");
      }, 130);
    };
    var watch = setInterval(function () {
      if (!document.hidden) blink();
      if (++blinks === 5) clearInterval(watch);
    }, 5200);
    mark.parentElement.addEventListener("pointerenter", blink);
  }

  // Phone menu: the navigation becomes a full-screen sheet under the bar.
  var header = document.getElementById("site-header");
  var menuButton = document.getElementById("menu-toggle");
  var setMenu = function (open) {
    if (!header || !menuButton) return;
    header.toggleAttribute("data-menu-open", open);
    root.toggleAttribute("data-menu-open", open);
    menuButton.setAttribute("aria-expanded", open ? "true" : "false");
  };
  if (menuButton) {
    menuButton.addEventListener("click", function () {
      setMenu(!header.hasAttribute("data-menu-open"));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.hasAttribute("data-menu-open")) {
        setMenu(false);
        menuButton.focus();
      }
    });
    header.querySelectorAll(".site-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        setMenu(false);
      });
    });
    matchMedia("(min-width: 760px)").addEventListener("change", function () {
      setMenu(false);
    });
  }

  // The same page in another language has the same thing open on it: a game, a puzzle, a film (assets/js/line.js keeps it in
  // the address).
  document.querySelectorAll(".lang-switch a").forEach(function (a) {
    ["click", "auxclick"].forEach(function (press) {
      a.addEventListener(press, function () {
        a.hash = location.hash;
      });
    });
  });

  // The music box (assets/js/music). It plays by itself, from the first moment the browser lets a page be heard: at once on
  // a page that follows another one of this site, else from the reader's first touch of the page on. Not on a page to read
  // in silence (data-quiet), and not once somebody has stopped it: then it waits to be asked. box.js knows the rest.
  var musicBox = document.querySelector("[data-music-src]");
  var Audio = window.AudioContext || window.webkitAudioContext;
  if (musicBox && Audio) {
    var kept = function (where, key) {
      try {
        return window[where].getItem(key);
      } catch (e) {
        return null;
      }
    };
    // Its scripts lean on crayon.js and line.js, which have run by the time the page is read to its end.
    var whole = new Promise(function (ok) {
      document.addEventListener("DOMContentLoaded", ok);
    });
    var bringing;
    var bring = function () {
      bringing =
        bringing ||
        whole.then(function () {
          return Promise.all(
            musicBox
              .getAttribute("data-music-src")
              .split(" ")
              .map(function (src) {
                return new Promise(function (ok, no) {
                  var s = document.createElement("script");
                  s.async = false;
                  s.src = src;
                  s.onload = ok;
                  s.onerror = no;
                  document.head.appendChild(s);
                });
              })
          );
        });
      return bringing.then(function () {
        return window.MusicBox;
      });
    };
    var resume = function () {
      if (!window.musicContext) window.musicContext = new Audio({ latencyHint: "playback" });
      return window.musicContext.resume();
    };
    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest("button[data-music]")) return;
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      resume();
      bring().then(function (box) {
        box.toggle();
      });
    });

    var going = kept("sessionStorage", "music-box");
    if (!musicBox.hasAttribute("data-quiet") && (going || kept("localStorage", "music") !== "off")) {
      var touches = ["pointerdown", "pointerup", "touchend", "click"];
      var begin = function () {
        bring().then(function (box) {
          if (!box.auto()) return;
          // Until the audio goes, every further touch asks it again: Safari does not count them all.
          (box.on ? resume() : Promise.resolve()).then(function () {
            touches.forEach(function (t) {
              removeEventListener(t, touch, true);
            });
          });
        });
      };
      // A mouse counts when its button goes down, a finger when it is lifted (the HTML standard, activation triggering input
      // events). A key does not: who has the page read out gets no music over the words. Nor does a touch that is about
      // something with a sound of its own, or that leads away from here.
      var touch = function (e) {
        if (e.type === "pointerdown" ? e.pointerType !== "mouse" : e.type === "click" && !e.detail) return;
        var own = e.target.closest && e.target.closest("[data-music], .music-case, video, audio, dialog, .nby, a[href]");
        if (own && !(own.hash && own.href.split("#")[0] === location.href.split("#")[0])) return;
        var allowed = resume();
        // The audio may need two seconds to wake; the box opens in the touch itself, where the browser says that it counts.
        if (navigator.userActivation && navigator.userActivation.isActive) begin();
        else allowed.then(begin);
      };
      touches.forEach(function (t) {
        addEventListener(t, touch, true);
      });
      // Who comes from outside has not touched this site yet, and no browser lets such a page be heard: the audio, which takes
      // up to a third of a second to set up, is left for the first touch. A page that follows another one of this site tries
      // once its first picture is on the screen; if it was got ready beforehand (speculationrules in head.liquid) or opened
      // behind another one, when it is seen.
      var near = going || document.referrer.indexOf(location.origin + "/") === 0;
      var free = function () {
        if (document.prerendering || document.hidden) return;
        document.removeEventListener("visibilitychange", free);
        document.removeEventListener("prerenderingchange", free);
        requestAnimationFrame(function () {
          setTimeout(function () {
            resume().then(begin);
          });
        });
      };
      if (near) {
        document.addEventListener("visibilitychange", free);
        document.addEventListener("prerenderingchange", free);
      }
      if (going) {
        bring();
        free();
      } else {
        addEventListener("load", function () {
          (window.requestIdleCallback || setTimeout)(function () {
            if (navigator.connection && navigator.connection.saveData) return;
            bring();
            if (near) free();
          });
        });
      }
    }
  }

  // Publication panels (abstract, BibTeX, award): one open at a time per entry, below the buttons.
  document.querySelectorAll(".pub__links button[aria-controls]").forEach(function (button) {
    button.addEventListener("click", function () {
      var open = button.getAttribute("aria-expanded") !== "true";
      button
        .closest(".pub__links")
        .querySelectorAll("button[aria-controls]")
        .forEach(function (b) {
          var panel = document.getElementById(b.getAttribute("aria-controls"));
          var on = b === button && open;
          b.setAttribute("aria-expanded", on ? "true" : "false");
          if (panel) panel.hidden = !on;
        });
    });
  });

  // Copy buttons on code blocks and on a post's citation; the charts' JSON and the figures of a post are left alone.
  var addCopy = function (box, source) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "icon-button copy-button";
    b.setAttribute("aria-label", "Copy to clipboard");
    b.innerHTML = icon("copy") + icon("check");
    b.addEventListener("click", function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(source.innerText.trim()).then(function () {
        b.setAttribute("data-copied", "");
        setTimeout(function () {
          b.removeAttribute("data-copied");
        }, 2000);
      });
    });
    box.classList.add("has-copy");
    box.appendChild(b);
  };
  document.querySelectorAll("pre").forEach(function (pre) {
    var code = pre.querySelector("code");
    if (!code || code.classList.contains("language-vega_lite") || pre.closest(".gf")) return;
    addCopy(pre.parentElement, code);
  });
  document.querySelectorAll(".post-citation blockquote").forEach(function (q) {
    addCopy(q, q);
  });

  // Back to top: appears once the reader is a screen down.
  var top = document.createElement("button");
  top.type = "button";
  top.className = "icon-button to-top";
  top.setAttribute("aria-label", "Back to top");
  top.hidden = true;
  top.innerHTML = icon("arrow-up");
  top.addEventListener("click", function () {
    window.scrollTo(0, 0);
    var main = document.getElementById("main");
    if (main) {
      main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    }
  });
  document.body.appendChild(top);

  // Contents rail of a post (wide screens only, _sass/site/_viz.scss): its section headings, the current one marked.
  var post = document.querySelector(".single-post");
  var heads = post ? Array.prototype.slice.call(post.querySelectorAll(".post-content h2[id]")) : [];
  var tocLinks = [];
  if (heads.length >= 3) {
    var toc = document.createElement("nav");
    var list = document.createElement("ol");
    var postTitle = post.querySelector(".post-title");
    toc.className = "post-toc";
    if (postTitle) toc.setAttribute("aria-label", postTitle.textContent.trim());
    heads.forEach(function (h) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + encodeURIComponent(h.id);
      a.textContent = h.textContent.trim();
      li.appendChild(a);
      list.appendChild(li);
      tocLinks.push(a);
    });
    toc.appendChild(list);
    post.insertBefore(toc, post.firstChild);
  }

  var ticking = false;
  var onScroll = function () {
    ticking = false;
    top.hidden = window.scrollY < window.innerHeight;
    if (tocLinks.length) {
      var current = -1;
      heads.forEach(function (h, i) {
        if (h.getBoundingClientRect().top < window.innerHeight * 0.3) current = i;
      });
      tocLinks.forEach(function (a, i) {
        if (i === current) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }
  };
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  // Beside Open Source the news shows as many items as that list is tall (_sass/site/_pages.scss does it, without a script).
  // The ones that do not fit stand outside the box, out of sight; here they are put out of reach of the keyboard and of a
  // screen reader as well.
  var news = document.querySelector(".home-two .timeline");
  if (news && window.IntersectionObserver) {
    var fits = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          e.target.inert = e.intersectionRatio < 0.5;
        });
      },
      { root: news, threshold: 0.5 }
    );
    [].forEach.call(news.children, function (item) {
      fits.observe(item);
    });
  }

  // Where a reader came from, when the address says so: "?ref=x" behind a link we posted, or the name of a short address
  // (tools/short.tsv). The apps of most platforms do not tell. Counted once, as "from-x", after the visit itself; then the
  // mark leaves the address, so that whoever passes the page on does not pass that on too.
  var from = /([?&])ref=([a-z][a-z0-9-]{0,15})(&|$)/.exec(location.search);
  if (from) {
    var arrived = function () {
      if (document.visibilityState === "hidden") return;
      document.removeEventListener("visibilitychange", arrived);
      try {
        window.goatcounter.count({ path: "from-" + from[2], title: "from-" + from[2], event: true });
      } catch (e) {}
      history.replaceState(history.state, "", location.pathname + location.search.replace(from[0], from[3] && from[1]) + location.hash);
    };
    document.addEventListener("visibilitychange", arrived);
    arrived();
  }

  // Footer visit counter: GoatCounter's public total as plain text, asked for when the reader comes near the footer; it
  // stays hidden if the fetch fails.
  var counter = document.querySelector(".visit-counter[data-vc-source]");
  if (counter && window.fetch && window.IntersectionObserver) {
    new IntersectionObserver(
      function (entries, observer) {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        fetch(counter.getAttribute("data-vc-source"))
          .then(function (r) {
            return r.ok ? r.json() : null;
          })
          .then(function (d) {
            if (!d) return;
            var n = parseInt(String(d.count_unique || d.count || "0").replace(/[^\d]/g, ""), 10);
            if (isNaN(n)) return;
            counter.querySelector("[data-vc-count]").textContent = n.toLocaleString();
            counter.removeAttribute("data-vc-hidden");
          })
          .catch(function () {});
      },
      { rootMargin: "600px" }
    ).observe(counter.parentElement);
  }
})();

(() => {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Header and mobile navigation
  const header = $("[data-header]");
  const nav = $("[data-nav]");
  const menuButton = $("[data-menu-button]");

  const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 18);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  const closeMenu = () => {
    nav?.classList.remove("is-open");
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("menu-open");
  };

  menuButton?.addEventListener("click", () => {
    const shouldOpen = menuButton.getAttribute("aria-expanded") !== "true";
    nav?.classList.toggle("is-open", shouldOpen);
    menuButton.setAttribute("aria-expanded", String(shouldOpen));
    menuButton.setAttribute("aria-label", shouldOpen ? "Close menu" : "Open menu");
    document.body.classList.toggle("menu-open", shouldOpen);
  });

  $$("a", nav).forEach((link) => link.addEventListener("click", closeMenu));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeMenu();
  });

  // Add numbered posters from offer-01 through offer-12 in assets/offers/.
  const offersSection = $("[data-offers]");
  if (offersSection) {
    const viewport = $("[data-offers-viewport]", offersSection);
    const track = $("[data-offers-track]", offersSection);
    const group = $("[data-offers-group]", offersSection);
    const status = $("[data-offers-status]", offersSection);
    const motionToggle = $("[data-offers-toggle]", offersSection);
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const supportedFormats = ["webp", "jpg", "jpeg", "png"];

    motionToggle.addEventListener("click", () => {
      const paused = track.classList.toggle("is-paused");
      motionToggle.setAttribute("aria-pressed", String(paused));
      motionToggle.textContent = paused ? "Resume posters" : "Pause posters";
    });

    const findPoster = async (index) => {
      const number = String(index).padStart(2, "0");

      for (const extension of supportedFormats) {
        const src = `assets/offers/offer-${number}.${extension}`;
        const loaded = await new Promise((resolve) => {
          const candidate = new Image();
          candidate.decoding = "async";
          candidate.onload = () => resolve(true);
          candidate.onerror = () => resolve(false);
          candidate.src = src;
        });

        if (loaded) return { src, number };
      }

      return null;
    };

    const prepareOfferRail = async () => {
      const discovered = (await Promise.all(
        Array.from({ length: 12 }, (_, index) => findPoster(index + 1))
      )).filter(Boolean);

      if (discovered.length) {
        const accessiblePosters = await Promise.all(discovered.map(async ({ src, number }) => {
          let alt = `WhyWorksLab current offer or announcement poster ${number}.`;

          try {
            const response = await fetch(`assets/offers/offer-${number}.txt`, { cache: "no-store" });
            if (response.ok) {
              const suppliedAlt = (await response.text()).trim();
              if (suppliedAlt) alt = suppliedAlt;
            }
          } catch {
            // Local file previews cannot fetch text sidecars; the generic alt remains available.
          }

          return { src, number, alt };
        }));

        const posters = accessiblePosters.map(({ src, number, alt }) => {
          const figure = document.createElement("figure");
          figure.className = "offer-poster";

          const image = document.createElement("img");
          image.src = src;
          image.width = 1200;
          image.height = 1800;
          image.loading = "lazy";
          image.decoding = "async";
          image.alt = alt;
          figure.append(image);
          return { figure, number };
        });

        for (const { figure, number } of posters) {
          const defaultCard = $(`[data-offer-slot="${number}"]`, group);
          if (defaultCard) {
            defaultCard.replaceWith(figure);
          } else {
            group.append(figure);
          }
        }
        status.textContent = `${discovered.length} current ${discovered.length === 1 ? "announcement" : "announcements"}.`;
      }

      let loopGroup = null;
      const updateMotion = () => {
        const groupWidth = group.getBoundingClientRect().width;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const widestCard = Math.max(0, ...Array.from(group.children, (card) => card.getBoundingClientRect().width));
        // Limit the visible width so consecutive copies of a card cannot appear together.
        const loopWidth = Math.floor(groupWidth + gap - widestCard);
        const canLoop = !motionPreference.matches && group.children.length > 1 && loopWidth > 0;

        if (canLoop) viewport.style.setProperty("--offers-loop-width", `${loopWidth}px`);

        if (canLoop && !loopGroup) {
          viewport.scrollLeft = 0;
          loopGroup = group.cloneNode(true);
          loopGroup.removeAttribute("data-offers-group");
          loopGroup.setAttribute("aria-hidden", "true");
          loopGroup.inert = true;
          $$("img", loopGroup).forEach((image) => image.setAttribute("alt", ""));
          track.append(loopGroup);
        } else if (!canLoop && loopGroup) {
          loopGroup.remove();
          loopGroup = null;
        }

        viewport.classList.toggle("is-looping", canLoop);
        motionToggle.hidden = !canLoop;
        if (!canLoop && groupWidth > viewport.clientWidth) {
          viewport.tabIndex = 0;
        } else {
          viewport.removeAttribute("tabindex");
        }
      };

      updateMotion();
      const observer = new ResizeObserver(updateMotion);
      observer.observe(viewport);
      observer.observe(group);
      motionPreference.addEventListener("change", updateMotion);
    };

    prepareOfferRail();
  }

  // Classroom story image reveals
  const beliefCards = $$('[data-belief-card]');
  if (beliefCards.length) {
    const setBeliefCardState = (card, expanded) => {
      const toggle = $('[data-belief-toggle]', card);
      const label = $('[data-belief-toggle-label]', toggle);
      card.classList.toggle('is-revealed', expanded);
      toggle.setAttribute('aria-expanded', String(expanded));
      label.textContent = expanded ? 'Close class moment' : 'See class moment';
    };

    beliefCards.forEach((card) => {
      const toggle = $('[data-belief-toggle]', card);
      toggle.addEventListener('click', () => {
        const willExpand = !card.classList.contains('is-revealed');
        if (willExpand) {
          beliefCards.forEach((other) => {
            if (other !== card) setBeliefCardState(other, false);
          });
        }
        setBeliefCardState(card, willExpand);
      });

      card.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !card.classList.contains('is-revealed')) return;
        setBeliefCardState(card, false);
        toggle.focus();
      });
    });
  }

  // Entry-level finder
  const finder = $("[data-finder]");
  const finderData = {
    foundation: {
      level: "Level 1",
      title: "Begin with Foundation Robotics",
      copy: "The 36-session Foundation level develops mechanisms, circuits, sensing, coding and safe testing through practical experiments.",
      path: "foundation",
    },
    advanced: {
      level: "Levels 2–4",
      title: "Request an Advanced readiness review",
      copy: "Eligible learners enter one continuous Advanced programme. WhyWorksLab then guides progression through Applied, Competition and Humanoid Engineering.",
      path: "advanced",
    },
  };

  let activatePathway = () => {};

  if (finder) {
    const options = $$('[data-level]', finder);
    const result = $("[data-finder-result]", finder);
    const resultLevel = $("[data-result-level]", result);
    const resultTitle = $("[data-result-title]", result);
    const resultCopy = $("[data-result-copy]", result);
    const resultLink = $("[data-result-link]", result);

    const selectEntryCategory = (option) => {
      options.forEach((item) => {
        const active = item === option;
        item.setAttribute("aria-checked", String(active));
        item.tabIndex = active ? 0 : -1;
      });
      const recommendation = finderData[option.dataset.level];
      resultLevel.textContent = recommendation.level;
      resultTitle.textContent = recommendation.title;
      resultCopy.textContent = recommendation.copy;
      resultLink.dataset.openPath = recommendation.path;
      result.hidden = false;
    };

    options.forEach((option, index) => {
      option.tabIndex = index === 0 ? 0 : -1;
      option.addEventListener("click", () => selectEntryCategory(option));
      option.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
        const next = (index + direction + options.length) % options.length;
        selectEntryCategory(options[next]);
        options[next].focus();
      });
    });

    resultLink.addEventListener("click", () => {
      window.setTimeout(() => activatePathway(resultLink.dataset.openPath), reduceMotion ? 0 : 250);
    });
  }

  // Course pathway tabs
  const pathTabs = $("[data-pathway-tabs]");
  const pathPanels = $$("[data-panel]");
  if (pathTabs) {
    const tabs = $$('[data-path]', pathTabs);
    activatePathway = (path) => {
      tabs.forEach((tab) => {
        const active = tab.dataset.path === path;
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      pathPanels.forEach((panel) => {
        const active = panel.dataset.panel === path;
        panel.hidden = !active;
        panel.classList.toggle("is-active", active);
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activatePathway(tab.dataset.path));
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
        const next = (index + direction + tabs.length) % tabs.length;
        activatePathway(tabs[next].dataset.path);
        tabs[next].focus();
      });
    });
    activatePathway("foundation");
  }

  // Teaching-method interactive log
  const methodSteps = $("[data-method-steps]");
  const methodDemo = $("[data-method-demo]");
  const methodData = {
    experience: {
      label: "Experience",
      title: "A sensor says the box is “near.”",
      copy: "What does near mean—and will the reading stay the same?",
      badge: "Question first",
      result: "How could we check?",
      measure: "?",
    },
    predict: {
      label: "Predict",
      title: "Choose a distance before measuring.",
      copy: "Each learner records a guess so different ideas remain visible.",
      badge: "My prediction",
      result: "20 cm",
      measure: "20?",
    },
    test: {
      label: "Test",
      title: "Compare the ruler and sensor.",
      copy: "Measure at 10, 20 and 30 cm, repeating each target three times.",
      badge: "Controlled trial",
      result: "3 readings × 3 distances",
      measure: "cm",
    },
    name: {
      label: "Name",
      title: "Now the word “calibration” has meaning.",
      copy: "The technical term connects to a difference the learner has already observed.",
      badge: "Concept unlocked",
      result: "Reference vs reading",
      measure: "±",
    },
    build: {
      label: "Build",
      title: "Give the robot a stop threshold.",
      copy: "Turn the measured idea into a rule the robot can apply.",
      badge: "Applied rule",
      result: "IF distance < 20 → STOP",
      measure: "20",
    },
    explain: {
      label: "Explain",
      title: "Show the evidence—and one limitation.",
      copy: "A visible result, failed reading and useful revision complete the cycle.",
      badge: "Exit evidence",
      result: "Claim matches data",
      measure: "✓",
    },
  };

  if (methodSteps && methodDemo) {
    const stepItems = $$('[data-method]', methodSteps);
    const label = $("[data-demo-label]", methodDemo);
    const title = $("[data-demo-title]", methodDemo);
    const copy = $("[data-demo-copy]", methodDemo);
    const badge = $("[data-demo-result] span", methodDemo);
    const result = $("[data-demo-result] strong", methodDemo);
    const measure = $(".measure-line span", methodDemo);
    const card = $(".demo-card", methodDemo);

    const updateMethod = (key) => {
      const data = methodData[key];
      stepItems.forEach((item) => item.classList.toggle("is-active", item.dataset.method === key));
      label.textContent = data.label;
      title.textContent = data.title;
      copy.textContent = data.copy;
      badge.textContent = data.badge;
      result.textContent = data.result;
      measure.textContent = data.measure;
      card.animate?.(
        [{ opacity: 0.65, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: reduceMotion ? 1 : 260, easing: "ease-out" }
      );
    };

    stepItems.forEach((item) => {
      item.tabIndex = 0;
      item.setAttribute("role", "button");
      item.addEventListener("click", () => updateMethod(item.dataset.method));
      item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          updateMethod(item.dataset.method);
        }
      });
    });
  }

  // Curriculum data and filter
  const modules = [
    { n: 1, level: "foundation", name: "Discovering what robots are", sessions: "01–03" },
    { n: 2, level: "foundation", name: "Movement and mechanical intuition", sessions: "04–06" },
    { n: 3, level: "foundation", name: "Electricity, switches and motors", sessions: "07–09" },
    { n: 4, level: "foundation", name: "Sensors and measurement", sessions: "10–12" },
    { n: 5, level: "foundation", name: "Thinking in rules and sequences", sessions: "13–15" },
    { n: 6, level: "foundation", name: "Physical-to-digital coding", sessions: "16–18" },
    { n: 7, level: "foundation", name: "Building a reliable robot body", sessions: "19–21" },
    { n: 8, level: "foundation", name: "Feedback, navigation and debugging", sessions: "22–24" },
    { n: 9, level: "foundation", name: "Robots solving human problems", sessions: "25–27" },
    { n: 10, level: "foundation", name: "Sensing limitations, data and responsibility", sessions: "28–30" },
    { n: 11, level: "foundation", name: "Engineering design and integration", sessions: "31–33" },
    { n: 12, level: "foundation", name: "Testing, communication and showcase", sessions: "34–36" },
    { n: 13, level: "applied", name: "Engineering Lab and Instruments", sessions: "37–42" },
    { n: 14, level: "applied", name: "Embedded Programming and Reliability", sessions: "43–48" },
    { n: 15, level: "applied", name: "Mobile Robotics and Feedback Control", sessions: "49–54" },
    { n: 16, level: "applied", name: "Mechanical Design, CAD and Integration", sessions: "55–60" },
    { n: 17, level: "competition", name: "Line-Following Competition Engineering", sessions: "61–66" },
    { n: 18, level: "competition", name: "Maze Solving and Search Algorithms", sessions: "67–72" },
    { n: 19, level: "competition", name: "Autonomy and Arena Strategy", sessions: "73–78" },
    { n: 20, level: "competition", name: "Competition Team and Tournament Readiness", sessions: "79–84" },
    { n: 21, level: "humanoid", name: "Humanoid Anatomy, Degrees of Freedom and Structure", sessions: "85–90" },
    { n: 22, level: "humanoid", name: "Actuation, Power and Joint Safety", sessions: "91–96" },
    { n: 23, level: "humanoid", name: "Kinematics and Motion Planning", sessions: "97–102" },
    { n: 24, level: "humanoid", name: "Sensing, Static Balance and Recovery", sessions: "103–108" },
    { n: 25, level: "humanoid", name: "Walking Gaits and Biped Trials", sessions: "109–114" },
    { n: 26, level: "humanoid", name: "Humanoid Perception, Integration and Showcase", sessions: "115–120" },
  ];

  const levelLabels = {
    foundation: "Foundation · Level 1",
    applied: "Advanced · Phase 1 · Applied",
    competition: "Advanced · Phase 2 · Competition",
    humanoid: "Advanced · Phase 3 · Humanoid",
  };

  const moduleList = $("[data-module-list]");
  const curriculumFilter = $("[data-curriculum-filter]");
  if (moduleList && curriculumFilter) {
    const fragment = document.createDocumentFragment();
    modules.forEach((module) => {
      const item = document.createElement("article");
      item.className = "module-item";
      item.dataset.level = module.level;
      item.innerHTML = `
        <span class="module-number">M${String(module.n).padStart(2, "0")}</span>
        <div class="module-main"><span>${levelLabels[module.level]}</span><h3>${module.name}</h3></div>
        <span class="module-sessions">Sessions ${module.sessions}</span>`;
      fragment.appendChild(item);
    });
    moduleList.appendChild(fragment);

    const filterButtons = $$('[data-filter]', curriculumFilter);
    const applyCurriculumFilter = (filter) => {
      filterButtons.forEach((item) => {
        const active = item.dataset.filter === filter;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
      });
      $$(".module-item", moduleList).forEach((item) => {
        const visible = filter === "advanced"
          ? item.dataset.level !== "foundation"
          : item.dataset.level === filter;
        item.hidden = !visible;
      });
    };
    filterButtons.forEach((button, index) => {
      button.addEventListener("click", () => applyCurriculumFilter(button.dataset.filter));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
        const next = (index + direction + filterButtons.length) % filterButtons.length;
        applyCurriculumFilter(filterButtons[next].dataset.filter);
        filterButtons[next].focus();
      });
    });
    applyCurriculumFilter("foundation");
  }

  // FAQ accordion
  const faqList = $("[data-faq-list]");
  if (faqList) {
    $$(".faq-item", faqList).forEach((item) => {
      const button = $("button", item);
      const answer = $(".faq-answer", item);
      button.addEventListener("click", () => {
        const willOpen = !item.classList.contains("is-open");
        $$(".faq-item", faqList).forEach((other) => {
          other.classList.remove("is-open");
          $("button", other).setAttribute("aria-expanded", "false");
          $(".faq-answer", other).hidden = true;
        });
        if (willOpen) {
          item.classList.add("is-open");
          button.setAttribute("aria-expanded", "true");
          answer.hidden = false;
        }
      });
    });
  }

  // Local enquiry builder with an explicit WhatsApp hand-off
  const enquiryForm = $("[data-enquiry-form]");
  if (enquiryForm) {
    const output = $("[data-enquiry-output]", enquiryForm);
    const outputText = $("[data-enquiry-text]", enquiryForm);
    const copyButton = $("[data-copy-enquiry]", enquiryForm);
    const copyStatus = $("[data-copy-status]", enquiryForm);
    const sendWhatsApp = $("[data-send-whatsapp]", enquiryForm);
    const whatsAppNumber = "917904562225";
    let preparedText = "";

    const entryContext = (category) => category === "Advanced readiness review"
      ? "We understand that Applied, Competition and Humanoid are sequential internal phases within Advanced, and that WhyWorksLab decides progression after practical evidence and safety checks."
      : "We understand that Foundation teaching is adapted to the learner's current experience and readiness.";

    enquiryForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(enquiryForm);
      const role = formData.get("role");
      const stage = formData.get("stage");
      const category = formData.get("category");
      const mode = formData.get("mode");
      preparedText = `Hello WhyWorksLab, I am enquiring as a ${String(role).toLowerCase()} for a learner/team with ${String(stage).toLowerCase()}. We would like to discuss ${category} and prefer ${String(mode).toLowerCase()}. ${entryContext(category)} Please share the available batch, fees, schedule, hardware or kit requirements, the entry process, and what the first hands-on learning experience will involve.`;
      outputText.textContent = preparedText;
      sendWhatsApp.href = `https://wa.me/${whatsAppNumber}?text=${encodeURIComponent(preparedText)}`;
      output.hidden = false;
      copyStatus.textContent = "";
      output.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    });

    copyButton.addEventListener("click", async () => {
      if (!preparedText) return;
      try {
        await navigator.clipboard.writeText(preparedText);
        copyStatus.textContent = "Copied. You can paste it into WhatsApp or another message.";
      } catch {
        const textArea = document.createElement("textarea");
        textArea.value = preparedText;
        textArea.setAttribute("readonly", "");
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
        copyStatus.textContent = "Copied. You can paste it into WhatsApp or another message.";
      }
    });
  }

  const year = $("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();

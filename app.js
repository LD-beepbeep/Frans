(() => {
  const verbs = window.FRENCH_VERBS;
  const persons = ["je", "tu", "il", "nous", "vous", "ils"];
  const personLabels = ["je", "tu", "il / elle", "nous", "vous", "ils / elles"];
  const endings = {
    imperfect: ["ais", "ais", "ait", "ions", "iez", "aient"],
    future: ["ai", "as", "a", "ons", "ez", "ont"],
    conditional: ["ais", "ais", "ait", "ions", "iez", "aient"],
  };
  const tenses = [
    { id: "present", label: "Indicatif · présent", short: "présent" },
    { id: "compound", label: "Indicatif · passé composé", short: "passé composé" },
    { id: "imperfect", label: "Indicatif · imparfait", short: "imparfait" },
    { id: "pluperfect", label: "Indicatif · plus-que-parfait", short: "plus-que-parfait" },
    { id: "future", label: "Indicatif · futur simple", short: "futur simple" },
    { id: "conditional", label: "Conditionnel · présent", short: "conditionnel présent" },
    { id: "conditionalPast", label: "Conditionnel · passé", short: "conditionnel passé" },
    { id: "pastHistoric", label: "Extra · passé simple (naître)", short: "passé simple" },
    { id: "imperative", label: "Impératif · présent", short: "impératif présent" },
    { id: "presentParticiple", label: "Participe · présent", short: "participe présent" },
    { id: "pastParticiple", label: "Participe · passé", short: "participe passé" },
    { id: "infinitive", label: "Infinitif · présent", short: "infinitif présent" },
    { id: "infinitivePast", label: "Infinitif · passé", short: "infinitif passé" },
  ];
  const compoundMap = {
    compound: "present",
    pluperfect: "imperfect",
    conditionalPast: "conditional",
  };
  const presentParticiples = { être: "étant", avoir: "ayant", manger: "mangeant", savoir: "sachant" };
  const irregularImperatives = {
    être: ["", "sois", "", "soyons", "soyez", ""],
    avoir: ["", "aie", "", "ayons", "ayez", ""],
    savoir: ["", "sache", "", "sachons", "sachez", ""],
    vouloir: ["", "veuille", "", "veuillons", "veuillez", ""],
  };
  const verbByName = new Map(verbs.map((verb) => [verb.infinitive, verb]));
  const mainVerbCount = 54;
  const storageKey = "verbe-study-v1";
  const today = new Date().toLocaleDateString("sv-SE");
  const tips = [
    "Actief ophalen uit je geheugen werkt beter dan alleen herlezen. Denk eerst, draai de kaart daarna om.",
    "Zeg het antwoord hardop. Door te spreken én te horen, leg je sterkere geheugensporen aan.",
    "Verdeel je aandacht: oefen eerst de vorm, en controleer daarna pas de regel erachter.",
    "Een fout is nuttige feedback. Herhaal een lastige vorm straks nog eens in plaats van alleen door te lezen.",
  ];

  const ui = {
    tenseFilter: document.querySelector("#tense-filter"),
    tenseFilterControl: document.querySelector("#tense-filter-control"),
    translationDirection: document.querySelector("#translation-direction"),
    translationDirectionControl: document.querySelector("#translation-direction-control"),
    verbFilter: document.querySelector("#verb-filter"),
    tenseName: document.querySelector("#tense-name"),
    cardCount: document.querySelector("#card-count"),
    promptVerb: document.querySelector("#prompt-verb"),
    promptMeaning: document.querySelector("#prompt-meaning"),
    subjectChip: document.querySelector("#subject-chip"),
    answerInstruction: document.querySelector("#answer-instruction"),
    placeholder: document.querySelector("#answer-placeholder"),
    placeholderText: document.querySelector("#placeholder-text"),
    answerResult: document.querySelector("#answer-result"),
    resultLabel: document.querySelector("#result-label"),
    resultForm: document.querySelector("#result-form"),
    resultFeedback: document.querySelector("#result-feedback"),
    answerForm: document.querySelector("#answer-form"),
    answerInput: document.querySelector("#answer-input"),
    choiceList: document.querySelector("#choice-list"),
    cardActions: document.querySelector("#card-actions"),
    resultActions: document.querySelector("#result-actions"),
    revealButton: document.querySelector("#reveal-button"),
    againButton: document.querySelector("#again-button"),
    knewButton: document.querySelector("#knew-button"),
    nextButton: document.querySelector("#next-button"),
    sessionCaption: document.querySelector("#session-caption"),
    goalLabel: document.querySelector("#goal-label"),
    goalProgress: document.querySelector("#goal-progress"),
    goalProgressFill: document.querySelector("#goal-progress-fill"),
    todayCorrect: document.querySelector("#today-correct"),
    todayTotal: document.querySelector("#today-total"),
    comboCount: document.querySelector("#combo-count"),
    comboBest: document.querySelector("#combo-best"),
    streakCard: document.querySelector(".streak-card"),
    learnedCount: document.querySelector("#learned-count"),
    reviewCount: document.querySelector("#review-count"),
    learnedFill: document.querySelector("#learned-fill"),
    verbTotal: document.querySelector("#verb-total"),
    verbList: document.querySelector("#verb-list"),
    listToggle: document.querySelector("#list-toggle"),
    toast: document.querySelector("#toast"),
    tipText: document.querySelector("#tip-text"),
  };

  let state = readProgress();
  let mode = "card";
  let questionNumber = 0;
  let currentQuestion;
  let revealed = false;
  let graded = false;
  let lastQuestionKey = "";
  let toastTimer;
  let soundEnabled = false;
  let audioContext;

  function readProgress() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
      console.warn("Voortgang kon niet worden gelezen.", error);
      window.setTimeout(() => showToast("Je opgeslagen voortgang kon niet worden gelezen."), 0);
    }
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
    const sameDay = saved.day === today;
    return {
      day: today,
      goal: Number.isInteger(saved.goal) && saved.goal >= 10 && saved.goal <= 100 ? saved.goal : 40,
      todayTotal: sameDay && Number.isInteger(saved.todayTotal) ? saved.todayTotal : 0,
      todayCorrect: sameDay && Number.isInteger(saved.todayCorrect) ? saved.todayCorrect : 0,
      todayStreak: sameDay && Number.isInteger(saved.todayStreak) ? saved.todayStreak : 0,
      bestStreak: Number.isInteger(saved.bestStreak) ? saved.bestStreak : 0,
      results: saved.results && typeof saved.results === "object" && !Array.isArray(saved.results) ? saved.results : {},
    };
  }

  function saveProgress() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (error) {
      console.error("Voortgang kon niet worden opgeslagen.", error);
      showToast("Voortgang kan niet worden opgeslagen in deze browser.");
    }
  }

  function showToast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => ui.toast.classList.remove("is-visible"), 2400);
  }

  function normalize(value) {
    return String(value)
      .toLocaleLowerCase("fr")
      .replace(/[’‘]/g, "'")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9']/g, "")
      .trim();
  }

  function pronounFor(index) {
    return ["me", "te", "se", "nous", "vous", "se"][index];
  }

  function attachReflexive(verb, form, person) {
    if (!verb.reflexive || !form) return form;
    const pronoun = pronounFor(person);
    if (form.startsWith("h") || /^[aeiouàâäéèêëîïôöùûü]/i.test(form)) {
      return `${pronoun === "me" ? "m" : pronoun === "te" ? "t" : pronoun === "se" ? "s" : pronoun}'${form}`;
    }
    return `${pronoun} ${form}`;
  }

  function getSimpleForm(verb, tenseId, person) {
    if (tenseId === "present") return attachReflexive(verb, verb.present[person], person);
    if (tenseId === "imperfect") return attachReflexive(verb, `${verb.imperfect}${endings.imperfect[person]}`, person);
    if (tenseId === "future") return attachReflexive(verb, `${verb.future}${endings.future[person]}`, person);
    if (tenseId === "conditional") return attachReflexive(verb, `${verb.future}${endings.conditional[person]}`, person);
    return "";
  }

  function pastParticiple(verb, person, feminine = false) {
    let form = verb.past;
    const agrees = verb.auxiliary === "être" || verb.reflexive;
    if (!agrees) return form;
    if (person >= 3) form += "s";
    if (feminine) form += "e";
    return form;
  }

  function compoundForm(verb, tenseId, person) {
    const auxiliaryName = verb.reflexive ? "être" : verb.auxiliary;
    const auxiliary = verbByName.get(auxiliaryName);
    const auxiliaryForm = getSimpleForm(auxiliary, compoundMap[tenseId], person);
    const participle = pastParticiple(verb, person);
    const reflexive = verb.reflexive
      ? attachReflexive({ reflexive: true }, auxiliaryForm, person)
      : auxiliaryForm;
    return `${reflexive} ${participle}`;
  }

  function getImperative(verb, person) {
    if (verb.impersonal) return "";
    if (irregularImperatives[verb.infinitive]) return irregularImperatives[verb.infinitive][person];
    if (verb.infinitive === "pouvoir") return "";
    let form = verb.present[person];
    const baseInfinitive = verb.infinitive.replace(/^s['’]/, "");
    if (person === 1 && (baseInfinitive.endsWith("er") || verb.infinitive === "aller")) form = form.replace(/s$/, "");
    if (!verb.reflexive) return form;
    const suffix = ["", "-toi", "", "-nous", "-vous", ""][person];
    return `${form}${suffix}`;
  }

  function getForm(verb, tenseId, person) {
    if (tenseId === "pastHistoric") return "naquit";
    if (tenseId === "imperative") return getImperative(verb, person);
    if (tenseId === "presentParticiple") {
      const participle = presentParticiples[verb.infinitive] || `${verb.imperfect}ant`;
      return verb.reflexive ? attachReflexive(verb, participle, 5) : participle;
    }
    if (tenseId === "pastParticiple") return verb.past;
    if (tenseId === "infinitive") return verb.infinitive;
    if (tenseId === "infinitivePast") {
      const auxiliary = verb.reflexive ? "être" : verb.auxiliary;
      const reflexive = verb.reflexive ? "s’" : "";
      return `${reflexive}${auxiliary} ${verb.past}`;
    }
    if (compoundMap[tenseId]) return compoundForm(verb, tenseId, person);
    return getSimpleForm(verb, tenseId, person);
  }

  function feminineAnswer(verb, tenseId, person, answer) {
    if (!answer || !compoundMap[tenseId] || !(verb.reflexive || verb.auxiliary === "être")) return "";
    const feminineParticiple = pastParticiple(verb, person, true);
    const masculineParticiple = pastParticiple(verb, person);
    return answer.replace(masculineParticiple, feminineParticiple);
  }

  function displayAnswer(verb, tenseId, person, answer) {
    const feminine = feminineAnswer(verb, tenseId, person, answer);
    if (!feminine || feminine === answer) return answer;
    const masculineParticiple = pastParticiple(verb, person);
    const feminineParticiple = pastParticiple(verb, person, true);
    const notation = person >= 3
      ? `${masculineParticiple} / ${feminineParticiple}`
      : `${masculineParticiple}(${feminineParticiple.slice(masculineParticiple.length)})`;
    return answer.replace(masculineParticiple, notation);
  }

  function validTenses(verb) {
    return tenses.filter((tense) => {
      if (tense.id === "pastHistoric") return verb.infinitive === "naître";
      if (tense.id === "imperative") return !verb.impersonal && verb.infinitive !== "pouvoir";
      return true;
    });
  }

  function validPersons(verb, tenseId) {
    if (tenseId === "pastHistoric") return [2];
    if (["presentParticiple", "pastParticiple", "infinitive", "infinitivePast"].includes(tenseId)) return [0];
    if (tenseId === "imperative") return [1, 3, 4];
    if (verb.impersonal) return [2];
    return [0, 1, 2, 3, 4, 5];
  }

  function verbPool() {
    const filter = ui.verbFilter.value;
    if (filter === "listed") return verbs.slice(0, mainVerbCount);
    if (filter === "extra") return verbs.slice(mainVerbCount);
    if (filter.startsWith("verb:")) {
      const selectedVerb = verbByName.get(filter.slice(5));
      return selectedVerb ? [selectedVerb] : [];
    }
    if (filter === "difficult") {
      const difficult = verbs.filter((verb) => (state.results[verb.infinitive]?.wrong || 0) > 0);
      return difficult.length ? difficult : verbs;
    }
    return verbs;
  }

  function chooseQuestion() {
    const pool = verbPool();
    if (mode === "translate") {
      const direction = ui.translationDirection.value;
      const tense = {
        id: "translation",
        label: direction === "nl-fr" ? "Vertaling · Nederlands → Frans" : "Vertaling · Frans → Nederlands",
      };
      return selectQuestion(pool.map((verb) => {
        const accepted = direction === "nl-fr" ? [verb.infinitive] : verb.meaning.split(/\s*;\s*/);
        return {
          verb,
          tense,
          person: 0,
          answer: accepted[0],
          accepted,
          key: `${verb.infinitive}|translation|${direction}`,
        };
      }));
    }

    let candidates = [];
    for (const verb of pool) {
      const availableTenses = ui.tenseFilter.value === "all"
        ? validTenses(verb)
        : validTenses(verb).filter((tense) => tense.id === ui.tenseFilter.value);
      for (const tense of availableTenses) {
        for (const person of validPersons(verb, tense.id)) {
          const answer = getForm(verb, tense.id, person);
          if (!answer) continue;
          const key = `${verb.infinitive}|${tense.id}|${person}`;
          candidates.push({ verb, tense, person, answer, key });
        }
      }
    }
    return selectQuestion(candidates);
  }

  function selectQuestion(candidates) {
    if (!candidates.length) return null;
    if (candidates.length > 1) {
      const notRecent = candidates.filter((item) => item.key !== lastQuestionKey);
      if (notRecent.length) candidates = notRecent;
    }
    const weights = candidates.map(({ verb }) => 1 + Math.min(state.results[verb.infinitive]?.wrong || 0, 4));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let position = Math.random() * total;
    let selected = candidates[0];
    for (let index = 0; index < candidates.length; index += 1) {
      position -= weights[index];
      if (position <= 0) {
        selected = candidates[index];
        break;
      }
    }
    lastQuestionKey = selected.key;
    return selected;
  }

  function initFilters() {
    for (const tense of tenses) {
      const option = document.createElement("option");
      option.value = tense.id;
      option.textContent = tense.label;
      ui.tenseFilter.append(option);
    }
    [
      { label: "Uit je lijst", items: verbs.slice(0, mainVerbCount) },
      { label: "Extra uitzonderingen", items: verbs.slice(mainVerbCount) },
    ].forEach(({ label, items }) => {
      const group = document.createElement("optgroup");
      group.label = label;
      items.forEach((verb) => {
        const option = document.createElement("option");
        option.value = `verb:${verb.infinitive}`;
        option.textContent = `${verb.infinitive} — ${verb.meaning}`;
        group.append(option);
      });
      ui.verbFilter.append(group);
    });
  }

  function setMode(newMode) {
    mode = newMode;
    document.querySelectorAll(".mode-tab").forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    ui.answerForm.classList.toggle("is-hidden", mode !== "type" && mode !== "translate");
    ui.choiceList.classList.toggle("is-hidden", mode !== "choice");
    ui.placeholder.classList.toggle("is-hidden", mode !== "card");
    ui.cardActions.classList.toggle("is-hidden", mode !== "card");
    ui.resultActions.classList.toggle("is-hidden", mode !== "card" || !revealed);
    ui.answerResult.classList.toggle("is-hidden", mode !== "card" || !revealed);
    ui.tenseFilterControl.classList.toggle("is-hidden", mode === "translate");
    ui.translationDirectionControl.classList.toggle("is-hidden", mode !== "translate");
    ui.sessionCaption.textContent = {
      card: "Haal het antwoord op en draai de kaart om.",
      type: "Typ de vervoeging uit je hoofd. Accenten zijn niet nodig.",
      choice: "Kies de juiste vervoeging uit vier opties.",
      translate: ui.translationDirection.value === "nl-fr"
        ? "Vertaal de Nederlandse betekenis naar het Franse infinitief."
        : "Typ de Nederlandse betekenis van het Franse werkwoord.",
    }[mode];
    if (mode === "type" || mode === "translate") window.setTimeout(() => ui.answerInput.focus(), 0);
  }

  function renderQuestion() {
    currentQuestion = chooseQuestion();
    questionNumber += 1;
    revealed = false;
    graded = false;
    if (!currentQuestion) {
      const selectedVerb = verbPool()[0];
      ui.promptVerb.textContent = selectedVerb?.infinitive || "Geen kaarten";
      ui.promptMeaning.textContent = "Kies een andere tijd of werkwoord.";
      ui.tenseName.textContent = "GEEN VORM BESCHIKBAAR";
      ui.cardCount.textContent = "—";
      ui.subjectChip.classList.add("is-hidden");
      ui.answerInstruction.textContent = "Deze vorm bestaat niet";
      ui.placeholderText.textContent = "Deze tijd wordt niet gebruikt voor dit werkwoord. Kies een andere tijd of werkwoord.";
      ui.placeholder.classList.remove("is-hidden");
      ui.answerResult.classList.add("is-hidden");
      ui.answerForm.classList.add("is-hidden");
      ui.choiceList.classList.add("is-hidden");
      ui.cardActions.classList.add("is-hidden");
      ui.resultActions.classList.add("is-hidden");
      ui.sessionCaption.textContent = "Geen vervoeging beschikbaar voor deze selectie.";
      showToast("Geen kaarten gevonden voor deze selectie.");
      return;
    }
    ui.placeholderText.textContent = "Neem even de tijd om het antwoord op te halen.";
    const { verb, tense, person } = currentQuestion;
    const translating = mode === "translate";
    const direction = ui.translationDirection.value;
    ui.tenseName.textContent = tense.label.toLocaleUpperCase("fr");
    ui.cardCount.textContent = `KAART ${String(questionNumber).padStart(2, "0")}`;
    ui.promptVerb.textContent = translating && direction === "nl-fr" ? verb.meaning : verb.infinitive;
    ui.promptMeaning.textContent = translating
      ? direction === "nl-fr" ? "Typ het Franse infinitief" : "Typ de Nederlandse betekenis"
      : verb.meaning;
    ui.subjectChip.textContent = translating
      ? direction === "nl-fr" ? "NL → FR" : "FR → NL"
      : tense.id === "presentParticiple"
        ? "en"
        : tense.id === "pastParticiple"
          ? "—"
          : tense.id === "pastHistoric"
            ? "il"
            : verb.impersonal
              ? "il"
              : personLabels[person];
    ui.subjectChip.classList.toggle("is-hidden", !translating && ["presentParticiple", "pastParticiple", "infinitive", "infinitivePast"].includes(tense.id));
    ui.answerInstruction.textContent = translating
      ? "Wat is de vertaling?"
      : tense.id === "imperative" ? "Geef de opdracht" : tense.id === "presentParticiple" ? "Wat is het participe présent?" : tense.id === "pastParticiple" ? "Wat is het participe passé?" : "Hoe vervoeg je dit?";
    ui.answerInput.placeholder = translating
      ? direction === "nl-fr" ? "Typ het Franse infinitief…" : "Typ de Nederlandse vertaling…"
      : "Typ de vervoeging…";
    ui.placeholder.classList.toggle("is-hidden", mode !== "card");
    ui.answerResult.classList.add("is-hidden");
    ui.resultFeedback.textContent = "";
    ui.resultFeedback.className = "result-feedback";
    ui.resultLabel.textContent = "HET ANTWOORD";
    ui.cardActions.classList.toggle("is-hidden", mode !== "card");
    ui.resultActions.classList.add("is-hidden");
    ui.againButton.classList.remove("is-hidden");
    ui.knewButton.classList.remove("is-hidden");
    ui.nextButton.textContent = "Volgende →";
    ui.nextButton.setAttribute("aria-label", "Volgende kaart");
    ui.answerInput.value = "";
    ui.answerInput.disabled = false;
    ui.answerForm.classList.toggle("is-hidden", mode !== "type" && mode !== "translate");
    ui.choiceList.classList.toggle("is-hidden", mode !== "choice");
    if (mode === "type" || mode === "translate") window.setTimeout(() => ui.answerInput.focus(), 0);
    if (mode === "choice") makeChoices();
  }

  function makeChoices() {
    if (!currentQuestion) return;
    ui.choiceList.replaceChildren();
    const answerKey = normalize(currentQuestion.answer);
    const distractors = [];
    const available = verbs;
    const randomPool = available.filter((verb) => verb !== currentQuestion.verb);
    while (distractors.length < 3 && randomPool.length) {
      const verb = randomPool[Math.floor(Math.random() * randomPool.length)];
      const answer = getForm(verb, currentQuestion.tense.id, currentQuestion.person);
      const key = normalize(answer);
      if (answer && key !== answerKey && !distractors.some((entry) => normalize(entry.answer) === key)) {
        distractors.push({ answer, correct: false });
      } else {
        randomPool.splice(randomPool.indexOf(verb), 1);
      }
    }
    const options = [{ answer: currentQuestion.answer, correct: true }, ...distractors];
    options.sort(() => Math.random() - 0.5);
    options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice-option";
      button.textContent = displayAnswer(currentQuestion.verb, currentQuestion.tense.id, currentQuestion.person, option.answer);
      button.addEventListener("click", () => submitChoice(button, option.correct));
      ui.choiceList.append(button);
    });
  }

  function revealAnswer() {
    if (!currentQuestion || mode !== "card" || revealed) return;
    revealed = true;
    ui.placeholder.classList.add("is-hidden");
    ui.answerResult.classList.remove("is-hidden");
    ui.resultForm.textContent = displayAnswer(currentQuestion.verb, currentQuestion.tense.id, currentQuestion.person, currentQuestion.answer);
    ui.resultActions.classList.remove("is-hidden");
    ui.cardActions.classList.add("is-hidden");
  }

  function recordAnswer(correct) {
    if (graded || !currentQuestion) return;
    graded = true;
    const name = currentQuestion.verb.infinitive;
    const result = state.results[name] || { correct: 0, wrong: 0, streak: 0 };
    result.correct += correct ? 1 : 0;
    result.wrong += correct ? 0 : 1;
    result.streak = correct ? result.streak + 1 : 0;
    state.results[name] = result;
    state.todayTotal += 1;
    state.todayStreak = correct ? state.todayStreak + 1 : 0;
    state.bestStreak = Math.max(state.bestStreak, state.todayStreak);
    if (correct) state.todayCorrect += 1;
    saveProgress();
    updateProgress();
    if (correct && [3, 5, 10].includes(state.todayStreak)) {
      showToast(`${state.todayStreak} goed op rij! Lekker bezig.`);
    }
    if (soundEnabled) playFeedbackTone(correct);
  }

  function playFeedbackTone(correct) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = correct ? 660 : 240;
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.17);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.18);
  }

  function gradeTypedAnswer() {
    if (!currentQuestion || graded) return;
    const typed = ui.answerInput.value;
    if (!typed.trim()) {
      showToast("Typ eerst je antwoord.");
      ui.answerInput.focus();
      return;
    }
    const feminine = feminineAnswer(currentQuestion.verb, currentQuestion.tense.id, currentQuestion.person, currentQuestion.answer);
    const acceptedAnswers = currentQuestion.accepted || [currentQuestion.answer, feminine].filter(Boolean);
    const correct = acceptedAnswers.some((answer) => normalize(typed) === normalize(answer));
    recordAnswer(correct);
    ui.resultForm.textContent = displayAnswer(currentQuestion.verb, currentQuestion.tense.id, currentQuestion.person, currentQuestion.answer);
    ui.resultLabel.textContent = correct ? "GOED GEDAAN" : "JUISTE ANTWOORD";
    ui.resultFeedback.textContent = correct ? "Precies goed." : `Jouw antwoord: ${typed.trim()}`;
    ui.resultFeedback.className = `result-feedback ${correct ? "is-correct" : "is-wrong"}`;
    ui.answerResult.classList.remove("is-hidden");
    ui.answerForm.classList.add("is-hidden");
    ui.resultActions.classList.remove("is-hidden");
    ui.againButton.classList.add("is-hidden");
    ui.knewButton.classList.add("is-hidden");
    ui.nextButton.textContent = "Volgende →";
    ui.nextButton.setAttribute("aria-label", "Volgende kaart");
  }

  function submitChoice(button, correct) {
    if (graded || !currentQuestion) return;
    recordAnswer(correct);
    [...ui.choiceList.children].forEach((option) => {
      option.disabled = true;
      const isAnswer = normalize(option.textContent) === normalize(displayAnswer(
        currentQuestion.verb,
        currentQuestion.tense.id,
        currentQuestion.person,
        currentQuestion.answer,
      ));
      if (isAnswer) option.classList.add("is-right");
    });
    if (!correct) button.classList.add("is-wrong");
    ui.resultForm.textContent = displayAnswer(currentQuestion.verb, currentQuestion.tense.id, currentQuestion.person, currentQuestion.answer);
    ui.resultLabel.textContent = correct ? "GOED GEKOZEN" : "JUISTE ANTWOORD";
    ui.resultFeedback.textContent = correct ? "Precies goed." : "Geen probleem, deze vorm komt later terug.";
    ui.resultFeedback.className = `result-feedback ${correct ? "is-correct" : "is-wrong"}`;
    ui.answerResult.classList.remove("is-hidden");
    ui.resultActions.classList.remove("is-hidden");
    ui.againButton.classList.add("is-hidden");
    ui.knewButton.classList.add("is-hidden");
    ui.cardActions.classList.add("is-hidden");
  }

  function updateProgress() {
    const learned = verbs.slice(0, mainVerbCount).filter((verb) => (state.results[verb.infinitive]?.streak || 0) >= 2).length;
    const goalPercent = Math.min(100, (state.todayTotal / state.goal) * 100);
    ui.goalLabel.innerHTML = `${state.todayTotal} <span>/ ${state.goal} kaarten</span>`;
    ui.goalProgress.setAttribute("aria-valuemax", String(state.goal));
    ui.goalProgress.setAttribute("aria-valuenow", String(Math.min(state.todayTotal, state.goal)));
    ui.goalProgressFill.style.width = `${goalPercent}%`;
    ui.todayCorrect.textContent = state.todayCorrect;
    ui.todayTotal.textContent = state.todayTotal;
    ui.comboCount.textContent = state.todayStreak;
    ui.comboBest.textContent = `beste: ${state.bestStreak}`;
    ui.streakCard.classList.toggle("has-combo", state.todayStreak >= 3);
    ui.learnedCount.textContent = learned;
    ui.reviewCount.textContent = mainVerbCount - learned;
    ui.learnedFill.style.width = `${(learned / mainVerbCount) * 100}%`;
    ui.verbTotal.textContent = mainVerbCount;
    renderVerbList();
  }

  function renderVerbList() {
    ui.verbList.replaceChildren();
    verbs.slice(0, mainVerbCount).forEach((verb) => {
      const learned = (state.results[verb.infinitive]?.streak || 0) >= 2;
      const row = document.createElement("div");
      row.className = "verb-item";
      const text = document.createElement("div");
      text.className = "verb-item-text";
      const name = document.createElement("div");
      name.className = "verb-item-name";
      name.textContent = verb.infinitive;
      const meaning = document.createElement("div");
      meaning.className = "verb-item-meaning";
      meaning.textContent = verb.meaning;
      const stateDot = document.createElement("span");
      stateDot.className = `verb-item-state${learned ? " is-learned" : ""}`;
      stateDot.setAttribute("aria-label", learned ? "paraat" : "te oefenen");
      text.append(name, meaning);
      row.append(text, stateDot);
      ui.verbList.append(row);
    });
  }

  function addEventListeners() {
    document.querySelectorAll(".mode-tab").forEach((tab) => tab.addEventListener("click", () => {
      setMode(tab.dataset.mode);
      renderQuestion();
    }));
    ui.tenseFilter.addEventListener("change", renderQuestion);
    ui.verbFilter.addEventListener("change", renderQuestion);
    ui.translationDirection.addEventListener("change", () => {
      if (mode === "translate") {
        ui.sessionCaption.textContent = ui.translationDirection.value === "nl-fr"
          ? "Vertaal de Nederlandse betekenis naar het Franse infinitief."
          : "Typ de Nederlandse betekenis van het Franse werkwoord.";
      }
      renderQuestion();
    });
    document.querySelector("#shuffle-button").addEventListener("click", () => {
      renderQuestion();
      showToast("Nieuwe kaart gekozen.");
    });
    ui.revealButton.addEventListener("click", revealAnswer);
    ui.answerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      gradeTypedAnswer();
    });
    ui.againButton.addEventListener("click", () => {
      recordAnswer(false);
      nextQuestion();
    });
    ui.knewButton.addEventListener("click", () => {
      recordAnswer(true);
      nextQuestion();
    });
    ui.nextButton.addEventListener("click", nextQuestion);
    ui.listToggle.addEventListener("click", () => {
      const expanded = ui.listToggle.getAttribute("aria-expanded") === "true";
      ui.listToggle.setAttribute("aria-expanded", String(!expanded));
      ui.listToggle.setAttribute("aria-label", expanded ? "Toon werkwoordenlijst" : "Verberg werkwoordenlijst");
      ui.verbList.classList.toggle("is-hidden", expanded);
    });
    document.querySelector("#goal-button").addEventListener("click", () => {
      const input = window.prompt("Hoeveel kaarten wil je vandaag oefenen? Kies een getal tussen 10 en 100.", String(state.goal));
      if (input === null) return;
      const goal = Number(input);
      if (!Number.isInteger(goal) || goal < 10 || goal > 100) {
        showToast("Kies een heel getal tussen 10 en 100.");
        return;
      }
      state.goal = goal;
      saveProgress();
      updateProgress();
    });
    document.querySelector("#reset-button").addEventListener("click", () => {
      if (!window.confirm("Weet je zeker dat je alle opgeslagen voortgang wilt wissen?")) return;
      state = { day: today, goal: 40, todayTotal: 0, todayCorrect: 0, todayStreak: 0, bestStreak: 0, results: {} };
      saveProgress();
      updateProgress();
      questionNumber = 0;
      renderQuestion();
      showToast("Je voortgang is gewist.");
    });
    document.querySelector("#sound-toggle").addEventListener("click", (event) => {
      soundEnabled = !soundEnabled;
      event.currentTarget.classList.toggle("is-on", soundEnabled);
      event.currentTarget.setAttribute("aria-pressed", String(soundEnabled));
      event.currentTarget.setAttribute("aria-label", soundEnabled ? "Geluid uitzetten" : "Geluid aanzetten");
      event.currentTarget.title = soundEnabled ? "Geluid uitzetten" : "Geluid aanzetten";
      showToast(soundEnabled ? "Subtiele feedbackgeluiden staan aan." : "Feedbackgeluiden staan uit.");
    });
    document.addEventListener("keydown", (event) => {
      const focused = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName);
      if (event.code === "Space" && !focused && mode === "card" && !revealed) {
        event.preventDefault();
        revealAnswer();
      } else if (event.key.toLowerCase() === "n" && !focused && (graded || revealed)) {
        nextQuestion();
      }
    });
  }

  function nextQuestion() {
    renderQuestion();
  }

  function init() {
    if (!Array.isArray(verbs) || verbs.length < mainVerbCount) {
      throw new Error("De werkwoordenlijst kon niet worden geladen.");
    }
    initFilters();
    ui.tipText.textContent = tips[new Date().getDay() % tips.length];
    ui.verbList.classList.add("is-hidden");
    updateProgress();
    addEventListeners();
    renderQuestion();
    setMode("card");
  }

  init();
})();

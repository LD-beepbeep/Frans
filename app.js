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

  const ui = {
    tenseFilter: document.querySelector("#tense-filter"),
    tenseFilterControl: document.querySelector("#tense-filter-control"),
    filters: document.querySelector(".filters"),
    translationDirection: document.querySelector("#translation-direction"),
    translationDirectionControl: document.querySelector("#translation-direction-control"),
    verbFilter: document.querySelector("#verb-filter"),
    tenseName: document.querySelector("#tense-name"),
    promptVerb: document.querySelector("#prompt-verb"),
    promptMeaning: document.querySelector("#prompt-meaning"),
    subjectChip: document.querySelector("#subject-chip"),
    answerArea: document.querySelector("#answer-area"),
    answerInstruction: document.querySelector("#answer-instruction"),
    placeholder: document.querySelector("#answer-placeholder"),
    placeholderText: document.querySelector("#placeholder-text"),
    answerResult: document.querySelector("#answer-result"),
    resultLabel: document.querySelector("#result-label"),
    resultForm: document.querySelector("#result-form"),
    resultFeedback: document.querySelector("#result-feedback"),
    answerForm: document.querySelector("#answer-form"),
    answerInputLabel: document.querySelector("#answer-input-label"),
    answerInput: document.querySelector("#answer-input"),
    choiceList: document.querySelector("#choice-list"),
    cardActions: document.querySelector("#card-actions"),
    resultActions: document.querySelector("#result-actions"),
    revealButton: document.querySelector("#reveal-button"),
    againButton: document.querySelector("#again-button"),
    knewButton: document.querySelector("#knew-button"),
    nextButton: document.querySelector("#next-button"),
    sessionCaption: document.querySelector("#session-caption"),
    studyControls: document.querySelector("#study-controls"),
    studySize: document.querySelector("#study-size"),
    studyForms: document.querySelector("#study-forms"),
    studyStart: document.querySelector("#study-start"),
    studyProgress: document.querySelector("#study-progress"),
    studyProgressCopy: document.querySelector("#study-progress-copy"),
    studyCurriculumProgress: document.querySelector("#study-curriculum-progress"),
    studyCurriculumCopy: document.querySelector("#study-curriculum-copy"),
    studyHint: document.querySelector("#study-hint"),
    toast: document.querySelector("#toast"),
  };

  let state = readProgress();
  let mode = "card";
  let currentQuestion;
  let revealed = false;
  let graded = false;
  let lastQuestionKey = "";
  let toastTimer;

  function localDateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function dateAfterDays(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return localDateKey(date);
  }

  function readProgress() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (error) {
      console.warn("Voortgang kon niet worden gelezen.", error);
      window.setTimeout(() => showToast("Je opgeslagen voortgang kon niet worden gelezen."), 0);
    }
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) saved = {};
    const today = localDateKey();
    const savedStudy = saved.study && typeof saved.study === "object" && !Array.isArray(saved.study)
      ? saved.study
      : {};
    const todaysStudy = savedStudy.date === today ? savedStudy : null;
    const session = savedStudy.session;
    const validSession = session && Array.isArray(session.queue)
      && session.kind === "quick-verbs-v1"
      && session.queue.every((item) => item && typeof item.key === "string" && typeof item.repeat === "boolean")
      && Number.isFinite(session.total) && session.total > 0
      && Number.isFinite(session.completed)
      && ["5", "10", "20", "all"].includes(session.size)
      && [3, 5, 7].includes(session.formsPerVerb)
      && ["flashcard", "hinted", "unhinted", "retry"].includes(session.stage)
      ? session
      : null;
    return {
      results: saved.results && typeof saved.results === "object" && !Array.isArray(saved.results) ? saved.results : {},
      study: {
        date: today,
        learned: Number.isFinite(todaysStudy?.learned) ? Math.max(todaysStudy.learned, 0) : 0,
        session: validSession,
        mastery: savedStudy.mastery && typeof savedStudy.mastery === "object" && !Array.isArray(savedStudy.mastery)
          ? savedStudy.mastery
          : {},
      },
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
        label: direction === "nl-fr" ? "Vertaling · Nederlands naar Frans" : "Vertaling · Frans naar Nederlands",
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

    return selectQuestion(buildQuestions(pool));
  }

  function buildQuestions(pool, tenseFilter = ui.tenseFilter.value) {
    const candidates = [];
    for (const verb of pool) {
      const availableTenses = tenseFilter === "all"
        ? validTenses(verb)
        : validTenses(verb).filter((tense) => tense.id === tenseFilter);
      for (const tense of availableTenses) {
        for (const person of validPersons(verb, tense.id)) {
          const answer = getForm(verb, tense.id, person);
          if (!answer) continue;
          const key = `${verb.infinitive}|${tense.id}|${person}`;
          candidates.push({ verb, tense, person, answer, key });
        }
      }
    }
    return candidates;
  }

  function buildStudyQuestions(pool, formsPerVerb = Number(ui.studyForms.value)) {
    const formPlan = [
      { tenseId: "present", person: 0 },
      { tenseId: "compound", person: 0 },
      { tenseId: "future", person: 0 },
      { tenseId: "imperfect", person: 0 },
      { tenseId: "conditional", person: 0 },
      { tenseId: "present", person: 5 },
      { tenseId: "compound", person: 5 },
      { tenseId: "present", person: 2 },
      { tenseId: "compound", person: 2 },
      { tenseId: "future", person: 2 },
      { tenseId: "imperfect", person: 2 },
      { tenseId: "conditional", person: 2 },
    ];
    const questions = [];
    for (const verb of pool) {
      questions.push({
        verb,
        tense: {
          id: "translation",
          label: "Vertaling · Nederlands → Frans",
          short: "vertaling",
        },
        person: 0,
        answer: verb.infinitive,
        accepted: [verb.infinitive],
        key: `${verb.infinitive}|translation|nl-fr`,
      });
      let added = 0;
      for (const { tenseId, person } of formPlan) {
        const tense = tenses.find((item) => item.id === tenseId);
        const answer = getForm(verb, tenseId, person);
        if (!answer || !validPersons(verb, tenseId).includes(person)) continue;
        questions.push({
          verb,
          tense,
          person,
          answer,
          key: `${verb.infinitive}|${tenseId}|${person}`,
        });
        added += 1;
        if (added >= formsPerVerb) break;
      }
    }
    return questions;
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

  function updateStudyProgress() {
    const session = state.study.session;
    const activeSession = session?.queue.length ? session : null;
    const completed = activeSession?.completed || 0;
    const total = activeSession?.total || 0;
    const formsPerVerb = activeSession?.formsPerVerb || Number(ui.studyForms.value);
    const questions = buildStudyQuestions(verbPool(), formsPerVerb);
    const mastered = questions.filter((question) => state.study.mastery[question.key]?.seen).length;
    const due = questions.filter((question) => {
      const progress = state.study.mastery[question.key];
      return progress?.dueAt && progress.dueAt <= localDateKey();
    }).length;
    ui.studyProgress.max = Math.max(total, 1);
    ui.studyProgress.value = completed;
    ui.studyCurriculumProgress.max = Math.max(questions.length, 1);
    ui.studyCurriculumProgress.value = mastered;
    ui.studyCurriculumCopy.textContent = questions.length
      ? `Leerroute: ${mastered}/${questions.length} ${questions.length === 1 ? "stap" : "stappen"} beheerst · ${due} klaar om te herhalen`
      : "Leerroute: geen stappen in deze selectie";
    if (activeSession && total > 0) {
      ui.studyProgressCopy.textContent = `Sessie: ${completed}/${total} stappen · ${activeSession.verbs} ${
        activeSession.verbs === 1 ? "werkwoord" : "werkwoorden"
      } · vandaag ${state.study.learned} geleerd`;
      ui.studyStart.textContent = "Sessie actief";
      ui.studyStart.disabled = true;
      ui.studySize.disabled = true;
      ui.studyForms.disabled = true;
    } else {
      const pool = verbPool();
      const requestedVerbs = ui.studySize.value === "all" ? pool.length : Math.min(Number(ui.studySize.value), pool.length);
      const plannedSteps = buildStudyQuestions(pool.slice(0, requestedVerbs), Number(ui.studyForms.value)).length;
      ui.studyProgressCopy.textContent = `Vandaag: ${state.study.learned} ${
        state.study.learned === 1 ? "stap" : "stappen"
      } geleerd · volgend blok: ${requestedVerbs} ${
        requestedVerbs === 1 ? "werkwoord" : "werkwoorden"
      }, ${plannedSteps} stappen + herhaling`;
      ui.studyStart.textContent = "Start leersessie";
      ui.studyStart.disabled = false;
      ui.studySize.disabled = false;
      ui.studyForms.disabled = false;
    }
  }

  function shuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
    return items;
  }

  function startStudySession() {
    const pool = verbPool();
    if (!pool.length) {
      showToast("Geen werkwoorden gevonden voor deze selectie.");
      return;
    }
    const formsPerVerb = Number(ui.studyForms.value);
    const questionsByVerb = new Map();
    buildStudyQuestions(pool, formsPerVerb).forEach((question) => {
      if (!questionsByVerb.has(question.verb.infinitive)) questionsByVerb.set(question.verb.infinitive, []);
      questionsByVerb.get(question.verb.infinitive).push(question);
    });
    const priorityGroups = [[], [], [], []];
    pool.forEach((verb) => {
      const progress = questionsByVerb.get(verb.infinitive).map((question) => state.study.mastery[question.key]);
      const due = progress.some((item) => item?.dueAt && item.dueAt <= localDateKey());
      const dueMissed = progress.some((item) => item?.wrong > 0 && item?.dueAt && item.dueAt <= localDateKey());
      const unseen = progress.some((item) => !item?.seen);
      const priority = dueMissed
        ? 0
        : unseen ? 1 : due ? 2 : 3;
      if (priorityGroups[priority]) priorityGroups[priority].push(verb);
    });
    const prioritizedVerbs = priorityGroups.flatMap(shuffle);
    const requested = ui.studySize.value === "all" ? pool.length : Number(ui.studySize.value);
    const selectedVerbs = prioritizedVerbs.slice(0, Math.min(requested, pool.length));
    const questions = buildStudyQuestions(selectedVerbs, formsPerVerb);
    state.study.session = {
      kind: "quick-verbs-v1",
      queue: questions.map((question) => ({ key: question.key, repeat: false })),
      total: questions.length,
      completed: 0,
      verbs: selectedVerbs.length,
      size: ui.studySize.value,
      formsPerVerb,
      stage: questions[0].tense.id === "translation" ? "unhinted" : "flashcard",
      tenseFilter: ui.tenseFilter.value,
      verbFilter: ui.verbFilter.value,
    };
    saveProgress();
    updateStudyProgress();
    renderQuestion();
  }

  function hintForAnswer(answer) {
    return answer.split(/(\s+)/).map((part) => {
      if (!part.trim()) return part;
      return `${Array.from(part)[0]}…`;
    }).join("");
  }

  function getStudyQuestion(key, formsPerVerb = Number(ui.studyForms.value)) {
    return buildStudyQuestions(verbPool(), formsPerVerb).find((question) => question.key === key);
  }

  function renderStudyQuestion() {
    let session = state.study.session;
    const isComplete = session && session.queue.length === 0;
    currentQuestion = session?.queue.length
      ? getStudyQuestion(session.queue[0].key, session.formsPerVerb)
      : null;
    if (session?.queue.length && !currentQuestion) {
      state.study.session = null;
      saveProgress();
      session = null;
    }
    revealed = Boolean(session?.revealed);
    graded = false;
    ui.subjectChip.classList.add("is-hidden");
    ui.studyHint.classList.add("is-hidden");
    ui.answerArea.classList.remove("is-study-typing");
    ui.answerResult.classList.add("is-hidden");
    ui.answerForm.classList.add("is-hidden");
    ui.choiceList.classList.add("is-hidden");
    ui.cardActions.classList.add("is-hidden");
    ui.resultActions.classList.add("is-hidden");
    ui.answerInput.value = "";
    ui.answerInput.disabled = false;
    ui.resultFeedback.textContent = "";
    ui.resultFeedback.className = "result-feedback";

    if (!session || isComplete || !currentQuestion) {
      ui.promptVerb.textContent = isComplete ? "Goed gedaan!" : "Leermodus";
      ui.promptMeaning.textContent = isComplete
        ? "Je hebt deze sessie afgerond."
        : "Leer werkwoorden in korte blokken.";
      ui.tenseName.textContent = isComplete ? "SESSIE VOLTOOID" : "KIES JE DAGDOEL";
      ui.answerInstruction.textContent = "";
      ui.placeholderText.textContent = isComplete
        ? `Vandaag ${state.study.learned} ${state.study.learned === 1 ? "stap" : "stappen"} geleerd. Start gerust nog een blok.`
        : "Per werkwoord eerst de vertaling, daarna een paar belangrijke vervoegingen met herhaling.";
      ui.placeholder.classList.remove("is-hidden");
      ui.sessionCaption.textContent = isComplete
        ? "Je voortgang is opgeslagen; je kunt verder met een nieuw blok."
        : "Kies hoeveel werkwoorden en vervoegingen je wilt oefenen.";
      ui.studyStart.disabled = Boolean(session && session.queue.length);
      updateStudyProgress();
      return;
    }

    const { verb, tense, person } = currentQuestion;
    const isTranslation = tense.id === "translation";
    ui.tenseName.textContent = tense.label.toLocaleUpperCase("fr");
    ui.promptVerb.textContent = isTranslation ? verb.meaning : verb.infinitive;
    ui.promptMeaning.textContent = isTranslation ? "Vertaal naar het Frans" : verb.meaning;
    ui.subjectChip.textContent = isTranslation
      ? ""
      : tense.id === "presentParticiple"
      ? "en"
      : tense.id === "pastParticiple"
        ? "—"
        : tense.id === "pastHistoric"
          ? "il"
          : verb.impersonal
            ? "il"
            : personLabels[person];
    ui.subjectChip.classList.toggle("is-hidden", isTranslation || ["presentParticiple", "pastParticiple", "infinitive", "infinitivePast"].includes(tense.id));
    ui.answerInstruction.textContent = isTranslation
      ? "Wat is het Franse werkwoord?"
      : tense.id === "imperative"
      ? "Geef de opdracht"
      : tense.id === "presentParticiple"
        ? "Wat is het participe présent?"
        : tense.id === "pastParticiple"
          ? "Wat is het participe passé?"
          : "Hoe vervoeg je dit?";
    ui.placeholder.classList.add("is-hidden");
    ui.studyStart.disabled = true;
    ui.sessionCaption.textContent = isTranslation
      ? `${verb.infinitive} · ${session.completed}/${session.total} stappen · vertaling`
      : `${verb.infinitive} · ${session.completed}/${session.total} stappen · ${
        { flashcard: "1/3", hinted: "2/3", unhinted: "3/3", retry: "opnieuw" }[session.stage]
      }`;

    if (session.stage === "flashcard") {
      if (revealed) {
        ui.answerResult.classList.remove("is-hidden");
        ui.resultLabel.textContent = "HET ANTWOORD";
        ui.resultForm.textContent = displayAnswer(verb, tense.id, person, currentQuestion.answer);
      } else {
        ui.placeholder.classList.remove("is-hidden");
        ui.placeholderText.textContent = "Bekijk de flashcard en probeer het antwoord te onthouden.";
      }
      ui.cardActions.classList.remove("is-hidden");
      ui.revealButton.textContent = revealed ? "Nu oefenen met hint" : "Toon antwoord";
    } else if (session.stage === "hinted" || session.stage === "unhinted") {
      ui.answerArea.classList.add("is-study-typing");
      ui.answerForm.classList.remove("is-hidden");
      ui.answerInput.placeholder = isTranslation
        ? "Typ het Franse werkwoord…"
        : session.stage === "hinted"
          ? `Hint: ${hintForAnswer(currentQuestion.answer)}`
          : "Typ het antwoord zonder hint…";
      ui.answerInputLabel.textContent = isTranslation
        ? "Typ het Franse werkwoord"
        : session.stage === "hinted"
          ? "Typ het antwoord met de eerste letters als hint"
          : "Typ het antwoord zonder hint";
      if (session.stage === "hinted") {
        ui.studyHint.textContent = `Eerste letters: ${hintForAnswer(currentQuestion.answer)}`;
        ui.studyHint.classList.remove("is-hidden");
      }
      window.setTimeout(() => ui.answerInput.focus(), 0);
    } else if (session.stage === "retry") {
      ui.answerResult.classList.remove("is-hidden");
      ui.resultLabel.textContent = "JUISTE ANTWOORD";
      ui.resultForm.textContent = displayAnswer(verb, tense.id, person, currentQuestion.answer);
      ui.resultFeedback.textContent = "Deze vraag komt na een paar andere vragen opnieuw terug.";
      ui.resultFeedback.className = "result-feedback is-wrong";
      ui.resultActions.classList.remove("is-hidden");
      ui.againButton.classList.add("is-hidden");
      ui.knewButton.classList.add("is-hidden");
      ui.nextButton.textContent = "Verder leren";
      ui.nextButton.setAttribute("aria-label", "Zet de kaart terug in de leerrij");
    }
    updateStudyProgress();
  }

  function setMode(newMode) {
    if (newMode === "learn" && state.study.session?.queue.length) {
      ui.tenseFilter.value = state.study.session.tenseFilter || "all";
      ui.verbFilter.value = state.study.session.verbFilter || "all";
      ui.studySize.value = String(state.study.session.size);
      ui.studyForms.value = String(state.study.session.formsPerVerb);
    }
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
    ui.tenseFilterControl.classList.toggle("is-hidden", mode === "translate" || mode === "learn");
    ui.filters.querySelector(".filter-divider").classList.toggle("is-hidden", mode === "learn" || mode === "translate");
    ui.translationDirectionControl.classList.toggle("is-hidden", mode !== "translate");
    ui.studyControls.classList.toggle("is-hidden", mode !== "learn");
    document.querySelector("#shuffle-button").classList.toggle("is-hidden", mode === "learn");
    ui.sessionCaption.textContent = {
      card: "Haal het antwoord op en draai de kaart om.",
      type: "Typ de vervoeging uit je hoofd. Accenten zijn niet nodig.",
      choice: "Kies de juiste vervoeging uit vier opties.",
      translate: ui.translationDirection.value === "nl-fr"
        ? "Vertaal de Nederlandse betekenis naar het Franse infinitief."
        : "Vertaal het Franse infinitief naar het Nederlands.",
      learn: "Eerst de vertaling, daarna een paar vormen per werkwoord en herhaling.",
    }[mode];
    if (mode === "type" || mode === "translate") window.setTimeout(() => ui.answerInput.focus(), 0);
    if (mode === "learn") updateStudyProgress();
  }

  function renderQuestion() {
    if (mode === "learn") {
      renderStudyQuestion();
      return;
    }
    currentQuestion = chooseQuestion();
    revealed = false;
    graded = false;
    if (!currentQuestion) {
      const selectedVerb = verbPool()[0];
      ui.promptVerb.textContent = selectedVerb?.infinitive || "Geen kaarten";
      ui.promptMeaning.textContent = "Kies een andere tijd of werkwoord.";
      ui.tenseName.textContent = "GEEN VORM BESCHIKBAAR";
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
    ui.promptVerb.textContent = translating && direction === "nl-fr" ? verb.meaning : verb.infinitive;
    ui.promptMeaning.textContent = translating
      ? direction === "nl-fr" ? "Typ het Franse infinitief" : "Typ de Nederlandse betekenis"
      : verb.meaning;
    ui.subjectChip.textContent = translating
      ? direction === "nl-fr" ? "NL naar FR" : "FR naar NL"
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
    ui.answerInputLabel.textContent = translating
      ? direction === "nl-fr" ? "Typ het Franse infinitief" : "Typ de Nederlandse vertaling"
      : "Typ de Franse vervoeging";
    ui.placeholder.classList.toggle("is-hidden", mode !== "card");
    ui.answerResult.classList.add("is-hidden");
    ui.resultFeedback.textContent = "";
    ui.resultFeedback.className = "result-feedback";
    ui.resultLabel.textContent = "HET ANTWOORD";
    ui.cardActions.classList.toggle("is-hidden", mode !== "card");
    ui.resultActions.classList.add("is-hidden");
    ui.againButton.classList.remove("is-hidden");
    ui.knewButton.classList.remove("is-hidden");
    ui.nextButton.textContent = "Volgende";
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
    if (mode === "learn") {
      const session = state.study.session;
      if (!session || session.stage !== "flashcard") return;
      if (session.revealed) {
        session.stage = "hinted";
        session.revealed = false;
      } else {
        session.revealed = true;
      }
      saveProgress();
      renderQuestion();
      return;
    }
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
    saveProgress();
  }

  function gradeTypedAnswer() {
    if (!currentQuestion || graded) return;
    if (mode === "learn") {
      gradeStudyAnswer();
      return;
    }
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
    ui.nextButton.textContent = "Volgende";
    ui.nextButton.setAttribute("aria-label", "Volgende kaart");
  }

  function gradeStudyAnswer() {
    const typed = ui.answerInput.value;
    if (!typed.trim()) {
      showToast("Typ eerst je antwoord.");
      ui.answerInput.focus();
      return;
    }
    const session = state.study.session;
    if (!session || !currentQuestion) return;
    const stage = session.stage;
    const feminine = feminineAnswer(currentQuestion.verb, currentQuestion.tense.id, currentQuestion.person, currentQuestion.answer);
    const correct = [currentQuestion.answer, feminine].filter(Boolean)
      .some((answer) => normalize(typed) === normalize(answer));
    recordAnswer(correct);
    if (!correct || stage === "unhinted") {
      const savedMastery = state.study.mastery[currentQuestion.key];
      const mastery = savedMastery && typeof savedMastery === "object" && !Array.isArray(savedMastery)
        ? savedMastery
        : {};
      mastery.correct = Number.isFinite(mastery.correct) ? mastery.correct : 0;
      mastery.wrong = Number.isFinite(mastery.wrong) ? mastery.wrong : 0;
      mastery.streak = Number.isFinite(mastery.streak) ? mastery.streak : 0;
      if (!correct) {
        mastery.wrong += 1;
        mastery.streak = 0;
        mastery.dueAt = localDateKey();
      } else {
        mastery.correct += 1;
        mastery.streak += 1;
        mastery.seen = true;
        const intervals = [1, 3, 7, 14, 30];
        mastery.dueAt = dateAfterDays(intervals[Math.min(mastery.streak - 1, intervals.length - 1)]);
      }
      state.study.mastery[currentQuestion.key] = mastery;
    }
    if (!correct) {
      session.stage = "retry";
      session.lastStage = stage;
    } else if (stage === "hinted") {
      session.stage = "unhinted";
    } else {
      const completedQuestion = session.queue.shift();
      session.completed += 1;
      state.study.learned += 1;
      if (completedQuestion && !completedQuestion.repeat) {
        session.queue.splice(Math.min(5, session.queue.length), 0, { key: completedQuestion.key, repeat: true });
        session.total += 1;
      }
      session.stage = session.queue[0]?.repeat || session.queue[0]?.key.endsWith("|translation|nl-fr")
        ? "unhinted"
        : "flashcard";
    }
    session.revealed = false;
    saveProgress();
    renderQuestion();
  }

  function advanceStudyQueue() {
    const session = state.study.session;
    if (!session || session.stage !== "retry") return;
    const missed = session.queue.shift();
    if (missed) {
      session.queue.splice(Math.min(2, session.queue.length), 0, { key: missed.key, repeat: true });
      session.total += 1;
    }
    session.stage = session.queue[0]?.repeat || session.queue[0]?.key.endsWith("|translation|nl-fr")
      ? "unhinted"
      : "flashcard";
    session.revealed = false;
    saveProgress();
    renderQuestion();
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

  function addEventListeners() {
    document.querySelectorAll(".mode-tab").forEach((tab) => tab.addEventListener("click", () => {
      setMode(tab.dataset.mode);
      renderQuestion();
    }));
    const filtersChanged = () => {
      if (mode === "learn" && state.study.session) {
        state.study.session = null;
        saveProgress();
      }
      renderQuestion();
    };
    const studyPlanChanged = () => {
      if (state.study.session && !state.study.session.queue.length) {
        state.study.session = null;
        saveProgress();
      }
      if (mode === "learn") renderStudyQuestion();
      else updateStudyProgress();
    };
    ui.tenseFilter.addEventListener("change", filtersChanged);
    ui.verbFilter.addEventListener("change", filtersChanged);
    ui.studySize.addEventListener("change", studyPlanChanged);
    ui.studyForms.addEventListener("change", studyPlanChanged);
    ui.translationDirection.addEventListener("change", () => {
      if (mode === "translate") setMode(mode);
      renderQuestion();
    });
    ui.studyStart.addEventListener("click", startStudySession);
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
    ui.nextButton.addEventListener("click", () => {
      if (mode === "learn") advanceStudyQueue();
      else nextQuestion();
    });
    document.addEventListener("keydown", (event) => {
      const activeElement = document.activeElement;
      const focused = ["INPUT", "SELECT", "TEXTAREA"].includes(activeElement?.tagName)
        && !activeElement.closest(".is-hidden");
      if ((event.code === "Space" || event.key === "Enter") && !focused && mode === "learn"
        && ["flashcard", "retry"].includes(state.study.session?.stage)) {
        event.preventDefault();
        if (state.study.session?.stage === "flashcard") revealAnswer();
        else if (state.study.session?.stage === "retry") advanceStudyQueue();
      } else if ((event.code === "Space" || event.key === "Enter") && !focused && mode === "card" && !revealed) {
        event.preventDefault();
        revealAnswer();
      } else if ((event.code === "Space" || event.key === "Enter") && !focused && mode !== "learn" && (graded || revealed)) {
        event.preventDefault();
        nextQuestion();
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
    if (state.study.session) {
      ui.tenseFilter.value = state.study.session.tenseFilter || "all";
      ui.verbFilter.value = state.study.session.verbFilter || "all";
      ui.studySize.value = String(state.study.session.size);
      ui.studyForms.value = String(state.study.session.formsPerVerb);
    }
    addEventListeners();
    renderQuestion();
    setMode("card");
  }

  init();
})();

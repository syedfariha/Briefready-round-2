(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const input = $('#request-input');
  const analyzeButton = $('#analyze-button');
  const sampleButton = $('#sample-button');
  const clearButton = $('#clear-button');
  const charCount = $('#char-count');
  const error = $('#input-error');
  const emptyState = $('#empty-state');
  const results = $('#results');
  const toast = $('#toast');
  let latestAnalysis = null;
  let toastTimer = null;

  const sampleRequest = 'Hi! I need a modern website for my small bakery as soon as possible. It should let customers see our products and order online. I can provide some photos, but I am not sure what else you need. Please keep it simple and affordable.';

  const VAGUE_TERMS = [
    { pattern: /\bas soon as possible\b|\basap\b/gi, label: '“as soon as possible”', question: 'What date do you need the first version, and are there any fixed milestones?' },
    { pattern: /\bmodern\b/gi, label: '“modern”', question: 'What visual style do you mean by “modern”? Could you share one or two examples you like?' },
    { pattern: /\bsimple\b|\bsimplicity\b/gi, label: '“simple”', question: 'Which tasks should feel simple for the user, and what must the product let them do?' },
    { pattern: /\buser[- ]friendly\b|\beasy to use\b/gi, label: '“easy to use”', question: 'Who will use this, and what should they be able to complete easily?' },
    { pattern: /\baffordable\b|\blow[- ]cost\b|\bbudget[- ]friendly\b/gi, label: '“affordable”', question: 'What budget range should I work within?' },
    { pattern: /\bquickly\b|\bfast\b|\burgently\b/gi, label: '“quickly”', question: 'What delivery date do you have in mind?' },
    { pattern: /\bprofessional\b/gi, label: '“professional”', question: 'What should “professional” look and feel like for your audience?' },
    { pattern: /\bhigh[- ]quality\b|\bbest quality\b/gi, label: '“high quality”', question: 'What specific quality requirements or acceptance checks matter most?' },
    { pattern: /\bclean\b/gi, label: '“clean”', question: 'When you say “clean,” do you mean the visual style, the user flow, or both?' },
    { pattern: /\bscalable\b/gi, label: '“scalable”', question: 'What growth or usage level should the solution support?' },
    { pattern: /\bintuitive\b/gi, label: '“intuitive”', question: 'What should a first-time user be able to understand or do without help?' },
    { pattern: /\brobust\b/gi, label: '“robust”', question: 'Which failure cases or operating conditions should the product handle?' }
  ];

  const MISSING_FIELDS = [
    { key: 'audience', label: 'Target users or audience', regex: /\b(for|users?|customers?|audience|team|staff|employees?|clients?|children|students|patients|members|visitors)\b/i, question: 'Who is the primary user or audience?' },
    { key: 'scope', label: 'Exact pages, features, or deliverables', regex: /\b(pages?|screens?|features?|functions?|deliverables?|sections?|modules?|components?|include|including|must have|should let|need[s]? to)\b/i, question: 'Which pages, features, or deliverables are essential for the first version?' },
    { key: 'deadline', label: 'A specific deadline or milestones', regex: /\b(by|before|deadline|due|launch|deliver|delivery|on|date|week of|month of)\b/i, question: 'What date do you need the first version, and are there any milestones?' },
    { key: 'budget', label: 'Budget or spending range', regex: /\b(budget|\$|usd|eur|inr|₹|£|€|cost|price|spend)\b/i, question: 'What budget range should I plan within?' },
    { key: 'content', label: 'Who will provide the content and assets', regex: /\b(content|copy|text|photos?|images?|assets?|logo|brand|provide|suppl(y|ied|ies))\b/i, question: 'Who will provide the text, images, and other assets?' },
    { key: 'acceptance', label: 'How completion will be approved', regex: /\b(acceptance|approve|approval|success criteria|done when|completion criteria|sign[- ]?off|test)\b/i, question: 'How will we decide that the work is complete and ready to approve?' },
    { key: 'platform', label: 'Platform or technical constraints', regex: /\b(platform|browser|mobile|ios|android|wordpress|shopify|webflow|hosting|integrat|api|system|technology|tech stack)\b/i, question: 'Are there platform, browser, device, or integration requirements?' }
  ];

  function cleanText(text) {
    return text.replace(/\s+/g, ' ').trim();
  }

  function unique(items) {
    const seen = new Set();
    return items.filter((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function sentenceFor(text, index) {
    const sentences = text.match(/[^.!?]+[.!?]?/g) || [text];
    return cleanText(sentences[index] || text);
  }

  function classify(text) {
    const confirmed = [];
    const unclear = [];
    const missing = [];
    const questions = [];

    const deliverableMatchers = [
      { regex: /\b(website|web site|webpage|web page|landing page|site)\b/gi, noun: 'website' },
      { regex: /\b(mobile app|phone app|application|app)\b/gi, noun: 'app' },
      { regex: /\b(logo|brand identity|branding)\b/gi, noun: 'logo or branding' },
      { regex: /\b(dashboard|admin panel)\b/gi, noun: 'dashboard' },
      { regex: /\b(online store|e-?commerce|shop)\b/gi, noun: 'online store' },
      { regex: /\b(brochure|flyer|poster|presentation|report|document)\b/gi, noun: 'document or design asset' },
      { regex: /\b(booking|appointment)\b/gi, noun: 'booking or appointment flow' },
      { regex: /\b(order online|online orders?|place orders?)\b/gi, noun: 'online ordering' },
      { regex: /\b(payment|checkout|pay online)\b/gi, noun: 'online payment or checkout' },
      { regex: /\b(blog|articles?|news section)\b/gi, noun: 'blog or articles section' },
      { regex: /\b(portfolio|gallery)\b/gi, noun: 'portfolio or gallery' },
      { regex: /\b(contact form|contact page|contact us)\b/gi, noun: 'contact option' },
      { regex: /\b(search|filter|filtering)\b/gi, noun: 'search or filtering' },
      { regex: /\b(sign[- ]?in|login|authentication|account)\b/gi, noun: 'user accounts or sign-in' }
    ];
    for (const item of deliverableMatchers) {
      if (item.regex.test(text)) confirmed.push(`The request mentions ${item.noun}.`);
      item.regex.lastIndex = 0;
    }

    const audienceMatch = text.match(/\b(?:for|serve|serving)\s+(?:my|our|the|a|an)?\s*([\w'-]+(?:\s+[\w'-]+){0,2})/i);
    if (audienceMatch && !/^(?:a |an )?(?:website|web site|webpage|web page|mobile app|app|landing page|logo|dashboard|online store|e-?commerce)$/i.test(audienceMatch[1].trim())) {
      confirmed.push(`The request identifies ${audienceMatch[1].trim()} as the audience or context.`);
    }
    const dateMatch = text.match(/\b(?:by|before|on|due|deadline(?: is)?|launch(?: by)?)\s+(?:the\s+)?(?:\d{1,2}(?:st|nd|rd|th)?\s+)?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{1,2}(?:st|nd|rd|th)?)?(?:,?\s+20\d{2})?|\b(?:by|before|due)\s+\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?/i);
    if (dateMatch) confirmed.push(`A date is mentioned: “${dateMatch[0]}.”`);
    const budgetMatch = text.match(/(?:\$|€|£|₹|\b(?:USD|INR|EUR|GBP)\s*)\s?\d[\d,.]*(?:\s?(?:k|K|thousand|lakh|million))?/i);
    if (budgetMatch) confirmed.push(`A budget figure is mentioned: “${budgetMatch[0].trim()}.”`);

    for (const field of MISSING_FIELDS) {
      if (!field.regex.test(text)) missing.push(field.label);
      else if (field.key === 'scope' && /\b(something|anything|stuff|things|etc\.?|and so on)\b/i.test(text)) missing.push('A precise list of required features or deliverables');
    }

    for (const item of VAGUE_TERMS) {
      const matches = [...text.matchAll(item.pattern)];
      if (!matches.length) continue;
      for (const match of matches) {
        const phrase = match[0];
        const context = cleanText(text.slice(Math.max(0, match.index - 48), Math.min(text.length, match.index + phrase.length + 48)));
        unclear.push(`“${phrase}” needs a shared definition. Context: “${context}”`);
      }
      questions.push(item.question);
    }

    if (!confirmed.length) {
      const firstSentence = sentenceFor(text, 0);
      confirmed.push(firstSentence ? `The original request is recorded: “${firstSentence}”` : 'No specific deliverable could be identified from the request.');
    }
    if (!missing.length) missing.push('No obvious gaps found in the categories checked; confirm the details with the client.');
    if (!unclear.length) unclear.push('No terms from the built-in vague-word list were found. Review the wording with the client.');

    const missingQuestionMap = new Map(MISSING_FIELDS.map((field) => [field.label, field.question]));
    missing.forEach((label) => {
      const question = missingQuestionMap.get(label);
      if (question) questions.push(question);
    });

    const uniqueQuestions = unique(questions).slice(0, 8);
    const checklist = [
      'Confirm the requested deliverables and what is out of scope',
      'Confirm the target users and the main task they need to complete',
      'Agree on a specific deadline and any review milestones',
      'Confirm who will provide content, images, and other assets',
      'Agree on budget and how the finished work will be approved'
    ];

    return { confirmed: unique(confirmed), unclear: unique(unclear), missing: unique(missing), questions: uniqueQuestions, checklist };
  }

  function makeBrief(original, analysis) {
    const confirmedText = analysis.confirmed.map((item) => `- ${item}`).join('\n');
    const missingText = analysis.missing.map((item) => `- ${item}`).join('\n');
    const vagueText = analysis.unclear.map((item) => `- ${item}`).join('\n');
    return `PROJECT BRIEF — DRAFT\n\nOriginal request\n“${original}”\n\nConfirmed from the request\n${confirmedText}\n\nUnclear wording to discuss\n${vagueText}\n\nDecisions still needed\n${missingText}\n\nScope and deliverables\n[Confirm the deliverables and what is outside the scope.]\n\nDeadline and milestones\n[Confirm dates with the client.]\n\nAcceptance criteria\n[Agree how the completed work will be reviewed and approved.]\n\nThis is an editable draft. Details marked unclear or missing have not been assumed.`;
  }

  function addListItems(selector, items, emptyMessage) {
    const list = $(selector);
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('li');
      empty.className = 'empty-list';
      empty.textContent = emptyMessage;
      list.append(empty);
      return;
    }
    for (const item of items) {
      const li = document.createElement('li');
      li.textContent = item;
      list.append(li);
    }
  }

  function setCount(id, count) {
    $(id).textContent = String(count);
  }

  function renderChecklist(items) {
    const container = $('#checklist');
    container.replaceChildren();
    items.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'check-row';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = `check-${index}`;
      checkbox.setAttribute('aria-label', `Mark checklist item ${index + 1} complete`);
      const text = document.createElement('input');
      text.type = 'text';
      text.value = item;
      text.setAttribute('aria-label', `Edit checklist item ${index + 1}`);
      row.append(checkbox, text);
      container.append(row);
    });
  }

  function renderQuestions(items) {
    const container = $('#questions');
    container.replaceChildren();
    if (!items.length) {
      const row = document.createElement('p');
      row.className = 'empty-list';
      row.textContent = 'No follow-up questions suggested. Add your own or confirm the brief with your client.';
      container.append(row);
      return;
    }
    items.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'question-row';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = `question-${index}`;
      checkbox.checked = true;
      checkbox.setAttribute('aria-label', `Include question ${index + 1} when copying`);
      const label = document.createElement('label');
      label.htmlFor = checkbox.id;
      label.textContent = item;
      row.append(checkbox, label);
      container.append(row);
    });
  }

  function render(analysis, original) {
    latestAnalysis = analysis;
    $('#original-quote').textContent = original;
    addListItems('#confirmed-list', analysis.confirmed, 'Nothing to list yet.');
    addListItems('#unclear-list', analysis.unclear, 'Nothing to list yet.');
    addListItems('#missing-list', analysis.missing, 'Nothing to list yet.');
    setCount('#confirmed-count', analysis.confirmed.length);
    setCount('#unclear-count', analysis.unclear.length);
    setCount('#missing-count', analysis.missing.length);
    $('#brief-output').value = makeBrief(original, analysis);
    renderChecklist(analysis.checklist);
    renderQuestions(analysis.questions);
    emptyState.hidden = true;
    results.hidden = false;
    results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function getCheckedQuestions() {
    return [...document.querySelectorAll('.question-row')].filter((row) => row.querySelector('input[type="checkbox"]').checked).map((row) => row.querySelector('label').textContent.trim());
  }

  function getChecklistText() {
    return [...document.querySelectorAll('.check-row')].map((row) => {
      const text = row.querySelector('input[type="text"]').value.trim();
      const checked = row.querySelector('input[type="checkbox"]').checked;
      return `${checked ? '✓' : '□'} ${text}`;
    }).filter((line) => line.length > 2).join('\n');
  }

  function finalText() {
    const checkedQuestions = getCheckedQuestions();
    const questionsText = checkedQuestions.length ? checkedQuestions.map((q) => `- ${q}`).join('\n') : '- No questions selected.';
    return `${$('#brief-output').value.trim()}\n\nDELIVERABLES CHECKLIST\n${getChecklistText() || '- No checklist items.'}\n\nQUESTIONS TO ASK THE CLIENT\n${questionsText}`;
  }

  async function copyText(text, label) {
    if (!text.trim()) return showToast('There is nothing to copy yet.');
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.append(helper);
        helper.focus();
        helper.select();
        const copied = document.execCommand('copy');
        helper.remove();
        if (!copied) throw new Error('Clipboard permission unavailable');
      }
      showToast(`${label} copied to clipboard.`);
    } catch (_) {
      showToast('Copy was blocked by the browser. Select the text and copy it manually.');
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
  }

  function clearReview() {
    input.value = '';
    charCount.textContent = '0 / 5,000';
    error.hidden = true;
    results.hidden = true;
    emptyState.hidden = false;
    latestAnalysis = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    input.focus({ preventScroll: true });
  }

  input.addEventListener('input', () => {
    charCount.textContent = `${input.value.length.toLocaleString()} / 5,000`;
    if (input.value.trim()) error.hidden = true;
  });

  analyzeButton.addEventListener('click', () => {
    const original = input.value.trim();
    if (!original) {
      error.hidden = false;
      input.focus();
      return;
    }
    const analysis = classify(cleanText(original));
    render(analysis, original);
  });

  sampleButton.addEventListener('click', () => {
    input.value = sampleRequest;
    charCount.textContent = `${sampleRequest.length} / 5,000`;
    error.hidden = true;
    input.focus();
  });

  clearButton.addEventListener('click', clearReview);
  $('#new-review-button').addEventListener('click', clearReview);
  $('#copy-all-button').addEventListener('click', () => copyText(finalText(), 'Full review'));
  $('#copy-final-button').addEventListener('click', () => copyText(finalText(), 'Edited brief'));
  $('#copy-brief-button').addEventListener('click', () => copyText($('#brief-output').value, 'Brief'));
  $('#copy-checklist-button').addEventListener('click', () => copyText(getChecklistText(), 'Checklist'));
  $('#copy-questions-button').addEventListener('click', () => {
    const selected = getCheckedQuestions();
    copyText(selected.map((question) => `- ${question}`).join('\n'), 'Questions');
  });

  input.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') analyzeButton.click();
  });
})();

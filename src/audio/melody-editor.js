(() => {
  const panel = $('melodyEditor'),
    toggle = $('melodyToggle'),
    voice = $('melodyVoice'),
    steps = $('melodySteps'),
    code = $('melodyCode'),
    status = $('melodyStatus');
  const names = ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const notes = () => liveMachineMotifs[voice.selectedIndex];
  const noteOctave = (note) => Math.floor(note / 12) - 1;
  let selected = -1,
    octave = 3;

  function noteButton(label, title, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.title = title;
    button.onclick = action;
    return button;
  }

  function audition(note, index) {
    if (note === null) return;
    wakeMusic();
    if (!chamber?.level || fxAudio.state !== 'running') return;
    playMachineNote(voice.selectedIndex, note, index, notes().length);
  }

  function renderSteps() {
    steps.replaceChildren(...notes().map((note, index) => {
      const label = note === null ? '—' : names[note % 12] + noteOctave(note);
      const button = noteButton(label, 'Pas ' + (index + 1) + (note === null ? ' · silence' : ' · MIDI ' + note), () => {
        selected = selected === index ? -1 : index;
        renderSteps();
        steps.children[index].focus();
        audition(note, index);
      });
      button.setAttribute('aria-pressed', selected === index);
      return button;
    }));
    $('melodyAppend').disabled = selected < 0;
    $('melodyRemove').disabled = selected < 0;
    $('melodyLeft').disabled = selected <= 0;
    $('melodyRight').disabled = selected < 0 || selected === notes().length - 1;
  }

  function setNotes(next) {
    liveMachineMotifs[voice.selectedIndex] = next;
    renderMotif();
  }

  function formatMotif() {
    return '[' + notes().map((note) => note ?? 'null').join(', ') + ']';
  }

  function renderMotif() {
    code.value = formatMotif();
    status.textContent = '';
    renderSteps();
  }

  function setNote(note) {
    const next = [...notes()];
    const index = selected < 0 ? next.length : selected;
    next[index] = note;
    setNotes(next);
    audition(note, index);
  }

  function move(offset) {
    const next = [...notes()];
    const target = selected + offset;
    [next[selected], next[target]] = [next[target], next[selected]];
    selected = target;
    setNotes(next);
  }

  function renderKeys() {
    $('melodyOctave').textContent = 'Octave ' + octave;
    $('melodyDown').disabled = octave === -1;
    $('melodyUp').disabled = octave === 9;
    $('melodyKeys').replaceChildren(...names.map((name, index) => {
      const note = (octave + 1) * 12 + index;
      const button = noteButton(name, name + octave, () => setNote(note));
      button.classList.toggle('sharp', name.includes('♯'));
      button.disabled = note > 127;
      return button;
    }));
  }

  function changeVoice() {
    selected = -1;
    const firstNote = notes().find((note) => note !== null);
    octave = firstNote === undefined ? 3 : noteOctave(firstNote);
    renderKeys();
    renderMotif();
  }

  function setOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', open);
    if (open) voice.focus();
    else toggle.focus();
  }

  toggle.onclick = () => setOpen(panel.hidden);
  $('melodyClose').onclick = () => setOpen(false);
  panel.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Escape') setOpen(false);
  });
  voice.onchange = changeVoice;
  $('melodyReset').onclick = () => {
    selected = -1;
    setNotes(machineMotifs[voice.selectedIndex]);
  };
  $('melodyAppend').onclick = () => { selected = -1; renderSteps(); };
  $('melodyLeft').onclick = () => move(-1);
  $('melodyRight').onclick = () => move(1);
  $('melodyRemove').onclick = () => {
    const next = [...notes()];
    next.splice(selected, 1);
    selected = Math.min(selected, next.length - 1);
    setNotes(next);
  };
  $('melodyRest').onclick = () => setNote(null);
  $('melodyDown').onclick = () => { octave--; renderKeys(); };
  $('melodyUp').onclick = () => { octave++; renderKeys(); };
  $('melodyCopy').onclick = async () => {
    const motif = formatMotif();
    try {
      await navigator.clipboard.writeText(motif);
      status.textContent = 'Motif copié.';
    } catch {
      code.value = motif;
      code.focus();
      code.select();
      status.textContent = 'Motif sélectionné. Copie-le avec Ctrl+C.';
    }
  };
  $('melodyImport').onclick = () => {
    let candidate;
    try {
      candidate = JSON.parse(code.value.trim().replace(/\]\s*,$/, ']').replace(/,\s*\]$/, ']'));
    } catch {}
    if (!Array.isArray(candidate) || !candidate.every((note) =>
      note === null || (Number.isInteger(note) && note >= 0 && note <= 127))) {
      status.textContent = 'Colle un seul tableau, par exemple [60, 64, 67, null].';
      return;
    }
    selected = -1;
    setNotes(candidate);
    changeVoice();
    status.textContent = 'Motif appliqué.';
  };
  changeVoice();
})();

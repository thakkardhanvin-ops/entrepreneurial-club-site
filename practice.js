// A device-only exercise. No media access, tracking or form submission.
(() => {
  const button = document.getElementById('practice-start');
  const dialog = document.getElementById('practice');
  const choices = document.getElementById('challenge');
  const prompt = dialog.querySelector('.prompt');
  const display = dialog.querySelector('[role=timer]');
  const status = dialog.querySelector('[role=status]');
  const [toggle, restart] = dialog.querySelectorAll('.timer-actions button');
  const prompts = window.clubContent.projects.filter(project => project.challenge && project.title);
  if (!prompts.length) return;
  prompts.forEach((project,i) => choices.add(new Option(project.shortTitle || project.title, i)));
  let remaining, end, timer;
  function draw() {
    const seconds = Math.max(0,Math.ceil(remaining/1000));
    display.textContent = Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0');
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    choices.disabled = false;
  }
  function reset() {
    stop();
    remaining = 60000;
    prompt.textContent = prompts[choices.selectedIndex].challenge;
    toggle.textContent = 'Start timer';
    status.textContent = 'Ready when you are';
    draw();
  }
  function tick() {
    remaining = Math.max(0, end-performance.now());
    draw();
    if (!remaining) {
      stop();
      toggle.textContent = 'Try again';
      status.textContent = 'Time’s up. What was your strongest point?';
    }
  }
  toggle.onclick = () => {
    if (timer) {
      tick();
      if (!remaining) return;
      stop();
      status.textContent = 'Paused';
      toggle.textContent = 'Resume';
    } else {
      if (!remaining) reset();
      choices.disabled = true;
      end = performance.now()+remaining;
      toggle.textContent = 'Pause';
      status.textContent = 'Pitch in progress';
      timer = setInterval(tick,150);
    }
  };
  choices.onchange = restart.onclick = reset;
  dialog.onclose = stop;
  button.hidden = false;
  button.onclick = () => {reset(); dialog.showModal();};
})();
